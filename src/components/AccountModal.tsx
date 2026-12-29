import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ART_ASSETS, UserProfile } from '../types/planner';
import { getAgeFromDob, getZodiacSign } from '../lib/profileHelpers';
import { AuthScreen } from './auth/types';
import { AuthStatusBanner } from './auth/AuthStatusBanner';
import { DemoAccessCard } from './auth/DemoAccessCard';
import { ForgotPasswordForm } from './auth/ForgotPasswordForm';
import { LoginForm } from './auth/LoginForm';
import { RegisterForm } from './auth/RegisterForm';

export type AccountModalTab = 'signin' | 'register' | 'forgot';

interface AccountModalProps {
  open: boolean;
  initialTab: AccountModalTab;
  user: User | null;
  profile: UserProfile;
  isOnline: boolean;
  isDemoMode?: boolean;
  authBusy: boolean;
  authError: string | null;
  needsEmailVerification: boolean;
  accentColor: string;
  softColor: string;
  onClose: () => void;
  onClearError: () => void;
  onSignInGoogle: (rememberMe: boolean) => Promise<boolean>;
  onSignInEmail: (email: string, password: string, rememberMe: boolean) => Promise<boolean>;
  onRegisterEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  onSendPasswordReset: (email: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onTryDemo?: () => void;
  onOpenSettings: () => void;
}

function mapTabToScreen(tab: AccountModalTab): AuthScreen {
  if (tab === 'register') return 'register';
  if (tab === 'forgot') return 'forgot';
  return 'login';
}

export function AccountModal({
  open,
  initialTab,
  user,
  profile,
  isOnline,
  isDemoMode = false,
  authBusy,
  authError,
  needsEmailVerification,
  accentColor,
  softColor,
  onClose,
  onClearError,
  onSignInGoogle,
  onSignInEmail,
  onRegisterEmail,
  onSendPasswordReset,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onTryDemo,
  onOpenSettings,
}: AccountModalProps) {
  const [screen, setScreen] = useState<AuthScreen>(mapTabToScreen(initialTab));
  const [prefillEmail, setPrefillEmail] = useState('');

  useEffect(() => {
    if (!open) return;
    setScreen(mapTabToScreen(initialTab));
    onClearError();
  }, [open, initialTab, onClearError]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const isEmailProviderDisabled = authError === 'EMAIL_PROVIDER_DISABLED';

  const providerLabel = user?.providerData?.some((p) => p.providerId === 'google.com')
    ? 'Google account'
    : 'Email & password';

  const switchScreen = (next: AuthScreen, email?: string) => {
    if (email !== undefined) setPrefillEmail(email);
    onClearError();
    setScreen(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        user
          ? 'Account details'
          : screen === 'register'
          ? 'Register account'
          : screen === 'forgot'
          ? 'Reset password'
          : 'Sign in'
      }
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#2C334D]/30 backdrop-blur-[3px] p-4 flex items-center justify-center overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[30px] bg-white border border-[#E5E3F0] shadow-[0_28px_72px_-24px_rgba(64,72,118,0.32)] overflow-hidden my-auto auth-card-enter"
      >
        {/* Soft sky / lavender / cream stationery header */}
        <div
          className="px-6 pt-5 pb-4 border-b border-[#ECEAF3] flex items-start justify-between gap-4"
          style={{
            background: user
              ? `radial-gradient(ellipse at 12% 0%, ${softColor} 0%, rgba(255,255,255,0) 70%)`
              : 'linear-gradient(135deg, #EEF5FC 0%, #F5F1FB 58%, #FCF6EC 100%)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={screen === 'register' && !user ? ART_ASSETS.stickerGarden : screen === 'forgot' && !user ? ART_ASSETS.stickerMoon : ART_ASSETS.stickerTea}
              alt="Mochi Bunny illustration"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain mix-blend-multiply shrink-0 pointer-events-none"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wide text-[#6F6B82]">
                Mochi Bunny Planner
              </p>
              <h2 className="font-display text-xl font-medium text-[#2A2937] leading-tight">
                {user
                  ? 'Your planner account'
                  : screen === 'register'
                  ? 'Create your account'
                  : screen === 'forgot'
                  ? 'Reset password'
                  : 'Sign in to sync'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6F6B82] hover:text-[#2A2937] hover:bg-white/90 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E78B8] transition-all shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {user ? (
            /* ================= SIGNED-IN ACCOUNT INFO ================= */
            <>
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#F8FAFD] border border-[#E2E6F2]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile.displayName || user.displayName || 'Planner user'}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-white shadow-xs shrink-0"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-display text-lg font-medium text-white shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {(profile.displayName || user.displayName || user.email || 'M')
                      .slice(0, 1)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="font-display text-base font-medium text-[#2A2937] truncate">
                    {profile.displayName || user.displayName}
                    {profile.pronouns ? (
                      <span className="text-xs font-normal text-[#7A6B7F]"> · {profile.pronouns}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[#5E5A70] truncate">{user.email || 'No email listed'}</p>
                  <p className="text-[11px] font-mono-num text-[#858098] mt-0.5">{providerLabel}</p>
                </div>
              </div>

              {(profile.dob ||
                (profile.bloodType && profile.bloodType !== 'unknown') ||
                profile.location ||
                profile.emergencyName ||
                profile.motto) && (
                <div className="px-4 py-3 rounded-2xl border border-[#ECEAF3] bg-white space-y-1.5 text-xs">
                  {profile.dob && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7A6B7F]">DOB</span>
                      <span className="font-mono-num text-[#2D2430]">
                        {profile.dob}
                        {getAgeFromDob(profile.dob) !== null ? ` (${getAgeFromDob(profile.dob)})` : ''}
                        {getZodiacSign(profile.dob) ? ` · ${getZodiacSign(profile.dob)}` : ''}
                      </span>
                    </div>
                  )}
                  {profile.bloodType && profile.bloodType !== 'unknown' && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7A6B7F]">Blood type</span>
                      <span className="font-mono-num font-medium text-[#2D2430]">
                        {profile.bloodType}
                      </span>
                    </div>
                  )}
                  {profile.location && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7A6B7F]">Location</span>
                      <span className="text-[#2D2430] truncate">{profile.location}</span>
                    </div>
                  )}
                  {(profile.emergencyName || profile.emergencyPhone) && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#7A6B7F]">Emergency</span>
                      <span className="text-[#2D2430] truncate">
                        {[profile.emergencyName, profile.emergencyPhone].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  )}
                  {profile.motto && (
                    <p className="pt-1 border-t border-[#F4EDF2] font-display italic text-[#5A4B60]">
                      &ldquo;{profile.motto}&rdquo;
                    </p>
                  )}
                </div>
              )}

              {needsEmailVerification ? (
                <div className="p-4 rounded-2xl bg-[#FCF6EC] border border-[#E7D4B6] text-xs text-[#6B4A1E] space-y-2.5">
                  <p className="font-semibold">Please verify your email to unlock cloud sync</p>
                  <p className="leading-relaxed">
                    We sent a confirmation link to <span className="font-medium">{user.email}</span>.
                    Open that link, then click below to activate private Firestore storage.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onRefreshVerification()}
                      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-white font-medium hover:opacity-92 active:scale-[0.98] transition-all disabled:opacity-60"
                      style={{ backgroundColor: accentColor }}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      I verified my email
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onResendVerification()}
                      className="px-3.5 h-9 rounded-xl bg-white border border-[#E2C29E] text-[#6B4A1E] font-medium hover:bg-[#FFF9F2] hover:border-[#D4AA7D] active:scale-[0.98] transition-all disabled:opacity-60"
                    >
                      Resend link
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#EFF7FC] border border-[#C6DCE8] text-xs text-[#254E6E]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#3F7EA8]" />
                  <p className="leading-relaxed">
                    {isOnline
                      ? 'Private cloud sync is active. Your entries, tasks, goals, and habits are saved solely under your account with offline caching enabled.'
                      : 'You are currently offline. Changes are cached locally and will sync automatically when reconnected.'}
                  </p>
                </div>
              )}

              <AuthStatusBanner
                error={isEmailProviderDisabled ? null : authError}
                isEmailProviderDisabled={isEmailProviderDisabled}
              />

              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-[#DCE1EE] text-xs font-medium text-[#2A2937] hover:bg-[#F3F5FB] hover:border-[#B8C4DC] active:scale-[0.98] transition-all"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Book settings
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl text-xs font-medium text-[#8C2F4F] bg-[#FDF1F5] border border-[#EBC6D2] hover:bg-[#F9E3EB] hover:border-[#DFA8BC] active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            /* ================= SIGNED-OUT MODULAR AUTH SCREENS ================= */
            <>
              {screen !== 'forgot' && (
                <div
                  role="tablist"
                  aria-label="Account mode"
                  className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F0F2FA] border border-[#E3E6F2]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={screen === 'login'}
                    onClick={() => switchScreen('login')}
                    className={`h-9 rounded-xl text-xs font-semibold transition-all ${
                      screen === 'login'
                        ? 'bg-white text-[#2A2937] shadow-[0_3px_10px_-4px_rgba(70,106,168,0.28)]'
                        : 'text-[#68647B] hover:text-[#2A2937]'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={screen === 'register'}
                    onClick={() => switchScreen('register')}
                    className={`h-9 rounded-xl text-xs font-semibold transition-all ${
                      screen === 'register'
                        ? 'bg-white text-[#2A2937] shadow-[0_3px_10px_-4px_rgba(70,106,168,0.28)]'
                        : 'text-[#68647B] hover:text-[#2A2937]'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}

              {screen === 'login' && (
                <LoginForm
                  initialEmail={prefillEmail}
                  authBusy={authBusy}
                  authError={authError}
                  onClearError={onClearError}
                  onSignInEmail={onSignInEmail}
                  onSignInGoogle={onSignInGoogle}
                  onSwitchToRegister={() => switchScreen('register')}
                  onSwitchToForgot={(email) => switchScreen('forgot', email)}
                  onSuccess={onClose}
                  idPrefix="modal-login"
                />
              )}

              {screen === 'register' && (
                <RegisterForm
                  authBusy={authBusy}
                  authError={authError}
                  onClearError={onClearError}
                  onRegisterEmail={onRegisterEmail}
                  onSignInGoogle={onSignInGoogle}
                  onSwitchToLogin={() => switchScreen('login')}
                  onGoogleSuccess={onClose}
                  idPrefix="modal-register"
                />
              )}

              {screen === 'forgot' && (
                <ForgotPasswordForm
                  initialEmail={prefillEmail}
                  authBusy={authBusy}
                  authError={authError}
                  onClearError={onClearError}
                  onSendPasswordReset={onSendPasswordReset}
                  onBackToLogin={() => switchScreen('login')}
                  idPrefix="modal-forgot"
                />
              )}

              {isDemoMode ? (
                <div className="pt-3 border-t border-[#ECEAF3]">
                  <p className="text-[11px] text-center text-[#6C6476] leading-relaxed">
                    You&apos;re exploring{' '}
                    <span className="font-semibold text-[#6B502A]">Demo Mode</span> with sample
                    data saved only in this browser. Sign in to keep your own private cloud planner.
                  </p>
                </div>
              ) : (
                onTryDemo && (
                  <div className="pt-3 border-t border-[#ECEAF3]">
                    <DemoAccessCard
                      compact
                      disabled={authBusy}
                      onTryDemo={() => {
                        onTryDemo();
                        onClose();
                      }}
                    />
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
