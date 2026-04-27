export type MilestoneId = 'mvp' | 'beta' | 'ga';

export type MilestoneGateInput = {
  milestone: MilestoneId;
  openP0: number;
  openP1: number;
  minimumCiPassed: boolean;
  benchmarkReportPublished: boolean;
  releaseGateReady: boolean;
  scopeFreezeExceptionApproved: boolean;
};

export const MILESTONE_GATE_POLICY = {
  milestones: [
    {
      id: 'mvp',
      label: 'MVP',
      exitCriteria: {
        openP0: 0,
        maxOpenP1: 5,
        requiresReleaseReady: false,
      },
      scopeFreeze: 'P0 fixes and explicitly approved MVP usability fixes only.',
    },
    {
      id: 'beta',
      label: 'Beta',
      exitCriteria: {
        openP0: 0,
        maxOpenP1: 2,
        requiresReleaseReady: true,
      },
      scopeFreeze: 'Regression fixes, benchmark regressions and approved beta blockers only.',
    },
    {
      id: 'ga',
      label: 'GA',
      exitCriteria: {
        openP0: 0,
        maxOpenP1: 0,
        requiresReleaseReady: true,
      },
      scopeFreeze: 'Release blockers only; no feature scope expansion.',
    },
  ],
  requiredCommands: ['npm run ci:minimum', 'npm run benchmark:nightly', 'npm run benchmark:publish', 'npm run release:gate'],
} as const;

export const evaluateMilestoneGate = (input: MilestoneGateInput) => {
  const milestone = MILESTONE_GATE_POLICY.milestones.find((entry) => entry.id === input.milestone);
  if (!milestone) {
    throw new Error(`Unknown milestone: ${input.milestone}`);
  }

  const blockers: string[] = [];
  if (input.openP0 > milestone.exitCriteria.openP0) {
    blockers.push(`Open P0 count exceeds gate: ${input.openP0}`);
  }
  if (input.openP1 > milestone.exitCriteria.maxOpenP1) {
    blockers.push(`Open P1 count exceeds gate: ${input.openP1}`);
  }
  if (!input.minimumCiPassed) {
    blockers.push('Minimum CI has not passed.');
  }
  if (!input.benchmarkReportPublished) {
    blockers.push('Nightly benchmark publication artifact is missing.');
  }
  if (milestone.exitCriteria.requiresReleaseReady && !input.releaseGateReady) {
    blockers.push('Signed release gate is not ready.');
  }
  if ((input.openP0 > 0 || input.openP1 > milestone.exitCriteria.maxOpenP1) && !input.scopeFreezeExceptionApproved) {
    blockers.push('Scope-freeze exception is required for remaining open blocker work.');
  }

  return {
    milestone: milestone.id,
    passed: blockers.length === 0,
    blockers,
    scopeFreeze: milestone.scopeFreeze,
    requiredCommands: [...MILESTONE_GATE_POLICY.requiredCommands],
  };
};

export type MilestoneGateFixture = {
  id: string;
  input: MilestoneGateInput;
};

export const materializeMilestoneGateFixture = (fixture: MilestoneGateFixture) => ({
  id: fixture.id,
  ...evaluateMilestoneGate(fixture.input),
});
