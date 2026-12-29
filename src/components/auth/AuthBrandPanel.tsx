import { BookOpen, CalendarHeart, Cloud, Sparkles } from 'lucide-react';
import { ART_ASSETS } from '../../types/planner';
import { AuthScreen } from './types';

interface AuthBrandPanelProps {
  screen: AuthScreen;
  plannerTitle?: string;
}

const PANEL_COPY: Record<
  AuthScreen,
  {
    eyebrow: string;
    heading: string;
    body: string;
    image: string;
    imageAlt: string;
    sticker: string;
    stickerCaption: string;
  }
> = {
  login: {
    eyebrow: '365-Day Planner',
    heading: 'A quiet corner for gentle days.',
    body: 'Open your illustrated daily book, check off small priorities, and keep every memory tucked away in your own account.',
    image: ART_ASSETS.coverHero,
    imageAlt: 'Watercolor bunny peeking over pastel linen planner books',
    sticker: ART_ASSETS.stickerTea,
    stickerCaption: 'Morning tea & fresh pages',
  },
  register: {
    eyebrow: 'New Chapter',
    heading: 'Start a planner book of your own.',
    body: 'Create a private space for daily spreads, weekly intentions, yearly goals, and cozy habits—synced cleanly across your devices.',
    image: ART_ASSETS.monthMarBreeze,
    imageAlt: 'Watercolor bunny under gentle spring blossom breeze',
    sticker: ART_ASSETS.stickerGarden,
    stickerCaption: 'New year, soft intentions',
  },
  forgot: {
    eyebrow: 'Account Recovery',
    heading: 'We’ll help you back inside.',
    body: 'Enter the email address for your planner account and we’ll send a secure password reset link straight to your inbox.',
    image: ART_ASSETS.monthJanFrostTea,
    imageAlt: 'Watercolor bunny sipping warm tea on a peaceful winter morning',
    sticker: ART_ASSETS.stickerMoon,
    stickerCaption: 'Safe & private cloud sync',
  },
};

export function AuthBrandPanel({ screen, plannerTitle = 'Mochi Bunny Planner' }: AuthBrandPanelProps) {
  const copy = PANEL_COPY[screen];

  return (
    <div className="relative flex flex-col justify-between p-6 sm:p-8 lg:p-9 bg-gradient-to-br from-[#EEF5FC] via-[#F5F1FB] to-[#FBF5EA] border-b lg:border-b-0 lg:border-r border-[#E4E1EE] overflow-hidden">
      {/* Soft watercolor cloud blooms */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[#DCEAFB]/65 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-12 w-64 h-64 rounded-full bg-[#E9E0F7]/70 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 rounded-full bg-[#FBF2E1]/55 blur-2xl"
      />

      {/* Brand Wordmark */}
      <div className="relative z-10 flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-2xl bg-white/90 border border-[#DFDCEA] shadow-[0_6px_16px_-10px_rgba(70,106,168,0.3)] flex items-center justify-center">
          <BookOpen className="w-4 h-4 text-[#4B70AD]" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-base font-medium text-[#2D2C3A] leading-tight truncate">
            {plannerTitle}
          </p>
          <p className="font-mono-num text-[9.5px] tracking-[0.14em] text-[#6F6B82]">
            {copy.eyebrow}
          </p>
        </div>
      </div>

      {/* Watercolor Bunny Hero Card */}
      <div className="relative z-10 my-6 lg:my-8">
        <div className="relative mx-auto max-w-[290px] sm:max-w-[310px] rounded-[26px] bg-white/85 p-2.5 border border-white shadow-[0_20px_48px_-22px_rgba(72,70,112,0.28)]">
          <div className="aspect-[4/3] lg:aspect-[4/4.2] w-full rounded-[20px] overflow-hidden bg-[#FAF6F0]">
            <img
              key={copy.image}
              src={copy.image}
              alt={copy.imageAlt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-opacity duration-300 animate-page-in"
            />
          </div>

          {/* Floating watercolor bunny sticker note */}
          <div className="auth-float-soft absolute -bottom-3.5 left-3 right-3 rounded-2xl bg-white/95 backdrop-blur-sm border border-[#E6E2F0] px-3 py-2 shadow-[0_12px_28px_-14px_rgba(70,74,116,0.32)] flex items-center gap-2.5">
            <img
              src={copy.sticker}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain mix-blend-multiply shrink-0 pointer-events-none"
            />
            <span className="text-[11px] font-medium text-[#464056] truncate">
              {copy.stickerCaption}
            </span>
          </div>
        </div>
      </div>

      {/* Editorial Copy & Gentle Feature Highlights */}
      <div className="relative z-10 space-y-4 pt-2">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-[26px] font-medium text-[#2A2937] leading-[1.2] tracking-tight">
            {copy.heading}
          </h1>
          <p className="text-xs sm:text-[13px] leading-relaxed text-[#5D586E] max-w-sm">
            {copy.body}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] text-[#4E4C63]">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 border border-[#E2DFEE]">
            <Cloud className="w-3 h-3 text-[#4B77B4]" />
            Private cloud sync
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 border border-[#E2DFEE]">
            <CalendarHeart className="w-3 h-3 text-[#7E67AE]" />
            Daily &amp; yearly book
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 border border-[#E2DFEE]">
            <Sparkles className="w-3 h-3 text-[#B68340]" />
            Offline ready
          </span>
        </div>
      </div>
    </div>
  );
}
