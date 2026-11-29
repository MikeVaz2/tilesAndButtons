import {playwrightLauncher} from '@web/test-runner-playwright';

// BROWSERS=chromium,firefox,webkit (default: all three)
const names = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',');

export default {
  files: 'test/**/*.test.js',
  nodeResolve: true,
  browsers: names.map((product) => playwrightLauncher({product})),
  testFramework: {config: {timeout: 5000}},
};
