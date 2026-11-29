import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Shell } from '@/components/layout/Shell';
import { Login } from '@/modules/auth/Login';
import { ScannerPage } from '@/modules/scanner/ScannerPage';
import { PettyCashLedger } from '@/modules/petty-cash/PettyCashLedger';
import { ProjectsPage } from '@/modules/projects/ProjectsPage';
import { ReportsPage } from '@/modules/reports/ReportsPage';
import { AdminPage } from '@/modules/admin/AdminPage';
import { AccountPage } from '@/modules/account/AccountPage';
import { isFeatureEnabled, type FeatureFlags } from '@/services/featureFlags';
import { isAdmin } from '@/services/auth';
import { LanguageProvider, useLanguage } from '@/hooks/useLanguage';
import { ThemeProvider } from '@/hooks/useTheme';
import { t } from '@/services/i18n';

class LoginFallbackBoundary extends React.Component<
  React.PropsWithChildren,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application rendering failed; showing the login screen.', error, info);
  }

  render() {
    return this.state.hasError ? <Login /> : this.props.children;
  }
}

function FeatureGate({
  flag,
  children,
}: {
  flag: keyof FeatureFlags;
  children: React.ReactNode;
}) {
  if (!isFeatureEnabled(flag)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AdminGate({ children }: { children: React.ReactNode }) {
  const { role } = useAuth();
  return isAdmin(role) ? <>{children}</> : <Navigate to="/scanner" replace />;
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <LoginFallbackBoundary>
          <AppContent />
        </LoginFallbackBoundary>
      </ThemeProvider>
    </LanguageProvider>
  );
}

function AppContent() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { lang } = useLanguage();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5FAF7] dark:bg-slate-950">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600 dark:text-slate-300">{t('loading', lang)}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Login />;

  return (
    <Shell>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={user!.role === 'ADMIN' ? '/admin' : '/scanner'}
              replace
            />
          }
        />
        <Route path="/scanner" element={<FeatureGate flag="scanner"><ScannerPage /></FeatureGate>} />
        <Route path="/petty-cash" element={<FeatureGate flag="pettyCash"><PettyCashLedger /></FeatureGate>} />
        <Route path="/projects" element={<FeatureGate flag="projects"><ProjectsPage /></FeatureGate>} />
        <Route path="/reports" element={<FeatureGate flag="reports"><ReportsPage /></FeatureGate>} />
        <Route path="/admin" element={<FeatureGate flag="admin"><AdminGate><AdminPage /></AdminGate></FeatureGate>} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
