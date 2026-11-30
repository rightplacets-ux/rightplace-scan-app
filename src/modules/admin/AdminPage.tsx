import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  KeyRound,
  Pencil,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  getSupabaseFunctionError,
  updateSupabaseCredentials,
} from '@/services/supabaseCredentials';
import {
  loadEmployees,
  saveEmployees,
} from '@/services/storage';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { receiptCategoryLabel, t } from '@/services/i18n';
import type {
  Employee,
  Receipt,
  ReceiptStatus,
  Role,
} from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FilePreviewModal } from '@/components/files/FilePreviewModal';
import { ReceiptEditDialog } from '@/components/files/ReceiptEditDialog';
import { useLiveTransactions } from '@/hooks/useLiveTransactions';
import { useLiveProjects } from '@/hooks/useLiveProjects';
import { saveReceiptToCloud } from '@/services/liveTransactions';
import { approveReceiptWithExpense } from '@/services/liveTransactions';

type EmployeeDialogMode = 'add' | 'edit' | 'password';

interface EmployeeFormValues {
  id?: string;
  name: string;
  nameAr: string;
  email: string;
  password: string;
  role: Role;
  canEditTransactions: boolean;
}

const EMPTY_EMPLOYEE_FORM: EmployeeFormValues = {
  name: '',
  nameAr: '',
  email: '',
  password: '',
  role: 'EMPLOYEE',
  canEditTransactions: false,
};

