export type DesktopShellKind = 'browser' | 'native';
export type PlatformTarget = 'windows' | 'macos' | 'linux';
export type EnergyPreference = 'default' | 'prefer-battery' | 'prefer-performance';

export interface NativePlatformFixture {
  id: string;
  platform: PlatformTarget;
  shell: DesktopShellKind;
  energyPreference: EnergyPreference;
  batterySaverActive: boolean;
}

export const NATIVE_PLATFORM_POLICY = {
  supportedTargets: ['windows', 'macos', 'linux'] as const satisfies readonly PlatformTarget[],
  shellCapabilities: {
    native: {
      osFileDialog: true,
      saveDialog: true,
      externalHttpsOpen: true,
      closeInterception: true,
      dragAndDrop: false,
      fileAssociations: false,
      openWith: false,
      nativeMenu: false,
      multiWindow: false,
    },
    browser: {
      osFileDialog: false,
      saveDialog: false,
      externalHttpsOpen: false,
      closeInterception: false,
      dragAndDrop: false,
      fileAssociations: false,
      openWith: false,
      nativeMenu: false,
      multiWindow: false,
    },
  },
  platformGuidelines: {
    windows: [
      'Use native file dialogs when running under Tauri.',
      'Keep Ctrl-based shortcuts and unsaved-close confirmation consistent.',
      'Do not register file associations until installer/update ownership exists.',
    ],
    macos: [
      'Keep Cmd-based shortcuts through the existing shortcut resolver.',
      'Do not claim native menu bar integration until implemented.',
      'Use system browser handoff for external HTTPS links.',
    ],
    linux: [
      'Treat file dialogs as best-effort through the native bridge with browser fallback.',
      'Do not assume desktop environment file association support.',
      'Keep unsupported native integrations visible in diagnostics.',
    ],
  },
  energyMode: {
    gpuPreviewDowngrade: 'manual-policy-only',
    note: 'No OS battery API is read today. GPU preview downgrade is recommended only when the user selects battery preference or a future native battery signal is wired.',
  },
  smokeChecklist: [
    'open project through platform file picker',
    'import raster through platform file picker',
    'save session snapshot through platform save dialog',
    'external HTTPS link opens through approved bridge',
    'unsaved close request can be intercepted in native shell',
    'GPU preview can fall back to CPU path without blocking editing',
  ],
} as const;

export const describeNativePlatformPolicy = () =>
  `Native platform: dialogs via bridge where available; file associations/open-with/native menu/multi-window are not claimed; energy downgrade is manual-policy-only.`;

export const resolveNativePerformanceMode = (input: {
  shell: DesktopShellKind;
  energyPreference: EnergyPreference;
  batterySaverActive?: boolean;
}) => {
  const preferCpuPreview = input.energyPreference === 'prefer-battery' || input.batterySaverActive === true;
  return {
    shell: input.shell,
    energyPreference: input.energyPreference,
    gpuPreviewAllowed: !preferCpuPreview,
    previewPathPreference: preferCpuPreview ? 'cpu-preview' : 'hybrid-preview',
    reason: preferCpuPreview
      ? 'Battery preference active; prefer CPU preview and avoid GPU warmup where runtime callers support it.'
      : 'No battery downgrade requested; hybrid preview may use GPU when hybrid renderer validation passes.',
  };
};

export const createNativePlatformDiagnostics = (shell: DesktopShellKind) => {
  const capabilities = NATIVE_PLATFORM_POLICY.shellCapabilities[shell];
  return {
    shell,
    capabilities,
    supportedTargets: [...NATIVE_PLATFORM_POLICY.supportedTargets],
    smokeChecklist: [...NATIVE_PLATFORM_POLICY.smokeChecklist],
    energyMode: NATIVE_PLATFORM_POLICY.energyMode,
    unsupportedNativeClaims: Object.entries(capabilities)
      .filter(([, supported]) => supported === false)
      .map(([name]) => name),
  };
};

export const materializeNativePlatformFixture = (fixture: NativePlatformFixture) => {
  const diagnostics = createNativePlatformDiagnostics(fixture.shell);
  const performanceMode = resolveNativePerformanceMode({
    shell: fixture.shell,
    energyPreference: fixture.energyPreference,
    batterySaverActive: fixture.batterySaverActive,
  });

  return {
    id: fixture.id,
    platform: fixture.platform,
    shell: fixture.shell,
    osFileDialog: diagnostics.capabilities.osFileDialog,
    fileAssociations: diagnostics.capabilities.fileAssociations,
    openWith: diagnostics.capabilities.openWith,
    nativeMenu: diagnostics.capabilities.nativeMenu,
    multiWindow: diagnostics.capabilities.multiWindow,
    smokeChecklistCount: diagnostics.smokeChecklist.length,
    unsupportedNativeClaims: diagnostics.unsupportedNativeClaims,
    previewPathPreference: performanceMode.previewPathPreference,
    gpuPreviewAllowed: performanceMode.gpuPreviewAllowed,
  };
};
