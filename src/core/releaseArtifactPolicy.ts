export const RELEASE_ARTIFACT_POLICY = {
  manifestVersion: 'lumina-release-manifest-v1',
  digestAlgorithm: 'sha256',
  signatureAlgorithm: 'ed25519',
  distributionMode: 'manual-only-until-signed-release-manifest-is-verified',
} as const;

export type ReleaseArtifactManifestEntry = {
  path: string;
  platform: 'windows' | 'macos' | 'linux';
  sizeBytes: number;
  sha256: string;
  signaturePath: string;
  signatureVerified: boolean;
};

export type ReleaseArtifactManifest = {
  version: string;
  channel: 'manual';
  generatedAt: string;
  artifacts: ReleaseArtifactManifestEntry[];
};

export const validateReleaseArtifactManifest = (manifest: ReleaseArtifactManifest | null) => {
  const failures: string[] = [];
  if (!manifest) {
    failures.push('Release manifest is missing.');
    return {
      valid: false,
      failures,
    };
  }

  if (!manifest.version.trim()) {
    failures.push('Release manifest version is required.');
  }
  if (manifest.channel !== 'manual') {
    failures.push('Release manifest channel must stay manual until a signed update channel exists.');
  }
  if (!Array.isArray(manifest.artifacts) || manifest.artifacts.length === 0) {
    failures.push('Release manifest must list at least one packaged artifact.');
  }

  for (const artifact of manifest.artifacts ?? []) {
    if (!artifact.path.trim()) {
      failures.push('Release artifact path is required.');
    }
    if (artifact.sizeBytes <= 0) {
      failures.push(`Release artifact ${artifact.path || '<unknown>'} must have a positive size.`);
    }
    if (!/^[a-f0-9]{64}$/i.test(artifact.sha256)) {
      failures.push(`Release artifact ${artifact.path || '<unknown>'} must include a sha256 digest.`);
    }
    if (!artifact.signaturePath.trim()) {
      failures.push(`Release artifact ${artifact.path || '<unknown>'} must include a detached signature path.`);
    }
    if (!artifact.signatureVerified) {
      failures.push(`Release artifact ${artifact.path || '<unknown>'} is not marked as signature-verified.`);
    }
  }

  return {
    valid: failures.length === 0,
    failures,
  };
};

export const evaluateReleaseArtifactGate = (input: {
  manifest: ReleaseArtifactManifest | null;
  minimumCiPassed: boolean;
  supplyChainBlocked: boolean;
  requireArtifacts: boolean;
}) => {
  const manifestValidation = validateReleaseArtifactManifest(input.manifest);
  const reasons = [...manifestValidation.failures];

  if (!input.minimumCiPassed) {
    reasons.push('Minimum CI report is missing or not successful.');
  }
  if (input.supplyChainBlocked) {
    reasons.push('Supply-chain audit is blocking release.');
  }
  if (!input.requireArtifacts && input.manifest === null) {
    reasons.push('No packaged release artifacts were discovered in this workspace yet.');
  }

  return {
    releaseReady: input.minimumCiPassed && !input.supplyChainBlocked && manifestValidation.valid,
    reasons,
    manualDistributionOnly: RELEASE_ARTIFACT_POLICY.distributionMode,
  };
};

export const describeReleaseArtifactPolicy =
  () => 'Release artifacts must carry sha256 + verified detached signatures before any release can be called ready.';
