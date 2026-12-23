import { useEffect, useState } from 'react';
import AppShell from './components/AppShell';
import HomePage from './pages/HomePage';
import PracticePage from './pages/PracticePage';
import WordBankPage from './pages/WordBankPage';
import ProgressPage from './pages/ProgressPage';
import SettingsPage from './pages/SettingsPage';
import { useAppState } from './hooks/useAppState';
import { getRouteFromHash, navigateTo, routeHref, type Route } from './utils/navigation';

const PRIMARY_ROUTES: readonly Route[] = ['home', 'practice', 'word-bank', 'progress', 'settings'];

export default function App() {
  const { state, setPreferences } = useAppState();
  const [route, setRoute] = useState<Route>(() => getRouteFromHash(window.location.hash));

  useEffect(() => {
    const handleHashChange = () => setRoute(getRouteFromHash(window.location.hash));
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (nextRoute: Route) => {
    if (nextRoute === getRouteFromHash(window.location.hash)) {
      setRoute(nextRoute);
      return;
    }
    navigateTo(nextRoute);
  };

  const handleLinkNavigation = (event: React.MouseEvent<HTMLAnchorElement>, target: Route) => {
    event.preventDefault();
    handleNavigate(target);
  };

  return (
    <AppShell activeRoute={route} onNavigate={handleNavigate}>
      {route === 'home' && (
        <HomePage
          state={state}
          onStartPractice={() => handleNavigate('practice')}
          onOpenSettings={() => handleNavigate('settings')}
        />
      )}
      {route === 'practice' && <PracticePage />}
      {route === 'word-bank' && <WordBankPage />}
      {route === 'progress' && <ProgressPage />}
      {route === 'settings' && (
        <SettingsPage state={state} onGradeChange={(grade) => setPreferences({ grade })} />
      )}
      {!PRIMARY_ROUTES.includes(route) && (
        <section className="page-section" aria-labelledby="placeholder-title">
          <div className="placeholder-card">
            <h1 id="placeholder-title">{route}</h1>
            <p>
              This area is coming soon.{' '}
              <a href={routeHref('home')} onClick={(e) => handleLinkNavigation(e, 'home')}>
                Back to Home
              </a>
            </p>
          </div>
        </section>
      )}
    </AppShell>
  );
}
