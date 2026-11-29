import { Link, useLocation } from 'react-router-dom';
import {
  Receipt,
  Wallet,
  BarChart3,
  Users,
  Home,
  LogOut,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { isFeatureEnabled, MODULE_ROUTES } from '@/services/featureFlags';
import { t } from '@/services/i18n';
import { TenantBrandText } from './TenantBrand';
import { cn } from '@/lib/utils';

const navItems = [
  { key: 'home', route: '/', icon: Home, label: 'home', flag: null },
  { key: 'scanner', route: MODULE_ROUTES.scanner, icon: Receipt, label: 'scanner', flag: 'scanner' },
  { key: 'pettyCash', route: MODULE_ROUTES.pettyCash, icon: Wallet, label: 'pettyCash', flag: 'pettyCash' },
  { key: 'projects', route: MODULE_ROUTES.projects, icon: BarChart3, label: 'projects', flag: 'projects' },
  { key: 'reports', route: MODULE_ROUTES.reports, icon: BarChart3, label: 'reports', flag: 'reports' },
  { key: 'admin', route: MODULE_ROUTES.admin, icon: Users, label: 'admin', flag: 'admin' },
  { key: 'profile', route: '/account', icon: UserRound, label: 'profile', flag: null },
] as const;

export function Sidebar({ className }: { className?: string }) {
  const { user, logout, role } = useAuth();
  const { lang } = useLanguage();
  const location = useLocation();

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col w-80 flex-shrink-0 border-r border-[#1B5E2B] bg-[#133C24] text-white [dir=rtl]:border-r-0 [dir=rtl]:border-l',
        className
      )}
    >
      <div className="flex flex-col h-full">
        <div className="border-b border-white/10 p-6">
          <TenantBrandText />
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            if (item.flag && !isFeatureEnabled(item.flag)) return null;
            if (item.key === 'admin' && role !== 'ADMIN') return null;
            const isActive = location.pathname === item.route;
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to={item.route}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#039844] text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                )}
              >
                <Icon className="w-5 h-5" />
                <span>{t(item.label, lang)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 px-3">
            <p className="text-[10px] uppercase tracking-wider text-white/55">
              {role === 'ADMIN' ? t('roleAdmin', lang) : t('roleEmployee', lang)}
            </p>
            <p className="truncate text-xs font-medium text-white/90">
              {lang === 'ar' ? user?.nameAr : user?.name}
            </p>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-200 transition-colors hover:bg-red-500/15 hover:text-white"
          >
            <LogOut className="w-5 h-5" />
            <span>{t('logout', lang)}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
