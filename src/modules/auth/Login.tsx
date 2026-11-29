import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { LanguageToggle } from '@/components/layout/LanguageToggle';
import { InstallAppButton } from '@/components/layout/InstallAppButton';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DEMO_PASSWORD, findUserByRole } from '@/services/auth';

export function Login() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const signedInUser = await login(email, password);
      if (signedInUser) {
        navigate(signedInUser.role === 'ADMIN' ? '/admin' : '/scanner');
      } else {
        setError(t('invalidCredentials', lang));
      }
    } catch (error) {
      console.error('Unable to sign in.', error);
      setError(t('loginFailed', lang));
    }
  };

  const demoLogin = async (role: 'ADMIN' | 'EMPLOYEE') => {
    setError('');
    const demoUser = findUserByRole(role);
    if (!demoUser) {
      setError(t('noDemoAccount', lang));
      return;
    }
    try {
      const signedInUser = await login(demoUser.email, DEMO_PASSWORD);
      if (signedInUser) navigate(signedInUser.role === 'ADMIN' ? '/admin' : '/scanner');
      else setError(t('invalidCredentials', lang));
    } catch (error) {
      console.error('Unable to use demo login.', error);
      setError(t('loginFailed', lang));
    }
  };

  return (
    <div
      className="relative grid min-h-screen bg-[#E4F3EC] md:grid-cols-2"
      style={{ direction: 'ltr' }}
    >
      <div className="absolute right-4 top-4 z-30 flex items-center gap-2">
        <InstallAppButton />
        <LanguageToggle />
        <ThemeToggle />
      </div>
      <main
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="order-2 flex items-center justify-center px-5 py-16 md:order-1 md:px-10"
      >
        <Card className="w-full max-w-md rounded-2xl border-0 border-t-4 border-t-[#039844] bg-white p-8 shadow-sm">
          <CardHeader className="p-0 text-center">
            <CardTitle className="text-2xl font-bold text-[#1B5E2B]">
              {t('signIn', lang)}
            </CardTitle>
            <CardDescription>{t('loginDescription', lang)}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t('email', lang)}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  className="h-10 rounded-lg border-0 bg-[#E4F3EC]/70 focus-visible:ring-[#039844]"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t('password', lang)}</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="h-10 rounded-lg border-0 bg-[#E4F3EC]/70 pe-11 focus-visible:ring-[#039844]"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/70 hover:text-[#1B5E2B] [dir=rtl]:right-auto [dir=rtl]:left-2"
                    aria-label={t(showPassword ? 'hidePassword' : 'showPassword', lang)}
                    title={t(showPassword ? 'hidePassword' : 'showPassword', lang)}
                  >
                    {showPassword
                      ? <EyeOff className="h-4 w-4" />
                      : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {error && (
                <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}
              <div className="flex justify-center pt-1">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="h-10 w-full max-w-[220px] rounded-lg bg-[#039844] font-medium text-white hover:bg-[#1B5E2B]"
                >
                  {isLoading ? t('loading', lang) : <><LogIn className="h-4 w-4" /> {t('login', lang)}</>}
                </Button>
              </div>
            </form>
          </CardContent>
          <CardFooter className="flex-col items-stretch p-0 pt-5">
            {!isSupabaseConfigured && (
              <>
                <Separator className="my-2" />
                <div className="space-y-2">
                  <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                    {t('demoRoleSwitcher', lang)}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" onClick={() => void demoLogin('ADMIN')}>
                      <UserIcon className="h-4 w-4" /> {t('roleAdmin', lang)}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => void demoLogin('EMPLOYEE')}>
                      <UserIcon className="h-4 w-4" /> {t('roleEmployee', lang)}
                    </Button>
                  </div>
                  <p className="text-center text-[10px] text-slate-400">
                    {t('demoPasswordHint', lang)}: {DEMO_PASSWORD}
                  </p>
                </div>
              </>
            )}
          </CardFooter>
        </Card>
      </main>

      <aside className="relative order-1 hidden min-h-screen overflow-hidden bg-brand-700 md:order-2 md:flex">
        <img
          src="/brand-hero.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1B5E2B]/80 via-[#039844]/55 to-[#E4F3EC]/20" />
        <div className="relative z-10 flex w-full items-center justify-center p-8 text-white lg:p-14">
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            className="w-full max-w-lg rounded-3xl bg-[#1B5E2B]/[0.92] p-8 text-center shadow-xl backdrop-blur-md"
          >
            <img
              src="/logo.png"
              alt={t('appName', lang)}
              className="mx-auto h-24 w-24 rounded-2xl border border-[#039844]/15 bg-white object-contain p-2.5 shadow-xs"
            />
            <h1 className="mt-6 text-3xl font-bold leading-tight lg:text-4xl">
              {t('appName', lang)}
            </h1>
            <p className="mt-4 text-base text-white/90 lg:text-lg">{t('tagline', lang)}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
