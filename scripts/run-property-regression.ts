import { runFormatRoundtripPropertySuite, runPropertyRegressionSuite } from '../src/core/propertyRegression.ts';

const metrics = {
  imageProperties: runPropertyRegressionSuite(),
  formatRoundtripProperties: await runFormatRoundtripPropertySuite(),
};
console.log(JSON.stringify(metrics, null, 2));

const failures = [
  ...metrics.imageProperties.failures,
  ...metrics.formatRoundtripProperties.failures,
];
if (failures.length > 0) {
  throw new Error(`Property regression failures: ${JSON.stringify(failures)}`);
}
