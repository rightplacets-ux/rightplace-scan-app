import { Menu, X, User, LogOut, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { t } from '@/services/i18n';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { isFeatureEnabled, MODULE_ROUTES } from '@/services/featureFlags';
import { tenantConfig } from '@/services/tenant';
import { InstallAppButton } from './InstallAppButton';

const mobileNavItems = [
  { route: '/', label: 'home', flag: null },
  { route: MODULE_ROUTES.scanner, label: 'scanner', flag: 'scanner' },
  { route: MODULE_ROUTES.pettyCash, label: 'pettyCash', flag: 'pettyCash' },
  { route: MODULE_ROUTES.projects, label: 'projects', flag: 'projects' },
  { route: MODULE_ROUTES.reports, label: 'reports', flag: 'reports' },
  { route: MODULE_ROUTES.admin, label: 'admin', flag: 'admin' },
  { route: '/account', label: 'profile', flag: null },
] as const;

export function Header({ className }: { className?: string }) {
  const { user, logout, role } = useAuth();
  const { lang } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const config = tenantConfig.getConfig();
  const brandName = lang === 'ar' ? config.nameAr : config.nameEn;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-16 items-center gap-2 border-b bg-white/80 backdrop-blur-md border-slate-200 dark:bg-slate-900/80 dark:border-slate-700 px-4',
        className
      )}
    >
      <div className="flex items-center gap-2">
        <button
          onClick={() => setMobileMenuOpen((p) => !p)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label={t('menu', lang)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="ms-1 max-w-[42vw] truncate text-start text-sm font-bold tracking-tight text-[#1B5E2B] dark:text-white"
          aria-label={brandName}
        >
          {brandName}
        </button>
      </div>

      <div className="ms-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setRefreshing(true);
            window.setTimeout(() => window.location.reload(), 100);
          }}
          disabled={refreshing}
          aria-label={t('refresh', lang)}
          title={t('refresh', lang)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-[#E4F3EC] hover:text-[#1B5E2B] disabled:opacity-70 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
        <InstallAppButton />
        <ThemeToggle />
        <LanguageToggle />
        {user && (
          <div className="flex items-center gap-2">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'ar' ? user.nameAr : user.name}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {role === 'ADMIN' ? t('roleAdmin', lang) : t('roleEmployee', lang)}
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label={t('profile', lang)}
              title={t('profile', lang)}
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <User className="w-5 h-5" />
            </button>
            <button
              onClick={logout}
              className="hidden md:block p-1.5 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
              aria-label={t('logout', lang)}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label={t('mobileNavigation', lang)}
          className="absolute left-0 right-0 top-full z-50 border-b border-slate-200 bg-white p-3 shadow-card dark:border-slate-700 dark:bg-slate-900 md:hidden"
        >
          <div className="space-y-1">
            {mobileNavItems.map((item) => {
              if (item.flag && !isFeatureEnabled(item.flag)) return null;
              if (item.label === 'admin' && role !== 'ADMIN') return null;
              const isActive = location.pathname === item.route;
              return (
                <Link
                  key={item.route}
                  to={item.route}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'block rounded-lg px-4 py-3 text-sm font-medium',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  )}
                >
                  {t(item.label, lang)}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
