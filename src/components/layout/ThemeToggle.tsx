import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { t } from '@/services/i18n';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme, isDark } = useTheme();
  const { lang } = useLanguage();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={t(theme === 'dark' ? 'lightMode' : 'darkMode', lang)}
      title={t(theme === 'dark' ? 'lightMode' : 'darkMode', lang)}
      className={`rounded-lg ${className ?? ''}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
