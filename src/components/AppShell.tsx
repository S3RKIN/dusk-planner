import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { repo, supabase } from '../data';
import './AppShell.css';
import { IconChart, IconLogout, IconPlan, IconProject, IconSun, IconTemplate } from './icons';

/** Розділи застосунку. `soon: true` — з'являться на наступних етапах. */
const NAV = [
  { to: '/', label: 'Сьогодні', icon: IconSun, end: true },
  { to: '/templates', label: 'Шаблони', icon: IconTemplate },
  { to: '/projects', label: 'Проєкти', icon: IconProject, soon: true },
  { to: '/plans', label: 'Плани', icon: IconPlan, soon: true },
  { to: '/dashboard', label: 'Дашборд', icon: IconChart, soon: true },
];

export function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden>
      <path d="M2 2h4v1H2z" fill="#ffd890" />
      <path d="M1 3h6v1H1z" fill="#ffb86a" />
      <path d="M1 4h6v1H1z" fill="#f38a5a" />
      <path d="M0 6h8v1H0z" fill="#7a5cf0" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <Logo /> Dusk
        </NavLink>
        <nav className="tabs">
          {NAV.map((n) =>
            n.soon ? (
              <span key={n.to} className="tab soon" title="Наступні етапи">
                <n.icon /> {n.label} <span className="soon-badge">скоро</span>
              </span>
            ) : (
              <NavLink key={n.to} to={n.to} end={n.end} className="tab">
                <n.icon /> {n.label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="topbar__right">
          <span className={`label mode-badge${repo.mode === 'supabase' ? ' synced' : ''}`}>
            {repo.mode === 'supabase' ? 'синхронізація' : 'локальний режим'}
          </span>
          {supabase && (
            <button className="btn btn-ghost btn-icon" title="Вийти" onClick={() => supabase!.auth.signOut()}>
              <IconLogout />
            </button>
          )}
        </div>
      </header>

      <main className="shell__main">{children}</main>

      <nav className="bottom-nav">
        {NAV.map((n) =>
          n.soon ? (
            <span key={n.to} className="soon">
              <n.icon size={20} />
              {n.label}
            </span>
          ) : (
            <NavLink key={n.to} to={n.to} end={n.end}>
              <n.icon size={20} />
              {n.label}
            </NavLink>
          ),
        )}
      </nav>
    </div>
  );
}

/** Каркас сторінки: бічна панель ліворуч + контент. */
export function Page({
  sidebar,
  children,
  hideSidebarOnMobile,
}: {
  sidebar?: ReactNode;
  children: ReactNode;
  hideSidebarOnMobile?: boolean;
}) {
  return (
    <div className="page">
      {sidebar && (
        <aside className={`page__sidebar${hideSidebarOnMobile ? ' page__sidebar--hide-mobile' : ''}`}>{sidebar}</aside>
      )}
      <div className="page__content">
        <div className="page__inner">{children}</div>
      </div>
    </div>
  );
}
