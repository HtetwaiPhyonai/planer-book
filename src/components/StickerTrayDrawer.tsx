import { useState } from 'react';
import { X, Sparkles, Stamp, Coffee, Sun, Moon, Flower2, CloudRain, Gift } from 'lucide-react';
import { ART_ASSETS } from '../types/planner';

export interface StickerCatalogItem {
  id: string;
  title: string;
  category: 'stamps' | 'seasonal' | 'icons';
  src: string;
  description: string;
}

export const STICKER_CATALOG: StickerCatalogItem[] = [
  {
    id: 'st_tea',
    title: 'Morning Tea',
    category: 'stamps',
    src: ART_ASSETS.stickerTea,
    description: 'Cozy ceramic teacup and steam',
  },
  {
    id: 'st_garden',
    title: 'Garden Carrot',
    category: 'stamps',
    src: ART_ASSETS.stickerGarden,
    description: 'Fresh little vegetable harvest',
  },
  {
    id: 'st_moon',
    title: 'Sleepy Moon',
    category: 'stamps',
    src: ART_ASSETS.stickerMoon,
    description: 'Starry night rest and peace',
  },
  {
    id: 'st_spring',
    title: 'Spring Blossom',
    category: 'seasonal',
    src: ART_ASSETS.monthMarBreeze,
    description: 'Gentle sakura breeze',
  },
  {
    id: 'st_rain',
    title: 'Rain Showers',
    category: 'seasonal',
    src: ART_ASSETS.monthAprRain,
    description: 'Cozy rainy day droplets',
  },
  {
    id: 'st_sun',
    title: 'Summer Meadow',
    category: 'seasonal',
    src: ART_ASSETS.monthAugMeadow,
    description: 'Sunny clover field',
  },
  {
    id: 'st_autumn',
    title: 'Autumn Harvest',
    category: 'seasonal',
    src: ART_ASSETS.monthOctHarvest,
    description: 'Golden maple leaves',
  },
  {
    id: 'st_winter',
    title: 'Snowflake Tea',
    category: 'seasonal',
    src: ART_ASSETS.monthJanFrostTea,
    description: 'Warm morning frost',
  },
  {
    id: 'st_hydrangea',
    title: 'Hydrangea Bloom',
    category: 'seasonal',
    src: ART_ASSETS.monthJunHydrangea,
    description: 'Soft pastel petals',
  },
];

interface StickerTrayDrawerProps {
  open: boolean;
  onClose: () => void;
  onPlaceSticker: (item: { src: string; title: string }) => void;
  accentColor: string;
  softColor: string;
}

export function StickerTrayDrawer({
  open,
  onClose,
  onPlaceSticker,
  accentColor,
  softColor,
}: StickerTrayDrawerProps) {
  const [activeTab, setActiveTab] = useState<'stamps' | 'seasonal' | 'icons'>('stamps');

  if (!open) return null;

  const filteredItems = STICKER_CATALOG.filter((item) => item.category === activeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sticker tray and stamp drawer"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#2C334D]/30 backdrop-blur-[3px] p-4 flex items-end sm:items-center justify-center animate-page-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] rounded-[30px] bg-white border border-[#E5E3F0] shadow-[0_28px_72px_-24px_rgba(64,72,118,0.32)] overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Drawer Header */}
        <div
          className="px-6 py-4 border-b border-[#ECEAF3] flex items-center justify-between"
          style={{
            background: `radial-gradient(ellipse at 15% 0%, ${softColor} 0%, rgba(255,255,255,0) 75%)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs"
              style={{ backgroundColor: accentColor }}
            >
              <Stamp className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#7A6B7F]">
                Mochi Bunny Stationery
              </p>
              <h2 className="font-display text-lg font-medium text-[#2A2937] leading-tight">
                Sticker Tray &amp; Stamp Drawer
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sticker drawer"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6F6B82] hover:text-[#2A2937] hover:bg-white/90 hover:shadow-xs transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-6 pt-4 pb-2 border-b border-[#F0EDF6] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('stamps')}
            className={`px-4 h-9 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'stamps'
                ? 'bg-[#FAF5F7] border shadow-xs text-[#2A2937]'
                : 'text-[#68647B] hover:text-[#2A2937] bg-transparent'
            }`}
            style={activeTab === 'stamps' ? { borderColor: accentColor } : undefined}
          >
            🐰 Bunny Stamps
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('seasonal')}
            className={`px-4 h-9 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'seasonal'
                ? 'bg-[#FAF5F7] border shadow-xs text-[#2A2937]'
                : 'text-[#68647B] hover:text-[#2A2937] bg-transparent'
            }`}
            style={activeTab === 'seasonal' ? { borderColor: accentColor } : undefined}
          >
            🌸 Seasonal Art
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('icons')}
            className={`px-4 h-9 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'icons'
                ? 'bg-[#FAF5F7] border shadow-xs text-[#2A2937]'
                : 'text-[#68647B] hover:text-[#2A2937] bg-transparent'
            }`}
            style={activeTab === 'icons' ? { borderColor: accentColor } : undefined}
          >
            ✨ Icons &amp; Badges
          </button>
        </div>

        {/* Sticker / Stamp Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {activeTab === 'icons' ? (
            <>
              {[
                { title: 'Morning Tea', icon: Coffee, desc: 'Cozy warm cup' },
                { title: 'Sunshine', icon: Sun, desc: 'Sunny day' },
                { title: 'Sleepy Moon', icon: Moon, desc: 'Night peace' },
                { title: 'Blossom Petal', icon: Flower2, desc: 'Spring blossom' },
                { title: 'Raindrop', icon: CloudRain, desc: 'Gentle showers' },
                { title: 'Gift Box', icon: Gift, desc: 'Little surprise' },
              ].map((iconItem) => {
                const IconComponent = iconItem.icon;
                return (
                  <button
                    key={iconItem.title}
                    type="button"
                    onClick={() => {
                      onPlaceSticker({
                        src: ART_ASSETS.stickerTea,
                        title: iconItem.title,
                      });
                      onClose();
                    }}
                    className="group rounded-2xl p-3 border border-[#EBE4ED] bg-[#FAF7F9] hover:bg-white hover:border-[#D4BECB] hover:shadow-[0_8px_20px_-10px_rgba(70,42,58,0.18)] transition-all flex flex-col items-center text-center gap-2"
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform"
                      style={{ backgroundColor: accentColor }}
                    >
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#2D2430]">{iconItem.title}</p>
                      <p className="text-[10px] text-[#7A6B7F] mt-0.5">{iconItem.desc}</p>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onPlaceSticker({
                    src: item.src,
                    title: item.title,
                  });
                  onClose();
                }}
                className="group rounded-2xl p-3 border border-[#EBE4ED] bg-[#FAF7F9] hover:bg-white hover:border-[#D4BECB] hover:shadow-[0_8px_20px_-10px_rgba(70,42,58,0.18)] transition-all flex flex-col items-center text-center gap-2.5"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-white p-1.5 border border-[#F0E8EF] shadow-xs group-hover:scale-105 transition-transform">
                  <img
                    src={item.src}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center rounded-lg mix-blend-multiply"
                  />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#2D2430]">{item.title}</p>
                  <p className="text-[10px] text-[#7A6B7F] mt-0.5 truncate">{item.description}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Footer instruction */}
        <div className="px-6 py-3.5 bg-[#FAF7F9] border-t border-[#ECEAF3] flex items-center justify-between text-xs text-[#7A6B7F]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
            Click any sticker or stamp to place it onto today&apos;s planner spread.
          </span>
        </div>
      </div>
    </div>
  );
}
