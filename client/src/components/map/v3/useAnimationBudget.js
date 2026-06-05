import { useState, useCallback, useRef } from 'react';

const MAX_ANIMATIONS = 3;

export function useAnimationBudget() {
  const [activeSet, setActiveSet] = useState(new Set());
  const orderRef = useRef([]);

  const canAnimate = useCallback((id) => {
    return activeSet.has(id) || activeSet.size < MAX_ANIMATIONS;
  }, [activeSet]);

  const register = useCallback((id) => {
    setActiveSet((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      if (next.size >= MAX_ANIMATIONS) {
        const oldest = orderRef.current.shift();
        if (oldest) next.delete(oldest);
      }
      next.add(id);
      orderRef.current.push(id);
      return next;
    });
  }, []);

  const unregister = useCallback((id) => {
    setActiveSet((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      orderRef.current = orderRef.current.filter((x) => x !== id);
      return next;
    });
  }, []);

  return { canAnimate, register, unregister };
}
