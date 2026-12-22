const { chromium } = require("playwright");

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
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    check("Base Choice exposes an explicit Save Now action", await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).count() === 1);

    await page.locator("#newFactorNameInput").fill("A Only Factor");
    await page.locator("#btnAddFactor").click();
    await page.waitForFunction(() => {
      const e = document.querySelector("#testpro-sticky-toolbar .tp-project-save-status");
      return e && e.textContent === "Saved";
    }, null, { timeout: 10000 });
    check("Project A factor is added and autosaved", await page.locator('input[data-factor-name]').evaluateAll(xs => xs.some(x => x.value === "A Only Factor")));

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
    await page.locator("#quest-suite-global-header .qsg-project:not([hidden])").waitFor();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project B");
    await page.locator("#requirementsInput").fill("As a customer, I want to view my account balance so that I can monitor my funds.");
    await page.locator("#analyzeButton").click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    check("R2Q design can be explicitly saved to Project B", await page.locator("#requirementsInput").inputValue().includes("view my account balance"));

    await page.reload();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project B");
    check("R2Q input and analysis restore after reload", await page.locator("#requirementsInput").inputValue().includes("view my account balance") && await page.locator("#results").isVisible());

    await activateProject("Persistence Project A");
    await page.goto(r2q);
    await page.locator("#quest-suite-global-header .qsg-project:not([hidden])").waitFor();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    check("R2Q data remains isolated between projects", await page.locator("#requirementsInput").inputValue() === "");

    const pairwise = "http://127.0.0.1:4173/tools/pairwise-all-pairs.html";
    await page.goto(pairwise);
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    await page.locator("#newFactorInput").fill("Pairwise Project Factor");
    await page.locator("#btnAddFactor").click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    check("Pairwise factors save and restore inside the active project", await page.locator("#factorsGrid input[data-f-name]").evaluateAll(xs => xs.some(x => x.value === "Pairwise Project Factor")));

    const stateTransition = "http://127.0.0.1:4173/tools/state-transition.html";
    await page.goto(stateTransition);
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    await page.locator("#stateName").fill("Persisted State");
    await page.locator("#addState").click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    check("State Transition model saves and restores states and transitions", await page.locator("#statesList").innerText().then(t => t.includes("Persisted State")));

    const metamorphic = "http://127.0.0.1:4173/tools/metamorphic-testing.html";
    await page.goto(metamorphic);
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    await page.locator("#loadAverage").click();
    await page.locator("#quest-suite-global-header button", { hasText: "Save Now" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project:not([hidden])")].some(e => e.textContent === "Saved"));
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#quest-suite-global-header .qsg-project:not([hidden])")?.textContent === "Project: Persistence Project A");
    check("Metamorphic work item, relations and source inputs restore from the project", await page.locator("#projectName").inputValue() === "Average calculator" && await page.locator("#relationList").innerText().then(t => t.includes("Permutation invariance")));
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
