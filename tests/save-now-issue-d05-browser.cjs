const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, ok, detail = "") => {
    console.log((ok ? "PASS: " : "FAIL: ") + name + (detail ? " — " + detail : ""));
    if (!ok) failures.push(name);
  };
  const portfolio = "http://127.0.0.1:4173/project-portfolio.html";
  const baseChoice = "http://127.0.0.1:4173/tools/base-choice.html";

  try {
    await page.goto(portfolio);
    await page.locator("#newProjectBtn").click();
    await page.locator("#projectName").fill("D05 Save Now Regression");
    await page.locator("#projectCode").fill("D05-SAVE-NOW");
    await page.getByRole("button", { name: "Create Project" }).click();
    await page.locator(".notice.ok").waitFor();

    await page.goto(baseChoice);
    await page.locator("#quest-suite-global-header").waitFor();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).waitFor();
    await page.waitForFunction(() => {
      const s = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status");
      return s && (s.textContent === "Saved" || s.textContent.includes("D05 Save Now Regression"));
    }, null, { timeout: 15000 });

    const initialId = await page.evaluate(() => window.QUESTToolPersistence.currentDesignId());
    check("A new unnamed workspace starts without an active named-design ID", initialId === null);

    await page.locator("#newFactorNameInput").fill("D05 Initial Factor");
    await page.locator("#btnAddFactor").click();
    await page.waitForFunction(() => document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent === "Saved", null, { timeout: 15000 });

    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.locator("#quest-saved-designs-dialog").waitFor({ state: "visible" });
    const unnamedFlow = await page.evaluate(() => ({
      status: [...document.querySelectorAll("#quest-suite-global-header .qsg-project")].map(e => e.textContent).find(t => t === "Name this design in Saved Designs") || "",
      focused: document.activeElement?.id
    }));
    check("Save Now opens the naming dialog for unnamed work", await page.locator("#quest-saved-designs-dialog").isVisible());
    check("Save Now directs focus to the design-name field", unnamedFlow.focused === "qsd-name", "focused=" + unnamedFlow.focused);
    check("Save Now explains that the design needs a name", unnamedFlow.status === "Name this design in Saved Designs", "status=" + unnamedFlow.status);

    await page.locator("#qsd-name").fill("D05 Named Design");
    await page.locator("#qsd-save-new").click();
    await page.waitForFunction(() => document.querySelector("#qsd-message")?.textContent.trim() === "Design saved: D05 Named Design", null, { timeout: 15000 });
    const created = await page.evaluate(async () => {
      const id = window.QUESTToolPersistence.currentDesignId();
      const designs = await window.QUESTToolPersistence.listDesigns();
      return { id, count: designs.length, names: designs.map(d => d.name) };
    });
    check("Save Design creates exactly one named design", created.count === 1 && created.names[0] === "D05 Named Design");
    check("Newly saved design becomes the active design", !!created.id);
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();

    const firstFactor = page.locator("input[data-factor-name]").first();
    await firstFactor.fill("D05 Updated Factor");
    await page.waitForFunction(() => document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent === "Saved", null, { timeout: 15000 });
    const inMemory = await page.evaluate(() => window.QUESTToolPersistence.snapshot().factors.map(f => f.name));
    check("Editing a factor updates the active workspace state", inMemory.includes("D05 Updated Factor"), JSON.stringify(inMemory));

    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => ["Saved", "Save failed", "Save conflict — reload project"].includes(e.textContent)), null, { timeout: 15000 });
    const explicitSaveStatus = await page.evaluate(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].map(e => e.textContent).find(t => ["Saved", "Save failed", "Save conflict — reload project"].includes(t)) || "");
    check("Explicit Save Now succeeds after a named-design autosave", explicitSaveStatus === "Saved", explicitSaveStatus);
    const afterUpdate = await page.evaluate(async () => {
      const id = window.QUESTToolPersistence.currentDesignId();
      const designs = await window.QUESTToolPersistence.listDesigns();
      const current = await window.QUESTTestAnalysisProjectRepository.getDesign(await window.QUESTTestAnalysisProjectRepository.getActiveProjectId(), id);
      return { id, count: designs.length, names: designs.map(d => d.name), data: current?.data };
    });
    const serialized = JSON.stringify(afterUpdate.data || {});
    check("Save Now updates the active named design without creating a duplicate", afterUpdate.id === created.id && afterUpdate.count === 1);
    check("Save Now persists the latest edited factor into the named design", serialized.includes("D05 Updated Factor"), serialized.slice(0, 700));

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#testpro-sticky-toolbar .tp-project-save-status")?.textContent === "Loaded · D05 Save Now Regression", null, { timeout: 15000 });
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-list").getByText("D05 Named Design").waitFor();
    await page.locator("#qsd-list .qsd-item").getByRole("button", { name: "Open" }).click();
    const reload = await page.evaluate(async () => {
      const id = window.QUESTToolPersistence.currentDesignId();
      const designs = await window.QUESTToolPersistence.listDesigns();
      const current = await window.QUESTTestAnalysisProjectRepository.getDesign(await window.QUESTTestAnalysisProjectRepository.getActiveProjectId(), id);
      return { id, count: designs.length, name: current?.name, data: current?.data };
    });
    check("Named design identity and contents survive reload and reopening", reload.id === created.id && reload.count === 1 && reload.name === "D05 Named Design" && JSON.stringify(reload.data || {}).includes("D05 Updated Factor"));
    await page.evaluate(() => {
      window.QUESTToolPersistence.saveNow = async () => { throw new Error("D05 forced storage failure"); };
    });
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Save failed"), null, { timeout: 10000 });
    check("Save Now reports failure instead of false success when the save rejects", await page.locator("#quest-suite-global-header .qsg-project").filter({ hasText: "Save failed" }).count() === 1);
    check("Save Now button is re-enabled after a failed save", await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).isEnabled());
  } catch (error) {
    console.error(error);
    failures.push("Unhandled browser-test error: " + error.message);
  } finally {
    await browser.close();
  }

  console.log("D05 browser checks: " + (failures.length ? "FAIL" : "PASS") + " (" + failures.length + " failures)");
  if (failures.length) process.exit(1);
})();
