import { useState } from 'react';
import { Layout } from './components/Layout';
import { SyncConflictModal } from './components/SyncConflictModal';
import { DashboardProvider, useDashboard } from './context/DashboardContext';
import { AuthScreen } from './screens/AuthScreen';
import { HabitsScreen } from './screens/HabitsScreen';
import { JournalScreen } from './screens/JournalScreen';
import { ListsScreen } from './screens/ListsScreen';
import { MoneyScreen } from './screens/MoneyScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { YearScreen } from './screens/YearScreen';
import type { ScreenId } from './types';

function DashboardRouter() {
  const { user, authLoading, t } = useDashboard();
  const [activeScreen, setActiveScreen] = useState<ScreenId>('today');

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

  const renderScreen = () => {
    switch (activeScreen) {
      case 'today':
        return <TodayScreen onNavigate={setActiveScreen} />;
      case 'year2027':
        return <YearScreen />;
      case 'habits':
        return <HabitsScreen />;
      case 'money':
        return <MoneyScreen />;
      case 'journal':
        return <JournalScreen />;
      case 'review':
        return <ReviewScreen />;
      case 'lists':
        return <ListsScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <>
      <Layout activeScreen={activeScreen} onNavigate={setActiveScreen}>
        {renderScreen()}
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
