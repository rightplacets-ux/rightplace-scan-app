import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { createPasswordCredential } from '@/services/auth';
import { loadAccountChangeRequests, loadEmployees, saveAccountChangeRequests } from '@/services/storage';
import { formatDate, generateId } from '@/lib/utils';
import { t } from '@/services/i18n';
import type { AccountChangeRequest, AccountChangeType } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AccountPage() {
  const { user, role } = useAuth();
  const { lang } = useLanguage();
  const [changeType, setChangeType] = useState<AccountChangeType>('email');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [requests, setRequests] = useState<AccountChangeRequest[]>(() => loadAccountChangeRequests());
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  const myRequests = useMemo(
    () => requests.filter((request) => request.employeeId === user?.id),
    [requests, user?.id]
  );
  const hasPendingRequest = myRequests.some(
    (request) => request.changeType === changeType && request.status === 'pending'
  );

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || role !== 'EMPLOYEE') return;

    try {
      const requestBase = {
        id: generateId(),
        employeeId: user.id,
        employeeName: user.name,
        employeeNameAr: user.nameAr,
        changeType,
        currentValue: changeType === 'email' ? user.email : '********',
        newValue: changeType === 'email' ? newEmail.trim().toLowerCase() : '********',
        requestedAt: new Date().toISOString(),
        status: 'pending' as const,
      };

      let request: AccountChangeRequest = requestBase;
      if (changeType === 'email') {
        const normalizedEmail = newEmail.trim().toLowerCase();
        if (normalizedEmail === user.email.trim().toLowerCase()) {
          setFeedback({ text: t('emailUnchanged', lang), error: true });
          return;
        }
        const duplicate = loadEmployees().some(
          (employee) =>
            employee.id !== user.id &&
            employee.email.trim().toLowerCase() === normalizedEmail
        );
        if (duplicate) {
          setFeedback({ text: t('emailAlreadyUsed', lang), error: true });
          return;
        }
        request = { ...requestBase, newValue: normalizedEmail };
      } else {
        if (newPassword.length < 8) {
          setFeedback({ text: t('passwordTooShort', lang), error: true });
          return;
        }
        const passwordCredential = await createPasswordCredential(newPassword);
        request = { ...requestBase, passwordCredential };
      }

      const next = [request, ...requests];
      saveAccountChangeRequests(next);
      setRequests(next);
      setNewEmail('');
      setNewPassword('');
      setFeedback({ text: t('requestSubmitted', lang), error: false });
    } catch (error) {
      console.error('Unable to submit account change request.', error);
      setFeedback({ text: t('requestSubmitFailed', lang), error: true });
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

      {role === 'EMPLOYEE' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t('requestAccountChange', lang)}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitRequest} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="account-change-type">{t('changeType', lang)}</Label>
                <select
                  id="account-change-type"
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  value={changeType}
                  onChange={(event) => {
                    setChangeType(event.target.value as AccountChangeType);
                    setFeedback(null);
                  }}
                >
                  <option value="email">{t('changeEmail', lang)}</option>
                  <option value="password">{t('changePassword', lang)}</option>
                </select>
              </div>

              {changeType === 'email' ? (
                <div className="space-y-2">
                  <Label htmlFor="new-account-email">{t('newEmail', lang)}</Label>
                  <Input
                    id="new-account-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="new-account-password">{t('newPassword', lang)}</Label>
                  <Input
                    id="new-account-password"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </div>
              )}

              {feedback && (
                <p role={feedback.error ? 'alert' : 'status'} className={`text-sm ${feedback.error ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {feedback.text}
                </p>
              )}
              {hasPendingRequest && (
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  {t('requestAlreadyPending', lang)}
                </p>
              )}
              <Button type="submit" size="sm" disabled={hasPendingRequest}>
                {t('submitRequest', lang)}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5 text-sm text-slate-600 dark:text-slate-300">
            {t('employeeRequestsOnly', lang)}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-lg">{t('myAccountRequests', lang)}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {myRequests.length ? myRequests.map((request) => (
            <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
              <div>
                <p className="font-medium">
                  {t(request.changeType === 'email' ? 'changeEmail' : 'changePassword', lang)}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(request.requestedAt, lang)} · {request.currentValue} → {request.newValue}
                </p>
                {request.rejectionReason && (
                  <p className="mt-1 text-sm text-red-600">
                    {t('rejectionReason', lang)}: {request.rejectionReason}
                  </p>
                )}
              </div>
              <Badge variant={request.status}>{t(request.status, lang)}</Badge>
            </div>
          )) : <p className="text-sm text-slate-500 dark:text-slate-400">{t('noAccountRequests', lang)}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
