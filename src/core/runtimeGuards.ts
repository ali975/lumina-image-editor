import { FileGuardError, formatBytes } from './fileGuards.ts';

export interface RuntimeGuardBudget {
  label: string;
  timeoutMs: number;
  memoryBytes: number;
}

export interface RuntimeGuard {
  readonly budget: RuntimeGuardBudget;
  readonly startedAt: number;
  checkpoint: (phase: string, estimatedBytes?: number) => void;
}

const now = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }

  return Date.now();
};

export const IMPORT_EXPORT_RUNTIME_BUDGETS = {
  psdMetadata: {
    label: 'PSD metadata parse',
    timeoutMs: 750,
    memoryBytes: 768 * 1024 * 1024,
  },
  tiffMetadata: {
    label: 'TIFF metadata parse',
    timeoutMs: 750,
    memoryBytes: 768 * 1024 * 1024,
  },
  projectSnapshot: {
    label: 'Project snapshot read',
    timeoutMs: 1_250,
    memoryBytes: 384 * 1024 * 1024,
  },
  rasterImport: {
    label: 'Raster image import',
    timeoutMs: 5_000,
    memoryBytes: 768 * 1024 * 1024,
  },
  rasterExport: {
    label: 'Raster export',
    timeoutMs: 8_000,
    memoryBytes: 768 * 1024 * 1024,
  },
} as const;

export const createRuntimeGuard = (budget: RuntimeGuardBudget): RuntimeGuard => {
  const startedAt = now();

  return {
    budget,
    startedAt,
    checkpoint(phase, estimatedBytes = 0) {
      if (estimatedBytes > budget.memoryBytes) {
        throw new FileGuardError(
          `${budget.label} exceeded memory budget during ${phase} (${formatBytes(estimatedBytes)}; limit ${formatBytes(budget.memoryBytes)}).`,
        );
      }

      const elapsedMs = now() - startedAt;
      if (elapsedMs > budget.timeoutMs) {
        throw new FileGuardError(
          `${budget.label} exceeded timeout during ${phase} (${elapsedMs.toFixed(1)}ms; limit ${budget.timeoutMs}ms).`,
        );
      }
    },
  };
};

export const estimateRgbaBytes = (width: number, height: number) => width * height * 4;

export const withTimeout = async <T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new FileGuardError(`${label} exceeded timeout (${timeoutMs}ms).`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
};
