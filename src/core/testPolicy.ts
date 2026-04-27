export type FlakyTestAction = 'fix-immediately' | 'quarantine-with-owner' | 'remove-quarantine';

export interface FlakyTestSignal {
  failuresInLastTenRuns: number;
  quarantined: boolean;
  daysInQuarantine: number;
  hasOwner: boolean;
}

export const FLAKY_TEST_POLICY = {
  quarantineThresholdFailures: 2,
  maxQuarantineDays: 7,
  requiredOwner: true,
  blocksReleaseWhenExpired: true,
} as const;

export const resolveFlakyTestAction = (signal: FlakyTestSignal): FlakyTestAction => {
  if (signal.quarantined) {
    if (signal.failuresInLastTenRuns === 0) {
      return 'remove-quarantine';
    }

    return 'quarantine-with-owner';
  }

  if (signal.failuresInLastTenRuns >= FLAKY_TEST_POLICY.quarantineThresholdFailures || !signal.hasOwner) {
    return 'quarantine-with-owner';
  }

  return 'fix-immediately';
};

export const assertFlakyQuarantineIsReleaseSafe = (signal: FlakyTestSignal) => {
  if (
    FLAKY_TEST_POLICY.blocksReleaseWhenExpired &&
    signal.quarantined &&
    signal.daysInQuarantine > FLAKY_TEST_POLICY.maxQuarantineDays
  ) {
    throw new Error(`Flaky test quarantine exceeded ${FLAKY_TEST_POLICY.maxQuarantineDays} days`);
  }

  if (FLAKY_TEST_POLICY.requiredOwner && signal.quarantined && !signal.hasOwner) {
    throw new Error('Flaky test quarantine requires an owner');
  }
};
