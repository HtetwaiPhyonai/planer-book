import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { SCHEMA_LIMITS } from '../../types/planner';
import { AuthStatusBanner } from './AuthStatusBanner';
import { GoogleAuthButton } from './GoogleAuthButton';

interface RegisterFormProps {
  authBusy: boolean;
  authError: string | null;
  onClearError: () => void;
  onRegisterEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  onSignInGoogle: (rememberMe: boolean) => Promise<boolean>;
  onSwitchToLogin: () => void;
  onGoogleSuccess?: () => void;
  idPrefix?: string;
}

export function RegisterForm({
  authBusy,
  authError,
  onClearError,
  onRegisterEmail,
  onSignInGoogle,
  onSwitchToLogin,
  onGoogleSuccess,
  idPrefix = 'auth-register',
}: RegisterFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<'email' | 'google' | null>(null);

  const isEmailProviderDisabled = authError === 'EMAIL_PROVIDER_DISABLED';
  const displayedError = isEmailProviderDisabled ? null : localError || authError;

  const passwordStrength =
    password.length === 0
      ? null
      : password.length < 6
      ? { label: 'At least 6 characters', color: '#C04C72', width: '28%' }
      : password.length < 10
      ? { label: 'Good password', color: '#5A87C5', width: '68%' }
      : { label: 'Strong password', color: '#4B8B73', width: '100%' };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setActiveAction('email');
    try {
      const ok = await onRegisterEmail(cleanName, cleanEmail, password);
      if (ok) {
        setSuccessMsg(
          `Account created for ${cleanEmail}! Check your inbox for the verification link to unlock private cloud sync.`
        );
        setPassword('');
        setConfirmPassword('');
      }
    } finally {
      setActiveAction(null);
    }
  };

  const handleGoogle = async () => {
    setLocalError(null);
    setSuccessMsg(null);
    onClearError();
    setActiveAction('google');
    try {
      const ok = await onSignInGoogle(true);
      if (ok && onGoogleSuccess) onGoogleSuccess();
    } finally {
      setActiveAction(null);
    }
  };

  const inputClass =
    'w-full h-11 rounded-2xl bg-[#F8FAFD] border border-[#DCE1EE] text-sm text-[#2A2937] placeholder:text-[#9693A8] hover:border-[#B5C4DE] hover:bg-white/90 focus:outline-none focus:border-[#5D84C2] focus:bg-white focus:ring-3 focus:ring-[#DCE8F8]/75 transition-all';

  return (
    <div className="space-y-4 animate-page-in">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-medium text-[#2A2937] tracking-tight">
          Create your account
        </h2>
        <p className="text-xs sm:text-[13px] text-[#666178]">
          Start a personal Mochi Bunny Planner synced securely across your devices.
        </p>
      </div>

      <GoogleAuthButton
        disabled={authBusy}
        loading={activeAction === 'google' && authBusy}
        onClick={() => void handleGoogle()}
      />

      <div className="flex items-center gap-3 text-[11px] text-[#8E89A0]">
        <span className="flex-1 h-px bg-[#E8E5F0]" />
        <span>or register with email</span>
        <span className="flex-1 h-px bg-[#E8E5F0]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-medium text-[#353244] mb-1.5"
          >
            Full name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#8E8AA3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-name`}
              type="text"
              required
              autoComplete="name"
              maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Hana Takahashi"
              className={`${inputClass} pl-10 pr-3.5`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-xs font-medium text-[#353244] mb-1.5"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#8E8AA3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-email`}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="you@example.com"
              className={`${inputClass} pl-10 pr-3.5`}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-password`}
            className="block text-xs font-medium text-[#353244] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8E8AA3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-password`}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="At least 6 characters"
              className={`${inputClass} pl-10 pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#858098] hover:text-[#2A2937] hover:bg-[#ECEAF5] transition-colors absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {passwordStrength && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1 rounded-full bg-[#E9E6F1] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: passwordStrength.width, backgroundColor: passwordStrength.color }}
                />
              </div>
              <span className="text-[10.5px] font-medium" style={{ color: passwordStrength.color }}>
                {passwordStrength.label}
              </span>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-confirm`}
            className="block text-xs font-medium text-[#353244] mb-1.5"
          >
            Confirm password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8E8AA3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-confirm`}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Re-enter your password"
              className={`${inputClass} pl-10 pr-3.5`}
            />
          </div>
        </div>

        <AuthStatusBanner
          error={displayedError}
          success={successMsg}
          isEmailProviderDisabled={isEmailProviderDisabled}
        />

        <button
          type="submit"
          disabled={authBusy}
          className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#4E78B8] to-[#6B6EB4] text-sm font-semibold text-white shadow-[0_12px_26px_-14px_rgba(70,106,168,0.65)] hover:from-[#436BA9] hover:to-[#5F62A8] hover:-translate-y-[1px] hover:shadow-[0_16px_30px_-14px_rgba(70,106,168,0.72)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E78B8] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
        >
          {activeAction === 'email' && authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{activeAction === 'email' && authBusy ? 'Creating account…' : 'Create account'}</span>
        </button>
      </form>

      <p className="text-center text-xs text-[#666178] pt-1">
        Already have a planner book?{' '}
        <button
          type="button"
          onClick={() => {
            onClearError();
            onSwitchToLogin();
          }}
          className="font-semibold text-[#466AA8] hover:text-[#2F4F88] underline underline-offset-2 transition-colors"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
