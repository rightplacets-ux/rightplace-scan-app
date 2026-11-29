import { useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { cn } from '@/lib/utils';

const labels: Record<string, { en: string; ar: string }> = {
  '/': { en: 'Home', ar: 'الرئيسية' },
  '/scanner': { en: 'Receipt Scanner', ar: 'ماسح الفواتير' },
  '/petty-cash': { en: 'Petty Cash', ar: 'الصندوق الصغير' },
  '/projects': { en: 'Projects', ar: 'المشاريع' },
  '/reports': { en: 'Reports', ar: 'التقارير' },
  '/admin': { en: 'Admin', ar: 'مدير النظام' },
  '/account': { en: 'Account', ar: 'الحساب' },
  '/login': { en: 'Sign In', ar: 'تسجيل الدخول' },
};

export function Breadcrumb({ className }: { className?: string }) {
  const { lang } = useLanguage();
  const location = useLocation();
  const path = labels[location.pathname] || { en: location.pathname, ar: location.pathname };
  return (
    <nav className={cn('flex items-center gap-1 text-xs text-slate-500 dark:text-slate-500', className)}>
      <span>{t('home', lang)}</span>
      <ChevronRight className="w-3 h-3 [dir=rtl]:rotate-180" />
      <span className="font-medium">{lang === 'ar' ? path.ar : path.en}</span>
    </nav>
  );
}
