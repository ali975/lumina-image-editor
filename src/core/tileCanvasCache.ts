import { isSensitiveContentModeEnabled } from './privacy.ts';

export interface TileGridEntry {
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TileCacheLedgerEntry {
  key: string;
  bytes: number;
  lastUsedAt: number;
}

export interface TileCanvasSurface {
  width: number;
  height: number;
}

export interface TileCanvasCachePolicy {
  tileSize: number;
  maxMemoryEntries: number;
  maxMemoryBytes: number;
  maxDiskEntries: number;
  maxDiskBytes: number;
  databaseName: string;
  databaseVersion: number;
  storeName: string;
}

interface TileCanvasRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TilePersistenceRecord<TPayload = Blob> {
  id: string;
  width: number;
  height: number;
  bytes: number;
  updatedAt: number;
  payload: TPayload;
}

export interface TilePersistenceAdapter<TPayload = Blob> {
  isAvailable(): Promise<boolean>;
  readTile(id: string): Promise<TilePersistenceRecord<TPayload> | null>;
  writeTile(record: TilePersistenceRecord<TPayload>): Promise<void>;
}

export interface TileCanvasBackend<TCanvas extends TileCanvasSurface = HTMLCanvasElement, TPayload = Blob> {
  createCanvas(width: number, height: number): TCanvas;
  cloneCanvas(source: TCanvas): TCanvas;
  blit(target: TCanvas, source: TCanvas, x: number, y: number): boolean;
  blitRegion(target: TCanvas, source: TCanvas, sourceRect: TileCanvasRect, destinationRect: TileCanvasRect): boolean;
  serialize(canvas: TCanvas): Promise<TPayload>;
  deserialize(payload: TPayload, width: number, height: number): Promise<TCanvas>;
}

type IndexedDbTileRecord = TilePersistenceRecord<Blob>;

interface RuntimeTileEntry<TCanvas extends TileCanvasSurface> {
  canvas: TCanvas;
  bytes: number;
  lastUsedAt: number;
}

interface RuntimeTileCanvasCacheOptions<TCanvas extends TileCanvasSurface, TPayload> {
  canvasBackend?: TileCanvasBackend<TCanvas, TPayload>;
  persistence?: TilePersistenceAdapter<TPayload>;
  now?: () => number;
}

export const TILE_CANVAS_CACHE_POLICY: TileCanvasCachePolicy = {
  tileSize: 256,
  maxMemoryEntries: 96,
  maxMemoryBytes: 48 * 1024 * 1024,
  maxDiskEntries: 160,
  maxDiskBytes: 96 * 1024 * 1024,
  databaseName: 'lumina-tile-cache',
  databaseVersion: 1,
  storeName: 'tiles',
};

const createDomCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const cloneDomCanvas = (source: HTMLCanvasElement) => {
  const canvas = createDomCanvas(source.width, source.height);
  const context = canvas.getContext('2d');
  if (context) {
    context.drawImage(source, 0, 0);
  }
  return canvas;
};

const loadImageFromBlob = (blob: Blob) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode cached tile blob'));
    };
    image.src = objectUrl;
  });

const canvasToBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      reject(new Error('Failed to serialize tile canvas'));
    }, 'image/png');
  });

const DOM_TILE_CANVAS_BACKEND: TileCanvasBackend<HTMLCanvasElement, Blob> = {
  createCanvas: createDomCanvas,
  cloneCanvas: cloneDomCanvas,
  blit(target, source, x, y) {
    const context = target.getContext('2d');
    if (!context) {
      return false;
    }

    context.drawImage(source, x, y);
    return true;
  },
  blitRegion(target, source, sourceRect, destinationRect) {
    const context = target.getContext('2d');
    if (!context) {
      return false;
    }

    context.drawImage(
      source,
      sourceRect.x,
      sourceRect.y,
      sourceRect.width,
      sourceRect.height,
      destinationRect.x,
      destinationRect.y,
      destinationRect.width,
      destinationRect.height,
    );
    return true;
  },
  serialize: canvasToBlob,
  async deserialize(payload, width, height) {
    const image = await loadImageFromBlob(payload);
    const canvas = createDomCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to restore tile canvas');
    }

    context.drawImage(image, 0, 0, width, height);
    return canvas;
  },
};

