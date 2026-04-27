export interface PanelAlertNotice {
  severity: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  action: string;
}

const normalize = (message: string) => message.toLowerCase();

export const resolvePanelAlertNotice = (message: string | null | undefined): PanelAlertNotice | null => {
  if (!message) {
    return null;
  }

  const normalized = normalize(message);

  if (normalized.includes('workspace layout')) {
    return {
      severity: 'warning',
      title: 'Workspace layout blocked',
      message,
      action: 'Keep at least one panel open or switch to a saved workspace preset before retrying.',
    };
  }

  if (normalized.includes('shortcut')) {
    return {
      severity: 'warning',
      title: 'Shortcut conflict',
      message,
      action: 'Edit the conflicting shortcut or reset tool shortcuts to defaults so global/editor bindings remain reachable.',
    };
  }

  if (normalized.includes('unsupported')) {
    return {
      severity: 'info',
      title: 'Feature unavailable',
      message,
      action: 'Stay on the supported tool path shown in the toolbar and parity diagnostics for this document.',
    };
  }

  return {
    severity: 'error',
    title: 'Action required',
    message,
    action: 'Review the current operation state, correct the blocked input, then clear this notice.',
  };
};
