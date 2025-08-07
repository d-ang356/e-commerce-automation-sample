import { config } from '../../wdio.conf.js';

config.capabilities = [{
  browserName: 'chrome',
  acceptInsecureCerts: true,
  'goog:chromeOptions': {
    args: [
      '--disable-web-security',
      '--disable-dev-shm-usage',
      '--no-sandbox',
      '--window-size=1920,1080',
      ...(process.env.HEADLESS === 'true' ? ['--headless'] : [])
    ]
  }
}];
config.maxInstances = 2; 
config.connectionRetryTimeout = 90000;
config.specs = [
        '../../tests/specs/**/*.js'
    ];

const _config = config;
export { _config as config };