const openTileCacheDatabase = (policy: TileCanvasCachePolicy) =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(policy.databaseName, policy.databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(policy.storeName)) {
        database.createObjectStore(policy.storeName, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Tile cache database open failed'));
  });

const getAllIndexedDbTiles = async (database: IDBDatabase, storeName: string) =>
  new Promise<IndexedDbTileRecord[]>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).getAll();
    request.onsuccess = () => resolve((request.result as IndexedDbTileRecord[]) ?? []);
    request.onerror = () => reject(request.error ?? new Error('Tile cache enumeration failed'));
  });

const deleteIndexedDbTiles = async (database: IDBDatabase, storeName: string, keys: string[]) => {
  if (keys.length === 0) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    keys.forEach((key) => {
      store.delete(key);
    });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Tile cache prune failed'));
  });
};

const readIndexedDbTile = async (database: IDBDatabase, storeName: string, id: string) =>
  new Promise<IndexedDbTileRecord | null>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).get(id);
    request.onsuccess = () => resolve((request.result as IndexedDbTileRecord | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error('Tile cache read failed'));
  });

const writeIndexedDbTile = async (database: IDBDatabase, storeName: string, record: IndexedDbTileRecord) => {
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Tile cache write failed'));
  });
};

export const estimateTileByteSize = (width: number, height: number) => Math.max(1, width * height * 4);

export const buildTileGrid = (
  width: number,
  height: number,
  tileSize = TILE_CANVAS_CACHE_POLICY.tileSize,
): TileGridEntry[] => {
  const tilesX = Math.max(1, Math.ceil(width / tileSize));
  const tilesY = Math.max(1, Math.ceil(height / tileSize));
  const tiles: TileGridEntry[] = [];

  for (let tileY = 0; tileY < tilesY; tileY += 1) {
    for (let tileX = 0; tileX < tilesX; tileX += 1) {
      const x = tileX * tileSize;
      const y = tileY * tileSize;
      tiles.push({
        tileX,
        tileY,
        x,
        y,
        width: Math.max(1, Math.min(tileSize, width - x)),
        height: Math.max(1, Math.min(tileSize, height - y)),
      });
    }
  }

  return tiles;
};

export const buildTileCacheEntryKey = (compositeKey: string, tile: Pick<TileGridEntry, 'tileX' | 'tileY'>) =>
  `${compositeKey}:tile:${tile.tileX}:${tile.tileY}`;

export const planTileEvictions = (
  entries: TileCacheLedgerEntry[],
  maxEntries: number,
  maxBytes: number,
) => {
  const sorted = [...entries].sort((left, right) => left.lastUsedAt - right.lastUsedAt);
  const evictions: string[] = [];
  let totalBytes = sorted.reduce((sum, entry) => sum + entry.bytes, 0);
  let totalEntries = sorted.length;

  while (totalEntries > maxEntries || totalBytes > maxBytes) {
    const entry = sorted.shift();
    if (!entry) {
      break;
    }

    evictions.push(entry.key);
    totalEntries -= 1;
    totalBytes -= entry.bytes;
  }

  return evictions;
};

class IndexedDbTilePersistence implements TilePersistenceAdapter<Blob> {
  private databasePromise: Promise<IDBDatabase> | null = null;
  private disabled = false;
  private readonly policy: TileCanvasCachePolicy;

  constructor(policy: TileCanvasCachePolicy) {
    this.policy = policy;
  }

