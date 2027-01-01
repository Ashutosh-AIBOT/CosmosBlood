import React from 'react';
import { ProfileSubNav } from './ProfileSubNav.tsx';
import { ProfilePersonalSidebar } from './ProfilePersonalSidebar.tsx';
import { ProfileHeroCard } from './ProfileHeroCard.tsx';
import { ProfileDirectoryPanel } from './ProfileDirectoryPanel.tsx';
import { ProfileAlertsPanel } from './ProfileAlertsPanel.tsx';

export function ProfileModeView(): React.JSX.Element {
  return (
    <section className="cosmos-profile-mode" aria-label="Profile mode">
      <ProfileSubNav />
      <div className="cosmos-profile-body">
        <aside className="cosmos-profile-sidebar">
          <ProfilePersonalSidebar />
        </aside>
        <main className="cosmos-profile-main">
          <ProfileHeroCard />
          <ProfileDirectoryPanel />
          <ProfileAlertsPanel />
        </main>
      </div>
    </section>
  );
}