import { useState, useCallback, useRef } from 'react';

// ASTRA 01_design_system.md & 02_motion_interaction.md: max 8 simultaneous pulses
const MAX_ANIMATIONS = 8;

export function useAnimationBudget(maxAnimations = MAX_ANIMATIONS) {
  const [activeSet, setActiveSet] = useState(new Set());
  const orderRef = useRef([]);

  const canAnimate = useCallback((id) => {
    return activeSet.has(id) || activeSet.size < maxAnimations;
  }, [activeSet, maxAnimations]);

  const register = useCallback((id) => {
    setActiveSet((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      while (next.size >= maxAnimations) {
        const oldest = orderRef.current.shift();
        if (!oldest) break;
        next.delete(oldest);
      }
      next.add(id);
      orderRef.current.push(id);
      return next;
    });
  }, [maxAnimations]);

  const unregister = useCallback((id) => {
    setActiveSet((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      orderRef.current = orderRef.current.filter((x) => x !== id);
      return next;
    });
  }, []);

  return { canAnimate, register, unregister, maxAnimations };
}
