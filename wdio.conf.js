import * as dotenv from "dotenv";
import allureReporter from "@wdio/allure-reporter";
import { stateManagerFactory } from './src/utils/factories/stateFactory.js';
import { ProductsState } from './src/utils/state_management/productsState.js';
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
    [
      "allure",
      {
        outputDir: "allure-results",
        disableWebdriverStepsReporting: true,
        disableMochaHooks: true
      },
    ],
  ],

  // Options to be passed to Mocha.
  // See the full list at http://mochajs.org/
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
