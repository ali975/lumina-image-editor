export type PackagingTarget = 'msi' | 'msix' | 'pkg' | 'deb' | 'appimage';
export type ReleaseChannel = 'individual-stable' | 'enterprise-lts';

export interface PackagingFixture {
  id: string;
  target: PackagingTarget;
  channel: ReleaseChannel;
  silentInstallRequested: boolean;
}

export const PACKAGING_POLICY = {
  packagingTargets: {
    msi: { platform: 'windows', implemented: false, silentInstallFlag: '/quiet' },
    msix: { platform: 'windows', implemented: false, silentInstallFlag: 'Add-AppxPackage' },
    pkg: { platform: 'macos', implemented: false, silentInstallFlag: 'installer -pkg' },
    deb: { platform: 'linux', implemented: false, silentInstallFlag: 'apt install ./lumina.deb' },
    appimage: { platform: 'linux', implemented: false, silentInstallFlag: 'not-applicable' },
  },
  licensing: {
    enterpriseLicenseRuntime: 'not-implemented',
    offlineGraceDays: 0,
    networkValidation: false,
    note: 'No enterprise license verifier, seat activation or cloud entitlement check exists in this alpha.',
  },
  channels: {
    'individual-stable': {
      enabled: true,
      updateMode: 'manual-only',
      lts: false,
    },
    'enterprise-lts': {
      enabled: false,
      updateMode: 'manual-only',
      lts: true,
    },
  },
  enterpriseChecklist: [
    'signed installer artifacts',
    'silent install and uninstall flags',
    'managed update deferral policy',
    'offline license and privacy documentation',
    'rollback runbook',
    'SBOM and dependency audit artifact',
  ],
} as const;

export const describePackagingPolicy = () =>
  `Packaging: individual manual channel only; MSI/MSIX/pkg/deb/LTS enterprise distribution and license verification are not implemented.`;

export const evaluatePackagingTarget = (fixture: PackagingFixture) => {
  const target = PACKAGING_POLICY.packagingTargets[fixture.target];
  const channel = PACKAGING_POLICY.channels[fixture.channel];
  return {
    id: fixture.id,
    target: fixture.target,
    platform: target.platform,
    channel: fixture.channel,
    artifactImplemented: target.implemented,
    channelEnabled: channel.enabled,
    updateMode: channel.updateMode,
    lts: channel.lts,
    silentInstallDocumented: fixture.silentInstallRequested ? target.silentInstallFlag !== 'not-applicable' : true,
    enterpriseLicenseRuntime: PACKAGING_POLICY.licensing.enterpriseLicenseRuntime,
    releaseReady: target.implemented && channel.enabled,
  };
};

export const createPackagingDiagnostics = () => ({
  targetCount: Object.keys(PACKAGING_POLICY.packagingTargets).length,
  implementedTargets: Object.entries(PACKAGING_POLICY.packagingTargets)
    .filter(([, target]) => target.implemented)
    .map(([target]) => target),
  enterpriseChecklist: [...PACKAGING_POLICY.enterpriseChecklist],
  licensing: PACKAGING_POLICY.licensing,
  channels: PACKAGING_POLICY.channels,
});
