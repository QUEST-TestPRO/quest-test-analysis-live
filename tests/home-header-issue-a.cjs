const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const failures = [];
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? " — " + detail : ""}`);
    if (!ok) failures.push(name);
  };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    for (const width of [1440, 1366, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
      await page.goto("http://127.0.0.1:4173/index.html");
      const header = page.locator("header.topbar");
      await header.waitFor();
      const metrics = await page.evaluate(() => {
        const header = document.querySelector("header.topbar");
        const brand = header.querySelector(".brand");
        const right = header.querySelector(".home-right");
        const note = header.querySelector(".topnote");
        const nav = header.querySelector(".home-nav");
        const version = nav.querySelector(".quest-version");
        const projects = [...nav.querySelectorAll("a")];
        const rect = element => {
          const r = element.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
        };
        return {
          viewport: innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          headerWidth: header.getBoundingClientRect().width,
          brand: rect(brand), right: rect(right), note: rect(note),
          version: rect(version), projects: projects.map(a => ({ text: a.textContent.trim(), href: a.getAttribute("href"), rect: rect(a) })),
          versionText: version.textContent.trim(),
          testAnalysisLinks: [...header.querySelectorAll("a")].filter(a => /test analysis/i.test(a.textContent)).length
        };
      });
      check(`Header has no horizontal overflow at ${width}px`, metrics.documentWidth <= width, JSON.stringify({documentWidth:metrics.documentWidth,viewport:width}));
      check(`Header has exactly one Projects action at ${width}px`, metrics.projects.length === 1 && metrics.projects[0].text === "Projects" && metrics.projects[0].href === "project-portfolio.html");
      check(`Test Analysis navigation is removed at ${width}px`, metrics.testAnalysisLinks === 0);
      check(`Version is in the right-side action stack at ${width}px`, metrics.versionText === "QUEST - TestPRO v7.3.57" && metrics.version.y < metrics.projects[0].rect.y);
      check(`Tagline remains in the right section at ${width}px`, metrics.note.x >= metrics.brand.x && metrics.note.right <= metrics.right.right);
      if (width >= 1200) {
        check("Production desktop header keeps brand and right section on one row", Math.abs((metrics.brand.y + metrics.brand.height / 2) - (metrics.right.y + metrics.right.height / 2)) <= 2 && metrics.brand.right < metrics.right.x && metrics.projects[0].rect.right <= metrics.headerWidth + 1, JSON.stringify({brand:metrics.brand,right:metrics.right,projects:metrics.projects}));
      }
    }
  } catch (error) {
    console.error(error);
    failures.push(error.message);
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error("Issue A Home header browser validation failed: " + failures.join("; "));
    process.exit(1);
  }
  console.log("All Issue A Home header browser checks passed.");
})();
