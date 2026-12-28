import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Book, BookOpen, ChevronLeft, ChevronRight, Hand, Rotate3d } from 'lucide-react';
import { ART_ASSETS } from '../types/planner';
import { useLiquidSurface } from './LiquidSurfaceController';

export type RollSide = 'next' | 'prev';

interface Interactive3DBookProps {
  children: React.ReactNode;
  coverColor: string;
  spineColor: string;
  ribbonColor: string;
  accentColor: string;
  prevLabel: string;
  nextLabel: string;
  folioLabel?: string;
  plannerTitle?: string;
  ownerName?: string;
  coverYear?: number;
  motto?: string;
  isReaderMode?: boolean;
  showCenterBinding?: boolean;
  onTurnPrev: () => void;
  onTurnNext: () => void;
  className?: string;
  contentKey?: string | number;
}

interface RollState {
  side: RollSide;
  progress: number; // 0 (flat) -> 1 (fully turned across spine)
  dragging: boolean;
  animating: boolean;
  curlLift: number;
}

const BINDING_RING_OFFSETS = [13, 27, 41, 59, 73, 87];

export function Interactive3DBook({
  children,
  coverColor,
  spineColor,
  ribbonColor,
  accentColor,
  prevLabel,
  nextLabel,
  folioLabel,
  plannerTitle = 'Mochi Bunny',
  ownerName = 'Friend',
  coverYear = new Date().getFullYear(),
  motto,
  isReaderMode = false,
  showCenterBinding = true,
  onTurnPrev,
  onTurnNext,
  className = '',
  contentKey,
}: Interactive3DBookProps) {
  const { prefersReducedMotion } = useLiquidSurface();
  const bookRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{
    side: RollSide;
    startX: number;
    startY: number;
    bookWidth: number;
    pointerId: number;
    moved: boolean;
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  const [isClosed, setIsClosed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [tilt3D, setTilt3D] = useState(true);
  const [hoverSide, setHoverSide] = useState<RollSide | null>(null);
  const [isPressingHand, setIsPressingHand] = useState(false);
  const [roll, setRoll] = useState<RollState | null>(null);
  const [deskHoverTilt, setDeskHoverTilt] = useState({ rx: 0, ry: 0 });
  const [isEditingInside, setIsEditingInside] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const cancelAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelAnim();
  }, [cancelAnim]);

  const animateRollTo = useCallback(
    (side: RollSide, fromProgress: number, toProgress: number, shouldCommit: boolean) => {
      cancelAnim();

      if (prefersReducedMotion) {
        setRoll(null);
        setIsPressingHand(false);
        if (shouldCommit) {
          if (side === 'next') onTurnNext();
          else onTurnPrev();
        }
        return;
      }

      const startTime = performance.now();
      const distance = Math.abs(toProgress - fromProgress);
      const duration = Math.max(220, Math.min(540, 260 + distance * 320));
      let committed = false;

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - rawT, 3);
        const current = fromProgress + (toProgress - fromProgress) * eased;

        setRoll({
          side,
          progress: current,
          dragging: false,
          animating: true,
          curlLift: Math.sin(current * Math.PI),
        });

        if (shouldCommit && !committed && current >= 0.72) {
          committed = true;
          if (side === 'next') onTurnNext();
          else onTurnPrev();
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          if (shouldCommit && !committed) {
            if (side === 'next') onTurnNext();
            else onTurnPrev();
          }
          setRoll(null);
          setIsPressingHand(false);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [cancelAnim, onTurnNext, onTurnPrev, prefersReducedMotion]
  );

  const triggerClickRoll = useCallback(
    (side: RollSide) => {
      if (roll?.animating || isClosed) return;
      animateRollTo(side, 0.04, 1, true);
    },
    [animateRollTo, isClosed, roll?.animating]
  );

  const handleZonePointerDown = (side: RollSide, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (roll?.animating || isClosed) return;

    const bookEl = bookRef.current;
    if (!bookEl) return;
    const rect = bookEl.getBoundingClientRect();

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    pointerStartRef.current = {
      side,
      startX: e.clientX,
      startY: e.clientY,
      bookWidth: Math.max(320, rect.width),
      pointerId: e.pointerId,
      moved: false,
    };

    setIsPressingHand(true);
    setRoll({
      side,
      progress: 0.05,
      dragging: true,
      animating: false,
      curlLift: 0.16,
    });
  };

  const handleZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    if (Math.hypot(dx, dy) > 8) {
      start.moved = true;
    }

    const directionalDrag = start.side === 'next' ? -dx : dx;
    const span = start.bookWidth * 0.52;
    const progress = Math.max(0.02, Math.min(1, directionalDrag / span));

    setRoll({
      side: start.side,
      progress,
      dragging: true,
      animating: false,
      curlLift: Math.sin(progress * Math.PI),
    });
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    pointerStartRef.current = null;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    const currentProgress = roll?.progress ?? 0.05;

    if (!start.moved) {
      animateRollTo(start.side, 0.05, 1, true);
      return;
    }

    if (currentProgress >= 0.26) {
      animateRollTo(start.side, currentProgress, 1, true);
    } else {
      animateRollTo(start.side, currentProgress, 0, false);
    }
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktop || !tilt3D || prefersReducedMotion || isEditingInside || roll?.dragging || e.pointerType === 'touch') {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setDeskHoverTilt({
      rx: -ny * (isClosed ? 5.5 : 1.1),
      ry: nx * (isClosed ? 6.5 : 1.2),
    });
  };

  const resetDeskTilt = () => {
    setDeskHoverTilt({ rx: 0, ry: 0 });
  };

  const active3DRotateX =
    !isDesktop || !tilt3D || prefersReducedMotion || isEditingInside
      ? 0
      : (isClosed ? 4.5 : isReaderMode ? 1.6 : 0.8) + deskHoverTilt.rx;
  const active3DRotateY =
    !isDesktop || !tilt3D || prefersReducedMotion || isEditingInside ? 0 : deskHoverTilt.ry;

  const isNextRolling = roll?.side === 'next';
  const isPrevRolling = roll?.side === 'prev';
  const rollDeg = roll
    ? roll.side === 'next'
      ? -(roll.progress * 176)
      : roll.progress * 176
    : 0;

  return (
    <div className={`relative w-full ${className}`}>
      {/* Stitched Linen Desk Mat Base framing the 3D Diary Book */}
      <div
        className="relative w-full rounded-[24px] sm:rounded-[30px] p-2 sm:p-3.5 lg:p-4 border border-[#E5D8E1] diary-desk-mat"
        style={{ perspective: isDesktop ? '2400px' : 'none' }}
        onPointerMove={handleBookPointerMove}
        onPointerLeave={() => {
          resetDeskTilt();
          if (!isPressingHand) setHoverSide(null);
        }}
        onFocusCapture={(e) => {
          const tag = (e.target as HTMLElement).tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
            setIsEditingInside(true);
          }
        }}
        onBlurCapture={() => {
          setIsEditingInside(false);
        }}
      >
        {/* Subtle inner stitched mat seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-[8px] rounded-[28px] border border-dashed border-[#D7C6D2]/65"
        />

        {isClosed ? (
          /* ================= CLOSED 3D CLOTH-BOUND DIARY COVER ================= */
          <div className="relative flex flex-col items-center justify-center py-6 sm:py-8">
            {/* Grounded shadow under closed hardcover diary */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 w-[260px] sm:w-[340px] h-12 rounded-[100%]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(48, 24, 38, 0.3) 0%, rgba(48, 24, 38, 0.1) 55%, transparent 78%)',
              }}
            />

            <button
              type="button"
              data-book-hand="grab"
              onClick={() => setIsClosed(false)}
              aria-label={`Open ${plannerTitle} diary book`}
              className={`group relative w-full max-w-[300px] sm:max-w-[350px] aspect-[3/4.08] text-left focus-visible:outline-2 focus-visible:outline-offset-8 rounded-[22px] sm:rounded-[26px] ${
                prefersReducedMotion ? '' : 'animate-book-close'
              }`}
              style={{
                transform: isDesktop
                  ? `rotateX(${active3DRotateX.toFixed(2)}deg) rotateY(${active3DRotateY.toFixed(2)}deg)`
                  : 'none',
                transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Thick cream cotton-paper fore-edge visible along right side of closed diary */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[10px] bottom-[10px] -right-[13px] w-[18px] rounded-r-[12px]"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #FCF8FA 0px, #FCF8FA 1.8px, #DFD1DA 1.8px, #DFD1DA 3px)',
                  boxShadow:
                    'inset 2px 0 6px rgba(84, 54, 72, 0.18), 6px 8px 18px rgba(48, 24, 38, 0.22)',
                }}
              />

              {/* Stacked bottom paper block edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[18px] -right-[8px] -bottom-[9px] h-[14px] rounded-b-[16px]"
                style={{
                  background:
                    'repeating-linear-gradient(180deg, #FCF8FA 0px, #FCF8FA 1.8px, #DFD1DA 1.8px, #DFD1DA 3px)',
                  boxShadow: '0 8px 18px -4px rgba(48, 24, 38, 0.26)',
                }}
              />

              {/* Back hardcover board peek behind the bottom/right edges */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[4px] left-[2px] -right-[18px] -bottom-[14px] rounded-[24px] -z-10"
                style={{
                  backgroundColor: coverColor,
                  filter: 'brightness(0.84)',
                  boxShadow: '0 24px 44px -16px rgba(42, 20, 34, 0.38)',
                }}
              />

              {/* Silk bookmark ribbon tail draping from bottom of closed diary */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-11 right-[24%] w-6 h-14 z-10 shadow-sm transition-transform duration-300 group-hover:translate-y-1"
                style={{
                  backgroundColor: ribbonColor,
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%)',
                }}
              />

              {/* Front Cloth Hardcover Board */}
              <div
                className="relative h-full w-full rounded-l-[14px] rounded-r-[24px] overflow-hidden diary-cloth-texture flex flex-col justify-between p-6 sm:p-8 pl-12 sm:pl-14"
                style={{
                  background: `linear-gradient(145deg, ${coverColor} 0%, ${coverColor} 48%, ${spineColor} 145%)`,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -4px 12px rgba(42,20,34,0.22), 0 16px 32px -12px rgba(42,20,34,0.28)',
                }}
              >
                {/* Thick stitched cloth spine hinge on left */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-9 sm:w-10"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(32,16,26,0.28) 0%, rgba(255,255,255,0.18) 38%, rgba(32,16,26,0.22) 78%, rgba(255,255,255,0.16) 86%, rgba(32,16,26,0) 100%)',
                  }}
                >
                  {/* Raised bookbinding spine ribs */}
                  {[18, 50, 82].map((pct) => (
                    <span
                      key={pct}
                      className="block absolute left-0 right-1 h-[3px] rounded-full bg-white/25 shadow-xs"
                      style={{ top: `${pct}%` }}
                    />
                  ))}
                </div>

                {/* Vertical elastic diary closure band + subtle brass clasp badge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-7 sm:right-8 w-5 transition-transform duration-300 group-hover:translate-x-1"
                  style={{
                    background: `linear-gradient(90deg, rgba(32,16,26,0.18) 0%, ${ribbonColor} 22%, ${ribbonColor} 78%, rgba(32,16,26,0.22) 100%)`,
                    boxShadow: '2px 0 8px rgba(32,16,26,0.22), -2px 0 6px rgba(32,16,26,0.14)',
                  }}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="w-7 h-9 rounded-full border border-[#F5E6C4]/80 bg-gradient-to-br from-[#F7ECCF] to-[#D4B67B] shadow-sm flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7A5B2C]/65" />
                    </span>
                  </div>
                </div>

                {/* Debossed gold-foil stitched inner frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 bottom-4 left-11 right-14 rounded-[16px] border border-[#F7EED8]/45"
                />

                {/* Top Cover Foil Stamp */}
                <div className="relative z-10 pr-8">
                  <p className="font-mono-num text-[10px] tracking-[0.26em] uppercase text-[#FFF9EE]/85">
                    {coverYear} Personal Diary
                  </p>
                  <h2 className="font-display text-3xl sm:text-[34px] leading-tight text-[#FFFBF4] mt-1 tracking-tight drop-shadow-xs">
                    {plannerTitle}
                  </h2>
                </div>

                {/* Framed Bunny Watercolor Hero Illustration */}
                <div className="relative z-10 mr-8 my-2">
                  <div className="aspect-[4/3.6] w-full rounded-[20px] overflow-hidden border-[3px] border-[#FFF8EC]/85 bg-[#FAF5F7] shadow-md">
                    {coverFailed ? (
                      <div className="w-full h-full flex items-center justify-center bg-[#FAF5F7] text-[#6C5E70] font-display italic text-lg px-4 text-center">
                        {plannerTitle}
                      </div>
                    ) : (
                      <img
                        src={ART_ASSETS.coverHero}
                        alt="Fluffy cream bunny peeking over linen diary books"
                        referrerPolicy="no-referrer"
                        onError={() => setCoverFailed(true)}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                </div>

                {/* Owner Ex Libris Nameplate */}
                <div className="relative z-10 mr-8 rounded-2xl bg-[#FFFBF4]/94 border border-[#E7DAC3] px-4 py-3 shadow-xs">
                  <p className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#7D6C7C]">
                    Ex Libris · Belongs to
                  </p>
                  <p className="font-display text-base font-medium text-[#2D2430] truncate mt-0.5">
                    {ownerName || 'Friend'}
                  </p>
                  {motto && (
                    <p className="font-display italic text-[11px] text-[#6C5E70] truncate mt-0.5">
                      &ldquo;{motto}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            </button>

            <p className="mt-7 inline-flex items-center gap-1.5 text-xs text-[#6C5E70]">
              <Hand className="w-3.5 h-3.5" style={{ color: accentColor }} />
              Tap the diary cover to open
            </p>
          </div>
        ) : (
          /* ================= OPEN 3D HARDCOVER DIARY BOOK SPREAD ================= */
          <div className={`relative pt-1 pb-2 ${prefersReducedMotion ? '' : 'animate-book-open'}`}>
            {/* Grounded desk cast shadow beneath the open hardcover diary */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute inset-x-4 -bottom-2 h-14 rounded-[100%] opacity-65 transition-transform duration-300"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(52, 28, 42, 0.28) 0%, rgba(52, 28, 42, 0.1) 56%, transparent 80%)',
                transform: tilt3D && !prefersReducedMotion ? 'translateY(8px) scale(0.99)' : 'none',
              }}
            />

            {/* Tilted 3D Hardcover Diary Assembly */}
            <div
              ref={bookRef}
              className={`relative w-full transition-transform ease-out ${
                roll?.dragging ? 'duration-75' : 'duration-300'
              }`}
              style={{
                transform:
                  isDesktop && (active3DRotateX !== 0 || active3DRotateY !== 0)
                    ? `rotateX(${active3DRotateX.toFixed(2)}deg) rotateY(${active3DRotateY.toFixed(2)}deg)`
                    : 'none',
              }}
            >
              {/* Outer Cloth Hardcover Board Overhang with woven linen texture */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute -inset-x-[12px] -top-[10px] -bottom-[14px] rounded-[34px] diary-cloth-texture transition-colors duration-300"
                style={{
                  background: `linear-gradient(145deg, ${coverColor} 0%, ${spineColor} 52%, ${coverColor} 100%)`,
                  boxShadow:
                    '0 24px 48px -18px rgba(48, 26, 40, 0.36), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -4px 10px rgba(48, 24, 38, 0.24)',
                }}
              >
                <div className="absolute inset-[5px] rounded-[30px] border border-[#FFF8EC]/30" />
              </div>

              {/* Left Stacked Cotton Paper Thickness Edge (3D block) */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-[6px] bottom-[4px] -left-[8px] w-[15px] rounded-l-[12px] z-[5]"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #FCF8FA 0px, #FCF8FA 1.6px, #E1D3DC 1.6px, #E1D3DC 2.6px)',
                  boxShadow: 'inset -3px 0 6px rgba(92, 62, 82, 0.16), -2px 3px 6px rgba(48, 26, 40, 0.14)',
                }}
              />

              {/* Right Stacked Cotton Paper Thickness Edge (3D block) */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-[6px] bottom-[4px] -right-[8px] w-[15px] rounded-r-[12px] z-[5]"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #E1D3DC 0px, #E1D3DC 1px, #FCF8FA 1px, #FCF8FA 2.6px)',
                  boxShadow: 'inset 3px 0 6px rgba(92, 62, 82, 0.16), 2px 3px 6px rgba(48, 26, 40, 0.14)',
                }}
              />

              {/* Bottom stacked paper thickness rim */}
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute inset-x-[6px] -bottom-[7px] h-[9px] rounded-b-[24px] z-[4]"
                style={{
                  background:
                    'repeating-linear-gradient(180deg, #F9F4F7 0px, #F9F4F7 1.5px, #DCCCC7 1.5px, #DCCCC7 2.5px)',
                  boxShadow: '0 4px 10px -2px rgba(48, 26, 40, 0.22)',
                }}
              />

              {/* Inner Live Open-Book Spread (no preserve-3d here so nested overflow-y scrolling works everywhere) */}
              <div
                key={contentKey}
                className="relative z-10 rounded-[22px] sm:rounded-[28px] bg-white book-shadow-3d"
              >
                {children}

                {/* AUTHENTIC DIARY BOOK CENTER BINDING (replaces flat middle line) */}
                {showCenterBinding && (
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-20 z-[18]"
                >
                  {/* Deep concave curved center valley shadow */}
                  <div className="absolute inset-0 diary-center-valley" />

                  {/* Crisp center diary fold seam */}
                  <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#3A2331]/28" />

                  {/* Top & Bottom woven headband cloth caps */}
                  <div
                    className="absolute -top-[4px] left-1/2 -translate-x-1/2 w-9 h-[7px] rounded-t-sm shadow-xs"
                    style={{
                      background: `repeating-linear-gradient(90deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                    }}
                  />
                  <div
                    className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-9 h-[7px] rounded-b-sm shadow-xs"
                    style={{
                      background: `repeating-linear-gradient(90deg, ${coverColor} 0px, ${coverColor} 3px, #FFF6E8 3px, #FFF6E8 5px)`,
                    }}
                  />

                  {/* Subtle continuous silk bookmark cord tucked inside the valley */}
                  <div
                    className="absolute inset-y-0 left-[calc(50%+3px)] w-[3px] opacity-80"
                    style={{
                      background: `linear-gradient(90deg, rgba(0,0,0,0.12), ${ribbonColor}, rgba(255,255,255,0.22))`,
                    }}
                  />

                  {/* 6 Sewn Diary Binding Rings & Recessed Margin Eyelets */}
                  {BINDING_RING_OFFSETS.map((pct) => (
                    <div
                      key={pct}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-between w-[42px]"
                      style={{ top: `${pct}%` }}
                    >
                      {/* Left punched margin eyelet */}
                      <span
                        className="w-[7px] h-[7px] rounded-full bg-[#3A2633]/45 shrink-0"
                        style={{
                          boxShadow: 'inset 0 1px 2px rgba(24,12,20,0.55), 0 0 0 1px rgba(255,255,255,0.7)',
                        }}
                      />
                      {/* Champagne brass-tone curved diary binding ring spanning the middle */}
                      <span
                        className="absolute left-[4px] right-[4px] h-[5px] rounded-full"
                        style={{
                          background:
                            'linear-gradient(180deg, #FBF3DF 0%, #DFC89A 45%, #A68A5B 100%)',
                          boxShadow:
                            '0 2px 3px rgba(48, 28, 38, 0.3), inset 0 1px 0 rgba(255,255,255,0.85)',
                        }}
                      />
                      {/* Right punched margin eyelet */}
                      <span
                        className="w-[7px] h-[7px] rounded-full bg-[#3A2633]/45 shrink-0"
                        style={{
                          boxShadow: 'inset 0 1px 2px rgba(24,12,20,0.55), 0 0 0 1px rgba(255,255,255,0.7)',
                        }}
                      />
                    </div>
                  ))}
                </div>
                )}

                {/* Dynamic shadow cast onto underlying pages while rolling a leaf */}
                {roll && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[28px] z-30"
                    style={{
                      background: isNextRolling
                        ? `linear-gradient(90deg, rgba(45,30,40,0) 35%, rgba(45,30,40,${(
                            0.24 * Math.sin(roll.progress * Math.PI)
                          ).toFixed(3)}) 52%, rgba(45,30,40,${(
                            0.12 * (1 - roll.progress)
                          ).toFixed(3)}) 100%)`
                        : `linear-gradient(270deg, rgba(45,30,40,0) 35%, rgba(45,30,40,${(
                            0.24 * Math.sin(roll.progress * Math.PI)
                          ).toFixed(3)}) 52%, rgba(45,30,40,${(
                            0.12 * (1 - roll.progress)
                          ).toFixed(3)}) 100%)`,
                    }}
                  />
                )}

                {/* Physical 3D Rolling Paper Leaf */}
                {roll && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 z-40 w-1/2 ${
                      isNextRolling
                        ? 'left-1/2 origin-left rounded-r-[28px]'
                        : 'left-0 origin-right rounded-l-[28px]'
                    }`}
                    style={{
                      transformStyle: 'preserve-3d',
                      transform: `perspective(2200px) rotateY(${rollDeg.toFixed(2)}deg)`,
                      boxShadow: `${isNextRolling ? '-' : ''}${Math.round(
                        12 + roll.curlLift * 24
                      )}px 6px ${Math.round(24 + roll.curlLift * 28)}px rgba(46, 26, 38, ${(
                        0.18 +
                        roll.curlLift * 0.22
                      ).toFixed(2)})`,
                    }}
                  >
                    <div
                      className={`absolute inset-0 border border-[#E6DAE2] ${
                        isNextRolling ? 'rounded-r-[28px]' : 'rounded-l-[28px]'
                      }`}
                      style={{
                        backfaceVisibility: 'hidden',
                        background: isNextRolling
                          ? 'linear-gradient(90deg, #EDE3EA 0%, #FFFFFF 22%, #FFFDFE 65%, #F2E8EE 100%)'
                          : 'linear-gradient(270deg, #EDE3EA 0%, #FFFFFF 22%, #FFFDFE 65%, #F2E8EE 100%)',
                      }}
                    >
                      <div
                        className="absolute inset-0 rounded-[inherit]"
                        style={{
                          background: `linear-gradient(${
                            isNextRolling ? '90deg' : '270deg'
                          }, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) ${Math.round(
                            28 + roll.curlLift * 34
                          )}%, rgba(112,84,102,0.12) 100%)`,
                        }}
                      />
                      <div className="h-full flex flex-col justify-between p-8 opacity-75">
                        <span className="font-mono-num text-[10px] tracking-[0.2em] uppercase text-[#7C6D80]">
                          {isNextRolling ? 'Turning forward' : 'Turning back'}
                        </span>
                        <div className="border-y border-[#EFE6EC] py-6 text-center">
                          <p className="font-display italic text-2xl text-[#2D2430]">
                            {isNextRolling ? nextLabel : prevLabel}
                          </p>
                          <p className="text-[11px] font-mono-num text-[#7C6D80] mt-1">
                            {Math.round(roll.progress * 100)}% rolled
                          </p>
                        </div>
                        <span className="font-mono-num text-[10px] text-[#8A7B90] text-right">
                          {folioLabel || plannerTitle}
                        </span>
                      </div>
                    </div>

                    <div
                      className={`absolute inset-0 border border-[#E6DAE2] paper-dotgrid ${
                        isNextRolling ? 'rounded-l-[28px]' : 'rounded-r-[28px]'
                      }`}
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        background: isNextRolling
                          ? 'linear-gradient(270deg, #EEE4EC 0%, #FFFFFF 28%, #FAF5F8 100%)'
                          : 'linear-gradient(90deg, #EEE4EC 0%, #FFFFFF 28%, #FAF5F8 100%)',
                      }}
                    >
                      <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                        <p
                          className="font-mono-num text-[10px] uppercase tracking-[0.2em]"
                          style={{ color: accentColor }}
                        >
                          Opening page
                        </p>
                        <p className="font-display italic text-3xl text-[#2D2430] mt-2">
                          {isNextRolling ? nextLabel : prevLabel}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* LEFT Interactive Hand-Grab Edge Zone + Lifted Curled Paper Corner */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Press and roll left page back to ${prevLabel}`}
                  data-book-hand={isPressingHand && isPrevRolling ? 'grabbing' : 'grab'}
                  onPointerEnter={() => setHoverSide('prev')}
                  onPointerLeave={() => {
                    if (!isPressingHand) setHoverSide(null);
                  }}
                  onPointerDown={(e) => handleZonePointerDown('prev', e)}
                  onPointerMove={handleZonePointerMove}
                  onPointerUp={finishPointerDrag}
                  onPointerCancel={finishPointerDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerClickRoll('prev');
                    }
                  }}
                  className="hidden md:block absolute inset-y-6 left-0 w-9 lg:w-10 z-30 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 rounded-l-[24px]"
                  title={`Click or press & drag to roll back to ${prevLabel}`}
                >
                  <div
                    className={`absolute inset-y-0 left-0 w-full rounded-l-[24px] transition-opacity duration-200 ${
                      hoverSide === 'prev' ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(169, 134, 156, 0.14) 0%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  aria-label={`Roll back to ${prevLabel}`}
                  data-book-hand={isPressingHand && isPrevRolling ? 'grabbing' : 'grab'}
                  onMouseEnter={() => setHoverSide('prev')}
                  onMouseLeave={() => setHoverSide(null)}
                  onClick={() => triggerClickRoll('prev')}
                  className="hidden sm:flex items-end justify-start absolute bottom-0 left-0 z-30 w-14 h-14 rounded-bl-[28px] overflow-hidden group focus-visible:outline-2"
                >
                  <span
                    className={`block transition-all duration-200 origin-bottom-left ${
                      hoverSide === 'prev'
                        ? 'w-11 h-11 opacity-100'
                        : 'w-7 h-7 opacity-65 group-hover:w-11 group-hover:h-11'
                    }`}
                    style={{
                      background:
                        'linear-gradient(45deg, #E8DCE4 0%, #FFFFFF 46%, #F3E9EF 50%, transparent 51%)',
                      boxShadow: '2px -2px 8px rgba(68, 42, 58, 0.14)',
                    }}
                  />
                </button>

                {/* RIGHT Interactive Hand-Grab Edge Zone + Lifted Curled Paper Corner */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Press and roll right page forward to ${nextLabel}`}
                  data-book-hand={isPressingHand && isNextRolling ? 'grabbing' : 'grab'}
                  onPointerEnter={() => setHoverSide('next')}
                  onPointerLeave={() => {
                    if (!isPressingHand) setHoverSide(null);
                  }}
                  onPointerDown={(e) => handleZonePointerDown('next', e)}
                  onPointerMove={handleZonePointerMove}
                  onPointerUp={finishPointerDrag}
                  onPointerCancel={finishPointerDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerClickRoll('next');
                    }
                  }}
                  className="hidden md:block absolute inset-y-6 right-0 w-9 lg:w-10 z-30 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 rounded-r-[24px]"
                  title={`Click or press & drag to roll forward to ${nextLabel}`}
                >
                  <div
                    className={`absolute inset-y-0 right-0 w-full rounded-r-[24px] transition-opacity duration-200 ${
                      hoverSide === 'next' ? 'opacity-100' : 'opacity-0'
                    }`}
                    style={{
                      background:
                        'linear-gradient(270deg, rgba(169, 134, 156, 0.14) 0%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  aria-label={`Roll forward to ${nextLabel}`}
                  data-book-hand={isPressingHand && isNextRolling ? 'grabbing' : 'grab'}
                  onMouseEnter={() => setHoverSide('next')}
                  onMouseLeave={() => setHoverSide(null)}
                  onClick={() => triggerClickRoll('next')}
                  className="hidden sm:flex items-end justify-end absolute bottom-0 right-0 z-30 w-14 h-14 rounded-br-[28px] overflow-hidden group focus-visible:outline-2"
                >
                  <span
                    className={`block transition-all duration-200 origin-bottom-right ${
                      hoverSide === 'next'
                        ? 'w-11 h-11 opacity-100'
                        : 'w-7 h-7 opacity-65 group-hover:w-11 group-hover:h-11'
                    }`}
                    style={{
                      background:
                        'linear-gradient(315deg, #E8DCE4 0%, #FFFFFF 46%, #F3E9EF 50%, transparent 51%)',
                      boxShadow: '-2px -2px 8px rgba(68, 42, 58, 0.14)',
                    }}
                  />
                </button>

                {/* Silk ribbon tail draping slightly under the bottom center spine */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 w-5 h-10 z-20 rounded-b-xs shadow-sm"
                  style={{
                    backgroundColor: ribbonColor,
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Tactile 3D Book Control Strip */}
      <div className="mt-2.5 sm:mt-3 flex items-center justify-between gap-2 px-0.5 text-xs text-[#6C5E70]">
        {isClosed ? (
          <div className="w-full flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-book-hand="grab"
              onClick={() => setIsClosed(false)}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 h-8 sm:h-9 rounded-full text-white font-medium shadow-xs transition-opacity hover:opacity-92 whitespace-nowrap"
              style={{ backgroundColor: accentColor }}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open diary book
            </button>

            <button
              type="button"
              onClick={() => setTilt3D((t) => !t)}
              aria-pressed={tilt3D}
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border text-[11px] font-medium transition-colors whitespace-nowrap"
              style={
                tilt3D
                  ? { backgroundColor: '#FAF5F7', borderColor: accentColor, color: '#2D2430' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#6C5E70' }
              }
            >
              <Rotate3d className="w-3.5 h-3.5" style={{ color: tilt3D ? accentColor : '#7A6B7F' }} />
              {tilt3D ? '3D Desk On' : 'Flat View'}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              data-book-hand="grab"
              onClick={() => triggerClickRoll('prev')}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 h-8 rounded-full bg-white border border-[#E5DAE2] text-[#2D2430] font-medium hover:bg-[#F7F1F5] transition-colors whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="sm:hidden">Prev</span>
              <span className="hidden sm:inline">Roll to {prevLabel}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsClosed(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-full bg-white border border-[#E5DAE2] text-[11px] font-medium text-[#2D2430] hover:bg-[#F7F1F5] transition-colors whitespace-nowrap shrink-0"
              >
                <Book className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span className="sm:hidden">Close</span>
                <span className="hidden sm:inline">Close book</span>
              </button>

              <button
                type="button"
                onClick={() => setTilt3D((t) => !t)}
                aria-pressed={tilt3D}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 h-8 rounded-full border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
                style={
                  tilt3D
                    ? { backgroundColor: '#FAF5F7', borderColor: accentColor, color: '#2D2430' }
                    : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#6C5E70' }
                }
              >
                <Rotate3d className="w-3.5 h-3.5" style={{ color: tilt3D ? accentColor : '#7A6B7F' }} />
                {tilt3D ? '3D Desk On' : 'Flat View'}
              </button>
            </div>

            <button
              type="button"
              data-book-hand="grab"
              onClick={() => triggerClickRoll('next')}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 h-8 rounded-full bg-white border border-[#E5DAE2] text-[#2D2430] font-medium hover:bg-[#F7F1F5] transition-colors whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">Next</span>
              <span className="hidden sm:inline">Roll to {nextLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
