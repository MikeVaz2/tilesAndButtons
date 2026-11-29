import {playwrightLauncher} from '@web/test-runner-playwright';

// Configuration-pattern tests (#35). BROWSERS=chromium,firefox,webkit (default: all).
const names = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',');

export default {
  rootDir: '..',
  files: ['test/config_cheap_test.js', 'test/config_test.js'],
  nodeResolve: true,
  preserveSymlinks: true,
  browsers: names.map((product) => playwrightLauncher({product})),
  testFramework: {config: {timeout: 5000}},
};
