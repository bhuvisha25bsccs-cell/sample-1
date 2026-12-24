import type { ReactNode } from 'react';
import { APP_NAME } from '../appMeta';
import FeedbackMessage from './FeedbackMessage';
import { PRIMARY_NAV, routeHref, type Route } from '../utils/navigation';
import '../styles/layout.css';

interface AppShellProps {
  activeRoute: Route;
  onNavigate: (route: Route) => void;
  notice?: string | null;
  children: ReactNode;
}

export default function AppShell({ activeRoute, onNavigate, notice, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__brand-row">
            <a
              className="brand"
              href={routeHref('home')}
              onClick={(event) => {
                event.preventDefault();
                onNavigate('home');
              }}
            >
              <span className="brand__mark" aria-hidden="true">
                ✨
              </span>
              <span className="brand__name">{APP_NAME}</span>
            </a>
            <a
              className={`header-link${activeRoute === 'settings' ? ' header-link--active' : ''}`}
              href={routeHref('settings')}
              aria-current={activeRoute === 'settings' ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                onNavigate('settings');
              }}
            >
              Settings
            </a>
          </div>

          <nav className="app-nav" aria-label="Primary navigation">
            <ul className="app-nav__list">
              {PRIMARY_NAV.map((item) => {
                const isActive = activeRoute === item.route;
                return (
                  <li key={item.route}>
                    <a
                      className={`app-nav__link${isActive ? ' app-nav__link--active' : ''}`}
                      href={routeHref(item.route)}
                      aria-label={item.label}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigate(item.route);
                      }}
                    >
                      <span className="app-nav__label">{item.label}</span>
                      <span className="app-nav__short-label" aria-hidden="true">
                        {item.shortLabel}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        {notice && (
          <div className="global-notice">
            <FeedbackMessage tone="info">{notice}</FeedbackMessage>
          </div>
        )}
        {children}
      </main>

      <footer className="app-footer">
        <p>{APP_NAME} — saved only in this browser, no account needed.</p>
      </footer>
    </div>
  );
}
