const { chromium } = require("playwright");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " — " + detail : ""}`);
    if (!ok) failures.push(name);
  };
  const portfolio = "http://127.0.0.1:4173/project-portfolio.html";
  const baseChoice = "http://127.0.0.1:4173/tools/base-choice.html";
  const r2q = "http://127.0.0.1:4173/requirements-intelligence.html";

  async function createProject(name, code) {
    await page.goto(portfolio);
    await page.locator("#newProjectBtn").click();
    await page.locator("#projectName").fill(name);
    await page.locator("#projectCode").fill(code);
    await page.getByRole("button", { name: "Create Project" }).click();
    await page.locator(".notice.ok").waitFor();
    await page.locator(".project").filter({ hasText: name }).waitFor();
  }

  async function activateProject(name) {
    await page.goto(portfolio);
    const card = page.locator(".project").filter({ hasText: name });
    await card.waitFor();
    const setActive = card.getByRole("button", { name: "Set Active" });
    if (await setActive.count()) await setActive.click();
    await page.locator(".notice.ok").waitFor();
  }

  async function openBaseChoiceAndWaitForSave() {
    await page.goto(baseChoice);
    await page.locator("#testpro-sticky-toolbar .tp-project-save-status").waitFor();
    await page.waitForFunction(() => {
      const e = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status");
      return e && (e.textContent === "Saved" || e.textContent.startsWith("Loaded ·") || e.textContent.startsWith("New project data ·"));
    }, null, { timeout: 10000 });
    const status = await page.locator("#testpro-sticky-toolbar .tp-project-save-status").innerText();
    console.log("Base Choice initial project status: " + status);
  }

  try {
    await createProject("Persistence Project A", "PERSIST-A");
    await openBaseChoiceAndWaitForSave();
    check("Base Choice displays the shared suite header and active project", await page.locator("#quest-suite-global-header").count() === 1 && await page.locator("#quest-suite-global-header .qsg-project:not([hidden])").innerText() === "Project: Persistence Project A");
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    check("Save Now with no named design asks for a name", await page.locator("#quest-saved-designs-dialog").isVisible());
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    check("Base Choice exposes an explicit Save Now action", await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).count() === 1);

    await page.locator("#newFactorNameInput").fill("A Only Factor");
    await page.locator("#btnAddFactor").click();
    await page.waitForFunction(() => {
      const e = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status");
      return e && e.textContent === "Saved";
    }, null, { timeout: 10000 });
    check("Project A factor is added and autosaved", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor")));

    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Customer Age Validation");
    await page.locator("#qsd-save-new").click();
    await page.waitForFunction(() => document.querySelector("#qsd-message")?.textContent.trim() === "Design saved: Customer Age Validation", null, { timeout: 10000 });
    const firstSaveMessage = await page.locator("#qsd-message").innerText();
    console.log("First Base Choice named-save result: " + firstSaveMessage);
    check("Base Choice Save Design reports success", firstSaveMessage === "Design saved: Customer Age Validation");
    await page.locator("#qsd-name").fill("Transfer Limits");
    await page.locator("#qsd-save-new").click();
    await page.waitForFunction(() => document.querySelector("#qsd-message")?.textContent.trim() === "Design saved: Transfer Limits", null, { timeout: 10000 });
    const secondSaveMessage = await page.locator("#qsd-message").innerText();
    console.log("Second Base Choice save result: " + secondSaveMessage);
    check("Base Choice second Save Design reports success", secondSaveMessage === "Design saved: Transfer Limits");
    await page.locator("#qsd-list").getByText("Customer Age Validation").waitFor();
    check("Base Choice stores two separately named designs", await page.locator("#qsd-list .qsd-item").count() === 2);
    const firstDesign = page.locator("#qsd-list .qsd-item").filter({ hasText: "Customer Age Validation" });
    await firstDesign.getByRole("button", { name: "Open" }).click();
    check("Base Choice loads the exact selected design", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor")));
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Customer Age Validation Copy");
    await page.locator("#qsd-save-as").click();
    await page.getByText("New independent design created: Customer Age Validation Copy").waitFor({ timeout: 10000 });
    check("Base Choice Save As creates an independent named design", await page.locator("#qsd-list .qsd-item").count() === 3);
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"), null, { timeout: 10000 });
    check("Base Choice explicit save succeeds after Save As", true);
    await page.locator("#newFactorNameInput").fill("After Named Design Save");
    await page.locator("#btnAddFactor").click();
    await page.waitForFunction(() => document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent === "Saved", null, { timeout: 10000 });
    check("Base Choice autosave continues after named-design revision changes", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "After Named Design Save")));
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    const copyDesign = page.locator("#qsd-list .qsd-item").filter({ hasText: "Customer Age Validation Copy" });
    page.once("dialog", dialog => dialog.accept("Customer Age Validation Revised"));
    await copyDesign.getByRole("button", { name: "Rename" }).click();
    await page.locator("#qsd-list").getByText("Customer Age Validation Revised").waitFor();
    check("Base Choice rename keeps the dialog open and preserves all three designs", await page.locator("#quest-saved-designs-dialog").isVisible() && await page.locator("#qsd-list .qsd-item").count() === 3);
    const revised = page.locator("#qsd-list .qsd-item").filter({ hasText: "Customer Age Validation Revised" });
    page.once("dialog", dialog => dialog.accept("Customer Age Validation Duplicate"));
    await revised.getByRole("button", { name: "Duplicate" }).click();
    await page.locator("#qsd-list").getByText("Customer Age Validation Duplicate").waitFor();
    check("Base Choice duplicate creates another independent record without closing the dialog", await page.locator("#quest-saved-designs-dialog").isVisible() && await page.locator("#qsd-list .qsd-item").count() === 4);
    const duplicate = page.locator("#qsd-list .qsd-item").filter({ hasText: "Customer Age Validation Duplicate" });
    page.once("dialog", dialog => dialog.accept());
    await duplicate.getByRole("button", { name: "Delete" }).click();
    await page.locator("#qsd-list").getByText("Customer Age Validation Duplicate").waitFor({ state: "detached" });
    check("Base Choice delete removes only the selected design", await page.locator("#qsd-list .qsd-item").count() === 3);
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent === "Loaded · Persistence Project A");
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.waitForFunction(() => document.querySelectorAll("#qsd-list .qsd-item").length === 3, null, { timeout: 10000 });
    const persistedDesignNames = await page.locator("#qsd-list .qsd-item strong").allTextContents();
    console.log("Base Choice named designs after reload: " + JSON.stringify(persistedDesignNames));
    check("Base Choice named designs survive reload", persistedDesignNames.length === 3 && ["Customer Age Validation", "Transfer Limits", "Customer Age Validation Revised"].every(name => persistedDesignNames.includes(name)));
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();

    await page.reload();
    await page.waitForFunction(() => {
      const e = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status");
      return e && e.textContent === "Loaded · Persistence Project A";
    }, null, { timeout: 10000 });
    check("Project A data survives a browser reload", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor")));

    await createProject("Persistence Project B", "PERSIST-B");
    await openBaseChoiceAndWaitForSave();
    check("Project B does not load Project A data", !(await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor"))));

    await activateProject("Persistence Project A");
    await openBaseChoiceAndWaitForSave();
    check("Switching back to Project A restores its own data", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor")));

    await activateProject("Persistence Project B");
    await openBaseChoiceAndWaitForSave();
    check("Switching to Project B keeps Project A data isolated", !(await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor"))));

    await page.goto(r2q);
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project B");
    await page.locator("#requirementsInput").fill("As a customer, I want to view my account balance so that I can monitor my funds.");
    await page.locator("#analyzeButton").click();
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Mobile Banking Balance");
    await page.locator("#qsd-save-new").click();
    await page.getByText("Design saved: Mobile Banking Balance").waitFor();
    check("R2Q creates a named design", await page.locator("#qsd-list .qsd-item").count() === 1);
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    check("R2Q design can be explicitly saved to Project B", (await page.locator("#requirementsInput").inputValue()).includes("view my account balance"));

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project B");
    check("R2Q input and analysis restore after reload", (await page.locator("#requirementsInput").inputValue()).includes("view my account balance") && await page.locator("#results").isVisible());
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    const r2qSaved = page.locator("#qsd-list .qsd-item").filter({ hasText: "Mobile Banking Balance" });
    await r2qSaved.getByRole("button", { name: "Open" }).click();
    check("R2Q exact named design can be reopened after reload", (await page.locator("#requirementsInput").inputValue()).includes("view my account balance"));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(baseChoice);
    await page.locator("#quest-suite-global-header").waitFor();
    check("Base Choice shared header is available at 390px", await page.locator("#quest-suite-global-header").isVisible());
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    check("Saved Designs dialog fits mobile viewport", (await page.locator("#quest-saved-designs-dialog").evaluate(el => el.getBoundingClientRect().width)) <= 390);
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    await page.setViewportSize({ width: 768, height: 1024 });
    check("Tablet viewport remains usable", await page.locator("#quest-suite-global-header").isVisible());
    await page.setViewportSize({ width: 1440, height: 900 });

    await activateProject("Persistence Project A");
    await page.goto(r2q);
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    check("R2Q data remains isolated between projects", await page.locator("#requirementsInput").inputValue() === "");

    // Project Portfolio browser coverage: search, export, import-as-new and confirmed deletion.
    await page.goto(portfolio);
    await page.waitForFunction(() => document.querySelectorAll(".project").length >= 2);
    const sourceProjectId = await page.evaluate(() => window.QUESTTestAnalysisProjectRepository.getActiveProjectId());
    const sourceCard = page.locator(".project").filter({ hasText: "Persistence Project A" });
    const [backupDownload] = await Promise.all([
      page.waitForEvent("download"),
      sourceCard.getByRole("button", { name: "Export" }).click()
    ]);
    const backupPath = await backupDownload.path();
    const backupPayload = JSON.parse(fs.readFileSync(backupPath, "utf8"));
    check("Project Portfolio exports a valid .quest backup", backupDownload.suggestedFilename().endsWith(".quest") && backupPayload.format === "QUEST-TEST-ANALYSIS-PROJECT" && backupPayload.project?.name === "Persistence Project A");

    await page.locator("#fileInput").setInputFiles({
      name: "Persistence-Project-A.quest",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backupPayload))
    });
    await page.waitForFunction(() => document.querySelector("#notice")?.textContent.trim() === "Project imported and set as active.", null, { timeout: 10000 });
    const importedProjectId = await page.evaluate(() => window.QUESTTestAnalysisProjectRepository.getActiveProjectId());
    check("Project Portfolio imports backup as a new active project ID", !!importedProjectId && importedProjectId !== sourceProjectId && await page.locator("#activeName").innerText() === "Persistence Project A");

    await page.locator("#search").fill("PERSIST-A");
    check("Project Portfolio search finds both source and imported projects", await page.locator(".project").count() === 2);
    await page.locator("#search").fill("no-such-project");
    check("Project Portfolio shows an empty state for unmatched search", await page.locator(".empty").innerText().then(x => x.includes("No matching projects")));
    await page.locator("#search").fill("PERSIST-A");

    const importedCard = page.locator(".project.active").filter({ hasText: "Persistence Project A" });
    page.once("dialog", dialog => dialog.accept());
    await importedCard.getByRole("button", { name: "Delete" }).click();
    await page.waitForFunction(() => document.querySelector("#notice")?.textContent.trim() === "Project deleted.", null, { timeout: 10000 });
    check("Project Portfolio deletes only the imported project and retains the source", await page.locator(".project").count() === 1 && await page.locator(".project").first().innerText().then(x => x.includes("Persistence Project A")));
    check("Deleting the active imported project clears active-project selection", await page.locator("#activeName").innerText() === "None");
    await activateProject("Persistence Project A");

    // Cross-tool shared-header smoke audit at common mobile and tablet widths.
    const responsivePages = [
      "analysis-suite.html", "project-portfolio.html", "requirements-intelligence.html",
      "tools/base-choice.html", "tools/black-box-techniques-lab.html", "tools/checklist-workbench.html",
      "tools/crud-testing.html", "tools/decision-table.html", "tools/exploratory-testing-workbench.html",
      "tools/metamorphic-testing.html", "tools/pairwise-all-pairs.html", "tools/random-test-data.html",
      "tools/rbt-register.html", "tools/state-transition.html"
    ];
    for (const width of [390, 768]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
      for (const path of responsivePages) {
        await page.goto("http://127.0.0.1:4173/" + path);
        const sharedHeader = page.locator("#quest-suite-global-header");
        await sharedHeader.waitFor({ timeout: 10000 });
        const headerMetrics = await sharedHeader.evaluate(el => ({ position: getComputedStyle(el).position, width: el.clientWidth, scrollWidth: el.scrollWidth }));
        const pageMetrics = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
        check(path + " shared header remains sticky at " + width + "px", headerMetrics.position === "sticky");
        check(path + " shared header has no horizontal overflow at " + width + "px", headerMetrics.scrollWidth <= headerMetrics.width + 1);
        check(path + " has no horizontal page overflow at " + width + "px", pageMetrics.scrollWidth <= pageMetrics.width + 1 && pageMetrics.width <= pageMetrics.innerWidth + 1);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });

  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }

  if (failures.length) {
    console.error("Base Choice project persistence browser validation failed: " + failures.join("; "));
    process.exit(1);
  }
  console.log("All Base Choice project persistence browser checks passed.");
})();
