import React from 'react';

const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'feed', label: 'Feed' },
  { id: 'people', label: 'People' },
  { id: 'companies', label: 'Companies' },
  { id: 'alerts', label: 'Alerts' },
];

export function ProfileSubNav(): React.JSX.Element {
  return (
    <nav className="cosmos-profile-subnav" aria-label="Profile navigation">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className="cosmos-profile-tab"
          data-testid={`profile-tab-${tab.id}`}
        >
          {tab.label}
        </button>
      ))}
      <div className="cosmos-profile-search">
        <input type="text" placeholder="Search directory…" className="cosmos-profile-input" autoComplete="off" />
      </div>
    </nav>
  );
}