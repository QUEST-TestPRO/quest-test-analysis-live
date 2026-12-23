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

  try {
    await page.goto("http://127.0.0.1:4173/tools/metamorphic-testing.html", { waitUntil: "networkidle" });
    await page.locator("#sourceInput").fill("[20,40,60]");
    await page.locator("#sourceActual").fill("[40,80,120]");
    await page.locator("#mrName").fill("Bank transfer scale relation example");
    await page.locator("#transformType").selectOption("scale");
    await page.locator("#transformParam").fill("2");
    await page.locator("#relationType").selectOption("scaled");
    await page.locator("#tolerance").fill("0");
    await page.locator("#addRelation").click();
    check("Metamorphic scale relation is added", (await page.locator("#relationList").innerText()).toLowerCase().includes("source output × parameter"));

    await page.locator("#followCount").fill("1");
    await page.locator("#generateFollowups").click();
    const generated = await page.locator("#followupList").innerText();
    check("Scale transformation generates the expected follow-up input", generated.includes("[40,80,120]"), generated);
    check("Execution table carries the observed source output", await page.locator("#execSource").inputValue() === "[40,80,120]");

    await page.locator('[data-output="F-001"]').fill("[80,160,240]");
    await page.locator("#evaluateAll").click();
    let results = await page.locator("#results").innerText();
    const summary = await page.locator("#evaluationSummary").innerText();
    check("Expected array outputs pass the scaling relation", /Pass/.test(results) && (summary.includes("1") && summary.includes("Pass")), results + " | " + summary);
    check("Passing diagnostics confirm all three array elements", results.includes("All 3 array elements satisfy the relationship."));

    await page.locator('[data-output="F-001"]').fill("[80,161,240]");
    await page.locator("#evaluateAll").click();
    results = await page.locator("#results").innerText();
    check("Incorrect middle element fails with an indexed diagnostic", /Fail/.test(results) && results.includes("index 1: expected 160, observed 161"), results);

    check("Metamorphic example completes without uncaught page errors", pageErrors.length === 0, pageErrors.join("; "));
  } catch (error) {
    console.error("ERROR: " + error.stack);
    failures.push("Metamorphic browser scenario threw an exception");
  } finally {
    await browser.close();
  }

  if (failures.length) {
    console.error("FAILED CHECKS: " + failures.join(", "));
    process.exitCode = 1;
  } else {
    console.log("All Metamorphic browser scenario checks passed.");
  }
})();
