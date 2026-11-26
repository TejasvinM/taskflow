import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { queryClient } from '@/api/queryClient';
import { AuthProvider } from '@/context/AuthProvider';
import { ThemeProvider } from '@/context/ThemeProvider';
import { AppRoutes } from '@/routes';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </BrowserRouter>
          <Toaster
            position="bottom-right"
            containerClassName="!bottom-20 md:!bottom-4"
            toastOptions={{
              className:
                '!rounded-xl !bg-white !text-sm !text-slate-900 !shadow-lg dark:!bg-slate-800 dark:!text-slate-100',
            }}
          />
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