  async isAvailable() {
    if (this.disabled || isSensitiveContentModeEnabled() || typeof window === 'undefined' || !window.indexedDB) {
      return false;
    }

    try {
      await this.getDatabase();
      return true;
    } catch {
      this.disabled = true;
      return false;
    }
  }

  async readTile(id: string) {
    if (!(await this.isAvailable())) {
      return null;
    }

    try {
      const database = await this.getDatabase();
      const record = await readIndexedDbTile(database, this.policy.storeName, id);
      if (!record) {
        return null;
      }

      const nextRecord = {
        ...record,
        updatedAt: Date.now(),
      };
      await writeIndexedDbTile(database, this.policy.storeName, nextRecord);
      return nextRecord;
    } catch {
      this.disabled = true;
      return null;
    }
  }

  async writeTile(record: TilePersistenceRecord<Blob>) {
    if (!(await this.isAvailable())) {
      return;
    }

    try {
      const database = await this.getDatabase();
      await writeIndexedDbTile(database, this.policy.storeName, record);
      await this.prune(database);
    } catch {
      this.disabled = true;
    }
  }

  private async getDatabase() {
    if (!this.databasePromise) {
      this.databasePromise = openTileCacheDatabase(this.policy);
    }
    return this.databasePromise;
  }

  private async prune(database: IDBDatabase) {
    const records = await getAllIndexedDbTiles(database, this.policy.storeName);
    const evictions = planTileEvictions(
      records.map((record) => ({
        key: record.id,
        bytes: record.bytes,
        lastUsedAt: record.updatedAt,
      })),
      this.policy.maxDiskEntries,
      this.policy.maxDiskBytes,
    );

    if (evictions.length > 0) {
      await deleteIndexedDbTiles(database, this.policy.storeName, evictions);
    }
  }
}

export class RuntimeTileCanvasCache<
  TCanvas extends TileCanvasSurface = HTMLCanvasElement,
  TPayload = Blob,
