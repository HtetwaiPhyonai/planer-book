import { CloudRain, Coffee, Flame, Headphones, Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import {
  AMBIENT_PRESETS,
  AMBIENT_SOUNDS,
  AmbientSoundId,
  useAmbientAudio,
} from '../lib/ambientAudio';

interface AmbientSoundPlayerProps {
  accentColor: string;
  softColor: string;
  compact?: boolean;
}

const SOUND_ICONS: Record<AmbientSoundId, typeof CloudRain> = {
  rain: CloudRain,
  cafe: Coffee,
  fireplace: Flame,
  lofi: Music,
};

function EqualizerBars({ color }: { color: string }) {
  return (
    <span aria-hidden="true" className="inline-flex h-3 items-end gap-[2px]">
      <span
        className="w-[2.5px] rounded-full animate-pulse"
        style={{ backgroundColor: color, height: '45%', animationDuration: '900ms' }}
      />
      <span
        className="w-[2.5px] rounded-full animate-pulse"
        style={{ backgroundColor: color, height: '95%', animationDuration: '650ms' }}
      />
      <span
        className="w-[2.5px] rounded-full animate-pulse"
        style={{ backgroundColor: color, height: '65%', animationDuration: '1100ms' }}
      />
    </span>
  );
}

export function AmbientSoundPlayer({
  accentColor,
  softColor,
  compact = false,
}: AmbientSoundPlayerProps) {
  const {
    activeSounds,
    lastMix,
    levels,
    volume,
    isMuted,
    isPlaying,
    toggleSound,
    applyPreset,
    toggleResumeOrStop,
    setMasterVolume,
    setSoundLevel,
    toggleMute,
  } = useAmbientAudio();

  const statusText = (() => {
    if (!isPlaying) return 'Tap a sound to layer';
    if (isMuted || volume === 0) return 'Muted · playing silently';
    if (activeSounds.length === 1) {
      const sound = AMBIENT_SOUNDS.find((s) => s.id === activeSounds[0]);
      return sound ? `Playing · ${sound.label}` : 'Playing';
    }
    return `Mixing ${activeSounds.length} cozy layers`;
  })();

  if (compact) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Headphones className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
            <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#7A6B7F] truncate">
              Ambient sound
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleResumeOrStop}
              aria-label={isPlaying ? 'Pause ambient sounds' : 'Play last ambient mix'}
              title={isPlaying ? 'Pause all' : `Play ${lastMix.length > 1 ? 'last mix' : lastMix[0]}`}
              className="w-6 h-6 rounded-lg border border-[#E5DAE2] bg-white flex items-center justify-center text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-2.5 h-2.5" style={{ color: accentColor }} />
              ) : (
                <Play className="w-2.5 h-2.5 ml-0.5" style={{ color: accentColor }} />
              )}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute ambient sounds' : 'Mute ambient sounds'}
              title={isMuted ? 'Unmute' : 'Mute'}
              className="w-6 h-6 rounded-lg border border-[#E5DAE2] bg-white flex items-center justify-center text-[#5E564E] hover:bg-[#F5EEF3] transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3 h-3 text-[#8A7B90]" />
              ) : (
                <Volume2 className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {AMBIENT_SOUNDS.map((sound) => {
            const Icon = SOUND_ICONS[sound.id];
            const active = activeSounds.includes(sound.id);
            return (
              <button
                key={sound.id}
                type="button"
                onClick={() => toggleSound(sound.id)}
                aria-pressed={active}
                title={sound.subtitle}
                className="flex items-center justify-between gap-1.5 px-2.5 h-9 rounded-xl border text-[11px] font-medium transition-all min-w-0"
                style={
                  active
                    ? {
                        backgroundColor: softColor,
                        borderColor: accentColor,
                        color: '#2D2430',
                      }
                    : {
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5DAE2',
                        color: '#5E564E',
                      }
                }
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Icon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: active ? accentColor : '#7A6B7F' }}
                  />
                  <span className="truncate">{sound.shortLabel}</span>
                </span>
                {active && !isMuted && volume > 0 && <EqualizerBars color={accentColor} />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] px-2.5 py-1.5">
          <span className="font-mono-num text-[9.5px] uppercase tracking-[0.08em] text-[#7A6B7F] shrink-0">
            Vol
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={isMuted ? 0 : volume}
            onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
            aria-label="Master ambient volume"
            className="w-full h-1.5 rounded-full cursor-pointer"
            style={{ accentColor }}
          />
          <span className="font-mono-num text-[10px] text-[#5E564E] w-7 text-right shrink-0">
            {Math.round((isMuted ? 0 : volume) * 100)}%
          </span>
        </div>

        <p className="text-[10.5px] text-[#7A6B7F] leading-snug truncate">{statusText}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E5DAE2] bg-[#FAF5F7]/75 p-4 sm:p-5 space-y-4">
      {/* Header & Master Volume */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={toggleResumeOrStop}
            aria-label={isPlaying ? 'Pause all ambient sounds' : 'Resume last ambient mix'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 transition-opacity hover:opacity-92 shadow-xs"
            style={{ backgroundColor: accentColor }}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-[#2D2430] truncate">
                {isPlaying ? 'Cozy soundscape active' : 'Ready to play'}
              </p>
              {isPlaying && !isMuted && volume > 0 && <EqualizerBars color={accentColor} />}
            </div>
            <p className="text-xs text-[#5E564E] truncate">{statusText}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-center">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute ambient sounds' : 'Mute ambient sounds'}
            className="w-8 h-8 rounded-xl border border-[#E5DAE2] bg-white flex items-center justify-center text-[#5E564E] hover:bg-[#F5EEF3] transition-colors shrink-0"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4 text-[#8A7B90]" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <div className="flex items-center gap-2 rounded-xl bg-white border border-[#E5DAE2] px-3 h-8">
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={isMuted ? 0 : volume}
              onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
              aria-label="Master ambient volume"
              className="w-24 sm:w-28 h-1.5 rounded-full cursor-pointer"
              style={{ accentColor }}
            />
            <span className="font-mono-num text-[11px] text-[#5E564E] w-8 text-right">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Sound Cards with Per-Layer Mixing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {AMBIENT_SOUNDS.map((sound) => {
          const Icon = SOUND_ICONS[sound.id];
          const active = activeSounds.includes(sound.id);
          const layerLevel = levels[sound.id];

          return (
            <div
              key={sound.id}
              className="rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-3"
              style={
                active
                  ? {
                      backgroundColor: '#FFFFFF',
                      borderColor: accentColor,
                      boxShadow: '0 6px 18px -10px rgba(45,36,48,0.18)',
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5DAE2',
                    }
              }
            >
              <button
                type="button"
                onClick={() => toggleSound(sound.id)}
                aria-pressed={active}
                className="text-left w-full space-y-2.5 focus:outline-none"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors"
                    style={{
                      backgroundColor: active ? softColor : '#FAF5F7',
                      color: active ? accentColor : '#7A6B7F',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className="w-7 h-7 rounded-full border flex items-center justify-center transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: softColor,
                            borderColor: accentColor,
                            color: accentColor,
                          }
                        : {
                            backgroundColor: '#FAF5F7',
                            borderColor: '#E5DAE2',
                            color: '#5E564E',
                          }
                    }
                  >
                    {active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-medium text-[#2D2430] flex items-center gap-2">
                    <span>{sound.label}</span>
                    {active && !isMuted && volume > 0 && <EqualizerBars color={accentColor} />}
                  </p>
                  <p className="text-[11px] text-[#5E564E] mt-0.5 leading-snug">
                    {sound.subtitle}
                  </p>
                </div>
              </button>

              {/* Individual Layer Volume Slider */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#EFE7EE]">
                <span className="font-mono-num text-[9.5px] uppercase tracking-[0.08em] text-[#8A7B90]">
                  Mix
                </span>
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.02"
                  value={layerLevel}
                  onChange={(e) => setSoundLevel(sound.id, parseFloat(e.target.value))}
                  aria-label={`${sound.label} layer volume`}
                  className="w-full h-1.5 rounded-full cursor-pointer"
                  style={{ accentColor, opacity: active ? 1 : 0.45 }}
                />
                <span className="font-mono-num text-[10px] text-[#5E564E] w-7 text-right">
                  {Math.round(layerLevel * 100)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Cozy Presets */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#7A6B7F] mr-1">
          Presets
        </span>
        {AMBIENT_PRESETS.map((preset) => {
          const isActivePreset =
            activeSounds.length === preset.sounds.length &&
            preset.sounds.every((id) => activeSounds.includes(id));

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              aria-pressed={isActivePreset}
              className="px-3 h-7 rounded-full border text-[11px] font-medium transition-colors whitespace-nowrap"
              style={
                isActivePreset
                  ? {
                      backgroundColor: softColor,
                      borderColor: accentColor,
                      color: '#2D2430',
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5DAE2',
                      color: '#5E564E',
                    }
              }
            >
              {preset.label}
            </button>
          );
        })}
        {isPlaying && (
          <button
            type="button"
            onClick={toggleResumeOrStop}
            className="ml-auto px-3 h-7 rounded-full text-[11px] font-medium text-[#5E564E] hover:bg-[#EFE7EE] transition-colors whitespace-nowrap"
          >
            Stop all
          </button>
        )}
      </div>
    </div>
  );
}
