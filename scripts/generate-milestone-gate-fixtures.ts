import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { materializeMilestoneGateFixture, type MilestoneGateFixture } from '../src/core/milestoneGatePolicy.ts';

const fixtures: MilestoneGateFixture[] = [
  {
    id: 'mvp-ready-with-p1-budget',
    input: {
      milestone: 'mvp',
      openP0: 0,
      openP1: 3,
      minimumCiPassed: true,
      benchmarkReportPublished: true,
      releaseGateReady: false,
      scopeFreezeExceptionApproved: false,
    },
  },
  {
    id: 'ga-blocked-by-release-and-p1',
    input: {
      milestone: 'ga',
      openP0: 0,
      openP1: 1,
      minimumCiPassed: true,
      benchmarkReportPublished: true,
      releaseGateReady: false,
      scopeFreezeExceptionApproved: false,
    },
  },
];

const output = fixtures.map((fixture) => ({
  ...fixture,
  expected: materializeMilestoneGateFixture(fixture),
}));

const outputDirectory = resolve('tests', 'fixtures');
await mkdir(outputDirectory, { recursive: true });
await writeFile(resolve(outputDirectory, 'milestone-gate-fixtures.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(output, null, 2));
