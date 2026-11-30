import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Wallet, Clock, ChevronRight, ArrowUp, Eye, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { canEditTransactionHistory, isAdmin } from '@/services/auth';
import { t } from '@/services/i18n';
import { tenantConfig } from '@/services/tenant';
import { loadEmployees, loadAllocations, saveAllocations } from '@/services/storage';
import { formatCurrency, formatDate, generateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FilePreviewModal } from '@/components/files/FilePreviewModal';
import { ReceiptEditDialog } from '@/components/files/ReceiptEditDialog';
import type { Employee, Receipt, PettyCashAllocation } from '@/types';
import { useLiveTransactions } from '@/hooks/useLiveTransactions';
import { useLiveProjects } from '@/hooks/useLiveProjects';
import {
  deleteReceiptFromCloud,
  saveReceiptToCloud,
} from '@/services/liveTransactions';

export function PettyCashLedger() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { lang } = useLanguage();
  const admin = isAdmin(role);
  const config = tenantConfig.getConfig();
  const {
    receipts,
    pettyCash,
    refresh: refreshTransactions,
    error: transactionError,
  } = useLiveTransactions();
  const { projects, error: projectError } = useLiveProjects();

  const [allocations, setAllocations] = useState<PettyCashAllocation[]>(() => loadAllocations());
  const [employees] = useState<Employee[]>(() =>
    loadEmployees().filter((employee) => employee.role === 'EMPLOYEE' && employee.isActive)
  );
  const [allocating, setAllocating] = useState(false);
  const [error, setError] = useState('');
  const [previewingReceipt, setPreviewingReceipt] = useState<Receipt | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [editingAllocation, setEditingAllocation] = useState<PettyCashAllocation | null>(null);
  const [allocationEditForm, setAllocationEditForm] = useState({ amount: '', date: '', note: '' });
  const [allocForm, setAllocForm] = useState({
    employeeId: '',
    amount: '',
    allocationDate: new Date().toISOString().slice(0, 10),
    referenceNote: '',
  });

  const myId = user?.id ?? '';
  const canEditHistory = canEditTransactionHistory(
    role,
    employees.find((employee) => employee.id === myId)
  );
  const visibleReceipts = useMemo(
    () => (canEditHistory ? receipts : receipts.filter((receipt) => receipt.employeeId === myId)),
    [receipts, canEditHistory, myId]
  );
  const visibleAllocations = useMemo(
    () => (canEditHistory ? allocations : allocations.filter((allocation) => allocation.employeeId === myId)),
    [allocations, canEditHistory, myId]
  );
  const visiblePettyCash = useMemo(
    () => (canEditHistory ? pettyCash : pettyCash.filter((entry) => entry.employeeId === myId)),
    [pettyCash, canEditHistory, myId]
  );

  const employeeSummary = useMemo(() => {
    const visibleEmployees = admin ? employees : employees.filter((employee) => employee.id === myId);
    return visibleEmployees.map((employee) => {
      const allocated = visibleAllocations
        .filter((allocation) => allocation.employeeId === employee.id)
        .reduce((sum, allocation) => sum + allocation.amount, 0);
      const approved = visiblePettyCash
        .filter((entry) => entry.employeeId === employee.id && entry.status === 'approved')
        .reduce((sum, entry) => sum + entry.amount, 0);
      const pending = visiblePettyCash
        .filter((entry) => entry.employeeId === employee.id && entry.status === 'pending')
        .reduce((sum, entry) => sum + entry.amount, 0);
      return {
        id: employee.id,
        name: lang === 'ar' ? employee.nameAr : employee.name,
        allocated,
        approved,
        pending,
        netRemaining: allocated - approved,
      };
    });
  }, [visibleAllocations, visiblePettyCash, admin, employees, myId, lang]);

  const handleAllocate = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(allocForm.amount);
    if (!allocForm.employeeId || !Number.isFinite(amount) || amount <= 0 || !user) {
      setError(t('chooseEmployeeAndAmount', lang));
      return;
    }

    setAllocating(true);
    setError('');
    try {
      const allocation: PettyCashAllocation = {
        id: generateId(),
        employeeId: allocForm.employeeId,
        amount,
        allocationDate: allocForm.allocationDate,
        referenceNote: allocForm.referenceNote.trim(),
        allocatedBy: user.id,
        allocatedByName: user.name,
      };
      const next = [...allocations, allocation];
      saveAllocations(next);
      setAllocations(next);
      setAllocForm({
        employeeId: '',
        amount: '',
        allocationDate: new Date().toISOString().slice(0, 10),
        referenceNote: '',
      });
    } catch (allocationError) {
      console.error('Unable to save petty cash allocation.', allocationError);
      setError(t('allocationSaveFailed', lang));
    } finally {
      setAllocating(false);
    }
  }, [allocForm, allocations, user, lang]);

  const openAllocationEditor = (allocation: PettyCashAllocation) => {
    if (!canEditHistory) return;
    setEditingAllocation(allocation);
    setAllocationEditForm({
      amount: String(allocation.amount),
      date: allocation.allocationDate,
      note: allocation.referenceNote,
    });
  };

  const saveAllocationEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditHistory || !editingAllocation) return;
    const amount = Number(allocationEditForm.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !allocationEditForm.date) {
      setError(t('chooseEmployeeAndAmount', lang));
      return;
    }
    const updated = allocations.map((allocation) =>
      allocation.id === editingAllocation.id
        ? { ...allocation, amount, allocationDate: allocationEditForm.date, referenceNote: allocationEditForm.note.trim() }
        : allocation
    );
    try {
      saveAllocations(updated);
      setAllocations(updated);
      setEditingAllocation(null);
      setError('');
    } catch (saveError) {
      console.error('Unable to update petty cash allocation.', saveError);
      setError(t('saveFailed', lang));
    }
  };

  const deleteAllocation = (allocation: PettyCashAllocation) => {
    if (!canEditHistory) return;
    if (!window.confirm(t('confirmDeleteTransaction', lang))) return;
    const updated = allocations.filter((item) => item.id !== allocation.id);
    try {
      saveAllocations(updated);
      setAllocations(updated);
      setError('');
    } catch (deleteError) {
      console.error('Unable to delete petty cash allocation.', deleteError);
      setError(t('saveFailed', lang));
    }
  };

  const saveReceiptEdit = async (updatedReceipt: Receipt) => {
    if (!canEditHistory) return;
    try {
      await saveReceiptToCloud(updatedReceipt);
      await refreshTransactions();
      setEditingReceipt(null);
      setError('');
    } catch (saveError) {
      console.error('Unable to update receipt.', saveError);
      setError(t('saveFailed', lang));
    }
  };

  const deleteReceipt = async (receipt: Receipt) => {
    if (!canEditHistory) return;
    if (!window.confirm(t('confirmDeleteTransaction', lang))) return;
    try {
      await deleteReceiptFromCloud(receipt.id);
      await refreshTransactions();
      setError('');
    } catch (deleteError) {
      console.error('Unable to delete receipt transaction.', deleteError);
      setError(t('saveFailed', lang));
    }
  };

  const receiptAttachment = (receipt: Receipt) =>
    receipt.attachmentDataUrl || receipt.imageUrl || receipt.imageBase64 || null;
  const displayAllocationNote = (note: string) => {
    if (lang !== 'ar') return note;
    if (note === 'January petty cash advance') return t('januaryCashAdvance', lang);
    if (note === 'February top-up') return t('februaryCashTopUp', lang);
    return note;
  };

  const totals = employeeSummary.reduce(
    (summary, employee) => ({
      allocated: summary.allocated + employee.allocated,
      approved: summary.approved + employee.approved,
      pending: summary.pending + employee.pending,
      remaining: summary.remaining + employee.netRemaining,
    }),
    { allocated: 0, approved: 0, pending: 0, remaining: 0 }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {admin ? t('manageEmployees', lang) : t('pettyCash', lang)}
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            {admin ? t('allocateCashDescription', lang) : t('viewOwnCashDescription', lang)}
          </p>
        </div>
        {admin && (
          <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
            <ChevronRight className="h-4 w-4" /> {t('admin', lang)}
          </Button>
        )}
      </div>
      {(error || transactionError || projectError) && (
        <p role="alert" className="text-sm text-red-600">{error || transactionError || projectError}</p>
      )}

      {admin && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5" /> {t('allocateCash', lang)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAllocate} className="grid grid-cols-1 gap-4 md:grid-cols-5">
              <div className="space-y-2">
                <Label htmlFor="allocation-employee">{t('employee', lang)}</Label>
                <select
                  id="allocation-employee"
                  required
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  value={allocForm.employeeId}
                  onChange={(event) => setAllocForm({ ...allocForm, employeeId: event.target.value })}
                >
                  <option value="">{t('selectEmployee', lang)}</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {lang === 'ar' ? employee.nameAr : employee.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="allocation-amount">{t('amount', lang)} ({config.currency})</Label>
                <Input
                  id="allocation-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={allocForm.amount}
                  onChange={(event) => setAllocForm({ ...allocForm, amount: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="allocation-date">{t('date', lang)}</Label>
                <Input
                  id="allocation-date"
                  type="date"
                  required
                  value={allocForm.allocationDate}
                  onChange={(event) => setAllocForm({ ...allocForm, allocationDate: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="allocation-note">{t('notes', lang)}</Label>
                <Input
                  id="allocation-note"
                  value={allocForm.referenceNote}
                  onChange={(event) => setAllocForm({ ...allocForm, referenceNote: event.target.value })}
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={allocating}>
                  {allocating ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <ArrowUp className="h-4 w-4" />
                  )}
                  {t('allocateCash', lang)}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t('received', lang), amount: totals.allocated, icon: Wallet },
          { label: t('approvedSpend', lang), amount: totals.approved, icon: ArrowUp },
          { label: t('pendingReview', lang), amount: totals.pending, icon: Clock },
          { label: t('netRemaining', lang), amount: totals.remaining, icon: Wallet },
        ].map(({ label, amount, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1 text-xl font-bold">{formatCurrency(amount, config.currency, lang)}</p>
              </div>
              <Icon className="h-5 w-5 text-[#039844]" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('teamPettyCash', lang)}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {employeeSummary.map((employee) => (
            <div key={employee.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="font-semibold">{employee.name}</p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {t('received', lang)}: {formatCurrency(employee.allocated, config.currency, lang)}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t('approvedSpend', lang)}: {formatCurrency(employee.approved, config.currency, lang)}
              </p>
              <p className="mt-2 font-semibold">
                {t('remainingBalance', lang)}: {formatCurrency(employee.netRemaining, config.currency, lang)}
              </p>
            </div>
          ))}
          {!employeeSummary.length && (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('noData', lang)}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t('transactionHistory', lang)}</CardTitle>
        </CardHeader>
        <CardContent>
          {visibleAllocations.length === 0 && visibleReceipts.length === 0 && visiblePettyCash.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('noData', lang)}</p>
          ) : (
            <div className="space-y-3">
              {visiblePettyCash.map((entry) => (
                  <div key={`cash-${entry.id}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                    <div>
                      <p className="font-medium">{entry.vendorName}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(entry.receiptDate, lang)} · {entry.employeeName} · {t('pettyCash', lang)}
                      </p>
                    </div>
                    <span className="font-medium">{formatCurrency(entry.amount, entry.currency, lang)}</span>
                  </div>
                ))}
              {visibleAllocations.map((allocation) => {
                const employee = employees.find((entry) => entry.id === allocation.employeeId);
                return (
                  <div key={allocation.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                    <div>
                      <p className="font-medium">{employee ? (lang === 'ar' ? employee.nameAr : employee.name) : allocation.employeeId}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(allocation.allocationDate, lang)}
                        {allocation.referenceNote ? ` · ${displayAllocationNote(allocation.referenceNote)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">+{formatCurrency(allocation.amount, config.currency, lang)}</Badge>
                      {canEditHistory && (
                        <>
                          <Button size="icon" variant="outline" title={t('editAllocation', lang)} aria-label={t('editAllocation', lang)} onClick={() => openAllocationEditor(allocation)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="text-red-600 hover:bg-red-50" title={t('deleteAllocation', lang)} aria-label={t('deleteAllocation', lang)} onClick={() => deleteAllocation(allocation)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
              {visibleReceipts.map((receipt) => (
                <div key={receipt.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                  <div>
                    <p className="font-medium">{lang === 'ar' ? receipt.vendorNameAr || receipt.vendorName : receipt.vendorName}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {formatDate(receipt.receiptDate, lang)} · {lang === 'ar' ? receipt.employeeNameAr : receipt.employeeName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{formatCurrency(receipt.totalAmount, receipt.currency, lang)}</span>
                    <Badge variant={receipt.status}>{t(receipt.status, lang)}</Badge>
                    {receiptAttachment(receipt) && (
                      <Button size="icon" variant="outline" title={t('preview', lang)} aria-label={t('preview', lang)} onClick={() => setPreviewingReceipt(receipt)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    {canEditHistory && (
                      <>
                        <Button size="icon" variant="outline" title={t('editReceipt', lang)} aria-label={t('editReceipt', lang)} onClick={() => setEditingReceipt(receipt)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-red-600 hover:bg-red-50" title={t('delete', lang)} aria-label={t('delete', lang)} onClick={() => deleteReceipt(receipt)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {editingAllocation && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-3">
          <Card role="dialog" aria-modal="true" aria-labelledby="edit-allocation-title" className="w-full max-w-md">
            <CardHeader><CardTitle id="edit-allocation-title">{t('editAllocation', lang)}</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={saveAllocationEdit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-allocation-amount">{t('amount', lang)}</Label>
                  <Input id="edit-allocation-amount" type="number" min="0.01" step="0.01" required value={allocationEditForm.amount} onChange={(event) => setAllocationEditForm({ ...allocationEditForm, amount: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-allocation-date">{t('date', lang)}</Label>
                  <Input id="edit-allocation-date" type="date" required value={allocationEditForm.date} onChange={(event) => setAllocationEditForm({ ...allocationEditForm, date: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-allocation-note">{t('notes', lang)}</Label>
                  <Input id="edit-allocation-note" value={allocationEditForm.note} onChange={(event) => setAllocationEditForm({ ...allocationEditForm, note: event.target.value })} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setEditingAllocation(null)}>{t('back', lang)}</Button>
                  <Button type="submit" size="sm">{t('save', lang)}</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
      <FilePreviewModal
        src={previewingReceipt ? receiptAttachment(previewingReceipt) : null}
        name={previewingReceipt?.attachmentName || previewingReceipt?.vendorName || t('receipts', lang)}
        mimeType={previewingReceipt?.attachmentMimeType}
        onClose={() => setPreviewingReceipt(null)}
      />
      {editingReceipt && (
        <ReceiptEditDialog receipt={editingReceipt} projects={projects} onClose={() => setEditingReceipt(null)} onSave={saveReceiptEdit} />
      )}
    </div>
  );
}
