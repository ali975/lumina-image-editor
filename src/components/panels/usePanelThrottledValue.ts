import { useEffect, useState } from 'react';
import { PANEL_PERFORMANCE_POLICY } from '../../core/panelPerformancePolicy';

export const usePanelThrottledValue = <T,>(value: T, throttleMs = PANEL_PERFORMANCE_POLICY.panelUpdateThrottleMs) => {
  const [throttledValue, setThrottledValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setThrottledValue(value);
    }, throttleMs);

    return () => window.clearTimeout(timer);
  }, [throttleMs, value]);

  return throttledValue;
};
