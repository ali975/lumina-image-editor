export const TARGET_FRAME_MS = 1000 / 60;
export const LONG_FRAME_MS = 50;

export interface FrameBudgetStats {
  lastFrameMs: number;
  averageFrameMs: number;
  jankCount: number;
  longFrameCount: number;
  sampledFrames: number;
}

export const createFrameBudgetTracker = () => {
  let previousTimestamp: number | null = null;
  let sampledFrames = 0;
  let averageFrameMs = 0;
  let jankCount = 0;
  let longFrameCount = 0;

  return {
    recordFrame(timestamp: number): FrameBudgetStats | null {
      if (previousTimestamp === null) {
        previousTimestamp = timestamp;
        return null;
      }

      const lastFrameMs = Math.max(0, timestamp - previousTimestamp);
      previousTimestamp = timestamp;
      sampledFrames += 1;
      averageFrameMs += (lastFrameMs - averageFrameMs) / sampledFrames;

      if (lastFrameMs > TARGET_FRAME_MS * 1.5) {
        jankCount += 1;
      }

      if (lastFrameMs > LONG_FRAME_MS) {
        longFrameCount += 1;
      }

      return {
        lastFrameMs,
        averageFrameMs,
        jankCount,
        longFrameCount,
        sampledFrames,
      };
    },
  };
};
