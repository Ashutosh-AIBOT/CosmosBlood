import React from 'react';

export interface OAuthButtonsProps {
  providers: Record<string, boolean>;
  configured: boolean | null;
  onClick: (provider: string) => void;
}

export function OAuthButtons({ providers, configured, onClick }: OAuthButtonsProps): JSX.Element {
  const isConfigured = (provider: string) => configured === true && Boolean(providers[provider]);

  const renderBtn = (provider: 'google' | 'github', label: string): JSX.Element | null => {
    if (configured === null && providers[provider] === undefined) return null;
    const enabled = isConfigured(provider);
    return (
      <button
        type="button"
        className={`cosmos-auth-oauth-btn${enabled ? '' : ' cosmos-auth-oauth-btn-disabled'}`}
        data-testid={`auth-oauth-${provider}`}
        disabled={!enabled}
        title={enabled ? undefined : `Set COSMOS_OAUTH_${provider.toUpperCase()}_CLIENT_ID to enable`}
        onClick={() => onClick(provider)}
      >
        {label}{!enabled && ' (not configured)'}
      </button>
    );
  };

  return (
    <>
      {renderBtn('google', 'Continue with Google')}
      {renderBtn('github', 'Continue with GitHub')}
    </>
  );
}