import { ArrowRight, Sparkles } from 'lucide-react';
import { ART_ASSETS } from '../../types/planner';

interface DemoAccessCardProps {
  onTryDemo: () => void;
  disabled?: boolean;
  compact?: boolean;
}

export function DemoAccessCard({
  onTryDemo,
  disabled = false,
  compact = false,
}: DemoAccessCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#EAE0CF] bg-gradient-to-br from-[#FBF7EE] via-[#FFFDF9] to-[#F3F0FA] ${
        compact ? 'p-3.5' : 'p-4'
      } shadow-[0_8px_24px_-16px_rgba(92,75,102,0.22)]`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/90 border border-[#EAE0CF] flex items-center justify-center shrink-0 overflow-hidden">
          <img
            src={ART_ASSETS.stickerGarden}
            alt="Bunny exploring the demo garden planner"
            referrerPolicy="no-referrer"
            className="w-9 h-9 object-contain mix-blend-multiply pointer-events-none"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-num uppercase tracking-wider bg-[#F2E9D8] text-[#6B502A] border border-[#E4D3B6]">
              <Sparkles className="w-2.5 h-2.5" />
              Demo Mode
            </span>
            <span className="text-[11px] font-medium text-[#6C6476]">No account needed</span>
          </div>
          <p className="text-xs text-[#595163] mt-1 leading-relaxed">
            Explore sample daily spreads, habits, and goals right away. Demo data stays local in
            this browser and does not sync to an account.
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={onTryDemo}
        className="mt-3 w-full h-11 rounded-xl bg-white border border-[#DED4C2] text-xs font-semibold text-[#3C3346] hover:bg-[#FAF5EA] hover:border-[#C7B698] hover:-translate-y-[1px] hover:shadow-[0_8px_18px_-10px_rgba(92,75,102,0.3)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E78B8] transition-all inline-flex items-center justify-center gap-1.5 shadow-[0_4px_12px_-8px_rgba(92,75,102,0.2)] disabled:opacity-60 disabled:pointer-events-none"
      >
        <span>Try Demo Planner</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#7A668A]" />
      </button>
    </div>
  );
}
