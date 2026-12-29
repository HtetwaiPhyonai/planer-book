import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface AuthStatusBannerProps {
  error?: string | null;
  success?: string | null;
  isEmailProviderDisabled?: boolean;
  info?: string | null;
}

export function AuthStatusBanner({
  error,
  success,
  isEmailProviderDisabled = false,
  info,
}: AuthStatusBannerProps) {
  if (isEmailProviderDisabled) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#E7D4B6] bg-[#FCF6EC] px-3.5 py-3 text-xs leading-relaxed text-[#6B4A1E] flex items-start gap-2.5 animate-page-in"
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B3782D]" />
        <div>
          <p className="font-semibold text-[#5C3D14]">
            Email &amp; password sign-in isn&apos;t enabled yet
          </p>
          <p className="mt-0.5 text-[#755326]">
            Use <span className="font-medium">Continue with Google</span> right away, or enable
            Email/Password in Firebase Console under{' '}
            <span className="font-mono-num">Authentication → Sign-in method</span>.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#EBC6D2] bg-[#FDF1F5] px-3.5 py-2.5 text-xs leading-relaxed text-[#8C2F4F] flex items-start gap-2.5 animate-page-in"
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C04C72]" />
        <span>{error}</span>
      </div>
    );
  }

  if (success) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[#C6DCE8] bg-[#EFF7FC] px-3.5 py-2.5 text-xs leading-relaxed text-[#254E6E] flex items-start gap-2.5 animate-page-in"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#3F7EA8]" />
        <span>{success}</span>
      </div>
    );
  }

  if (info) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[#DDD5EC] bg-[#F5F2FB] px-3.5 py-2.5 text-xs leading-relaxed text-[#4C3F6A] flex items-start gap-2.5 animate-page-in"
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#7260A1]" />
        <span>{info}</span>
      </div>
    );
  }

  return null;
}
