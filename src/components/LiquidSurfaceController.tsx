import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type FlipDirection = 'forward' | 'backward' | 'none';

interface LiquidSurfaceContextValue {
  prefersReducedMotion: boolean;
  pageFlipDir: FlipDirection;
  pageFlipId: number;
  monthFlipDir: FlipDirection;
  monthFlipId: number;
  surfaceSheenKey: number;
  triggerPageFlip: (direction: FlipDirection) => void;
  triggerMonthFlip: (direction: FlipDirection) => void;
}

const LiquidSurfaceContext = createContext<LiquidSurfaceContextValue>({
  prefersReducedMotion: false,
  pageFlipDir: 'none',
  pageFlipId: 0,
  monthFlipDir: 'none',
  monthFlipId: 0,
  surfaceSheenKey: 0,
  triggerPageFlip: () => {},
  triggerMonthFlip: () => {},
});

interface LiquidSurfaceProviderProps {
  enabled: boolean;
  children: React.ReactNode;
}

export function LiquidSurfaceController({ enabled, children }: LiquidSurfaceProviderProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [pageFlipDir, setPageFlipDir] = useState<FlipDirection>('none');
  const [pageFlipId, setPageFlipId] = useState(0);
  const [monthFlipDir, setMonthFlipDir] = useState<FlipDirection>('none');
  const [monthFlipId, setMonthFlipId] = useState(0);
  const [surfaceSheenKey, setSurfaceSheenKey] = useState(0);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const canAnimate = enabled && !prefersReducedMotion;

  const triggerPageFlip = useCallback(
    (direction: FlipDirection) => {
      if (!canAnimate || direction === 'none') {
        setPageFlipDir('none');
        return;
      }
      setPageFlipDir(direction);
      setPageFlipId((n) => n + 1);
      setSurfaceSheenKey((n) => n + 1);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setPageFlipDir('none');
      }, 360);
    },
    [canAnimate]
  );

  const triggerMonthFlip = useCallback(
    (direction: FlipDirection) => {
      if (!canAnimate || direction === 'none') {
        setMonthFlipDir('none');
        return;
      }
      setMonthFlipDir(direction);
      setMonthFlipId((n) => n + 1);
      setSurfaceSheenKey((n) => n + 1);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setMonthFlipDir('none');
      }, 380);
    },
    [canAnimate]
  );

  return (
    <LiquidSurfaceContext.Provider
      value={{
        prefersReducedMotion: !canAnimate,
        pageFlipDir,
        pageFlipId,
        monthFlipDir,
        monthFlipId,
        surfaceSheenKey,
        triggerPageFlip,
        triggerMonthFlip,
      }}
    >
      {children}
    </LiquidSurfaceContext.Provider>
  );
}

export function useLiquidSurface(): LiquidSurfaceContextValue {
  return useContext(LiquidSurfaceContext);
}