export function AdminPage() {
  const { lang } = useLanguage();
  const { user, refreshUserProfile } = useAuth();
  const {
    receipts,
    refresh: refreshTransactions,
    error: transactionError,
  } = useLiveTransactions();
  const { projects, error: projectError } = useLiveProjects();
  const [employees, setEmployees] = useState<Employee[]>(() => loadEmployees());
  const [saveError, setSaveError] = useState('');
  const [employeeDialog, setEmployeeDialog] = useState<EmployeeDialogMode | null>(null);
  const [employeeForm, setEmployeeForm] = useState<EmployeeFormValues>(EMPTY_EMPLOYEE_FORM);
  const [employeeError, setEmployeeError] = useState('');
  const [showEmployeePassword, setShowEmployeePassword] = useState(false);
  const [previewingReceipt, setPreviewingReceipt] = useState<Receipt | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);

  const pendingReceipts = useMemo(
    () => receipts.filter((receipt) => receipt.status === 'pending'),
    [receipts]
  );
  const activeEmployeeCount = employees.filter((employee) => employee.isActive).length;

  const updateReceiptStatus = async (receiptId: string, status: ReceiptStatus) => {
    const receipt = receipts.find((item) => item.id === receiptId);
    if (!receipt) return;
    const updatedReceipt: Receipt = {
      ...receipt,
      status,
      updatedAt: new Date().toISOString(),
      ...(status === 'rejected' ? { rejectionReason: t('rejectedByAdministrator', lang) } : {}),
    };
    try {
      if (status === 'approved') {
        await approveReceiptWithExpense(receiptId);
      } else {
        await saveReceiptToCloud(updatedReceipt);
      }
      await refreshTransactions();
      setSaveError('');
    } catch (error) {
      console.error('Unable to update receipt status.', error);
      setSaveError(error instanceof Error ? error.message : t('saveFailed', lang));
    }
  };

  const openEmployeeDialog = (mode: EmployeeDialogMode, employee?: Employee) => {
    setEmployeeError('');
    setEmployeeForm(
      employee
        ? {
            id: employee.id,
            name: employee.name,
            nameAr: employee.nameAr,
            email: employee.email,
            password: '',
            role: employee.role,
            canEditTransactions: employee.canEditTransactions === true,
          }
        : EMPTY_EMPLOYEE_FORM
    );
    setShowEmployeePassword(false);
    setEmployeeDialog(mode);
  };

  const closeEmployeeDialog = () => {
    setEmployeeDialog(null);
    setEmployeeError('');
    setShowEmployeePassword(false);
  };

  const saveEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = employeeForm.email.trim().toLowerCase();
    const duplicateEmail = employees.some(
      (employee) =>
        employee.id !== employeeForm.id &&
        employee.email.trim().toLowerCase() === normalizedEmail
    );
    if (duplicateEmail) {
      setEmployeeError(t('emailAlreadyUsed', lang));
      return;
    }
    if (
      (employeeDialog === 'add' || employeeDialog === 'password') &&
      employeeForm.password.length < 8
    ) {
      setEmployeeError(t('passwordTooShort', lang));
      return;
    }

    try {
      const currentEmployee = employees.find((employee) => employee.id === employeeForm.id);
      if (employeeDialog === 'password' && !currentEmployee) {
        setEmployeeError(t('employeeNotFound', lang));
        return;
      }

      const emailChanged = Boolean(
        currentEmployee &&
        employeeDialog === 'edit' &&
        normalizedEmail !== currentEmployee.email.trim().toLowerCase()
      );
      if (employeeDialog === 'add') {
        if (!supabase || !isSupabaseConfigured) {
          throw new Error('Supabase is not configured; employee accounts cannot be created.');
        }
        const { data, error } = await supabase.functions.invoke<{
          employee?: Employee;
          error?: string;
        }>(
          'admin-create-employee',
          {
            body: {
              name: employeeForm.name.trim(),
              nameAr: employeeForm.nameAr.trim(),
              email: normalizedEmail,
              password: employeeForm.password,
              role: employeeForm.role,
              canEditTransactions: employeeForm.role === 'EMPLOYEE' && employeeForm.canEditTransactions,
            },
          }
        );
        if (data?.error) throw new Error(data.error);
        if (error) throw await getSupabaseFunctionError(error);
        if (!data?.employee?.id || !data.employee.userId) {
          throw new Error('The employee account service returned an invalid response.');
        }
        const nextEmployees = [...employees, data.employee];
        saveEmployees(nextEmployees);
        setEmployees(nextEmployees);
        closeEmployeeDialog();
        setSaveError('');
        return;
      }

      let authEmail: string | undefined;
      if (currentEmployee && (emailChanged || employeeForm.password)) {
        authEmail = isSupabaseConfigured
          ? await updateSupabaseCredentials(currentEmployee.id, {
              ...(emailChanged ? { email: normalizedEmail } : {}),
              ...(employeeForm.password ? { password: employeeForm.password } : {}),
            })
          : undefined;
      }

      if (employeeDialog === 'password' && currentEmployee) {
        closeEmployeeDialog();
        setSaveError('');
        return;
      }

      const updatedEmployee: Employee =
        currentEmployee && employeeDialog === 'edit'
          ? {
              ...currentEmployee,
              name: employeeForm.name.trim(),
              nameAr: employeeForm.nameAr.trim(),
              email: authEmail ?? normalizedEmail,
              role: employeeForm.role,
              canEditTransactions: employeeForm.role === 'EMPLOYEE' && employeeForm.canEditTransactions,
            }
          : {
              id: generateId(),
              userId: generateId(),
              name: employeeForm.name.trim(),
              nameAr: employeeForm.nameAr.trim(),
              email: normalizedEmail,
              phone: '',
              role: employeeForm.role,
              hireDate: new Date().toISOString().slice(0, 10),
              pettyCashLimit: 3000,
              isActive: true,
              canEditTransactions: employeeForm.role === 'EMPLOYEE' && employeeForm.canEditTransactions,
            };
      const nextEmployees = currentEmployee
        ? employees.map((employee) =>
            employee.id === currentEmployee.id ? updatedEmployee : employee
          )
        : [...employees, updatedEmployee];

      saveEmployees(nextEmployees);
      setEmployees(nextEmployees);
      refreshUserProfile(updatedEmployee.id);
      closeEmployeeDialog();
      setSaveError('');
    } catch (error) {
      console.error('Unable to save employee account.', error);
      setEmployeeError(error instanceof Error ? error.message : t('saveFailed', lang));
    }
  };

  const toggleEmployeeActive = (employee: Employee) => {
    if (employee.role === 'ADMIN') return;
    const nextEmployees = employees.map((item) =>
      item.id === employee.id ? { ...item, isActive: !item.isActive } : item
    );
    try {
      saveEmployees(nextEmployees);
      setEmployees(nextEmployees);
      setSaveError('');
    } catch (error) {
      console.error('Unable to update employee status.', error);
      setSaveError(t('saveFailed', lang));
    }
  };

  const deleteEmployee = (employee: Employee) => {
    if (employee.role === 'ADMIN') {
      setSaveError(t('cannotDeletePrimaryAdmin', lang));
      return;
    }
    if (!window.confirm(t('confirmDeleteEmployee', lang))) return;
    const nextEmployees = employees.filter((item) => item.id !== employee.id);
    try {
      saveEmployees(nextEmployees);
      setEmployees(nextEmployees);
      setSaveError('');
    } catch (error) {
      console.error('Unable to delete employee account.', error);
      setSaveError(t('saveFailed', lang));
    }
  };

  const saveEditedReceipt = async (updatedReceipt: Receipt) => {
    try {
      await saveReceiptToCloud(updatedReceipt);
      await refreshTransactions();
      setEditingReceipt(null);
      setSaveError('');
    } catch (error) {
      console.error('Unable to save edited receipt.', error);
      setSaveError(t('saveFailed', lang));
    }
  };

  const receiptAttachment = (receipt: Receipt) =>
    receipt.attachmentDataUrl || receipt.imageUrl || receipt.imageBase64 || null;

  return (
    <div className="space-y-6">
      <section className="relative isolate min-h-44 overflow-hidden rounded-2xl bg-brand-700 text-white shadow-card">
        <img
          src="/brand-hero.jpg"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1B5E2B]/95 via-[#039844]/85 to-[#039844]/55" />
        <div className="flex min-h-44 items-center justify-between gap-5 p-6 md:p-8">
          <div>
            <p className="text-sm font-medium text-white/80">{t('dashboard', lang)}</p>
            <h1 className="mt-1 text-2xl font-bold md:text-3xl">
              {t('welcomeBack', lang)}, {lang === 'ar' ? user?.nameAr : user?.name}
            </h1>
            <p className="mt-2 text-sm text-white/80">{t('tagline', lang)}</p>
          </div>
          <img
            src="/logo.png"
            alt={t('appName', lang)}
            className="hidden h-20 w-20 rounded-2xl border border-[#039844]/15 bg-white object-contain p-2 shadow-xs sm:block"
          />
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">{t('employee', lang)}</p>
          <p className="mt-1 text-2xl font-bold">{activeEmployeeCount}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">{t('pending', lang)}</p>
          <p className="mt-1 text-2xl font-bold">{pendingReceipts.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">{t('receipts', lang)}</p>
          <p className="mt-1 text-2xl font-bold">{receipts.length}</p>
        </CardContent></Card>
      </div>

      {saveError && <p role="alert" className="text-sm text-red-600">{saveError}</p>}
      {transactionError && <p role="alert" className="text-sm text-red-600">{transactionError}</p>}
      {projectError && <p role="alert" className="text-sm text-red-600">{projectError}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('approvalWorkflow', lang)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {pendingReceipts.length ? pendingReceipts.map((receipt) => (
            <div key={receipt.id} className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 last:border-0 dark:border-slate-700 md:flex-row md:items-center">
              <div>
                {receipt.imageUrl && !receipt.attachmentMimeType?.includes('pdf') && (
                  <button
                    type="button"
                    className="mb-2 block overflow-hidden rounded-lg border border-slate-200"
                    onClick={() => setPreviewingReceipt(receipt)}
                    aria-label={`${t('preview', lang)}: ${receipt.vendorName}`}
                  >
                    <img src={receipt.imageUrl} alt={receipt.vendorName} className="h-20 w-28 object-cover" />
                  </button>
                )}
                <p className="font-semibold">
                  {lang === 'ar' ? receipt.vendorNameAr || receipt.vendorName : receipt.vendorName}
                  {' · '}
                  {lang === 'ar' ? receipt.employeeNameAr : receipt.employeeName}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(receipt.receiptDate, lang)} · {receiptCategoryLabel(receipt.category, lang)}
                </p>
                <p className="mt-1 text-sm font-medium">
                  {formatCurrency(receipt.totalAmount, receipt.currency, lang)}
                </p>
              </div>
              <div className="flex gap-2">
                {receiptAttachment(receipt) && (
                  <Button size="icon" variant="outline" title={t('preview', lang)} aria-label={t('preview', lang)} onClick={() => setPreviewingReceipt(receipt)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
                <Button size="icon" variant="outline" title={t('editReceipt', lang)} aria-label={t('editReceipt', lang)} onClick={() => setEditingReceipt(receipt)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="sm" onClick={() => updateReceiptStatus(receipt.id, 'approved')}>
                  <Check className="h-4 w-4" /> {t('approve', lang)}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => updateReceiptStatus(receipt.id, 'rejected')}>
                  <X className="h-4 w-4" /> {t('reject', lang)}
                </Button>
              </div>
            </div>
          )) : <p className="text-sm text-slate-500 dark:text-slate-400">{t('noData', lang)}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">{t('manageEmployees', lang)}</CardTitle>
          <Button size="sm" onClick={() => openEmployeeDialog('add')}>
            <Plus className="h-4 w-4" /> {t('addEmployee', lang)}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {employees.map((employee) => {
            const isAdminAccount = employee.role === 'ADMIN';
            const displayName = lang === 'ar' ? employee.nameAr : employee.name;
            return (
              <div key={employee.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                <div>
                  <p className="font-medium">{displayName}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {employee.email} · {t(employee.role === 'ADMIN' ? 'roleAdmin' : 'roleEmployee', lang)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={employee.isActive ? 'success' : 'secondary'}>
                    {employee.isActive ? t('active', lang) : t('inactive', lang)}
                  </Badge>
                  {employee.canEditTransactions && (
                    <Badge variant="outline">{t('canEditTransactions', lang)}</Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-600 hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300"
                    title={t('editEmployee', lang)}
                    aria-label={`${t('editEmployee', lang)}: ${displayName}`}
                    onClick={() => openEmployeeDialog('edit', employee)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-600 hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300"
                    title={t('resetPassword', lang)}
                    aria-label={`${t('resetPassword', lang)}: ${displayName}`}
                    onClick={() => openEmployeeDialog('password', employee)}
                  >
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-600 hover:bg-amber-50 hover:text-amber-700 dark:text-slate-300"
                    title={employee.isActive ? t('deactivateAccount', lang) : t('activateAccount', lang)}
                    aria-label={`${employee.isActive ? t('deactivateAccount', lang) : t('activateAccount', lang)}: ${displayName}`}
                    disabled={isAdminAccount}
                    onClick={() => toggleEmployeeActive(employee)}
                  >
                    {employee.isActive
                      ? <ToggleRight className="h-4 w-4" />
                      : <ToggleLeft className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/30"
                    title={t('deleteEmployee', lang)}
                    aria-label={`${t('deleteEmployee', lang)}: ${displayName}`}
                    disabled={isAdminAccount}
                    onClick={() => deleteEmployee(employee)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {employeeDialog && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4">
          <Card role="dialog" aria-modal="true" aria-labelledby="employee-dialog-title" className="w-full max-w-lg">
            <CardHeader>
              <CardTitle id="employee-dialog-title" className="text-lg">
                {employeeDialog === 'add'
                  ? t('addEmployee', lang)
                  : employeeDialog === 'edit'
                    ? t('editEmployee', lang)
                    : t('resetPassword', lang)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveEmployee} className="space-y-4">
                {employeeDialog !== 'password' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="employee-name-en">{t('employeeNameEn', lang)}</Label>
                      <Input
                        id="employee-name-en"
                        required
                        value={employeeForm.name}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, name: event.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="employee-name-ar">{t('employeeNameAr', lang)}</Label>
                      <Input
                        id="employee-name-ar"
                        required
                        value={employeeForm.nameAr}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, nameAr: event.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="employee-email">{t('email', lang)}</Label>
                      <Input
                        id="employee-email"
                        type="email"
                        required
                        value={employeeForm.email}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, email: event.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="employee-role">{t('jobRole', lang)}</Label>
                      <select
                        id="employee-role"
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                        disabled={employeeForm.id === user?.id}
                        value={employeeForm.role}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, role: event.target.value as Role })}
                      >
                        <option value="EMPLOYEE">{t('roleEmployee', lang)}</option>
                        <option value="ADMIN">{t('roleAdmin', lang)}</option>
                      </select>
                    </div>
                    {employeeForm.role === 'EMPLOYEE' && (
                      <label className="flex items-start gap-3 rounded-xl border border-[#039844]/15 bg-[#E4F3EC]/50 p-3 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1 accent-[#039844]"
                          checked={employeeForm.canEditTransactions}
                          onChange={(event) => setEmployeeForm({ ...employeeForm, canEditTransactions: event.target.checked })}
                        />
                        <span>
                          <span className="block font-medium">{t('canEditTransactions', lang)}</span>
                          <span className="text-xs text-slate-500">{t('canEditTransactionsDescription', lang)}</span>
                        </span>
                      </label>
                    )}
                  </>
                )}
                <FilePreviewModal
                  src={previewingReceipt ? receiptAttachment(previewingReceipt) : null}
                  name={previewingReceipt?.attachmentName || previewingReceipt?.vendorName || t('receipts', lang)}
                  mimeType={previewingReceipt?.attachmentMimeType}
                  onClose={() => setPreviewingReceipt(null)}
                />
                {editingReceipt && (
                  <ReceiptEditDialog
                    receipt={editingReceipt}
                    projects={projects}
                    onClose={() => setEditingReceipt(null)}
                    onSave={saveEditedReceipt}
                  />
                )}
                {employeeDialog === 'password' && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{employeeForm.name}</p>
                )}
                {(employeeDialog === 'add' || employeeDialog === 'password') && (
                  <div className="space-y-2">
                    <Label htmlFor="employee-password">
                      {employeeDialog === 'add' ? t('initialPassword', lang) : t('newPassword', lang)}
                    </Label>
                    <div className="flex items-center gap-1">
                      <Input
                        id="employee-password"
                        type={showEmployeePassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={employeeForm.password}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, password: event.target.value })}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={t(showEmployeePassword ? 'hidePassword' : 'showPassword', lang)}
                        title={t(showEmployeePassword ? 'hidePassword' : 'showPassword', lang)}
                        onClick={() => setShowEmployeePassword((visible) => !visible)}
                      >
                        {showEmployeePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                )}
                {employeeDialog === 'edit' && (
                  <div className="space-y-2">
                    <Label htmlFor="employee-reset-password">{t('resetPasswordOptional', lang)}</Label>
                    <div className="flex items-center gap-1">
                      <Input
                        id="employee-reset-password"
                        type={showEmployeePassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        minLength={8}
                        value={employeeForm.password}
                        onChange={(event) => setEmployeeForm({ ...employeeForm, password: event.target.value })}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={t(showEmployeePassword ? 'hidePassword' : 'showPassword', lang)}
                        title={t(showEmployeePassword ? 'hidePassword' : 'showPassword', lang)}
                        onClick={() => setShowEmployeePassword((visible) => !visible)}
                      >
                        {showEmployeePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                )}
                {employeeError && <p role="alert" className="text-sm text-red-600">{employeeError}</p>}
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" size="sm" variant="outline" onClick={closeEmployeeDialog}>
                    {t('back', lang)}
                  </Button>
                  <Button type="submit" size="sm">{t('save', lang)}</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

    </div>
  );
}
