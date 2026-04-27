export type PluginCapability =
  | 'document.readMetadata'
  | 'document.readPixels'
  | 'document.writePixels'
  | 'file.open'
  | 'file.save'
  | 'clipboard.read'
  | 'clipboard.write'
  | 'network.fetch'
  | 'ui.panel';

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  requestedCapabilities: string[];
  signature?: {
    signer: string;
    digest: string;
  } | null;
}

export interface PluginSecurityFixture {
  id: string;
  manifest: PluginManifest;
}

export const PLUGIN_SECURITY_POLICY = {
  runtimeExecution: 'disabled',
  isolationDecision:
    'No third-party plugin code executes in the alpha runtime. Future work must use an isolated worker/process plus a brokered capability API.',
  threatModel: [
    'unauthorized project file read/write',
    'document pixel exfiltration',
    'clipboard scraping',
    'network exfiltration',
    'same-process UI or editor state mutation',
    'denial-of-service through long-running plugin work',
  ],
  trustedSourcePolicy: {
    unsignedPluginsAccepted: false,
    trustedPublishers: [] as string[],
    signatureRequiredBeforeExecution: true,
    note: 'There is no trusted marketplace or signed plugin channel in this alpha.',
  },
  knownCapabilities: [
    'document.readMetadata',
    'document.readPixels',
    'document.writePixels',
    'file.open',
    'file.save',
    'clipboard.read',
    'clipboard.write',
    'network.fetch',
    'ui.panel',
  ] as const satisfies readonly PluginCapability[],
  grantableCapabilitiesInAlpha: [] as PluginCapability[],
} as const;

const knownCapabilitySet = new Set<string>(PLUGIN_SECURITY_POLICY.knownCapabilities);
const grantableCapabilitySet = new Set<string>(PLUGIN_SECURITY_POLICY.grantableCapabilitiesInAlpha);

const normalizePluginId = (id: string) => id.trim().toLowerCase();

export const describePluginSecurityPolicy = () =>
  `Plugins: ${PLUGIN_SECURITY_POLICY.runtimeExecution}; capabilities default-deny; unsigned third-party plugins are not trusted.`;

export const createPluginSecurityDiagnostics = () => ({
  runtimeExecution: PLUGIN_SECURITY_POLICY.runtimeExecution,
  isolationDecision: PLUGIN_SECURITY_POLICY.isolationDecision,
  threatCount: PLUGIN_SECURITY_POLICY.threatModel.length,
  knownCapabilities: [...PLUGIN_SECURITY_POLICY.knownCapabilities],
  grantableCapabilitiesInAlpha: [...PLUGIN_SECURITY_POLICY.grantableCapabilitiesInAlpha],
  trustedSourcePolicy: {
    ...PLUGIN_SECURITY_POLICY.trustedSourcePolicy,
    trustedPublishers: [...PLUGIN_SECURITY_POLICY.trustedSourcePolicy.trustedPublishers],
  },
});

export const evaluatePluginManifest = (manifest: PluginManifest) => {
  const normalizedId = normalizePluginId(manifest.id);
  const schemaErrors: string[] = [];
  if (!/^[a-z0-9][a-z0-9.-]{2,63}$/.test(normalizedId)) {
    schemaErrors.push('Plugin id must be 3-64 lowercase letters, numbers, dots or dashes.');
  }

  if (!manifest.name.trim()) {
    schemaErrors.push('Plugin name is required.');
  }

  if (!/^\d+\.\d+\.\d+/.test(manifest.version)) {
    schemaErrors.push('Plugin version must start with semver major.minor.patch.');
  }

  const unknownCapabilities = manifest.requestedCapabilities.filter((capability) => !knownCapabilitySet.has(capability));
  const deniedCapabilities = manifest.requestedCapabilities.filter((capability) => !grantableCapabilitySet.has(capability));
  const signature = manifest.signature ?? null;
  const signatureTrusted =
    signature !== null &&
    Boolean(signature.signer && signature.digest) &&
    PLUGIN_SECURITY_POLICY.trustedSourcePolicy.trustedPublishers.includes(signature.signer);
  const executionAllowed =
    PLUGIN_SECURITY_POLICY.runtimeExecution !== 'disabled' &&
    schemaErrors.length === 0 &&
    unknownCapabilities.length === 0 &&
    deniedCapabilities.length === 0 &&
    signatureTrusted;

  return {
    pluginId: normalizedId,
    executionAllowed,
    schemaErrors,
    unknownCapabilities,
    deniedCapabilities,
    signatureTrusted,
    auditEvent: {
      type: executionAllowed ? 'plugin.allow' : 'plugin.deny',
      pluginId: normalizedId,
      deniedCapabilities,
      unknownCapabilities,
      reason: executionAllowed
        ? 'All requested plugin capabilities were granted.'
        : 'Plugin execution is disabled or requested capabilities are not grantable in this alpha.',
    },
  };
};

export const assertPluginExecutionAllowed = (manifest: PluginManifest) => {
  const evaluation = evaluatePluginManifest(manifest);
  if (!evaluation.executionAllowed) {
    throw new Error(
      `Plugin ${evaluation.pluginId} cannot run. ${evaluation.auditEvent.reason} Denied capabilities: ${
        evaluation.deniedCapabilities.join(', ') || 'none'
      }.`,
    );
  }

  return evaluation;
};

export const materializePluginSecurityFixture = (fixture: PluginSecurityFixture) => {
  const evaluation = evaluatePluginManifest(fixture.manifest);
  const diagnostics = createPluginSecurityDiagnostics();

  return {
    id: fixture.id,
    runtimeExecution: diagnostics.runtimeExecution,
    executionAllowed: evaluation.executionAllowed,
    schemaErrorCount: evaluation.schemaErrors.length,
    deniedCapabilities: evaluation.deniedCapabilities,
    unknownCapabilities: evaluation.unknownCapabilities,
    signatureTrusted: evaluation.signatureTrusted,
    auditType: evaluation.auditEvent.type,
    threatCount: diagnostics.threatCount,
    trustedPublisherCount: diagnostics.trustedSourcePolicy.trustedPublishers.length,
  };
};
