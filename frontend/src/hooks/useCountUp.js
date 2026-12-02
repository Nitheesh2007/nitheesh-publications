import { useEffect, useState } from 'react';

export default function useCountUp(target, durationMs = 700) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (typeof target !== 'number' || Number.isNaN(target)) {
      return;
    }
    const startVal = 0;
    const startTime = performance.now();
    let frameId;

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return typeof target === 'number' ? display : '—';
}
