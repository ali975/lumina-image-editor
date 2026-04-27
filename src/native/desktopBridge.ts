export interface DesktopBridge {
  kind: 'browser' | 'native';
  saveBlob(blob: Blob, filename: string): Promise<boolean>;
  pickFiles(options: { accept?: string; multiple?: boolean }): Promise<File[]>;
  openExternalUrl(url: string): Promise<boolean>;
  requestWindowClose(): Promise<void>;
  listenForCloseRequest(handler: (event: { preventDefault: () => void }) => void | Promise<void>): Promise<() => void>;
}

export const DESKTOP_BRIDGE_NATIVE_CAPABILITY_NOTE =
  'Tauri bridge supports file pick/save, HTTPS external open and close interception; file associations, open-with, native menu and multi-window are not implemented.';

const isTauriRuntime = () =>
  Boolean((globalThis as { __TAURI_INTERNALS__?: unknown; __TAURI__?: unknown }).__TAURI_INTERNALS__) ||
  Boolean((globalThis as { __TAURI_INTERNALS__?: unknown; __TAURI__?: unknown }).__TAURI__);

const imageExtensions = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'avif'];

const extensionToMime: Record<string, string> = {
  avif: 'image/avif',
  bmp: 'image/bmp',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  json: 'application/json',
  lumina: 'application/json',
  png: 'image/png',
  psd: 'image/vnd.adobe.photoshop',
  psdlite: 'application/json',
  svg: 'image/svg+xml',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  webp: 'image/webp',
};

const filenameExtension = (value: string) => value.toLowerCase().split('.').at(-1) ?? '';

const parseAcceptFilters = (accept?: string) => {
  if (!accept) {
    return undefined;
  }

  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) {
    return undefined;
  }

  const extensions = new Set<string>();
  for (const token of tokens) {
    if (token === 'image/*') {
      imageExtensions.forEach((extension) => extensions.add(extension));
      continue;
    }

    if (token.startsWith('.')) {
      extensions.add(token.slice(1));
      continue;
    }

    const slashIndex = token.indexOf('/');
    if (slashIndex >= 0) {
      const knownExtension = Object.entries(extensionToMime).find(([, mimeType]) => mimeType === token)?.[0];
      if (knownExtension) {
        extensions.add(knownExtension);
      }
    }
  }

  if (extensions.size === 0) {
    return undefined;
  }

  return [{ name: 'Supported Files', extensions: [...extensions] }];
};

const inferMimeType = (filename: string) => extensionToMime[filenameExtension(filename)] ?? 'application/octet-stream';

const openExternalInBrowser = async (url: string) => {
  const openedWindow = window.open(url, '_blank', 'noopener,noreferrer');
  if (openedWindow) {
    openedWindow.opener = null;
  }
  return openedWindow !== null;
};

const saveBlobInBrowser = async (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
  return true;
};

const pickFilesInBrowser = async (options: { accept?: string; multiple?: boolean }) =>
  new Promise<File[]>((resolve) => {
    const input = window.document.createElement('input');
    input.type = 'file';
    input.accept = options.accept ?? '*/*';
    input.multiple = options.multiple ?? false;
    input.style.display = 'none';
    input.onchange = () => {
      resolve(Array.from(input.files ?? []));
      input.remove();
    };
    input.oncancel = () => {
      resolve([]);
      input.remove();
    };
    window.document.body.append(input);
    input.click();
  });

const nativeBridge: DesktopBridge = {
  kind: isTauriRuntime() ? 'native' : 'browser',
  async saveBlob(blob, filename) {
    if (!isTauriRuntime()) {
      return saveBlobInBrowser(blob, filename);
    }

    try {
      const [{ save }, { writeFile }] = await Promise.all([
        import('@tauri-apps/plugin-dialog'),
        import('@tauri-apps/plugin-fs'),
      ]);
      const path = await save({
        title: 'Save From Lumina',
        defaultPath: filename,
        filters: parseAcceptFilters(`.${filenameExtension(filename)}`),
      });
      if (!path) {
        return false;
      }

      await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
      return true;
    } catch {
      return saveBlobInBrowser(blob, filename);
    }
  },
  async pickFiles(options) {
    if (!isTauriRuntime()) {
      return pickFilesInBrowser(options);
    }

    try {
      const [{ open }, { readFile }, { basename }] = await Promise.all([
        import('@tauri-apps/plugin-dialog'),
        import('@tauri-apps/plugin-fs'),
        import('@tauri-apps/api/path'),
      ]);
      const selection = await open({
        title: 'Open In Lumina',
        multiple: options.multiple ?? false,
        filters: parseAcceptFilters(options.accept),
      });
      const paths = Array.isArray(selection) ? selection : selection ? [selection] : [];
      return Promise.all(
        paths.map(async (path) => {
          const bytes = await readFile(path);
          const name = await basename(path);
          return new File([bytes], name, { type: inferMimeType(name) });
        }),
      );
    } catch {
      return pickFilesInBrowser(options);
    }
  },
  async openExternalUrl(url) {
    if (!isTauriRuntime()) {
      return openExternalInBrowser(url);
    }

    try {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
      return true;
    } catch {
      return openExternalInBrowser(url);
    }
  },
  async requestWindowClose() {
    if (!isTauriRuntime()) {
      window.close();
      return;
    }

    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const currentWindow = getCurrentWindow();
    try {
      await currentWindow.close();
    } catch {
      await currentWindow.destroy();
    }
  },
  async listenForCloseRequest(handler) {
    if (!isTauriRuntime()) {
      return () => {};
    }

    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const unlisten = await getCurrentWindow().onCloseRequested(async (event) => {
      await handler({
        preventDefault: () => {
          event.preventDefault();
        },
      });
    });
    return () => {
      unlisten();
    };
  },
};

export const desktopBridge = nativeBridge;
