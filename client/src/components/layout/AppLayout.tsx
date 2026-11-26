import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TopBar } from './TopBar';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { TaskModalProvider } from '@/context/TaskModalProvider';
import { NewTaskButton } from '@/components/tasks/NewTaskButton';
import { useNewTaskShortcut } from '@/hooks/useNewTaskShortcut';

function KeyboardShortcuts() {
  useNewTaskShortcut();
  return null;
}

export function AppLayout() {
  const { user } = useAuth();
  const { setPreference } = useTheme();
  const savedTheme = user?.theme;

  // Apply the theme saved on the account (e.g. after logging in on a new device).
  useEffect(() => {
    if (savedTheme) setPreference(savedTheme);
  }, [savedTheme, setPreference]);

  return (
    <TaskModalProvider>
      <KeyboardShortcuts />
      <div className="min-h-screen">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-brand-600 px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <Sidebar />
        <div className="md:pl-60">
          <TopBar actions={<NewTaskButton />} />
          <main id="main" className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-10">
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
    </TaskModalProvider>
  );
}
