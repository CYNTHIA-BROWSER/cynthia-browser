# Cynthia Browser E2E (Playwright scaffold)

The fast, zero-dependency test suite lives in `test/core.test.mjs` and runs with `npm test`.
For browser automation install Playwright locally:

```bash
npm install --no-save @playwright/test
npx playwright install chromium
npx playwright test
```

`playwright.config.mjs` starts `src/server.js` on port 3211 automatically. Recommended smoke
specs: home shell renders (`#b-url`, `#b-overview`), external `cynthia-v6.js` loads and starts RUM,
downloads shelf opens from the augmented menu, start-page customiser persists to `px_start_v1`,
and search pagination updates without a full reload.
