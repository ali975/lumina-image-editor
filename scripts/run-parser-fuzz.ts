import { runParserFuzzSuite } from '../src/core/parserFuzz.ts';

const metrics = await runParserFuzzSuite(48);
console.log(JSON.stringify(metrics, null, 2));

const crashes = metrics.flatMap((entry) => entry.crashes);
if (crashes.length > 0) {
  throw new Error(`Parser fuzz found non-Error crash values: ${JSON.stringify(crashes)}`);
}
