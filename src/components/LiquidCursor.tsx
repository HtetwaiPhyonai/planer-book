import { useEffect, useRef } from 'react';
import { CursorStyle } from '../types/planner';

interface LiquidCursorProps {
  styleMode: CursorStyle;
  accentColor: string;
}

interface BlobNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const NODE_COUNT = 6;
const BASE_SIZES = [26, 22, 18, 14, 10, 7];

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, [role="button"], [data-liquid], label, select, summary, input[type="checkbox"], input[type="radio"]'
    )
  );
}

function isTextInputTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input[type="text"], input[type="search"], textarea'));
}

function isBookHandTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('[data-book-hand]'));
}

function shouldSuppressRipple(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('input, textarea, button.rounded-full, button.rounded-lg, [data-liquid-no-ripple]')
  );
}

export function LiquidCursor({ styleMode, accentColor }: LiquidCursorProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const rippleLayerRef = useRef<HTMLDivElement | null>(null);
  const blobRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const active = styleMode !== 'off' && !prefersReduced && isFinePointer;

    if (active) {
      document.documentElement.setAttribute('data-liquid-active', 'true');
    } else {
      document.documentElement.removeAttribute('data-liquid-active');
    }

    // Spawn expanding watercolor ripple on pointer down (works on both desktop and touch)
    const handleRipple = (e: PointerEvent) => {
      if (
        styleMode === 'off' ||
        prefersReduced ||
        shouldSuppressRipple(e.target) ||
        !rippleLayerRef.current
      ) return;
      const ripple = document.createElement('span');
      ripple.className = 'liquid-ripple pointer-events-none fixed rounded-full';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      ripple.style.width = '40px';
      ripple.style.height = '40px';
      const rippleColor =
        styleMode === 'dew'
          ? 'rgba(70, 125, 168, 0.36)'
          : styleMode === 'pearl'
          ? 'rgba(130, 102, 120, 0.28)'
          : `${accentColor}55`;
      ripple.style.border = `1.5px solid ${rippleColor}`;
      ripple.style.background =
        styleMode === 'pearl'
          ? 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, transparent 72%)'
          : `radial-gradient(circle, ${rippleColor} 0%, transparent 72%)`;
      rippleLayerRef.current.appendChild(ripple);
      window.setTimeout(() => {
        ripple.remove();
      }, 720);
    };

    window.addEventListener('pointerdown', handleRipple, { passive: true });

    if (!active) {
      return () => {
        window.removeEventListener('pointerdown', handleRipple);
        document.documentElement.removeAttribute('data-liquid-active');
      };
    }

    let pointerX = window.innerWidth * 0.5;
    let pointerY = window.innerHeight * 0.4;
    let visible = false;
    let hovering = false;
    let pressing = false;
    let overText = false;
    let overBookHand = false;
    let overCrispTarget = false;
    let hoverScale = 1;

    const nodes: BlobNode[] = Array.from({ length: NODE_COUNT }, () => ({
      x: pointerX,
      y: pointerY,
      vx: 0,
      vy: 0,
    }));

    const handleMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!visible) {
        visible = true;
        nodes.forEach((n) => {
          n.x = pointerX;
          n.y = pointerY;
          n.vx = 0;
          n.vy = 0;
        });
      }
      overCrispTarget = shouldSuppressRipple(e.target);
      hovering = isInteractiveTarget(e.target) && !overCrispTarget;
      overText = isTextInputTarget(e.target);
      overBookHand = isBookHandTarget(e.target);
    };

    const handleDown = () => {
      pressing = true;
    };

    const handleUp = () => {
      pressing = false;
    };

    const handleLeave = () => {
      visible = false;
    };

    const handleEnter = () => {
      visible = true;
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    let rafId = 0;

    const animate = () => {
      const targetScale = overBookHand
        ? 0.35
        : overCrispTarget
        ? 1
        : pressing
        ? 0.78
        : overText
        ? 0.45
        : hovering
        ? 1.52
        : 1;
      hoverScale += (targetScale - hoverScale) * 0.18;

      // Head node chases pointer with crisp silky spring
      const lead = nodes[0];
      const dx = pointerX - lead.x;
      const dy = pointerY - lead.y;
      lead.vx = (lead.vx + dx * 0.34) * 0.56;
      lead.vy = (lead.vy + dy * 0.34) * 0.56;
      lead.x += lead.vx;
      lead.y += lead.vy;

      // Trailing liquid droplets chase predecessor node
      for (let i = 1; i < NODE_COUNT; i += 1) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const followFactor = Math.max(0.24, 0.44 - i * 0.032);
        curr.x += (prev.x - curr.x) * followFactor;
        curr.y += (prev.y - curr.y) * followFactor;
      }

      // Compute velocity stretch angle for organic liquid squash-and-stretch
      const speed = Math.min(28, Math.hypot(lead.vx, lead.vy));
      const angle = Math.atan2(lead.vy, lead.vx);
      const stretchX = 1 + speed * 0.024;
      const stretchY = Math.max(0.72, 1 - speed * 0.014);

      if (layerRef.current) {
        layerRef.current.style.opacity = !visible ? '0' : overBookHand ? '0.28' : '1';
      }

      for (let i = 0; i < NODE_COUNT; i += 1) {
        const el = blobRefs.current[i];
        if (!el) continue;
        const size = BASE_SIZES[i];
        const node = nodes[i];
        if (i === 0) {
          el.style.transform = `translate3d(${node.x - size / 2}px, ${node.y - size / 2}px, 0) rotate(${angle}rad) scale(${stretchX * hoverScale}, ${stretchY * hoverScale})`;
        } else {
          const tailScale = hovering ? Math.max(0.4, 0.8 - i * 0.08) : 1;
          el.style.transform = `translate3d(${node.x - size / 2}px, ${node.y - size / 2}px, 0) scale(${tailScale})`;
        }
      }

      if (ringRef.current) {
        const ringSize = hovering ? 46 : pressing ? 24 : 34;
        ringRef.current.style.width = `${ringSize}px`;
        ringRef.current.style.height = `${ringSize}px`;
        ringRef.current.style.opacity = overText ? '0.2' : hovering ? '0.9' : '0.45';
        ringRef.current.style.transform = `translate3d(${lead.x - ringSize / 2}px, ${lead.y - ringSize / 2}px, 0)`;
      }

      if (dotRef.current) {
        const dotSize = overText ? 3 : pressing ? 5 : 6;
        dotRef.current.style.width = `${dotSize}px`;
        dotRef.current.style.height = `${dotSize}px`;
        dotRef.current.style.transform = `translate3d(${pointerX - dotSize / 2}px, ${pointerY - dotSize / 2}px, 0)`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerdown', handleRipple);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
      document.documentElement.removeAttribute('data-liquid-active');
    };
  }, [styleMode, accentColor]);

  const blobFill =
    styleMode === 'dew'
      ? 'rgba(92, 152, 188, 0.56)'
      : styleMode === 'pearl'
      ? 'rgba(255, 255, 255, 0.72)'
      : `${accentColor}66`;

  const ringBorder =
    styleMode === 'dew'
      ? 'rgba(70, 125, 168, 0.52)'
      : styleMode === 'pearl'
      ? 'rgba(130, 102, 120, 0.45)'
      : `${accentColor}80`;

  return (
    <>
      {/* Expanding click / tap ripples */}
      <div
        ref={rippleLayerRef}
        className="pointer-events-none fixed inset-0 z-[9996] overflow-hidden"
        aria-hidden="true"
      />

      {styleMode !== 'off' && (
        <div
          ref={layerRef}
          className="pointer-events-none fixed inset-0 z-[9998] hidden md:block transition-opacity duration-200"
          style={{ opacity: 0 }}
          aria-hidden="true"
        >
          {/* SVG gooey metaball filter for true liquid droplet merging */}
          <svg className="absolute w-0 h-0" aria-hidden="true">
            <defs>
              <filter id="mochi-liquid-goo">
                <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
                  result="goo"
                />
                <feComposite in="SourceGraphic" in2="goo" operator="atop" />
              </filter>
            </defs>
          </svg>

          {/* Liquid metaball droplet chain */}
          <div
            className="absolute inset-0"
            style={
              styleMode === 'pearl'
                ? undefined
                : { filter: 'url(#mochi-liquid-goo)' }
            }
          >
            {BASE_SIZES.map((size, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  blobRefs.current[idx] = el;
                }}
                className="fixed top-0 left-0 rounded-full will-change-transform"
                style={{
                  width: `${size}px`,
                  height: `${size}px`,
                  background:
                    styleMode === 'pearl'
                      ? idx === 0
                        ? 'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.92), rgba(244,230,238,0.45) 70%)'
                        : 'rgba(232, 210, 224, 0.34)'
                      : blobFill,
                  border:
                    styleMode === 'pearl' && idx === 0
                      ? '1px solid rgba(201, 76, 116, 0.32)'
                      : 'none',
                  boxShadow:
                    styleMode === 'pearl' && idx === 0
                      ? 'inset 0 2px 5px rgba(255,255,255,0.95), 0 4px 12px rgba(96,62,82,0.14)'
                      : 'none',
                }}
              />
            ))}
          </div>

          {/* Crisp specular lens ring */}
          <div
            ref={ringRef}
            className="fixed top-0 left-0 rounded-full will-change-transform transition-[width,height,opacity] duration-150 ease-out"
            style={{
              width: '34px',
              height: '34px',
              border: `1.25px solid ${ringBorder}`,
              background:
                styleMode === 'pearl'
                  ? 'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.55) 0%, transparent 65%)'
                  : 'transparent',
            }}
          />

          {/* Tiny precise center droplet bead */}
          <div
            ref={dotRef}
            className="fixed top-0 left-0 rounded-full will-change-transform"
            style={{
              width: '6px',
              height: '6px',
              backgroundColor:
                styleMode === 'dew'
                  ? '#466AA8'
                  : styleMode === 'pearl'
                  ? '#2D2430'
                  : accentColor,
              boxShadow: '0 0 0 1.5px rgba(255,255,255,0.85)',
            }}
          />
        </div>
      )}
    </>
  );
}
