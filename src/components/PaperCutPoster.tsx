import React, { useMemo, useState } from 'react';
import { CoverTheme, WeatherParticleType } from '../types/planner';
import { MonthMasthead } from '../lib/seasonalTheme';
import { useLiquidSurface } from './LiquidSurfaceController';

interface PaperCutPosterProps {
  masthead: MonthMasthead;
  year: number;
  coverTheme: CoverTheme;
  particleOverride?: WeatherParticleType | 'auto';
  motionEnabled?: boolean;
  variant?: 'poster' | 'compact';
  className?: string;
}

const COVER_EDGE_TINT: Record<CoverTheme, string> = {
  blush: 'rgba(201, 76, 116, 0.08)',
  sage: 'rgba(62, 123, 97, 0.08)',
  oat: 'rgba(179, 106, 34, 0.08)',
  lavender: 'rgba(70, 106, 168, 0.08)',
};

// Deterministic pseudo-random helper so SSR/re-renders never jump particle positions
function seededValue(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function WeatherParticleLayer({
  particleType,
  accentHex,
  dense = false,
  animated = true,
}: {
  particleType: WeatherParticleType;
  accentHex: string;
  dense?: boolean;
  animated?: boolean;
}) {
  const count = dense
    ? particleType === 'drizzle'
      ? 24
      : particleType === 'snow'
      ? 22
      : particleType === 'petals' || particleType === 'leaves'
      ? 14
      : 16
    : particleType === 'drizzle'
    ? 12
    : 10;

  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, idx) => ({
        id: `${particleType}-${idx}`,
        left: 4 + seededValue(idx + 1) * 92,
        top: seededValue(idx + 41) * (particleType === 'sunbeams' || particleType === 'frost' ? 78 : 28),
        size: 5 + seededValue(idx + 17) * 6,
        duration:
          particleType === 'drizzle'
            ? 1.5 + seededValue(idx + 9) * 1.1
            : particleType === 'snow'
            ? 5.5 + seededValue(idx + 13) * 4.5
            : particleType === 'petals' || particleType === 'leaves'
            ? 6.5 + seededValue(idx + 23) * 4.8
            : 3.4 + seededValue(idx + 29) * 3.0,
        delay: -(seededValue(idx + 71) * 8),
      })),
    [particleType, count]
  );

  if (!animated) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-20">
      {/* Warm sunlight diagonal glow sweep for summer & morning dew */}
      {(particleType === 'sunbeams' || particleType === 'dew') && (
        <div
          className="paper-sun-ray absolute -top-1/3 left-1/4 w-1/2 h-[140%]"
          style={{
            background:
              particleType === 'sunbeams'
                ? 'linear-gradient(90deg, transparent 0%, rgba(255, 241, 198, 0.42) 50%, transparent 100%)'
                : 'linear-gradient(90deg, transparent 0%, rgba(235, 248, 224, 0.34) 50%, transparent 100%)',
          }}
        />
      )}

      {particles.map((pt) => {
        if (particleType === 'snow') {
          return (
            <span
              key={pt.id}
              className="paper-snow absolute rounded-full bg-white/95"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top}%`,
                width: `${pt.size}px`,
                height: `${pt.size}px`,
                boxShadow: '0 1px 4px rgba(90, 118, 145, 0.28)',
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            />
          );
        }

        if (particleType === 'drizzle') {
          return (
            <span
              key={pt.id}
              className="paper-drizzle absolute rounded-full"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top - 10}%`,
                width: '1.5px',
                height: `${14 + pt.size * 1.4}px`,
                background: `linear-gradient(180deg, transparent 0%, ${accentHex}AA 100%)`,
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            />
          );
        }

        if (particleType === 'petals') {
          return (
            <span
              key={pt.id}
              className="paper-petal absolute"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top}%`,
                width: `${pt.size + 2}px`,
                height: `${Math.max(4, pt.size * 0.65)}px`,
                borderRadius: '80% 10% 80% 10%',
                backgroundColor: pt.id.endsWith('0') || pt.id.endsWith('3') ? '#FBE5ED' : '#F2BACF',
                boxShadow: '0 1px 3px rgba(164, 96, 122, 0.2)',
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            />
          );
        }

        if (particleType === 'leaves') {
          const leafColors = ['#D48A5E', '#E3B26B', '#C97B6A', '#9CAE7E'];
          const color = leafColors[Math.floor(pt.left) % leafColors.length];
          return (
            <span
              key={pt.id}
              className="paper-leaf absolute"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top}%`,
                width: `${pt.size + 3}px`,
                height: `${pt.size}px`,
                borderRadius: '70% 0 70% 0',
                backgroundColor: color,
                boxShadow: '0 1px 2px rgba(92, 62, 42, 0.2)',
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            />
          );
        }

        if (particleType === 'frost') {
          return (
            <span
              key={pt.id}
              className="paper-frost absolute"
              style={{
                left: `${pt.left}%`,
                top: `${pt.top}%`,
                width: `${pt.size}px`,
                height: `${pt.size}px`,
                background: 'linear-gradient(45deg, rgba(255,255,255,0.95), rgba(204,218,238,0.85))',
                clipPath: 'polygon(50% 0%, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0% 50%, 38% 38%)',
                animationDuration: `${pt.duration}s`,
                animationDelay: `${pt.delay}s`,
              }}
            />
          );
        }

        // dew or sunbeams motes
        return (
          <span
            key={pt.id}
            className="paper-sun-mote absolute rounded-full"
            style={{
              left: `${pt.left}%`,
              top: `${pt.top}%`,
              width: `${pt.size}px`,
              height: `${pt.size}px`,
              backgroundColor:
                particleType === 'dew' ? 'rgba(224, 246, 224, 0.88)' : 'rgba(255, 246, 208, 0.92)',
              boxShadow:
                particleType === 'dew'
                  ? '0 0 8px rgba(111, 150, 86, 0.35)'
                  : '0 0 10px rgba(214, 165, 76, 0.42)',
              animationDuration: `${pt.duration}s`,
              animationDelay: `${pt.delay}s`,
            }}
          />
        );
      })}
    </div>
  );
}

