import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLanguage } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t('language', lang)}
      className={`inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-800 ${className ?? ''}`}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-label={t('englishLanguage', lang)}
        aria-pressed={lang === 'en'}
        title={t('englishLanguage', lang)}
        className={`h-7 min-w-8 rounded-md px-2 text-xs font-semibold transition-colors ${lang === 'en' ? 'bg-[#039844] text-white' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'}`}
      >
        EN
      </button>
      <span aria-hidden="true" className="text-xs text-slate-300 dark:text-slate-600">|</span>
      <button
        type="button"
        onClick={() => setLanguage('ar')}
        aria-label={t('arabicLanguage', lang)}
        aria-pressed={lang === 'ar'}
        title={t('arabicLanguage', lang)}
        className={`h-7 min-w-8 rounded-md px-2 text-xs font-semibold transition-colors ${lang === 'ar' ? 'bg-[#039844] text-white' : 'text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'}`}
      >
        ع
      </button>
    </div>
  );
}
