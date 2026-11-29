import {playwrightLauncher} from '@web/test-runner-playwright';

const names = (process.env.BROWSERS || 'chromium,firefox,webkit').split(',');

export default {
  rootDir: '.',
  files: ['test/swipe_test.js', 'test/withHandleEvent_test.js', 'test/withSwipeGesture_test.js'],
  nodeResolve: true,
  browsers: names.map((product) => playwrightLauncher({product})),
  testFramework: {config: {timeout: 5000}},
};
