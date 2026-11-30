import { useState, type FormEvent } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { updateSupabaseCredentials } from '@/services/supabaseCredentials';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AccountPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [credentialFeedback, setCredentialFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [updatingCredential, setUpdatingCredential] = useState(false);

  const updateEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    const email = newEmail.trim().toLowerCase();
    if (!email || email === user.email.trim().toLowerCase()) {
      setCredentialFeedback({
        text: lang === 'ar' ? 'أدخل بريدًا إلكترونيًا جديدًا.' : 'Enter a different email address.',
        error: true,
      });
      return;
    }
    setUpdatingCredential(true);
    try {
      await updateSupabaseCredentials(user.id, { email });
      setNewEmail('');
      setCredentialFeedback({
        text: lang === 'ar'
          ? 'تم إرسال طلب تغيير البريد. أكّد العنوان الجديد من رسالة التأكيد.'
          : 'Email change requested. Confirm the new address using the verification email.',
        error: false,
      });
    } catch (error) {
      console.error('Unable to update account email.', error);
      setCredentialFeedback({
        text: error instanceof Error ? error.message : t('saveFailed', lang),
        error: true,
      });
    } finally {
      setUpdatingCredential(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    if (newPassword.length < 8) {
      setCredentialFeedback({ text: t('passwordTooShort', lang), error: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setCredentialFeedback({
        text: lang === 'ar' ? 'كلمتا المرور غير متطابقتين.' : 'The passwords do not match.',
        error: true,
      });
      return;
    }
    setUpdatingCredential(true);
    try {
      await updateSupabaseCredentials(user.id, { password: newPassword });
      setNewPassword('');
      setConfirmPassword('');
      setCredentialFeedback({
        text: lang === 'ar' ? 'تم تحديث كلمة المرور.' : 'Password updated successfully.',
        error: false,
      });
    } catch (error) {
      console.error('Unable to update account password.', error);
      setCredentialFeedback({
        text: error instanceof Error ? error.message : t('saveFailed', lang),
        error: true,
      });
    } finally {
      setUpdatingCredential(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('account', lang)}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {lang === 'ar' ? user?.nameAr : user?.name}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {t('accountCredentialsSecurity', lang)}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={updateEmail} className="space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('email', lang)}: {user?.email}
            </p>
            <div className="space-y-2">
              <Label htmlFor="credential-email">{t('newEmail', lang)}</Label>
              <Input
                id="credential-email"
                type="email"
                autoComplete="email"
                required
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
              />
            </div>
            <Button type="submit" size="sm" disabled={updatingCredential}>
              {updatingCredential ? t('loading', lang) : t('updateEmail', lang)}
            </Button>
          </form>

          <form onSubmit={updatePassword} className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-700">
            <div className="space-y-2">
              <Label htmlFor="credential-password">{t('newPassword', lang)}</Label>
              <div className="flex items-center gap-1">
                <Input
                  id="credential-password"
                  type={showNewPassword ? 'text' : 'password'}
                  minLength={8}
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t(showNewPassword ? 'hidePassword' : 'showPassword', lang)}
                  title={t(showNewPassword ? 'hidePassword' : 'showPassword', lang)}
                  onClick={() => setShowNewPassword((visible) => !visible)}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential-password-confirm">
                {t('confirmPassword', lang)}
              </Label>
              <div className="flex items-center gap-1">
                <Input
                  id="credential-password-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  minLength={8}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t(showConfirmPassword ? 'hidePassword' : 'showPassword', lang)}
                  title={t(showConfirmPassword ? 'hidePassword' : 'showPassword', lang)}
                  onClick={() => setShowConfirmPassword((visible) => !visible)}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button type="submit" size="sm" disabled={updatingCredential}>
              {updatingCredential ? t('loading', lang) : t('updatePassword', lang)}
            </Button>
          </form>
          {credentialFeedback && (
            <p
              role={credentialFeedback.error ? 'alert' : 'status'}
              className={`text-sm ${credentialFeedback.error ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}
            >
              {credentialFeedback.text}
            </p>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
