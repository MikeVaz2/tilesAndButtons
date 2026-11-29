import {playwrightLauncher} from '@web/test-runner-playwright';

// Render tests for the native components (#108). BROWSERS=chromium,firefox,webkit (default: all).
const names = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',');

export default {
  rootDir: '..',
  files: 'test/render_test.js',
  nodeResolve: true,
  preserveSymlinks: true,
  browsers: names.map((product) => playwrightLauncher({product})),
  testFramework: {config: {timeout: 5000}},
};
