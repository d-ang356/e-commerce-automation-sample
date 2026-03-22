import * as dotenv from "dotenv";
import allureReporter from "@wdio/allure-reporter";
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
      await browser.takeScreenshot();
    }
  },
};