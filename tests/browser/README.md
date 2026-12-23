# QUEST browser regression tests

This suite runs against the exact checked-out revision using a local static HTTP server. It does not depend on DNS or public GitHub Pages availability.

## Run locally

```bash
npm install
npx playwright install chromium
npm run test:browser
```

The suite covers all current tool pages, including R2Q and Exploratory Testing / Test Charter, in desktop and mobile Chromium projects. It verifies toolbar presence, sticky positioning after scrolling, standalone shell-header positioning for R2Q and Test Charter, and the home/suite landing pages.

## CI evidence

The GitHub Actions workflow `.github/workflows/browser-regression.yml` runs on pull requests to `main`, pushes to `main` and development branches, and manual dispatch. It uploads the HTML report, JUnit output, screenshots, traces and videos when available.

## Scope and limitations

This is build-level browser validation. It proves behaviour for the tested commit in a controlled local server environment. It does not by itself prove that GitHub Pages has finished deploying or that a CDN/browser cache is serving that exact revision. Production smoke checks remain a separate post-deployment activity.

The current suite intentionally measures existing behaviour; it does not change toolbar styling, version labels, or application code.
