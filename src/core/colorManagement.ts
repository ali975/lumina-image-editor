export type ColorManagementSupport = 'runtime-enforced' | 'browser-managed' | 'ui-contract' | 'not-supported-yet';
export type DisplayProfileOverride = 'browser-managed' | 'srgb-reference' | 'display-p3-reference';
export type SoftProofTargetProfile = 'srgb' | 'display-p3' | 'generic-cmyk';
export type RenderingIntent = 'relative-colorimetric' | 'perceptual' | 'saturation' | 'absolute-colorimetric';

export interface ColorManagementRuntimeState {
  displayProfileOverride: DisplayProfileOverride;
  softProof: {
    requested: boolean;
    enabled: boolean;
    targetProfile: SoftProofTargetProfile;
    renderingIntent: RenderingIntent;
    transformAvailable: boolean;
    warning: string | null;
  };
  diagnostics: {
    workingSpace: 'srgb';
    displayProfile: DisplayProfileOverride;
    samplingColorSpace: 'composited-srgb-rgba';
    exportProfileEmbedding: 'not-embedded-yet';
  };
}

export const COLOR_MANAGEMENT_POLICY = {
  workingSpace: 'srgb',
  pixelEncoding: 'browser-decoded-nonlinear-rgba',
  displayProfile: {
    detection: 'browser-managed',
    override: 'ui-contract',
    supportedOverrides: ['browser-managed', 'srgb-reference', 'display-p3-reference'],
  },
  softProof: {
    support: 'ui-contract',
    transformAvailable: false,
    supportedTargets: ['srgb', 'display-p3', 'generic-cmyk'],
    supportedRenderingIntents: ['relative-colorimetric', 'perceptual', 'saturation', 'absolute-colorimetric'],
  },
  sampling: {
    colorSpace: 'composited-srgb-rgba',
    appliesTo: ['eyedropper', 'retouch-sampling', 'future-histogram'],
  },
  exportProfile: {
    embeddedProfile: 'not-embedded-yet',
    sourceProfileCopied: false,
    metadataStrippedByDefault: true,
  },
} as const;

export const COLOR_MANAGEMENT_CAPABILITY_MATRIX = [
  {
    id: 'working-space',
    label: 'Working Space',
    support: 'runtime-enforced',
    userMessage: 'Document pixels are processed as browser-decoded sRGB RGBA.',
  },
  {
    id: 'display-profile',
    label: 'Display Profile',
    support: 'ui-contract',
    userMessage: 'Display profile override is tracked in runtime state; browser canvas output remains browser-managed.',
  },
  {
    id: 'soft-proof',
    label: 'Soft Proof',
    support: 'ui-contract',
    userMessage: 'Soft-proof target and rendering intent are visible, but proof transforms are blocked until ICC transforms exist.',
  },
  {
    id: 'icc-transform',
    label: 'ICC Transform',
    support: 'not-supported-yet',
    userMessage: 'ICC profile transforms are not applied yet.',
  },
  {
    id: 'deltae-fixtures',
    label: 'DeltaE Fixtures',
    support: 'runtime-enforced',
    userMessage: 'sRGB-to-Lab conversion and DeltaE fixture validation are repeatable in repo tests.',
  },
] as const satisfies ReadonlyArray<{
  id: string;
  label: string;
  support: ColorManagementSupport;
  userMessage: string;
}>;

export const SOFT_PROOF_UNAVAILABLE_WARNING =
  'Soft proof transform is not available yet; preview remains browser-managed sRGB.';

export const createDefaultColorManagementState = (): ColorManagementRuntimeState => ({
  displayProfileOverride: 'browser-managed',
  softProof: {
    requested: false,
    enabled: false,
    targetProfile: 'srgb',
    renderingIntent: 'relative-colorimetric',
    transformAvailable: COLOR_MANAGEMENT_POLICY.softProof.transformAvailable,
    warning: null,
  },
  diagnostics: {
    workingSpace: 'srgb',
    displayProfile: 'browser-managed',
    samplingColorSpace: 'composited-srgb-rgba',
    exportProfileEmbedding: 'not-embedded-yet',
  },
});

export const resolveDisplayProfileOverride = (value: DisplayProfileOverride): DisplayProfileOverride =>
  (COLOR_MANAGEMENT_POLICY.displayProfile.supportedOverrides as readonly DisplayProfileOverride[]).includes(value)
    ? value
    : 'browser-managed';

