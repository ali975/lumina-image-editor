export const SUPPLY_CHAIN_POLICY = {
  dependencyScanning: {
    knownVulnerabilityThresholds: {
      critical: 'block-release',
      high: 'block-release',
      moderate: 'warn',
      low: 'warn',
    },
    reviewRule: 'new-runtime-dependencies-require-explicit-review',
  },
  updates: {
    signedPackages: 'required-before-auto-update-channel-exists',
    autoUpdateChannel: 'not-implemented-yet',
    rollbackPlan: 'manual-reinstall-until-signed-update-channel-exists',
  },
  emergencyPatch: {
    highOrCriticalWindowHours: 24,
    owner: 'maintainer-on-call',
  },
} as const;

export const ROLLBACK_RUNBOOK = [
  'Pause any proposed update rollout or release announcement.',
  'Rebuild or reinstall from the last clean signed-off artifact.',
  'Re-run dependency audit and smoke validation before re-publishing.',
] as const;

export type DependencyAuditSummary = {
  info: number;
  low: number;
  moderate: number;
  high: number;
  critical: number;
  total: number;
};

export const evaluateDependencyAudit = (summary: DependencyAuditSummary) => {
  const releaseBlocked = summary.critical > 0 || summary.high > 0;
  const reasons: string[] = [];
  if (summary.critical > 0) {
    reasons.push(`Critical vulnerabilities present: ${summary.critical}`);
  }
  if (summary.high > 0) {
    reasons.push(`High vulnerabilities present: ${summary.high}`);
  }
  if (!releaseBlocked && summary.moderate > 0) {
    reasons.push(`Moderate vulnerabilities require follow-up: ${summary.moderate}`);
  }
  if (summary.total === 0) {
    reasons.push('No known npm vulnerabilities in the audited dependency tree.');
  }

  return {
    releaseBlocked,
    reasons,
    summary,
    signedUpdateState: SUPPLY_CHAIN_POLICY.updates.signedPackages,
    rollbackPlan: SUPPLY_CHAIN_POLICY.updates.rollbackPlan,
  };
};

export type EcosystemAuditStatus = {
  ecosystem: 'npm' | 'cargo';
  scanner: 'npm-audit' | 'cargo-audit';
  available: boolean;
  summary: DependencyAuditSummary;
  note: string;
};

export const evaluateSupplyChainGate = (input: {
  npm: EcosystemAuditStatus;
  cargo: EcosystemAuditStatus;
  signedUpdateChannelConfigured: boolean;
}) => {
  const npmGate = evaluateDependencyAudit(input.npm.summary);
  const cargoGate = evaluateDependencyAudit(input.cargo.summary);
  const reasons = [...npmGate.reasons, ...cargoGate.reasons];

  if (!input.cargo.available) {
    reasons.push('Cargo advisory scanner is not installed; Rust dependency advisories are not verified automatically yet.');
  }

  if (!input.signedUpdateChannelConfigured) {
    reasons.push('Signed auto-update channel is not implemented; update delivery must stay manual.');
  }

  return {
    releaseBlocked: npmGate.releaseBlocked || cargoGate.releaseBlocked,
    updateChannelAllowed: input.signedUpdateChannelConfigured,
    reasons,
    rollbackRunbook: [...ROLLBACK_RUNBOOK],
  };
};

export type SupplyChainFixture = {
  id: string;
  summary: DependencyAuditSummary;
};

export const materializeSupplyChainFixture = (fixture: SupplyChainFixture) => ({
  id: fixture.id,
  ...evaluateDependencyAudit(fixture.summary),
});

export const describeSupplyChainPolicy =
  () => 'Supply chain: CI blocks high/critical dependency findings; signed update channel is not implemented yet.';