export function PaperCutPoster({
  masthead,
  year,
  coverTheme,
  particleOverride = 'auto',
  motionEnabled = true,
  variant = 'poster',
  className = '',
}: PaperCutPosterProps) {
  const { prefersReducedMotion } = useLiquidSurface();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });

  const isAnimated = motionEnabled && !prefersReducedMotion;
  const activeParticle: WeatherParticleType =
    particleOverride === 'auto' ? masthead.theme.particleType : particleOverride;

  const isCompact = variant === 'compact';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isAnimated || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * (isCompact ? 4 : 6.5),
      ry: nx * (isCompact ? 4 : 6.5),
      px: nx * 10,
      py: ny * 8,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
  };

  return (
    <div
      className={`relative aspect-[4/5] w-full select-none ${className}`}
      style={{ perspective: '1200px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <div
        className={`relative h-full w-full overflow-hidden border border-[#E5DAE2] bg-[#FAF5F7] transition-transform duration-200 ease-out ${
          isCompact ? 'rounded-2xl shadow-sm' : 'rounded-[22px] book-shadow'
        }`}
        style={{
          transform: isAnimated
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
            : 'none',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Base Handcrafted 3D Paper-Cut Diorama Photo */}
        {failedSrc === masthead.theme.paperAsset ? (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
            style={{ background: masthead.mastheadGradient }}
          >
            <span className="font-display text-xl text-[#2D2430]">{masthead.name}</span>
            <span className="text-xs text-[#6C5E70] mt-1">{masthead.weatherLabel}</span>
          </div>
        ) : (
          <img
            src={masthead.theme.paperAsset}
            alt={`Handcrafted 3D paper-cut miniature bunny world for ${masthead.name}: ${masthead.weatherLabel}`}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(masthead.theme.paperAsset)}
            className={`h-full w-full object-cover object-center ${
              isAnimated ? 'paper-diorama-breath' : ''
            }`}
            style={{ filter: masthead.theme.paperFilter }}
          />
        )}

        {/* Harmonizing cover-theme wash + subtle tactile paper grain overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: `linear-gradient(180deg, ${masthead.washRgba} 0%, rgba(255,255,255,0) 36%, ${COVER_EDGE_TINT[coverTheme]} 100%)`,
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 paper-grain-overlay opacity-70" />

        {/* Subtle drifting sculpted cardstock cloud layer */}
        {isAnimated && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[14%] z-15 h-20 overflow-hidden opacity-45"
            style={{
              transform: `translate3d(${(-tilt.px * 0.6).toFixed(1)}px, ${(-tilt.py * 0.4).toFixed(1)}px, 0)`,
            }}
          >
            <div
              className="paper-cloud-drift absolute top-2 left-[8%] w-24 h-7 rounded-full bg-white/80"
              style={{
                boxShadow: '0 4px 10px rgba(96, 76, 88, 0.1)',
                animationDuration: '20s',
              }}
            />
            <div
              className="paper-cloud-drift absolute top-8 right-[10%] w-20 h-6 rounded-full bg-white/75"
              style={{
                boxShadow: '0 4px 10px rgba(96, 76, 88, 0.08)',
                animationDuration: '25s',
                animationDelay: '-8s',
              }}
            />
          </div>
        )}

        {/* Live Month/Weather Particle Overlay */}
        <WeatherParticleLayer
          particleType={activeParticle}
          accentHex={masthead.accentHex}
          dense={!isCompact}
          animated={isAnimated}
        />

        {/* Subtle Editorial Scrim so top poster typography stays crisp on every paper hue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-25 h-[36%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,252,253,0.72) 0%, rgba(255,252,253,0.34) 55%, rgba(255,252,253,0) 100%)',
          }}
        />

        {/* Minimal Travel-Poster Top Typography Layer (floats slightly in 3D parallax) */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-30 text-center transition-transform duration-200 ease-out ${
            isCompact ? 'pt-3 px-3' : 'pt-7 sm:pt-9 px-6'
          }`}
          style={{
            transform: isAnimated
              ? `translate3d(${(tilt.px * 0.55).toFixed(1)}px, ${(tilt.py * 0.45).toFixed(1)}px, 16px)`
              : 'none',
          }}
        >
          <h2
            className={`font-display leading-none tracking-[0.06em] text-[#2D2430] uppercase ${
              isCompact ? 'text-base sm:text-lg' : 'text-[28px] sm:text-[36px]'
            } ${masthead.titleClass}`}
          >
            {masthead.name}
          </h2>
          <p
            className={`font-mono-num uppercase tracking-[0.22em] font-medium ${
              isCompact ? 'text-[8px] mt-1' : 'text-[10.5px] sm:text-[11px] mt-2'
            }`}
            style={{ color: masthead.accentHex }}
          >
            {masthead.theme.posterCountry} · {year}
          </p>
          {!isCompact && (
            <p className="font-display italic text-xs sm:text-[13px] text-[#56485A] mt-1.5">
              {masthead.weatherLabel} — {masthead.caption}
            </p>
          )}
        </div>

        {/* Fine museum-poster inner cardstock frame */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-30 border border-white/55 ${
            isCompact ? 'inset-1.5 rounded-[14px]' : 'inset-3 rounded-[16px]'
          }`}
        />

        {/* Quiet bottom archival folio caption on full poster */}
        {!isCompact && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 z-30 flex items-center justify-between text-[9.5px] font-mono-num tracking-[0.14em] text-[#2D2430]/75 bg-white/62 backdrop-blur-[2px] px-3 py-1 rounded-full">
            <span>{masthead.code}</span>
            <span className="truncate mx-2">{masthead.theme.seasonName} Edition</span>
            <span>4:5 Diorama</span>
          </div>
        )}
      </div>
    </div>
  );
}
