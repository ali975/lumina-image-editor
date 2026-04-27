const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

export interface SnapshotIntegrity {
  algorithm: 'fnv1a-32';
  checksum: string;
}

export const checksumText = (value: string) => {
  let hash = FNV_OFFSET;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
};

export const createSnapshotIntegrity = (payload: unknown): SnapshotIntegrity => ({
  algorithm: 'fnv1a-32',
  checksum: checksumText(JSON.stringify(payload)),
});

export const verifySnapshotIntegrity = (payload: unknown, integrity?: SnapshotIntegrity | null) => {
  if (!integrity) {
    return;
  }

  if (integrity.algorithm !== 'fnv1a-32') {
    throw new Error(`Unsupported snapshot checksum algorithm: ${String(integrity.algorithm)}`);
  }

  const actual = createSnapshotIntegrity(payload).checksum;
  if (actual !== integrity.checksum) {
    throw new Error('Snapshot checksum mismatch. The file may be incomplete or modified.');
  }
};