export const updateDisplayProfileOverride = (
  state: ColorManagementRuntimeState,
  displayProfileOverride: DisplayProfileOverride,
): ColorManagementRuntimeState => {
  const resolved = resolveDisplayProfileOverride(displayProfileOverride);
  return {
    ...state,
    displayProfileOverride: resolved,
    diagnostics: {
      ...state.diagnostics,
      displayProfile: resolved,
    },
  };
};

export const requestSoftProofState = (
  state: ColorManagementRuntimeState,
  request: Partial<{
    requested: boolean;
    targetProfile: SoftProofTargetProfile;
    renderingIntent: RenderingIntent;
  }>,
): ColorManagementRuntimeState => {
  const targetProfile = request.targetProfile ?? state.softProof.targetProfile;
  const renderingIntent = request.renderingIntent ?? state.softProof.renderingIntent;
  const requested = request.requested ?? true;
  const transformAvailable = COLOR_MANAGEMENT_POLICY.softProof.transformAvailable;

  return {
    ...state,
    softProof: {
      requested,
      enabled: requested && transformAvailable,
      targetProfile,
      renderingIntent,
      transformAvailable,
      warning: requested && !transformAvailable ? SOFT_PROOF_UNAVAILABLE_WARNING : null,
    },
  };
};

export const COLOR_MANAGEMENT_STATUS_COPY =
  'Color: sRGB/browser-managed display; ICC transform not available; soft proof is contract-only';

export const describeColorManagementPolicy = (state = createDefaultColorManagementState()) =>
  `${COLOR_MANAGEMENT_POLICY.workingSpace.toUpperCase()} ${COLOR_MANAGEMENT_POLICY.pixelEncoding}; display ${state.displayProfileOverride}; export ICC ${COLOR_MANAGEMENT_POLICY.exportProfile.embeddedProfile}; soft proof ${state.softProof.enabled ? 'enabled' : 'not transformed'}.`;

export const createColorManagementDiagnostics = (state: ColorManagementRuntimeState) => ({
  workingSpace: state.diagnostics.workingSpace,
  displayProfileOverride: state.displayProfileOverride,
  samplingColorSpace: state.diagnostics.samplingColorSpace,
  softProofRequested: state.softProof.requested,
  softProofEnabled: state.softProof.enabled,
  softProofTargetProfile: state.softProof.targetProfile,
  softProofRenderingIntent: state.softProof.renderingIntent,
  softProofWarning: state.softProof.warning,
  exportProfileEmbedding: state.diagnostics.exportProfileEmbedding,
  sourceProfileCopiedOnExport: COLOR_MANAGEMENT_POLICY.exportProfile.sourceProfileCopied,
});

export const assertExportProfilePolicySafe = () => {
  if (COLOR_MANAGEMENT_POLICY.exportProfile.sourceProfileCopied) {
    throw new Error('Color export policy must not copy source ICC profiles until profile transforms are implemented.');
  }
};

export interface ColorManagementFixture {
  id: string;
  srgb: [number, number, number];
  goldenLab: [number, number, number];
  maxDeltaE: number;
}

const clampChannel = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

const roundMetric = (value: number) => {
  const rounded = Math.round(value * 10000) / 10000;
  return Object.is(rounded, -0) ? 0 : rounded;
};

const srgbChannelToLinear = (value: number) => {
  const normalized = clampChannel(value) / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
};

export const srgbToXyz = ([red, green, blue]: [number, number, number]) => {
  const r = srgbChannelToLinear(red);
  const g = srgbChannelToLinear(green);
  const b = srgbChannelToLinear(blue);

  return {
    x: r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
    y: r * 0.2126729 + g * 0.7151522 + b * 0.072175,
    z: r * 0.0193339 + g * 0.119192 + b * 0.9503041,
  };
};

const labPivot = (value: number) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);

export const srgbToLab = (srgb: [number, number, number]): [number, number, number] => {
  const xyz = srgbToXyz(srgb);
  const x = labPivot(xyz.x / 0.95047);
  const y = labPivot(xyz.y);
  const z = labPivot(xyz.z / 1.08883);

  return [
    roundMetric(116 * y - 16),
    roundMetric(500 * (x - y)),
    roundMetric(200 * (y - z)),
  ];
};

export const deltaE76 = (
  first: [number, number, number],
  second: [number, number, number],
) => roundMetric(Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]));

export const materializeColorManagementFixture = (fixture: ColorManagementFixture) => {
  const lab = srgbToLab(fixture.srgb);
  return {
    id: fixture.id,
    lab,
    deltaEToGolden: deltaE76(lab, fixture.goldenLab),
    passed: deltaE76(lab, fixture.goldenLab) <= fixture.maxDeltaE,
  };
};
