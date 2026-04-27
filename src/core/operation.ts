export class OperationCancelledError extends Error {
  constructor(label: string) {
    super(`${label} was cancelled`);
    this.name = 'OperationCancelledError';
  }
}

export interface OperationProgress {
  id: string;
  label: string;
  phase: string;
  progress: number;
}

export interface OperationSignal {
  id: string;
  label: string;
  readonly cancelled: boolean;
  report: (phase: string, progress: number) => void;
  throwIfCancelled: () => void;
}

export interface OperationController {
  signal: OperationSignal;
  cancel: () => void;
}

let operationCounter = 0;

export const createOperationController = (
  label: string,
  onProgress?: (progress: OperationProgress) => void,
): OperationController => {
  let cancelled = false;
  const id = `op-${Date.now().toString(36)}-${(++operationCounter).toString(36)}`;

  const signal: OperationSignal = {
    id,
    label,
    get cancelled() {
      return cancelled;
    },
    report(phase, progress) {
      onProgress?.({
        id,
        label,
        phase,
        progress: Math.max(0, Math.min(1, progress)),
      });
    },
    throwIfCancelled() {
      if (cancelled) {
        throw new OperationCancelledError(label);
      }
    },
  };

  return {
    signal,
    cancel: () => {
      cancelled = true;
    },
  };
};

export const isOperationCancelled = (error: unknown) => error instanceof OperationCancelledError;
