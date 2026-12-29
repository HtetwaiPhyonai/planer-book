import { useEffect, useState } from 'react';
import { ART_ASSETS } from '../../types/planner';
import { AuthBrandPanel } from './AuthBrandPanel';
import { DemoAccessCard } from './DemoAccessCard';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { AuthScreen } from './types';

interface AuthPortalProps {
  initialScreen?: AuthScreen;
  plannerTitle?: string;
  authBusy: boolean;
  authError: string | null;
  isOnline: boolean;
  onClearError: () => void;
  onSignInGoogle: (rememberMe: boolean) => Promise<boolean>;
  onSignInEmail: (email: string, password: string, rememberMe: boolean) => Promise<boolean>;
  onRegisterEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  onSendPasswordReset: (email: string) => Promise<boolean>;
  onTryDemo: () => void;
}

export function AuthPortal({
  initialScreen = 'login',
  plannerTitle = 'Mochi Bunny Planner',
  authBusy,
  authError,
  isOnline,
  onClearError,
  onSignInGoogle,
  onSignInEmail,
  onRegisterEmail,
  onSendPasswordReset,
  onTryDemo,
}: AuthPortalProps) {
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  const [prefillEmail, setPrefillEmail] = useState('');

  useEffect(() => {
    setScreen(initialScreen);
  }, [initialScreen]);

  const navigate = (next: AuthScreen, emailForReset?: string) => {
    if (emailForReset !== undefined) setPrefillEmail(emailForReset);
    onClearError();
    setScreen(next);
  };

  return (
    <div className="relative isolate min-h-dvh w-screen overflow-y-auto bg-[#F4F7FC] flex flex-col items-center justify-center px-3 py-6 sm:px-6 sm:py-10">
      {/* Subtle sunlit cotton-linen desk backdrop + soft sky/lavender/cream watercolor washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-30"
        style={{
          backgroundImage: `url(${ART_ASSETS.deskBackdrop})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_12%_12%,rgba(198,224,250,0.72),transparent_46%),radial-gradient(ellipse_at_88%_18%,rgba(225,214,246,0.72),transparent_48%),radial-gradient(ellipse_at_50%_92%,rgba(251,243,225,0.78),transparent_52%)]"
      />

      {/* Main Responsive Auth Card */}
      <div className="relative z-10 w-full max-w-[960px] rounded-[32px] bg-[#FFFFFF]/95 backdrop-blur-md border border-white shadow-[0_30px_80px_-28px_rgba(64,72,118,0.28),0_10px_28px_-14px_rgba(70,106,168,0.12),0_0_0_1px_rgba(222,226,238,0.85)] overflow-hidden grid grid-cols-1 lg:grid-cols-[430px_1fr] auth-card-enter">
        {/* Left Watercolor Bunny Editorial Panel */}
        <AuthBrandPanel screen={screen} plannerTitle={plannerTitle} />

        {/* Right Interactive Auth Panel */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 bg-gradient-to-b from-white via-[#FBFDFF] to-[#FCF9F4]">
          <div className="space-y-5">
            {/* Compact screen switcher tabs (Login | Register) */}
            {screen !== 'forgot' && (
              <div
                role="tablist"
                aria-label="Authentication view"
                className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F0F2FA] border border-[#E3E6F2]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={screen === 'login'}
                  onClick={() => navigate('login')}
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
                  onClick={() => navigate('register')}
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

            {!isOnline && (
              <div className="rounded-2xl border border-[#E8D8BE] bg-[#FCF7EC] px-3.5 py-2 text-xs text-[#6B502A]">
                You appear to be offline. Sign-in requires a connection, or try Demo Mode below.
              </div>
            )}

            {/* Active Screen */}
            {screen === 'login' && (
              <LoginForm
                initialEmail={prefillEmail}
                authBusy={authBusy}
                authError={authError}
                onClearError={onClearError}
                onSignInEmail={onSignInEmail}
                onSignInGoogle={onSignInGoogle}
                onSwitchToRegister={() => navigate('register')}
                onSwitchToForgot={(email) => navigate('forgot', email)}
                idPrefix="portal-login"
              />
            )}

            {screen === 'register' && (
              <RegisterForm
                authBusy={authBusy}
                authError={authError}
                onClearError={onClearError}
                onRegisterEmail={onRegisterEmail}
                onSignInGoogle={onSignInGoogle}
                onSwitchToLogin={() => navigate('login')}
                idPrefix="portal-register"
              />
            )}

            {screen === 'forgot' && (
              <ForgotPasswordForm
                initialEmail={prefillEmail}
                authBusy={authBusy}
                authError={authError}
                onClearError={onClearError}
                onSendPasswordReset={onSendPasswordReset}
                onBackToLogin={() => navigate('login')}
                idPrefix="portal-forgot"
              />
            )}
          </div>

          {/* Demo Access Card */}
          <div className="pt-4 border-t border-[#ECEAF3]">
            <DemoAccessCard onTryDemo={onTryDemo} disabled={authBusy} />
          </div>
        </div>
      </div>

      {/* Gentle footer note */}
      <p className="relative z-10 mt-5 text-center text-[11px] text-[#77738B]">
        Your planner pages, moods, tasks, and habits stay private to your own account.
      </p>
    </div>
  );
}
