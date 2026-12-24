import { useCallback, useEffect, useState } from 'react';
import AppShell from './components/AppShell';
import HomePage from './pages/HomePage';
import PracticePage from './pages/PracticePage';
import WordBankPage from './pages/WordBankPage';
import ReviewPage from './pages/ReviewPage';
import LightningPage from './pages/LightningPage';
import ProgressPage from './pages/ProgressPage';
import SettingsPage from './pages/SettingsPage';
import ContestPage from './pages/ContestPage';
import ContestSetupPage from './pages/ContestSetupPage';
import { useAppState } from './hooks/useAppState';
import { getRouteFromHash, navigateTo, routeHref, type Route } from './utils/navigation';
import { markWordReviewed, recordAttempt, removeWord } from './utils/wordBank';
import { createDefaultState } from './utils/storage';
import type { Attempt, DraftSession } from './data/types';

const FULL_PAGE_ROUTES: readonly Route[] = [
  'home',
  'practice',
  'word-bank',
  'progress',
  'settings',
  'review',
  'lightning',
  'contest-setup',
  'contest',
];

export default function App() {
  const { state, storageNotice, setPreferences, updateState, resetAllData } = useAppState();
  const [route, setRoute] = useState<Route>(() => getRouteFromHash(window.location.hash));
  const [focusWordId, setFocusWordId] = useState<string | null>(null);

  const handleAttempt = useCallback(
    (attempt: Attempt) => {
      updateState((previous) => recordAttempt(previous, attempt));
    },
    [updateState],
  );

  const handleSessionComplete = useCallback(() => {
    updateState((previous) => ({
      ...previous,
      sessionsCompleted: previous.sessionsCompleted + 1,
      draft: null,
    }));
  }, [updateState]);

  const handleDraftChange = useCallback(
    (draft: DraftSession | null) => {
      updateState((previous) => ({ ...previous, draft }));
    },
    [updateState],
  );

  useEffect(() => {
    const handleHashChange = () => setRoute(getRouteFromHash(window.location.hash));
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (nextRoute: Route) => {
    if (nextRoute !== 'review') setFocusWordId(null);
    if (nextRoute === getRouteFromHash(window.location.hash)) {
      setRoute(nextRoute);
      return;
    }
    navigateTo(nextRoute);
  };

  const handlePracticeWord = (wordId: string) => {
    setFocusWordId(wordId);
    handleNavigate('review');
  };

  const handleLinkNavigation = (event: React.MouseEvent<HTMLAnchorElement>, target: Route) => {
    event.preventDefault();
    handleNavigate(target);
  };

  return (
    <AppShell activeRoute={route} onNavigate={handleNavigate} notice={storageNotice}>
      {route === 'home' && (
        <HomePage
          state={state}
          onStartPractice={() => handleNavigate('practice')}
          onOpenSettings={() => handleNavigate('settings')}
          onLightning={() => handleNavigate('lightning')}
          onReview={() => handleNavigate('review')}
          onContestSetup={() => handleNavigate('contest-setup')}
        />
      )}
      {route === 'practice' && (
        <PracticePage
          state={state}
          onAttempt={handleAttempt}
          onSessionComplete={handleSessionComplete}
          onDraftChange={handleDraftChange}
          onOpenSettings={() => handleNavigate('settings')}
        />
      )}
      {route === 'word-bank' && (
        <WordBankPage
          state={state}
          onStartPractice={() => handleNavigate('practice')}
          onReview={() => {
            setFocusWordId(null);
            handleNavigate('review');
          }}
          onPracticeWord={handlePracticeWord}
          onMarkReviewed={(wordId) =>
            updateState((previous) => markWordReviewed(previous, wordId))
          }
          onRemoveWord={(wordId) => updateState((previous) => removeWord(previous, wordId))}
        />
      )}
      {route === 'progress' && <ProgressPage state={state} />}
      {route === 'review' && (
        <ReviewPage
          state={state}
          onAttempt={handleAttempt}
          onSessionComplete={handleSessionComplete}
          focusWordId={focusWordId}
        />
      )}
      {route === 'lightning' && (
        <LightningPage
          state={state}
          onAttempt={handleAttempt}
          onSessionComplete={handleSessionComplete}
          onOpenSettings={() => handleNavigate('settings')}
        />
      )}
      {route === 'settings' && (
        <SettingsPage
          state={state}
          storageNotice={storageNotice}
          onChangeGrade={(grade) => setPreferences({ grade })}
          onChangeDifficulty={(difficulty) => setPreferences({ difficulty })}
          onToggleSound={(soundEnabled) => setPreferences({ soundEnabled })}
          onToggleCelebrations={(celebrationsEnabled) => setPreferences({ celebrationsEnabled })}
          onResetPreferences={() => setPreferences(createDefaultState().preferences)}
          onLocalDataReset={resetAllData}
        />
      )}
      {route === 'contest-setup' && (
        <ContestSetupPage
          savedConfig={state.contests.config}
          onSaveConfig={(config) =>
            updateState((previous) => ({
              ...previous,
              contests: { ...previous.contests, config },
            }))
          }
        />
      )}
      {route === 'contest' && (
        <ContestPage
          state={state}
          onAttempt={handleAttempt}
          onSessionComplete={handleSessionComplete}
          onSaveResult={(score, total, title) =>
            updateState((previous) => ({
              ...previous,
              contests: {
                ...previous.contests,
                results: [
                  ...previous.contests.results,
                  { title, score, total, completedAt: new Date().toISOString() },
                ],
              },
            }))
          }
        />
      )}
      {!FULL_PAGE_ROUTES.includes(route) && (
        <section className="page-section" aria-labelledby="not-found-title">
          <div className="placeholder-card">
            <h1 id="not-found-title">We could not find that page</h1>
            <p>No worries — let's head back to your spelling dashboard.</p>
            <a href={routeHref('home')} onClick={(e) => handleLinkNavigation(e, 'home')}>
              Back to Home
            </a>
          </div>
        </section>
      )}
    </AppShell>
  );
}
