import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  PanelRight,
  PanelRightClose,
  Target,
} from 'lucide-react';
import { PlannerView } from '../types/planner';

interface TopBarProps {
  activeView: PlannerView;
  onSelectView: (view: PlannerView) => void;
  plannerTitle: string;
  accentColor: string;
  isSignedIn: boolean;
  authBusy: boolean;
  userDisplayName: string;
  userPhotoUrl?: string | null;
  sidebarOpen: boolean;
  onToggleSidebar: (trigger: HTMLButtonElement) => void;
  onOpenAccount: (tab: 'signin' | 'register') => void;
}

const NAV_ITEMS: { id: PlannerView; label: string; icon: typeof BookOpen }[] = [
  { id: 'today', label: 'Today', icon: BookOpen },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'year', label: 'Year', icon: CalendarDays },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'habits', label: 'Habits', icon: CheckSquare },
];

export function TopBar({
  activeView,
  onSelectView,
  plannerTitle,
  accentColor,
  isSignedIn,
  authBusy,
  userDisplayName,
  userPhotoUrl,
  sidebarOpen,
  onToggleSidebar,
  onOpenAccount,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-[#FAF5F7]/88 backdrop-blur-md border-b border-[#E5DAE2]">
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('today')}
            className="font-display text-lg sm:text-xl font-medium tracking-tight text-[#2D2430] whitespace-nowrap shrink-0 truncate max-w-[140px] sm:max-w-[200px] focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
          >
            {plannerTitle || 'Mochi Bunny'}
          </button>

          {/* Zone 2: 5 confirmed single-line nav links */}
          <nav
            aria-label="Planner sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 rounded ${
                    active ? 'text-[#2D2430]' : 'text-[#5E564E] hover:text-[#2D2430]'
                  }`}
                >
                  {item.label}
                  <span
                    className="block absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full transition-opacity duration-200"
                    style={{
                      backgroundColor: accentColor,
                      opacity: active ? 1 : 0,
                    }}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Sidebar ON/OFF toggle + primary account action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={(event) => onToggleSidebar(event.currentTarget)}
              aria-pressed={sidebarOpen}
              aria-label={sidebarOpen ? 'Close info and settings drawer' : 'Open info and settings drawer'}
              title={sidebarOpen ? 'Close Info & Settings' : 'Open Info & Settings'}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-8 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0"
              style={
                sidebarOpen
                  ? {
                      backgroundColor: '#FFFFFF',
                      borderColor: accentColor,
                      color: '#2D2430',
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD2DC',
                      color: '#5E564E',
                    }
              }
            >
              {sidebarOpen ? (
                <PanelRightClose className="w-3.5 h-3.5" style={{ color: accentColor }} />
              ) : (
                <PanelRight className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Info &amp; Settings</span>
            </button>

            {isSignedIn ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('signin')}
                title={`Account: ${userDisplayName}`}
                className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 text-xs font-medium text-[#2D2430] bg-white border border-[#DFD2DC] rounded-xl hover:bg-[#F5EEF3] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userDisplayName}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-semibold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {(userDisplayName || 'M').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline">Account</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('signin')}
                className="px-3 sm:px-4 h-8 text-xs font-medium text-white rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                style={{ backgroundColor: accentColor }}
              >
                <span className="sm:hidden">Sign in</span>
                <span className="hidden sm:inline">Sign in / Register</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Compact 5-column mobile bottom tab bar respecting 15% sticky cap */}
      <nav
        aria-label="Mobile planner navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[56px] bg-white/95 backdrop-blur-md border-t border-[#E5DAE2] grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className="flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors"
              style={{ color: active ? accentColor : '#5E564E' }}
            >
              <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.2 : 1.75} />
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
