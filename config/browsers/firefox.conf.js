import { config } from '../../wdio.conf.js';

config.capabilities = [{
  browserName: 'firefox',
  'moz:firefoxOptions': {
    args: process.env.HEADLESS === 'true' ? ['-headless', '--width=1920', '--height=1080'] : [],
    prefs: {
      'dom.webnotifications.enabled': false,
      'dom.push.enabled': false,
      'media.navigator.permission.disabled': true,
      'browser.safebrowsing.downloads.enabled': false
    }
  },
  acceptInsecureCerts: true
}];
config.maxInstances = 2; 
config.connectionRetryTimeout = 150000; 
config.waitforTimeout = 15000; 
config.specs = [
        '../../tests/specs/**/*.js'
    ];
const _config = config;
export { _config as config };