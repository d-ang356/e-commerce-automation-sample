import { config } from "../../wdio.conf.js";

config.capabilities = [
  {
    browserName: "chrome",
    acceptInsecureCerts: true,
    "goog:chromeOptions": {
      args: [
        "--disable-web-security",
        "--disable-dev-shm-usage",
        "--no-sandbox",
        "--window-size=1920,1080",
        ...["--headless"],
      ],
    },
  },
  {
    browserName: "firefox",
    "moz:firefoxOptions": {
      args: ["-headless",
        "--width=1920",
        "--height=1080"
      ],
      prefs: {
        "dom.webnotifications.enabled": false,
        "dom.push.enabled": false,
        "media.navigator.permission.disabled": true,
        "browser.safebrowsing.downloads.enabled": false,
      },
    },
    acceptInsecureCerts: true,
  },
];
config.maxInstances = 10;
config.connectionRetryTimeout = 150000;
config.maxInstancesPerCapability = 1;
config.specs = ["../../tests/specs/**/*.js"];

const _config = config;
export { _config as config };
