import type { OperationController } from './operation';
import { createOperationController } from './operation';

export interface ViewportUpdate {
  zoom?: number;
  panX?: number;
  panY?: number;
}

export interface ViewportQueueJob {
  documentId: string;
  viewport: ViewportUpdate;
  signal: OperationController['signal'];
}

type FrameScheduler = (callback: () => void) => number;
type FrameCanceller = (handle: number) => void;

const defaultScheduleFrame: FrameScheduler = (callback) => {
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(() => callback());
  }

  return globalThis.setTimeout(callback, 0) as unknown as number;
};

const defaultCancelFrame: FrameCanceller = (handle) => {
  if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(handle);
    return;
  }

  globalThis.clearTimeout(handle);
};

export class ViewportPriorityQueue {
  private pendingByDocument = new Map<string, { viewport: ViewportUpdate; controller: OperationController }>();
  private frameHandle: number | null = null;
  private readonly runJob: (job: ViewportQueueJob) => void;
  private readonly scheduleFrame: FrameScheduler;
  private readonly cancelFrame: FrameCanceller;

  constructor(
    runJob: (job: ViewportQueueJob) => void,
    scheduleFrame: FrameScheduler = defaultScheduleFrame,
    cancelFrame: FrameCanceller = defaultCancelFrame,
  ) {
    this.runJob = runJob;
    this.scheduleFrame = scheduleFrame;
    this.cancelFrame = cancelFrame;
  }

  enqueue(documentId: string, viewport: ViewportUpdate) {
    const existing = this.pendingByDocument.get(documentId);
    existing?.controller.cancel();

    this.pendingByDocument.set(documentId, {
      viewport: {
        ...existing?.viewport,
        ...viewport,
      },
      controller: createOperationController('Pan/Zoom viewport update'),
    });

    if (this.frameHandle === null) {
      this.frameHandle = this.scheduleFrame(() => this.flush());
    }
  }

  flush() {
    if (this.frameHandle !== null) {
      this.cancelFrame(this.frameHandle);
      this.frameHandle = null;
    }

    const jobs = [...this.pendingByDocument.entries()];
    this.pendingByDocument.clear();
    jobs.forEach(([documentId, { viewport, controller }]) => {
      if (!controller.signal.cancelled) {
        this.runJob({ documentId, viewport, signal: controller.signal });
      }
    });
  }

  getPendingCount() {
    return this.pendingByDocument.size;
  }
}
