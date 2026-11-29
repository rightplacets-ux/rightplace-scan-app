import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Receipt, Wallet, BarChart3, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { isFeatureEnabled, MODULE_ROUTES } from '@/services/featureFlags';
import { t } from '@/services/i18n';
import { cn } from '@/lib/utils';

const items = [
  { key: 'home', route: '/', icon: Home, label: 'home', labelAr: 'homeAr', flag: null },
  { key: 'scanner', route: MODULE_ROUTES.scanner, icon: Receipt, label: 'scanner', labelAr: 'scannerAr', flag: 'scanner' },
  { key: 'pettyCash', route: MODULE_ROUTES.pettyCash, icon: Wallet, label: 'pettyCash', labelAr: 'pettyCashAr', flag: 'pettyCash' },
  { key: 'reports', route: MODULE_ROUTES.reports, icon: BarChart3, label: 'reports', labelAr: 'reportsAr', flag: 'reports' },
] as const;

export function BottomNav({ className }: { className?: string }) {
  const { logout } = useAuth();
  const { lang } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center h-16 border-t bg-white/90 backdrop-blur border-slate-200 dark:bg-slate-900/90 dark:border-slate-800 shadow-card',
        className
      )}
    >
      {items.map((item) => {
        if (item.flag && !isFeatureEnabled(item.flag)) return null;
        const Icon = item.icon;
        const isActive = location.pathname === item.route;
        return (
          <button
            key={item.key}
            onClick={() => navigate(item.route)}
            className={cn(
              'flex flex-col items-center justify-center w-10 h-full gap-1 text-xs font-medium transition-colors',
              isActive
                ? 'text-brand-600'
                : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300'
            )}
            aria-label={t(item.label, lang)}
          >
            <Icon className={cn('w-5 h-5', isActive && 'text-brand-600')} />
            <span>{t(item.label, lang)}</span>
          </button>
        );
      })}
      <button
        onClick={logout}
        className="w-10 h-full flex flex-col items-center justify-center gap-1 text-xs font-medium text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
        aria-label={t('logout', lang)}
      >
        <LogOut className="w-5 h-5" />
        <span className="hidden sm:block">{t('logout', lang).slice(0, 2)}</span>
      </button>
    </nav>
  );
}
