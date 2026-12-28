import { RotateCcw, X } from 'lucide-react';

interface UndoToastProps {
  message: string;
  accentColor: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ message, accentColor, onUndo, onDismiss }: UndoToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-[120] max-w-[92vw] sm:max-w-md w-max bg-[#2D2430] text-white rounded-2xl px-4 py-3 shadow-xl shadow-[#2D2430]/25 flex items-center gap-3 animate-page-in"
    >
      <span className="text-xs sm:text-sm leading-snug">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
        style={{ backgroundColor: accentColor }}
      >
        <RotateCcw className="w-3 h-3" />
        Undo
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="w-6 h-6 rounded-md flex items-center justify-center text-white/70 hover:text-white shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
