import { FormEvent, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { AuthStatusBanner } from './AuthStatusBanner';

interface ForgotPasswordFormProps {
  initialEmail?: string;
  authBusy: boolean;
  authError: string | null;
  onClearError: () => void;
  onSendPasswordReset: (email: string) => Promise<boolean>;
  onBackToLogin: () => void;
  idPrefix?: string;
}

export function ForgotPasswordForm({
  initialEmail = '',
  authBusy,
  authError,
  onClearError,
  onSendPasswordReset,
  onBackToLogin,
  idPrefix = 'auth-forgot',
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState(initialEmail);
  const [localError, setLocalError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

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

    const ok = await onSendPasswordReset(cleanEmail);
    if (ok) {
      setSentTo(cleanEmail);
    }
  };

  return (
    <div className="space-y-4 animate-page-in">
      <button
        type="button"
        onClick={() => {
          onClearError();
          onBackToLogin();
        }}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5670] hover:text-[#2A2937] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to sign in
      </button>

      <div className="space-y-1">
        <h2 className="font-display text-2xl font-medium text-[#2A2937] tracking-tight">
          Reset your password
        </h2>
        <p className="text-xs sm:text-[13px] text-[#666178] leading-relaxed">
          Enter your account email and we&apos;ll send a secure link to choose a new password.
        </p>
      </div>

      {sentTo ? (
        <div className="rounded-2xl border border-[#C6DCE8] bg-[#F1F8FD] p-4 space-y-3 animate-page-in">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#3F7EA8] shrink-0 mt-0.5" />
            <div className="text-xs text-[#254E6E] leading-relaxed">
              <p className="font-semibold text-sm text-[#1F425E]">Reset link sent!</p>
              <p className="mt-1">
                We sent password reset instructions to{' '}
                <span className="font-semibold">{sentTo}</span>. Check your inbox and spam folder.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSendPasswordReset(sentTo)}
              className="px-3.5 h-9 rounded-xl bg-white border border-[#C6DCE8] text-xs font-medium text-[#254E6E] hover:bg-[#EAF4FB] transition-colors disabled:opacity-60"
            >
              Send again
            </button>
            <button
              type="button"
              onClick={() => {
                setSentTo(null);
                onClearError();
                onBackToLogin();
              }}
              className="px-4 h-9 rounded-xl bg-[#466AA8] text-xs font-medium text-white hover:bg-[#3A5B94] transition-colors"
            >
              Return to sign in
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor={`${idPrefix}-email`}
              className="block text-xs font-medium text-[#353244] mb-1.5"
            >
              Email address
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
                className="w-full h-11 pl-10 pr-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE1EE] text-sm text-[#2A2937] placeholder:text-[#9693A8] hover:border-[#B5C4DE] hover:bg-white/90 focus:outline-none focus:border-[#5D84C2] focus:bg-white focus:ring-3 focus:ring-[#DCE8F8]/75 transition-all"
              />
            </div>
          </div>

          <AuthStatusBanner
            error={displayedError}
            isEmailProviderDisabled={isEmailProviderDisabled}
          />

          <button
            type="submit"
            disabled={authBusy}
            className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#4E78B8] to-[#6B6EB4] text-sm font-semibold text-white shadow-[0_12px_26px_-14px_rgba(70,106,168,0.65)] hover:from-[#436BA9] hover:to-[#5F62A8] hover:-translate-y-[1px] hover:shadow-[0_16px_30px_-14px_rgba(70,106,168,0.72)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4E78B8] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
          >
            {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{authBusy ? 'Sending link…' : 'Send reset link'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
