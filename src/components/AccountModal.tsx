import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ART_ASSETS, SCHEMA_LIMITS, UserProfile } from '../types/planner';
import { getAgeFromDob, getZodiacSign } from '../lib/profileHelpers';

export type AccountModalTab = 'signin' | 'register';

interface AccountModalProps {
  open: boolean;
  initialTab: AccountModalTab;
  user: User | null;
  profile: UserProfile;
  isOnline: boolean;
  authBusy: boolean;
  authError: string | null;
  needsEmailVerification: boolean;
  accentColor: string;
  softColor: string;
  onClose: () => void;
  onClearError: () => void;
  onSignInGoogle: () => Promise<boolean>;
  onSignInEmail: (email: string, password: string) => Promise<boolean>;
  onRegisterEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  onSendPasswordReset: (email: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onOpenSettings: () => void;
}

export function AccountModal({
  open,
  initialTab,
  user,
  profile,
  isOnline,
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
  onOpenSettings,
}: AccountModalProps) {
  const [tab, setTab] = useState<AccountModalTab>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setLocalError(null);
    setInfoNotice(null);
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
  const displayedError = isEmailProviderDisabled ? null : localError || authError;

  const providerLabel = user?.providerData?.some((p) => p.providerId === 'google.com')
    ? 'Google account'
    : 'Email & password';

  const switchTab = (next: AccountModalTab) => {
    setTab(next);
    setLocalError(null);
    setInfoNotice(null);
    onClearError();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoNotice(null);
    onClearError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (tab === 'signin') {
      const ok = await onSignInEmail(cleanEmail, password);
      if (ok) onClose();
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    const ok = await onRegisterEmail(displayName, cleanEmail, password);
    if (ok) {
      setInfoNotice('Account created! Check your inbox for the verification link to unlock cloud sync.');
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setInfoNotice(null);
    onClearError();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Enter your email above first, then click Forgot password.');
      return;
    }
    const ok = await onSendPasswordReset(cleanEmail);
    if (ok) {
      setInfoNotice(`Password reset email sent to ${cleanEmail}.`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={user ? 'Account details' : tab === 'register' ? 'Register account' : 'Sign in'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#2D2430]/35 backdrop-blur-[2px] p-4 flex items-center justify-center overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[28px] bg-white book-shadow border border-[#E8DCE5] overflow-hidden my-auto"
      >
        {/* Top stationery header with soft wash & bunny illustration */}
        <div
          className="px-6 pt-5 pb-4 border-b border-[#EFE7EE] flex items-start justify-between gap-4"
          style={{
            background: `radial-gradient(ellipse at 12% 0%, ${softColor} 0%, rgba(255,255,255,0) 70%)`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ART_ASSETS.stickerTea}
              alt="Mochi Bunny welcoming you"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain mix-blend-multiply shrink-0 pointer-events-none"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-mono-num tracking-wider text-[#7A6B7F]">
                EX LIBRIS · MOCHI BUNNY
              </p>
              <h2 className="font-display text-xl font-medium text-[#2D2430] leading-tight">
                {user
                  ? 'Your planner account'
                  : tab === 'register'
                  ? 'Register your book'
                  : 'Sign in to sync'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#7A6B7F] hover:text-[#2D2430] hover:bg-[#F5EEF3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {user ? (
            /* ================= SIGNED-IN ACCOUNT INFO ================= */
            <>
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#FAF5F7] border border-[#EDE2EA]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-white shadow-xs shrink-0"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-display text-lg font-medium text-white shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {(user.displayName || profile.displayName || user.email || 'M')
                      .slice(0, 1)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="font-display text-base font-medium text-[#2D2430] truncate">
                    {profile.displayName || user.displayName}
                    {profile.pronouns ? (
                      <span className="text-xs font-normal text-[#7A6B7F]"> · {profile.pronouns}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-[#6C5E70] truncate">{user.email || 'No email listed'}</p>
                  <p className="text-[11px] font-mono-num text-[#8A7B90] mt-0.5">{providerLabel}</p>
                </div>
              </div>

              {(profile.dob ||
                (profile.bloodType && profile.bloodType !== 'unknown') ||
                profile.location ||
                profile.emergencyName ||
                profile.motto) && (
                <div className="px-4 py-3 rounded-2xl border border-[#EFE7EE] bg-white space-y-1.5 text-xs">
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
                <div className="p-4 rounded-2xl bg-[#FBF1E6] border border-[#E7C6A1] text-xs text-[#6B4214] space-y-2.5">
                  <p className="font-medium">Please verify your email to unlock cloud sync</p>
                  <p className="leading-relaxed">
                    We sent a confirmation link to <span className="font-medium">{user.email}</span>.
                    Open that link, then click below to activate private Firestore storage.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onRefreshVerification()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white font-medium disabled:opacity-60"
                      style={{ backgroundColor: accentColor }}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      I verified my email
                    </button>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onResendVerification()}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#E2C29E] text-[#6B4214] font-medium hover:bg-[#FFF9F2] disabled:opacity-60"
                    >
                      Resend link
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#EBF3EF] border border-[#CBE0D5] text-xs text-[#2B5B47]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {isOnline
                      ? 'Private cloud sync is active. Your entries, tasks, goals, and habits are saved solely under your account with offline caching enabled.'
                      : 'You are currently offline. Changes are cached locally and will sync automatically when reconnected.'}
                  </p>
                </div>
              )}

              {displayedError && (
                <p role="alert" className="text-xs text-[#8E2E4E] bg-[#FAEBF0] border border-[#E9BDCC] rounded-xl px-3.5 py-2.5">
                  {displayedError}
                </p>
              )}

              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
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
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl text-xs font-medium text-[#8E2E4E] bg-[#FAEBF0] border border-[#E9BDCC] hover:bg-[#F6DCE5] transition-colors disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            /* ================= SIGNED-OUT SIGN IN / REGISTER ================= */
            <>
              {/* Segmented Sign in | Register switch */}
              <div
                role="tablist"
                aria-label="Account mode"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F4EDF2]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signin'}
                  onClick={() => switchTab('signin')}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                    tab === 'signin'
                      ? 'bg-white text-[#2D2430] shadow-xs'
                      : 'text-[#6C5E70] hover:text-[#2D2430]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'register'}
                  onClick={() => switchTab('register')}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                    tab === 'register'
                      ? 'bg-white text-[#2D2430] shadow-xs'
                      : 'text-[#6C5E70] hover:text-[#2D2430]'
                  }`}
                >
                  Register account
                </button>
              </div>

              {/* Primary instant option: Google Sign-In */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    const ok = await onSignInGoogle();
                    if (ok) onClose();
                  }}
                  className="w-full h-11 rounded-xl bg-white border border-[#DFD2DC] text-sm font-medium text-[#2D2430] hover:bg-[#FAF5F7] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>
                <p className="text-[11px] text-[#7A6B7F] text-center">
                  Ready right now — new accounts are created automatically on first Google sign-in.
                </p>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-[#8A7B90]">
                <span className="flex-1 h-px bg-[#EFE7EE]" />
                <span>or with email</span>
                <span className="flex-1 h-px bg-[#EFE7EE]" />
              </div>

              {/* Email & password form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                {tab === 'register' && (
                  <div>
                    <label htmlFor="auth-display-name" className="block text-xs font-medium text-[#2D2430] mb-1">
                      Your name (optional)
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Mochi friend"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] focus:outline-none focus:border-[#C94C74]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-[#2D2430] mb-1">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#98899C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] focus:outline-none focus:border-[#C94C74]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-[#2D2430]">
                      Password
                    </label>
                    {tab === 'signin' && (
                      <button
                        type="button"
                        onClick={() => void handleForgotPassword()}
                        className="text-[11px] text-[#6C5E70] hover:text-[#2D2430] underline underline-offset-2"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#98899C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full h-10 pl-9 pr-10 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] focus:outline-none focus:border-[#C94C74]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8A7B90] hover:text-[#2D2430] absolute right-1 top-1/2 -translate-y-1/2"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {tab === 'register' && (
                  <div>
                    <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-[#2D2430] mb-1">
                      Confirm password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] focus:outline-none focus:border-[#C94C74]"
                    />
                  </div>
                )}

                {isEmailProviderDisabled && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FBF1E6] border border-[#E7C6A1] text-xs text-[#6B4214] leading-relaxed"
                  >
                    <p className="font-medium mb-1">Email &amp; password isn&apos;t turned on yet</p>
                    <p>
                      Use <span className="font-medium">Continue with Google</span> above, or enable
                      Email/Password in Firebase Console under{' '}
                      <span className="font-mono-num">Authentication → Sign-in method</span>.
                    </p>
                  </div>
                )}

                {displayedError && (
                  <p role="alert" className="text-xs text-[#8E2E4E] bg-[#FAEBF0] border border-[#E9BDCC] rounded-xl px-3.5 py-2.5">
                    {displayedError}
                  </p>
                )}

                {infoNotice && (
                  <p className="text-xs text-[#2B5B47] bg-[#EBF3EF] border border-[#CBE0D5] rounded-xl px-3.5 py-2.5">
                    {infoNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full h-11 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-92 disabled:opacity-60"
                  style={{ backgroundColor: accentColor }}
                >
                  {authBusy
                    ? 'Please wait…'
                    : tab === 'register'
                    ? 'Create account'
                    : 'Sign in with email'}
                </button>
              </form>

              {/* Calm privacy & local preview import note */}
              <div className="pt-3 border-t border-[#EFE7EE] text-[11px] text-[#6C5E70] leading-relaxed space-y-1">
                <p>
                  Every account gets its own private planner book across daily pages, tasks,
                  weekly plans, goals, and habits.
                </p>
                <p>
                  Already wrote in local preview? You&apos;ll get a one-click prompt to import those
                  pages without overwriting existing cloud data.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
