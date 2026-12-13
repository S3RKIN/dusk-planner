import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { repo } from '../data';
import './AppShell.css';
import { useNetwork } from '../hooks/useNetwork';
import { Toasts } from './Toasts';
import { Particles } from './Particles';
import { PixelSunset } from './PixelSunset';
import { THEMES, useTheme } from '../lib/theme';
import { IconCalendar, IconChart, IconGear, IconPlan, IconProject, IconSun, IconTemplate } from './icons';

/** Розділи застосунку. */
const NAV = [
  { to: '/', label: 'Сьогодні', icon: IconSun, end: true },
  { to: '/templates', label: 'Шаблони', icon: IconTemplate },
  { to: '/projects', label: 'Проєкти', icon: IconProject },
  { to: '/calendar', label: 'Календар', icon: IconCalendar },
  { to: '/plans', label: 'Плани', icon: IconPlan },
  { to: '/dashboard', label: 'Дашборд', icon: IconChart },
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
  const net = useNetwork();
  const theme = useTheme();
  const particles = THEMES.find((t) => t.id === theme.theme)?.particles;
  return (
    <div className="shell">
      {theme.glass && (
        <div className="backdrop" aria-hidden>
          <PixelSunset className="backdrop__scene" />
        </div>
      )}
      <header className="topbar">
        <NavLink to="/" className="brand">
          <Logo /> Dusk
        </NavLink>
        <nav className="tabs">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="tab">
              <n.icon /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar__right">
          {repo.mode === 'supabase' && (!net.online || net.pending > 0) ? (
            <span className="label mode-badge offline" title="Зміни збережуться на сервері, щойно з'явиться інтернет. Не виходь з акаунта до того.">
              офлайн{net.pending > 0 && ` · ${net.pending} в черзі`}
            </span>
          ) : (
            <span className={`label mode-badge${repo.mode === 'supabase' ? ' synced' : ''}`}>
              {repo.mode === 'supabase' ? 'синхронізація' : 'локальний режим'}
            </span>
          )}
          <NavLink to="/settings" className="btn btn-ghost btn-icon" title="Налаштування" aria-label="Налаштування">
            <IconGear />
          </NavLink>
        </div>
      </header>

      <main className="shell__main">{children}</main>
      {particles && theme.particles && <Particles key={particles} kind={particles} />}
      <Toasts />

      <nav className="bottom-nav">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <n.icon size={20} />
            {n.label}
          </NavLink>
        ))}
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
