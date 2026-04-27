import type { Document } from '../types/editor';
import {
  assertPluginExecutionAllowed,
  createPluginSecurityDiagnostics,
  type PluginManifest,
} from '../core/pluginSecurityPolicy';

export interface LuminaPluginContext {
  documents: readonly Document[];
  activeDocumentId: string | null;
}

export interface LuminaPlugin {
  id: string;
  name: string;
  version: string;
  manifest?: PluginManifest;
  setup(context: LuminaPluginContext): void | Promise<void>;
}

export const createPluginContext = (documents: Document[], activeDocumentId: string | null): LuminaPluginContext => ({
  documents: Object.freeze([...documents]),
  activeDocumentId,
});

export const validatePluginBeforeSetup = (plugin: LuminaPlugin) => {
  const manifest: PluginManifest = plugin.manifest ?? {
    id: plugin.id,
    name: plugin.name,
    version: plugin.version,
    requestedCapabilities: [],
    signature: null,
  };

  return assertPluginExecutionAllowed(manifest);
};

export const PLUGIN_RUNTIME_DIAGNOSTICS = createPluginSecurityDiagnostics();
