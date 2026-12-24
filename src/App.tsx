import { lazy, Suspense, useState } from 'react';
import { Layout } from './components/Layout';
import { SyncConflictModal } from './components/SyncConflictModal';
import { DashboardProvider, useDashboard } from './context/DashboardContext';
import { AuthScreen } from './screens/AuthScreen';
import { TodayScreen } from './screens/TodayScreen';
import type { NavigationTarget, ScreenId } from './types';

const YearScreen = lazy(() =>
  import('./screens/YearScreen').then((m) => ({ default: m.YearScreen }))
);
const HabitsScreen = lazy(() =>
  import('./screens/HabitsScreen').then((m) => ({ default: m.HabitsScreen }))
);
const MoneyScreen = lazy(() =>
  import('./screens/MoneyScreen').then((m) => ({ default: m.MoneyScreen }))
);
const JournalScreen = lazy(() =>
  import('./screens/JournalScreen').then((m) => ({ default: m.JournalScreen }))
);
const ReviewScreen = lazy(() =>
  import('./screens/ReviewScreen').then((m) => ({ default: m.ReviewScreen }))
);
const ListsScreen = lazy(() =>
  import('./screens/ListsScreen').then((m) => ({ default: m.ListsScreen }))
);
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((m) => ({
    default: m.SettingsScreen,
  }))
);

function DashboardRouter() {
  const { user, authLoading, t } = useDashboard();
  const [navTarget, setNavTarget] = useState<NavigationTarget>({
    screen: 'today',
  });

  if (authLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f6f7f9] text-sm text-slate-500 dark:bg-[#0b0f14] dark:text-slate-400">
        {t.auth.loading}
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const handleScreenNavigate = (screen: ScreenId) => {
    setNavTarget({ screen });
  };

  const renderScreen = () => {
    switch (navTarget.screen) {
      case 'today':
        return <TodayScreen onNavigate={handleScreenNavigate} />;
      case 'year2027':
        return <YearScreen />;
      case 'habits':
        return <HabitsScreen />;
      case 'money':
        return <MoneyScreen />;
      case 'journal':
        return <JournalScreen initialDate={navTarget.journalDate} />;
      case 'review':
        return <ReviewScreen initialWeekStart={navTarget.reviewWeekStart} />;
      case 'lists':
        return <ListsScreen initialTab={navTarget.listKind} />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <>
      <Layout activeScreen={navTarget.screen} onNavigate={setNavTarget}>
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.auth.loading}
            </div>
          }
        >
          {renderScreen()}
        </Suspense>
      </Layout>
      <SyncConflictModal />
    </>
  );
}

export function App() {
  return (
    <DashboardProvider>
      <DashboardRouter />
    </DashboardProvider>
  );
}
