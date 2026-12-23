const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " — " + detail : ""}`);
    if (!ok) failures.push(name);
  };
  const base = "http://127.0.0.1:4173";
  const storyA = "As a banking customer, I want to view my current account balance so that I can monitor my funds.";
  const storyB = "As an online shopper, I want to track my order delivery so that I know when my purchase will arrive.";

  async function openSavedDesign(name) {
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    const row = page.locator("#qsd-list .qsd-item").filter({ hasText: name });
    await row.waitFor();
    await row.getByRole("button", { name: "Open" }).click();
    await page.locator("#quest-saved-designs-dialog").waitFor({ state: "hidden" });
  }

  async function waitForReport(sourceText) {
    await page.waitForFunction((needle) => {
      const results = document.querySelector("#results");
      const report = document.querySelector("#storyResults");
      return results && getComputedStyle(results).display !== "none" && report && report.textContent.includes(needle);
    }, sourceText, { timeout: 10000 });
  }

  try {
    await page.goto(base + "/requirements-intelligence.html");
    await page.locator("#quest-suite-global-header").waitFor();
    await page.waitForFunction(() => !!window.QUESTTestAnalysisProjectRepository);
    await page.evaluate(async () => {
      const repo = window.QUESTTestAnalysisProjectRepository;
      const project = await repo.createProject({ name: "R2Q Analyze Restore Regression", code: "R2Q-RESTORE" });
      await repo.setActiveProjectId(project.id);
    });
    await page.reload();
    await page.waitForFunction(() => [...document.querySelectorAll("#quest-suite-global-header .qsg-project")].some(el => el.textContent.trim() === "Project: R2Q Analyze Restore Regression"));
    await page.locator("#requirementsInput").fill(storyA);
    await page.locator("#analyzeButton").click();
    await waitForReport("view my current account balance");
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Design A - Banking Balance");
    await page.locator("#qsd-save-new").click();
    await page.getByText("Design saved: Design A - Banking Balance").waitFor({ timeout: 10000 });
    check("Design A is saved with its analyzed report", await page.locator("#results").isVisible() && (await page.locator("#requirementsInput").inputValue()) === storyA);

    // Save As creates a second independent design while preserving Design A.
    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    // Replace the editor contents without waiting for autosave; Save As must
    // create an independent second design and cancel the pending debounce.
    await page.locator("#requirementsInput").fill(storyB);
    await page.locator("#analyzeButton").click();
    await waitForReport("track my order delivery");
    await page.locator("#quest-suite-global-header button", { hasText: "Saved Designs" }).click();
    await page.locator("#qsd-name").fill("Design B - Order Tracking");
    await page.locator("#qsd-save-as").click();
    await page.getByText("New independent design created: Design B - Order Tracking").waitFor({ timeout: 10000 });
    check("Design B is saved independently", (await page.locator("#requirementsInput").inputValue()) === storyB && await page.locator("#qsd-list .qsd-item").count() === 2);

    await page.locator("#quest-saved-designs-dialog").getByRole("button", { name: "Close" }).click();
    await openSavedDesign("Design A - Banking Balance");
    check("Opening Design A restores its own input", (await page.locator("#requirementsInput").inputValue()) === storyA);
    await page.locator("#analyzeButton").click();
    await waitForReport("view my current account balance");
    check("Analyze works after loading Design A", await page.locator("#results").isVisible() && (await page.locator("#storyResults").innerText()).includes("view my current account balance"));

    await openSavedDesign("Design B - Order Tracking");
    check("Opening Design B restores its own input", (await page.locator("#requirementsInput").inputValue()) === storyB);
    await page.locator("#analyzeButton").click();
    await waitForReport("track my order delivery");
    check("Analyze works after switching from Design A to Design B", await page.locator("#results").isVisible() && (await page.locator("#storyResults").innerText()).includes("track my order delivery"));

    // Verify analysis of B has not overwritten A, then switch back and analyze again.
    await openSavedDesign("Design A - Banking Balance");
    check("Switching back still restores Design A, not B", (await page.locator("#requirementsInput").inputValue()) === storyA);
    await page.locator("#analyzeButton").click();
    await waitForReport("view my current account balance");
    check("Analyze remains functional after repeated A/B switching", await page.locator("#results").isVisible() && (await page.locator("#storyResults").innerText()).includes("view my current account balance"));

    const stored = await page.evaluate(async () => {
      const repo = window.QUESTTestAnalysisProjectRepository;
      const projectId = await repo.getActiveProjectId();
      return repo.listDesigns(projectId, "r2q");
    });
    const designA = stored.find(x => x.name === "Design A - Banking Balance");
    const designB = stored.find(x => x.name === "Design B - Order Tracking");
    check("Both named designs remain stored separately", !!designA && !!designB && designA.data.input === storyA && designB.data.input === storyB, JSON.stringify(stored.map(x => ({ name: x.name, input: x.data.input }))));
  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error("R2Q named-design Analyze browser validation failed: " + failures.join("; "));
    process.exit(1);
  }
  console.log("All R2Q named-design Analyze browser checks passed.");
})();
