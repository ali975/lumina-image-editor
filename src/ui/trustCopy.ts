import {
  FULL_RASTER_IMPORT_ACCEPT,
  formatMetadataPolicySummary,
  formatSupportSummary,
} from '../core/formatSupportPolicy.ts';
import { describeNetworkLinkPolicy } from '../core/networkLinkPolicy.ts';
import { describeNativePlatformPolicy } from '../core/nativePlatformPolicy.ts';
import { describeLocalAutomationPolicy } from '../core/localAutomationPolicy.ts';
import { describePackagingPolicy } from '../core/packagingPolicy.ts';
import { describePluginSecurityPolicy } from '../core/pluginSecurityPolicy.ts';
import { describeTelemetryPolicy } from '../core/telemetryPolicy.ts';
import { describeSupplyChainPolicy } from '../core/supplyChainPolicy.ts';
import { describeRawSupportPolicy } from '../core/rawSupportPolicy.ts';
import { describeXcfSupportPolicy } from '../core/xcfSupportPolicy.ts';

export const GENERIC_RASTER_IMPORT_ACCEPT = FULL_RASTER_IMPORT_ACCEPT;

export const SAVE_PROJECT_LABEL = 'Save Session Snapshot (.lumina)';
export const OPEN_PROJECT_LABEL = 'Open Session Snapshot (.lumina)';
export const SAVE_PSDLITE_LABEL = 'Save JSON Snapshot (.psdlite)';
export const OPEN_PSDLITE_LABEL = 'Open JSON Snapshot (.psdlite)';
export const EXPORT_FLATTENED_SVG_LABEL = 'Export Flattened SVG Wrapper';
export const INSPECT_PSD_METADATA_LABEL = 'Inspect PSD Metadata (Read Metadata Only)';
export const INSPECT_TIFF_METADATA_LABEL = 'Inspect TIFF Metadata (Read Metadata Only)';
export const RAW_UNSUPPORTED_STATUS_COPY = describeRawSupportPolicy();
export const XCF_UNSUPPORTED_STATUS_COPY = describeXcfSupportPolicy();
export const START_SCREEN_SUBTITLE = 'Desktop raster editor alpha';
export const FORMAT_SUPPORT_SUMMARY = formatSupportSummary();
export const FORMAT_METADATA_POLICY_SUMMARY = formatMetadataPolicySummary();
export const MOVE_TOOL_PRIMARY_COPY = 'Drag the clicked layer to move it.';
export const MOVE_TOOL_SECONDARY_COPY = 'Clicking another layer makes it active.';
export const TEXT_WEIGHT_STATUS_COPY = 'Text weight controls are not available yet.';
export const LAYER_PREVIEW_FALLBACK_LABEL = 'No preview';
export const LAYER_PREVIEW_FALLBACK_TITLE = 'Live layer thumbnails are not available yet.';
export const PARTIAL_SUPPORT_LABEL = 'Partial support';
export const UNSUPPORTED_ALPHA_LABEL = 'Not supported in this alpha';
export const NETWORK_SECURITY_STATUS_COPY = describeNetworkLinkPolicy();
export const NATIVE_PLATFORM_STATUS_COPY = describeNativePlatformPolicy();
export const LOCAL_AUTOMATION_STATUS_COPY = describeLocalAutomationPolicy();
export const PACKAGING_STATUS_COPY = describePackagingPolicy();
export const PLUGIN_SECURITY_STATUS_COPY = describePluginSecurityPolicy();
export const NETWORK_PROXY_POLICY_COPY =
  'External links are handed to the system browser over HTTPS only. Lumina does not proxy or tunnel user-provided URLs.';
export const OPEN_TAURI_SECURITY_GUIDE_LABEL = 'Open Tauri Security Guide (HTTPS)';
export const SUPPLY_CHAIN_STATUS_COPY = describeSupplyChainPolicy();
export const UPDATE_CHANNEL_STATUS_COPY = 'Updates: manual-only until a signed channel exists.';
export const TELEMETRY_STATUS_COPY = describeTelemetryPolicy();
