import {
  Bookmark,
  BookOpen,
  Calendar,
  Coffee,
  Droplets,
  HeartPulse,
  MapPin,
  PanelRightClose,
  Settings2,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import {
  COVER_THEMES,
  CURSOR_STYLE_OPTIONS,
  CoverTheme,
  CursorStyle,
  PlannerView,
  UserProfile,
} from '../types/planner';
import { formatMediumDate } from '../lib/dates';
import { getAgeFromDob } from '../lib/profileHelpers';

interface FloatingInfoSidebarProps {
  profile: UserProfile;
  userDisplayName: string;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  isSignedIn: boolean;
  isOnline: boolean;
  loadingCloud: boolean;
  authBusy: boolean;
  accentColor: string;
  softColor: string;
  activeView: PlannerView;
  pagesWritten: number;
  memoriesCount: number;
  tasksDone: number;
  tasksTotal: number;
  onClose: () => void;
  onOpenAccount: (tab: 'signin' | 'register') => void;
  onSelectView: (view: PlannerView) => void;
  onUpdatePrefs: (patch: Partial<Pick<UserProfile, 'coverTheme' | 'cursorStyle'>>) => void;
}

export function FloatingInfoSidebar({
  profile,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  isSignedIn,
  isOnline,
  loadingCloud,
  authBusy,
  accentColor,
  softColor,
  activeView,
  pagesWritten,
  memoriesCount,
  tasksDone,
  tasksTotal,
  onClose,
  onOpenAccount,
  onSelectView,
  onUpdatePrefs,
}: FloatingInfoSidebarProps) {
  const dobLabel = profile.dob && /^\d{4}-\d{2}-\d{2}$/.test(profile.dob)
    ? formatMediumDate(profile.dob)
    : '';
  const age = profile.dob ? getAgeFromDob(profile.dob) : null;
  const hasBloodType = Boolean(profile.bloodType && profile.bloodType !== 'unknown');
  const hasPersonalDetails = Boolean(
    dobLabel || hasBloodType || profile.location || profile.favoriteDrink || profile.emergencyName
  );

  const syncText = !isOnline
    ? 'Offline · saved locally'
    : isSignedIn
    ? loadingCloud
      ? 'Syncing pages...'
      : 'Cloud sync active'
    : 'Local preview';

  return (
    <aside
      aria-label="Info and book settings sidebar"
      className="lg:sticky lg:top-[70px] w-full floating-3d-sidebar rounded-[26px] border border-[#E5DAE2] bg-white/95 backdrop-blur-sm overflow-hidden"
    >
      {/* Top woven cloth accent header strip */}
      <div
        className="h-2 w-full"
        style={{
          background: `linear-gradient(90deg, ${accentColor}, ${softColor}, ${accentColor})`,
        }}
      />

      <div className="p-4 sm:p-5 space-y-4">
        {/* Header + ON/OFF Hide Toggle */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EFE7EE]">
          <div className="min-w-0">
            <p className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#84748A]">
              Info &amp; Settings
            </p>
            <h2 className="font-display text-lg font-medium text-[#2D2430] leading-tight truncate mt-0.5">
              {profile.plannerTitle || 'Mochi Bunny'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Hide info and settings sidebar"
            title="Hide sidebar"
            className="w-8 h-8 rounded-xl border border-[#E5DAE2] bg-[#FAF5F7] flex items-center justify-center text-[#5A4B60] hover:text-[#2D2430] hover:bg-[#F2E8EE] transition-colors shrink-0"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>

        {/* Account & Sync Block */}
        <div className="rounded-2xl p-3.5 border border-[#EFE6EC] bg-[#FAF5F7]/90 space-y-2.5">
          <div className="flex items-center gap-2.5">
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userDisplayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white shadow-xs shrink-0"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-full text-white text-sm font-semibold flex items-center justify-center shadow-xs shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                {(userDisplayName || 'M').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#2D2430] truncate">
                {userDisplayName || 'Friend'}
              </p>
              <p className="text-[11px] text-[#6C5E70] truncate">
                {userEmail || syncText}
              </p>
            </div>
          </div>

          {profile.motto && (
            <p className="font-display italic text-xs text-[#5A4B60] border-t border-[#ECE2EA] pt-2 leading-relaxed">
              &ldquo;{profile.motto}&rdquo;
            </p>
          )}

          {isSignedIn ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => onOpenAccount('signin')}
              className="w-full h-8 rounded-xl border border-[#DFD2DC] bg-white text-xs font-medium text-[#2D2430] hover:bg-[#F6EEF3] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <UserCircle2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
              Manage account
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('signin')}
                className="h-8 rounded-xl border border-[#DFD2DC] bg-white text-xs font-medium text-[#2D2430] hover:bg-[#F6EEF3] transition-colors disabled:opacity-60"
              >
                Sign in
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('register')}
                className="h-8 rounded-xl text-xs font-medium text-white transition-opacity hover:opacity-92 disabled:opacity-60"
                style={{ backgroundColor: accentColor }}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Compact Live Book Stats */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">{pagesWritten}</p>
            <p className="text-[10px] text-[#7A6B7F]">Pages</p>
          </div>
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">
              {tasksDone}/{tasksTotal}
            </p>
            <p className="text-[10px] text-[#7A6B7F]">Tasks</p>
          </div>
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">{memoriesCount}</p>
            <p className="text-[10px] text-[#7A6B7F]">Memories</p>
          </div>
        </div>

        {/* Personal Card Peek */}
        <div className="space-y-2 pt-3 border-t border-[#EFE7EE]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#7A6B7F]">
              Personal info
            </span>
            <button
              type="button"
              onClick={() => onSelectView('settings')}
              className="text-[11px] font-medium underline underline-offset-2 text-[#5A4B60] hover:text-[#2D2430]"
            >
              Edit
            </button>
          </div>

          {hasPersonalDetails ? (
            <ul className="space-y-1.5 text-xs text-[#4A3E4E]">
              {dobLabel && (
                <li className="flex items-center gap-2 min-w-0">
                  <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate font-mono-num text-[11px]">
                    {dobLabel}
                    {age !== null ? ` (${age}y)` : ''}
                  </span>
                </li>
              )}
              {hasBloodType && (
                <li className="flex items-center gap-2">
                  <Droplets className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="font-mono-num text-[11px]">Blood type: {profile.bloodType}</span>
                </li>
              )}
              {profile.location && (
                <li className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">{profile.location}</span>
                </li>
              )}
              {profile.favoriteDrink && (
                <li className="flex items-center gap-2 min-w-0">
                  <Coffee className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">{profile.favoriteDrink}</span>
                </li>
              )}
              {profile.emergencyName && (
                <li className="flex items-center gap-2 min-w-0">
                  <HeartPulse className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">
                    ICE: {profile.emergencyName}
                    {profile.emergencyPhone ? ` · ${profile.emergencyPhone}` : ''}
                  </span>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-[11px] text-[#7A6B7F] leading-relaxed">
              Add your birthday, blood type, city, or favorite drink in Book settings.
            </p>
          )}
        </div>

        {/* Cover Cloth Theme Selector */}
        <div className="space-y-2 pt-3 border-t border-[#EFE7EE]">
          <span className="block font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#7A6B7F]">
            Diary cover
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {COVER_THEMES.map((theme) => {
              const active = profile.coverTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ coverTheme: theme.id as CoverTheme })}
                  aria-pressed={active}
                  className="flex items-center gap-2 px-2.5 h-8 rounded-xl border text-[11px] font-medium transition-all text-left min-w-0"
                  style={
                    active
                      ? {
                          backgroundColor: theme.soft,
                          borderColor: theme.accent,
                          color: '#2D2430',
                        }
                      : {
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E5DAE2',
                          color: '#6C5E70',
                        }
                  }
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/80 shadow-xs"
                    style={{ backgroundColor: theme.accent }}
                  />
                  <span className="truncate">{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cursor Style Switch */}
        <div className="space-y-2 pt-3 border-t border-[#EFE7EE]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" style={{ color: accentColor }} />
            <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#7A6B7F]">
              Cursor effect
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2]">
            {CURSOR_STYLE_OPTIONS.map((opt) => {
              const active = profile.cursorStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ cursorStyle: opt.id as CursorStyle })}
                  className="h-7 rounded-lg text-[10.5px] font-medium transition-colors whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: '#FFFFFF',
                          color: '#2D2430',
                          boxShadow: '0 1px 2px rgba(45,36,48,0.1)',
                        }
                      : { color: '#6C5E70' }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-1.5 pt-3 border-t border-[#EFE7EE]">
          <button
            type="button"
            onClick={() => onSelectView('memories')}
            className="w-full h-9 px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors"
            style={
              activeView === 'memories'
                ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#3E3243' }
            }
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
            Memories &amp; Recent
          </button>

          <button
            type="button"
            onClick={() => onSelectView('settings')}
            className="w-full h-9 px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors"
            style={
              activeView === 'settings'
                ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#3E3243' }
            }
          >
            <Settings2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
            Book settings
          </button>

          {activeView !== 'today' && (
            <button
              type="button"
              onClick={() => onSelectView('today')}
              className="w-full h-9 px-3 rounded-xl border border-[#E5DAE2] bg-[#FAF5F7] text-xs font-medium text-[#2D2430] flex items-center gap-2 hover:bg-[#F2E8EE] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
              Back to today&apos;s book
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
