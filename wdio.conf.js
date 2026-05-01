import * as dotenv from "dotenv";
import allureReporter from "@wdio/allure-reporter";
import fs from "fs";
import path from "path";
import { stateManagerFactory } from './src/utils/factories/stateFactory.js';
import { ProductsState } from './src/utils/state_management/productsState.js';
import ConsoleReporter from './src/utils/reporters/ConsoleReporter.js';

dotenv.config();

export const config = {
  runner: "local",
  specs: ["./tests/specs/**/*.js"],
  baseUrl: process.env.BASEURL,
  logLevel: "error",
  bail: 0,
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  framework: "mocha",

  reporters: [
    // ── Human-readable per-spec console output + NDJSON log ─────────────────
    [ConsoleReporter, {}],

    // ── Allure (CI artefacts / HTML report) ─────────────────────────────────
    [
      "allure",
      {
        outputDir: "allure-results",
        disableWebdriverStepsReporting: true,
        disableMochaHooks: true,
      },
    ],
  ],

  mochaOpts: {
    ui: "bdd",
    timeout: 60000,
  },

  before: function () {
    global.allure = allureReporter;
    global.productsState = stateManagerFactory.getInstance('products', ProductsState);
    stateManagerFactory.initializeAll();
  },

  afterTest: async function (
    test,
    context,
    { error, result, duration, passed, retries }
  ) {
    stateManagerFactory.resetAll();
    if (!passed) {
      let screenshotBase64;
      let domSnapshot;

      // Capture screenshot independently — even if DOM capture fails, we keep the screenshot.
      try {
        screenshotBase64 = await browser.takeScreenshot();
      } catch (screenshotErr) {
        console.error(`[afterTest] Screenshot capture failed: ${screenshotErr.message}`);
      }

      // Capture stripped DOM snapshot independently.
      // This can fail on timeout errors if the browser state is unstable.
      try {
        domSnapshot = await browser.execute(() => {
          const clone = document.documentElement.cloneNode(true);
          clone.querySelectorAll('script, style, link[rel="stylesheet"]').forEach(el => el.remove());
          return clone.outerHTML;
        });
      } catch (domErr) {
        console.error(`[afterTest] DOM snapshot capture failed: ${domErr.message}`);
      }

      const specFile = test.file || (test.parent && test.parent.file);
      if (specFile) {
        const relSpec = path.relative(process.cwd(), specFile);
        const artifactKey = relSpec.replace(/[\\/]/g, '__');

        // The run directory is set by ConsoleReporter (same worker process) via env var
        // so artifacts always land in the same folder as the NDJSON for this spec.
        const runDir = process.env.WDIO_ARTIFACT_DIR;
        const artifactDir = runDir ? path.join(runDir, 'artifacts') : null;

        if (artifactDir) {
          fs.mkdirSync(artifactDir, { recursive: true });
          if (screenshotBase64) {
            fs.writeFileSync(
              path.join(artifactDir, `${artifactKey}_screenshot.txt`),
              screenshotBase64,
              'utf8'
            );
          }
          if (domSnapshot) {
            fs.writeFileSync(
              path.join(artifactDir, `${artifactKey}_dom.html`),
              domSnapshot,
              'utf8'
            );
          }
        } else {
          console.error('[afterTest] WDIO_ARTIFACT_DIR not set — cannot write failure artifacts');
        }
      }
    }
  },
};