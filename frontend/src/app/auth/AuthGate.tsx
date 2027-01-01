import React, { useEffect, useState } from 'react';
import { safeRelativeAppPath } from './safeNextPath.ts';
import { validateOwnerRegistration, type AuthController, type AuthSessionSnapshot } from './useAuthStore.ts';
import { OAuthButtons } from './oauth-buttons.tsx';
import { AccountTypeSelect } from './account-type-select.tsx';
import { AuthHeader } from './auth-header.tsx';
import './authGate.css';

export interface AuthGateProps {
  controller: AuthController;
  nextPath?: string | null;
  onAuthenticated?: (safeNext: string) => void;
  children: React.ReactNode;
}

const OAUTH_ERROR_MAP: Record<string, string> = {
  invalid_credentials: 'Invalid email/username or password.',
  check_email_or_password: 'Invalid email/username or password.',
  email_already_registered: 'An account with this email already exists.',
  registration_closed: 'Registration is closed. Ask an owner for an invite.',
  invite_required: 'Registration is closed. Ask an owner for an invite.',
  email_or_identifier_required: 'Please enter your username or email and password.',
  email_and_password_required: 'Please enter a valid email address and password.',
  validation_failed: 'Please check your input and try again.',
  internal: 'Unexpected error. Please try again.',
  InternalError: 'Unexpected error. Please try again.',
};

const humanErrorMessage = (code: string | null, message: string | null): string => {
  if (message && !OAUTH_ERROR_MAP[message ?? '']) return message;
  if (code && OAUTH_ERROR_MAP[code]) return OAUTH_ERROR_MAP[code];
  return message ?? 'Authentication failed. Please try again.';
};

const goToOAuth = (provider: string) => {
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  window.location.href = `${base}/api/v1/auth/oauth/start/${provider}`;
};

/**
 * Single global authentication boundary across Desktop, Web, and Server modes.
 * Zero hidden default credentials; zero per-card duplicate logins.
 */
