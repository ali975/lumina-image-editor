export type LocalModelFeature = 'background-removal' | 'generative-fill' | 'selection-assist';
export type AutomationFeature = 'action-recorder' | 'batch-export' | 'scripting';

export interface LocalAutomationFixture {
  id: string;
  feature: LocalModelFeature | AutomationFeature;
  modelPackPresent?: boolean;
  userOptedIn?: boolean;
}

export const LOCAL_AUTOMATION_POLICY = {
  localModels: {
    runtimeSupport: 'disabled-until-model-pack',
    optInRequired: true,
    bundledModelBytes: 0,
    modelUpdateChannel: 'none',
    hardwareRequirement:
      'No GPU/NPU requirement is claimed. Future model packs must declare CPU fallback, GPU/NPU acceleration and memory budget.',
    userDisclosure:
      'On-device AI is optional. Missing or failed models must degrade to manual editing and mark generated content as a suggestion.',
  },
  features: {
    'background-removal': {
      support: 'stubbed',
      gracefulFallback: 'returns no mask and leaves the document unchanged',
      generatedContentLabel: 'suggestion-required',
    },
    'generative-fill': {
      support: 'unconfigured',
      gracefulFallback: 'returns ok=false with provider=unconfigured',
      generatedContentLabel: 'suggestion-required',
    },
    'selection-assist': {
      support: 'not-implemented',
      gracefulFallback: 'use manual selection tools',
      generatedContentLabel: 'not-applicable',
    },
  },
  automation: {
    'action-recorder': {
      support: 'supported',
      scope: 'records committed editor command names in-session',
    },
    'batch-export': {
      support: 'supported',
      scope: 'exports current editable documents to supported flattened formats',
    },
    scripting: {
      support: 'disabled',
      scope: 'third-party script execution is blocked by plugin security policy',
    },
  },
} as const;

export const describeLocalAutomationPolicy = () =>
  `Local AI: disabled until opt-in model packs exist; automation: action recorder and batch export only, scripting disabled.`;

export const resolveLocalModelFeature = (
  feature: LocalModelFeature,
  input: { modelPackPresent?: boolean; userOptedIn?: boolean } = {},
) => {
  const modelReady = input.modelPackPresent === true && input.userOptedIn === true;
  const policy = LOCAL_AUTOMATION_POLICY.features[feature];
  return {
    feature,
    modelReady,
    support: modelReady ? policy.support : 'disabled',
    optInRequired: LOCAL_AUTOMATION_POLICY.localModels.optInRequired,
    bundledModelBytes: LOCAL_AUTOMATION_POLICY.localModels.bundledModelBytes,
    gracefulFallback: modelReady ? policy.gracefulFallback : 'manual editing fallback; no model is loaded',
    generatedContentLabel: policy.generatedContentLabel,
  };
};

export const resolveAutomationFeature = (feature: AutomationFeature) => ({
  feature,
  ...LOCAL_AUTOMATION_POLICY.automation[feature],
});

export const createLocalAutomationDiagnostics = () => ({
  modelRuntimeSupport: LOCAL_AUTOMATION_POLICY.localModels.runtimeSupport,
  optInRequired: LOCAL_AUTOMATION_POLICY.localModels.optInRequired,
  bundledModelBytes: LOCAL_AUTOMATION_POLICY.localModels.bundledModelBytes,
  modelUpdateChannel: LOCAL_AUTOMATION_POLICY.localModels.modelUpdateChannel,
  hardwareRequirement: LOCAL_AUTOMATION_POLICY.localModels.hardwareRequirement,
  userDisclosure: LOCAL_AUTOMATION_POLICY.localModels.userDisclosure,
  automation: Object.entries(LOCAL_AUTOMATION_POLICY.automation).map(([feature, policy]) => ({
    feature,
    ...policy,
  })),
});

export const materializeLocalAutomationFixture = (fixture: LocalAutomationFixture) => {
  const modelFeatures: readonly string[] = ['background-removal', 'generative-fill', 'selection-assist'];
  if (modelFeatures.includes(fixture.feature)) {
    const resolved = resolveLocalModelFeature(fixture.feature as LocalModelFeature, fixture);
    return {
      id: fixture.id,
      feature: fixture.feature,
      support: resolved.support,
      optInRequired: resolved.optInRequired,
      bundledModelBytes: resolved.bundledModelBytes,
      gracefulFallback: resolved.gracefulFallback,
      generatedContentLabel: resolved.generatedContentLabel,
    };
  }

  const resolved = resolveAutomationFeature(fixture.feature as AutomationFeature);
  return {
    id: fixture.id,
    feature: fixture.feature,
    support: resolved.support,
    scope: resolved.scope,
  };
};
