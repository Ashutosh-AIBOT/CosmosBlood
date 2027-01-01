import React from 'react';

export interface AuthHeaderProps {
  uninitialized: boolean;
}

const GALAXY_SVG = (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z" />
    <path d="M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 0 0 -14 0" />
    <path d="M5.5 5.5a1 1 0 1 0 2 2a1 1 0 0 0 -2 -2z" />
    <path d="M18.5 18.5a1 1 0 1 0 2 2a1 1 0 0 0 -2 -2z" />
  </svg>
);

export function AuthHeader({ uninitialized }: AuthHeaderProps): React.JSX.Element {
  return (
    <header className="cosmos-auth-header">
      <div className="cosmos-auth-brand" aria-hidden="true">{GALAXY_SVG}</div>
      <h1 className="cosmos-auth-title">
        {uninitialized ? 'Create Owner Account' : 'Sign in to Cosmos'}
      </h1>
      <p className="cosmos-auth-subtitle">
        {uninitialized
          ? 'Set up the first owner account to unlock your workspace.'
          : 'One session unlocks Workspace, Profile, AI, and Settings.'}
      </p>
    </header>
  );
}