export function AuthGate({ controller, nextPath, onAuthenticated, children }: AuthGateProps) {
  const [snap, setSnap] = useState<AuthSessionSnapshot>(() => controller.getState());
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [oauthConfig, setOauthConfig] = useState<{ configured: boolean; providers: Record<string, boolean> } | null>(null);

  useEffect(() => {
    const unsub = controller.subscribe(setSnap);
    void controller.refreshStatus();
    return unsub;
  }, [controller]);

  useEffect(() => {
    void (async () => {
      try {
        const base = typeof window !== 'undefined' ? window.location.origin : '';
        const res = await fetch(`${base}/api/v1/auth/oauth/config`, {
          method: 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' },
        });
        if (res.ok) setOauthConfig(await res.json());
      } catch {
        setOauthConfig({ configured: false, providers: {} });
      }
    })();
  }, []);

  useEffect(() => {
    if (snap.status === 'uninitialized' || (snap.status === 'unauthenticated' && snap.registrationOpen)) {
      // Offer register when backend is uninitialized or registration is open.
      if (snap.status === 'uninitialized') setMode('register');
    }
  }, [snap.status, snap.registrationOpen]);
  useEffect(() => {
    if (snap.retryAfterSeconds === null) return;
    const id = window.setInterval(() => controller.stepCountdown(), 1000);
    return () => window.clearInterval(id);
  }, [snap.retryAfterSeconds, controller]);
  if (snap.status === 'authenticated') return <>{children}</>;
  const isLocked = snap.retryAfterSeconds !== null && snap.retryAfterSeconds > 0;
  const disabled = snap.busy || isLocked || snap.status === 'loading';
  const canRegister = snap.status === 'uninitialized' || snap.registrationOpen || mode === 'register';
  const showRegister = snap.status === 'uninitialized' || mode === 'register';
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    if (disabled) return;
    setLocalError(null);

    let ok = false;
    if (showRegister) {
      const validation = validateOwnerRegistration(
        { username: identifier, email, password, invite_token: inviteToken },
        confirmPassword,
      );
      if (validation) {
        setLocalError(validation);
        return;
      }
      ok = await controller.register({
        username: identifier,
        email,
        password,
        invite_token: inviteToken || undefined,
      });
    } else {
      if (!identifier.trim() || !password) {
        setLocalError('Enter your username or email and password.');
        return;
      }
      ok = await controller.login(identifier, password);
    }

    if (ok) {
      onAuthenticated?.(safeRelativeAppPath(nextPath));
    }
  };

  const bannerMessage = localError ?? humanErrorMessage(snap.error?.code ?? null, snap.error?.message ?? null) ?? null;
  const bannerCode = snap.error?.code ?? null;

  return (
    <main className="cosmos-auth-screen" data-testid="auth-gate-screen">
      <section className="cosmos-auth-card" aria-label="Cosmos Authentication">
        <AuthHeader uninitialized={snap.status === 'uninitialized'} />

        {snap.status !== 'uninitialized' && (
          <div className="cosmos-auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!showRegister}
              className="cosmos-auth-tab"
              data-testid="auth-mode-login"
              data-active={!showRegister}
              onClick={() => {
                setMode('login');
                setLocalError(null);
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={showRegister}
              className="cosmos-auth-tab"
              data-testid="auth-mode-register"
              data-active={showRegister}
              onClick={() => {
                setMode('register');
                setLocalError(null);
              }}
            >
              {snap.registrationOpen ? 'Register' : 'Use invite'}
            </button>
          </div>
        )}

        {hasSubmitted && bannerMessage && (
          <div className="cosmos-auth-error" role="alert" data-testid="auth-error-banner">
            <span>{bannerMessage}</span>
            {bannerCode && <span className="cosmos-auth-remediation">Code: {bannerCode}</span>}
            {snap.error?.remediation_action && (
              <span className="cosmos-auth-remediation">{snap.error.remediation_action}</span>
            )}
            {isLocked && <span>Try again in {snap.retryAfterSeconds}s</span>}
          </div>
        )}

        <form className="cosmos-auth-form" onSubmit={(e) => void handleSubmit(e)}>
          {!showRegister && (
            <AccountTypeSelect value="user" disabled={disabled} onChange={() => {}} />
          )}
          <label className="cosmos-auth-label">
            <span>{showRegister ? 'Username' : 'Username or email'}</span>
            <input
              className="cosmos-auth-input"
              data-testid="auth-identifier-input"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </label>

          {showRegister && (
            <label className="cosmos-auth-label">
              <span>Full name</span>
              <input
                className="cosmos-auth-input"
                data-testid="auth-fullname-input"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>
          )}
          {showRegister && (
            <label className="cosmos-auth-label">
              <span>Email</span>
              <input
                className="cosmos-auth-input"
                data-testid="auth-email-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
          )}

          <label className="cosmos-auth-label">
            <span>Password</span>
            <input
              className="cosmos-auth-input"
              data-testid="auth-password-input"
              type="password"
              autoComplete={showRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {showRegister && (
            <>
              <label className="cosmos-auth-label">
                <span>Confirm password</span>
                <input
                  className="cosmos-auth-input"
                  data-testid="auth-confirm-password-input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>
              {snap.status !== 'uninitialized' && !snap.registrationOpen && (
                <label className="cosmos-auth-label">
                  <span>Invite token</span>
                  <input
                    className="cosmos-auth-input"
                    data-testid="auth-invite-input"
                    type="text"
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                  />
                </label>
              )}
            </>
          )}

          <button className="cosmos-auth-submit" type="submit" data-testid="auth-submit-btn" disabled={disabled}>
            {isLocked
              ? `Try again in ${snap.retryAfterSeconds}s`
              : snap.busy
                ? 'Please wait…'
                : showRegister
                  ? 'Create account'
                  : 'Sign in'}
          </button>

          {oauthConfig && oauthConfig.configured && (
            <div className="cosmos-auth-oauth-divider">
              <span>Or continue with</span>
            </div>
          )}
          <OAuthButtons
            providers={oauthConfig?.providers ?? {}}
            configured={oauthConfig?.configured ?? false}
            onClick={goToOAuth}
          />

          {snap.status !== 'uninitialized' && !showRegister && !snap.registrationOpen && !canRegister && (
            <p className="cosmos-auth-subtitle">Registration is closed. Ask an owner for an invite.</p>
          )}
        </form>
      </section>
    </main>
  );
}
