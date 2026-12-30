const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const failures = [];
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " — " + detail : ""}`);
    if (!ok) failures.push(name);
  };
  const status = "#testpro-sticky-toolbar .tp-project-save-status";

  async function waitForStatus(text, timeout = 15000) {
    await page.waitForFunction(({ selector, text }) => {
      const el = document.querySelector(selector);
      return el && el.textContent.trim() === text;
    }, { selector: status, text }, { timeout });
  }

  async function addFactor(name) {
    await page.locator("#newFactorNameInput").fill(name);
    await page.locator("#btnAddFactor").click();
  }

  async function waitForSaveCycle() {
    await page.waitForFunction(() => {
      const value = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent.trim();
      return value === "Unsaved changes" || value === "Saving…";
    }, null, { timeout: 10000 });
    await waitForStatus("Saved");
  }

  async function persistedFactorNames(projectId) {
    return page.evaluate(async id => {
      const data = await window.QUESTTestAnalysisProjectRepository.getToolData(id, "base-choice");
      return (data?.factors || []).map(x => x.name);
    }, projectId);
  }

  try {
    await page.goto("http://127.0.0.1:4173/project-portfolio.html", { waitUntil: "networkidle" });
    await page.locator("#newProjectBtn").click();
    await page.locator("#projectName").fill("Persistence Recovery Project");
    await page.locator("#projectCode").fill("RECOVERY-01");
    await page.getByRole("button", { name: "Create Project" }).click();
    await page.locator(".notice.ok").waitFor();
    const projectId = await page.evaluate(() => window.QUESTTestAnalysisProjectRepository.getActiveProjectId());
    console.log("Active project after portfolio creation: " + projectId);
    check("Project Portfolio sets the newly created project active", Boolean(projectId), String(projectId));

    await page.goto("http://127.0.0.1:4173/tools/base-choice.html", { waitUntil: "networkidle" });
    await page.locator(status).waitFor();
    await page.waitForFunction(() => {
      const value = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent || "";
      return value && value !== "Project: loading…";
    }, null, { timeout: 10000 });
    const initialStatus = await page.locator(status).innerText();
    console.log("Base Choice initial persistence status: " + initialStatus);
    if (!initialStatus.startsWith("Loaded ·") && !initialStatus.startsWith("New project data ·") && initialStatus !== "Saved") {
      const toast = await page.locator("#toast").innerText().catch(() => "");
      throw new Error("Base Choice did not initialize project persistence. Status: " + initialStatus + "; toast: " + toast);
    }

    await addFactor("Last Known Good");
    await waitForSaveCycle();
    check("A known-good Base Choice state is saved before fault injection", (await persistedFactorNames(projectId)).includes("Last Known Good"));

    await page.evaluate(async id => {
      await window.QUESTTestAnalysisProjectRepository.saveToolData(id, "r2q", { externalRevisionMarker: "second-tab-update" });
    }, projectId);
    await addFactor("Unsaved Stale Change");
    await waitForStatus("Save conflict — reload project");
    let names = await persistedFactorNames(projectId);
    check("Stale revision conflict is visible to the user", (await page.locator(status).innerText()) === "Save conflict — reload project");
    check("Conflict does not overwrite the last successfully saved Base Choice data", names.includes("Last Known Good") && !names.includes("Unsaved Stale Change"), JSON.stringify(names));

    await page.reload({ waitUntil: "networkidle" });
    await waitForStatus("Loaded · Persistence Recovery Project");
    names = await persistedFactorNames(projectId);
    check("Reload recovers the last committed data after a conflict", names.includes("Last Known Good") && !names.includes("Unsaved Stale Change"), JSON.stringify(names));

    await addFactor("Recovered After Reload");
    await waitForSaveCycle();
    names = await persistedFactorNames(projectId);
    check("Saving works again after reloading the latest project revision", names.includes("Last Known Good") && names.includes("Recovered After Reload"));

    // Save Now only saves a named design; without one it asks for a name.
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Recovery Design");
    await page.locator("#qsd-save-new").click();
    await page.getByText("Design saved: Recovery Design").waitFor();
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();

    await page.evaluate(() => {
      const repo = window.QUESTTestAnalysisProjectRepository;
      window.__originalRepo = repo;
      window.__originalSaveToolData = repo.saveToolData.bind(repo);
      window.__failNextSave = true;
      window.__saveFailureAttempted = false;
      const wrappedRepo = {};
      for (const [property, value] of Object.entries(repo)) {
        wrappedRepo[property] = typeof value === "function" ? value.bind(repo) : value;
      }
      wrappedRepo.saveToolData = async (...args) => {
        if (window.__failNextSave) {
          window.__failNextSave = false;
          window.__saveFailureAttempted = true;
          throw new Error("Simulated IndexedDB write failure");
        }
        return window.__originalSaveToolData(...args);
      };
      window.QUESTTestAnalysisProjectRepository = wrappedRepo;
    });
    await addFactor("Retry After Storage Failure");
    const patchedState = await page.evaluate(() => ({
      failNext: window.__failNextSave,
      wrapperInstalled: window.QUESTTestAnalysisProjectRepository.saveToolData.toString().includes("Simulated IndexedDB write failure"),
      hasSaveNow: typeof window.QUESTToolPersistence?.saveNow === "function"
    }));
    console.log("Failure injection setup: " + JSON.stringify(patchedState));
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(el => ["Save failed", "Saved"].includes(el.textContent.trim())), null, { timeout: 10000 });
    const headerFailureStatus = await page.locator("#quest-suite-global-header .qsg-project:not([hidden])").allTextContents();
    const failedSaveStatus = await page.locator(status).innerText();
    console.log("Base Choice status after simulated storage failure: " + failedSaveStatus + "; header: " + JSON.stringify(headerFailureStatus));
    names = await persistedFactorNames(projectId);
    const failureWasInjected = await page.evaluate(() => window.__saveFailureAttempted === true);
    check("Failed storage write is reported and is not marked Saved", failureWasInjected && headerFailureStatus.includes("Save failed") && !names.includes("Retry After Storage Failure"), JSON.stringify({ status: failedSaveStatus, header: headerFailureStatus, names, failureWasInjected }));
    if (!failureWasInjected || !headerFailureStatus.includes("Save failed")) throw new Error("Simulated storage failure did not reach the Save Now handler.");

    await page.evaluate(() => {
      window.__saveGate = new Promise(resolve => { window.__releaseSaveGate = resolve; });
      const wrappedRepo = {};
      for (const [property, value] of Object.entries(window.__originalRepo)) {
        wrappedRepo[property] = typeof value === "function" ? value.bind(window.__originalRepo) : value;
      }
      wrappedRepo.saveToolData = async (...args) => {
        await window.__saveGate;
        return window.__originalSaveToolData(...args);
      };
      window.QUESTTestAnalysisProjectRepository = wrappedRepo;
    });
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(el => el.textContent.trim() === "Saving…"), null, { timeout: 10000 });
    names = await persistedFactorNames(projectId);
    check("Save Now remains in Saving state until the storage operation is released", !names.includes("Retry After Storage Failure"));
    await page.evaluate(() => window.__releaseSaveGate());
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(el => el.textContent.trim() === "Saved"));
    await waitForStatus("Saved");
    names = await persistedFactorNames(projectId);
    check("Successful retry is reported only after the committed data is readable", names.includes("Retry After Storage Failure"), JSON.stringify(names));

    check("Persistence recovery workflow completes without uncaught page errors", pageErrors.length === 0, pageErrors.join("; "));
  } catch (error) {
    console.error("ERROR: " + error.stack);
    failures.push("Persistence recovery browser scenario threw an exception");
  } finally {
    await browser.close();
  }

  if (failures.length) {
    console.error("FAILED CHECKS: " + failures.join(", "));
    process.exitCode = 1;
  } else {
    console.log("All persistence recovery browser checks passed.");
  }
})();