> {
  private readonly memoryEntries = new Map<string, RuntimeTileEntry<TCanvas>>();
  private readonly policy: TileCanvasCachePolicy;
  private readonly canvasBackend: TileCanvasBackend<TCanvas, TPayload>;
  private readonly diskPersistence: TilePersistenceAdapter<TPayload>;
  private readonly now: () => number;
  private memoryBytes = 0;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(
    policy: TileCanvasCachePolicy = TILE_CANVAS_CACHE_POLICY,
    options: RuntimeTileCanvasCacheOptions<TCanvas, TPayload> = {},
  ) {
    this.policy = policy;
    this.canvasBackend =
      options.canvasBackend ?? (DOM_TILE_CANVAS_BACKEND as unknown as TileCanvasBackend<TCanvas, TPayload>);
    this.diskPersistence =
      options.persistence ?? (new IndexedDbTilePersistence(this.policy) as unknown as TilePersistenceAdapter<TPayload>);
    this.now = options.now ?? Date.now;
  }

  async getCanvas(compositeKey: string, width: number, height: number) {
    const canvas = this.canvasBackend.createCanvas(width, height);
    const tiles = buildTileGrid(width, height, this.policy.tileSize);
    const missingTiles: TileGridEntry[] = [];

    for (const tile of tiles) {
      const tileKey = buildTileCacheEntryKey(compositeKey, tile);
      const memoryTile = this.memoryEntries.get(tileKey);
      if (!memoryTile) {
        missingTiles.push(tile);
        continue;
      }

      this.touchMemoryEntry(tileKey, memoryTile);
      if (!this.canvasBackend.blit(canvas, memoryTile.canvas, tile.x, tile.y)) {
        return null;
      }
    }

    if (missingTiles.length === 0) {
      return canvas;
    }

    if (!(await this.diskPersistence.isAvailable())) {
      return null;
    }

    for (const tile of missingTiles) {
      const tileKey = buildTileCacheEntryKey(compositeKey, tile);
      const persisted = await this.diskPersistence.readTile(tileKey);
      if (!persisted) {
        return null;
      }

      const tileCanvas = await this.canvasBackend.deserialize(persisted.payload, tile.width, tile.height);
      this.putMemoryTile(tileKey, tileCanvas);
      if (!this.canvasBackend.blit(canvas, tileCanvas, tile.x, tile.y)) {
        return null;
      }
    }

    return canvas;
  }

  putCanvas(compositeKey: string, canvas: TCanvas) {
    const tiles = buildTileGrid(canvas.width, canvas.height, this.policy.tileSize);
    const persistenceTasks: Array<Promise<void>> = [];

    for (const tile of tiles) {
      const tileKey = buildTileCacheEntryKey(compositeKey, tile);
      const tileCanvas = this.canvasBackend.createCanvas(tile.width, tile.height);
      const copied = this.canvasBackend.blitRegion(
        tileCanvas,
        canvas,
        {
          x: tile.x,
          y: tile.y,
          width: tile.width,
          height: tile.height,
        },
        {
          x: 0,
          y: 0,
          width: tile.width,
          height: tile.height,
        },
      );
      if (!copied) {
        continue;
      }

      this.putMemoryTile(tileKey, tileCanvas);
      persistenceTasks.push(this.persistTile(tileKey, tileCanvas));
    }

    this.writeQueue = this.writeQueue
      .then(async () => {
        await Promise.all(persistenceTasks);
      })
      .catch(() => undefined);
  }

  async flush() {
    await this.writeQueue;
  }

  clearMemory() {
    this.memoryEntries.clear();
    this.memoryBytes = 0;
  }

  getMemoryEntryKeys() {
    return [...this.memoryEntries.keys()];
  }

  getMemoryBytes() {
    return this.memoryBytes;
  }

  private async persistTile(tileKey: string, tileCanvas: TCanvas) {
    if (!(await this.diskPersistence.isAvailable())) {
      return;
    }

    const payload = await this.canvasBackend.serialize(tileCanvas);
    await this.diskPersistence.writeTile({
      id: tileKey,
      width: tileCanvas.width,
      height: tileCanvas.height,
      bytes: estimateTileByteSize(tileCanvas.width, tileCanvas.height),
      updatedAt: this.now(),
      payload,
    });
  }

  private putMemoryTile(tileKey: string, tileCanvas: TCanvas) {
    const clonedCanvas = this.canvasBackend.cloneCanvas(tileCanvas);
    const nextEntry: RuntimeTileEntry<TCanvas> = {
      canvas: clonedCanvas,
      bytes: estimateTileByteSize(clonedCanvas.width, clonedCanvas.height),
      lastUsedAt: this.now(),
    };

    const existing = this.memoryEntries.get(tileKey);
    if (existing) {
      this.memoryBytes -= existing.bytes;
      this.memoryEntries.delete(tileKey);
    }

    this.memoryEntries.set(tileKey, nextEntry);
    this.memoryBytes += nextEntry.bytes;
    this.pruneMemory();
  }

  private touchMemoryEntry(tileKey: string, entry: RuntimeTileEntry<TCanvas>) {
    this.memoryEntries.delete(tileKey);
    this.memoryEntries.set(tileKey, {
      ...entry,
      lastUsedAt: this.now(),
    });
  }

  private pruneMemory() {
    const evictions = planTileEvictions(
      [...this.memoryEntries.entries()].map(([key, entry]) => ({
        key,
        bytes: entry.bytes,
        lastUsedAt: entry.lastUsedAt,
      })),
      this.policy.maxMemoryEntries,
      this.policy.maxMemoryBytes,
    );

    for (const key of evictions) {
      const entry = this.memoryEntries.get(key);
      if (!entry) {
        continue;
      }

      this.memoryEntries.delete(key);
      this.memoryBytes -= entry.bytes;
    }
  }
}

export const documentTileCanvasCache =
  typeof window === 'undefined' || !window.document
    ? null
    : new RuntimeTileCanvasCache();
