import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { AuthStatusBanner } from './AuthStatusBanner';
import { GoogleAuthButton } from './GoogleAuthButton';

interface LoginFormProps {
  initialEmail?: string;
  authBusy: boolean;
  authError: string | null;
  onClearError: () => void;
  onSignInEmail: (email: string, password: string, rememberMe: boolean) => Promise<boolean>;
  onSignInGoogle: (rememberMe: boolean) => Promise<boolean>;
  onSwitchToRegister: () => void;
  onSwitchToForgot: (email: string) => void;
  onSuccess?: () => void;
  idPrefix?: string;
}

export function LoginForm({
  initialEmail = '',
  authBusy,
  authError,
  onClearError,
  onSignInEmail,
  onSignInGoogle,
  onSwitchToRegister,
  onSwitchToForgot,
  onSuccess,
  idPrefix = 'auth-login',
}: LoginFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<'email' | 'google' | null>(null);

  const isEmailProviderDisabled = authError === 'EMAIL_PROVIDER_DISABLED';
  const displayedError = isEmailProviderDisabled ? null : localError || authError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    setActiveAction('email');
    try {
      const ok = await onSignInEmail(cleanEmail, password, rememberMe);
      if (ok && onSuccess) onSuccess();
    } finally {
      setActiveAction(null);
    }
  };

  const handleGoogle = async () => {
    setLocalError(null);
    onClearError();
    setActiveAction('google');
    try {
      const ok = await onSignInGoogle(rememberMe);
      if (ok && onSuccess) onSuccess();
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
          Welcome back
        </h2>
        <p className="text-xs sm:text-[13px] text-[#666178]">
          Sign in to continue writing inside your private planner book.
        </p>
      </div>

      <GoogleAuthButton
        disabled={authBusy}
        loading={activeAction === 'google' && authBusy}
        onClick={() => void handleGoogle()}
      />

      <div className="flex items-center gap-3 text-[11px] text-[#8E89A0]">
        <span className="flex-1 h-px bg-[#E8E5F0]" />
        <span>or sign in with email</span>
        <span className="flex-1 h-px bg-[#E8E5F0]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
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
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor={`${idPrefix}-password`}
              className="block text-xs font-medium text-[#353244]"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => {
                onClearError();
                onSwitchToForgot(email.trim());
              }}
              className="text-xs font-medium text-[#466AA8] hover:text-[#2F4F88] hover:underline underline-offset-2 transition-colors"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8E8AA3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`${idPrefix}-password`}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="Enter your password"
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
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="w-4 h-4 rounded-md border border-[#C9CFE2] accent-[#466AA8] cursor-pointer"
          />
          <span className="text-xs text-[#5B566E] group-hover:text-[#2A2937] transition-colors">
            Remember me on this device
          </span>
        </label>

        <AuthStatusBanner
          error={displayedError}
          isEmailProviderDisabled={isEmailProviderDisabled}
        />

        <button
          type="submit"
          disabled={authBusy}
          className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#4E78B8] to-[#6B6EB4] text-sm font-semibold text-white shadow-[0_12px_26px_-14px_rgba(70,106,168,0.65)] hover:from-[#436BA9] hover:to-[#5F62A8] hover:-translate-y-[1px] hover:shadow-[0_16px_30px_-14px_rgba(70,106,168,0.72)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E78B8] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
        >
          {activeAction === 'email' && authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{activeAction === 'email' && authBusy ? 'Signing in…' : 'Sign in'}</span>
        </button>
      </form>

      <p className="text-center text-xs text-[#666178] pt-1">
        New to Mochi Bunny Planner?{' '}
        <button
          type="button"
          onClick={() => {
            onClearError();
            onSwitchToRegister();
          }}
          className="font-semibold text-[#466AA8] hover:text-[#2F4F88] underline underline-offset-2 transition-colors"
        >
          Create an account
        </button>
      </p>
    </div>
  );
}
