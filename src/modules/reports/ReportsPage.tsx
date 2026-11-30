import { useMemo, useState } from 'react';
import { Download, Eye, FileSpreadsheet, FileText, Pencil } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { loadEmployees } from '@/services/storage';
import { exportReceiptsToCSV, exportReceiptsToPDF, exportReceiptsToXLSX } from '@/services/cloudSync';
import { formatCurrency, formatDate } from '@/lib/utils';
import { tenantConfig } from '@/services/tenant';
import { t } from '@/services/i18n';
import { canEditTransactionHistory, isAdmin } from '@/services/auth';
import { useAuth } from '@/hooks/useAuth';
import type { Receipt } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FilePreviewModal } from '@/components/files/FilePreviewModal';
import { ReceiptEditDialog } from '@/components/files/ReceiptEditDialog';
import { useLiveTransactions } from '@/hooks/useLiveTransactions';
import { useLiveProjects } from '@/hooks/useLiveProjects';
import { saveReceiptToCloud } from '@/services/liveTransactions';

export function ReportsPage() {
  const { lang } = useLanguage();
  const { user, role } = useAuth();
  const {
    receipts: allReceipts,
    refresh: refreshTransactions,
    error: transactionError,
  } = useLiveTransactions();
  const config = tenantConfig.getConfig();
  const [previewingReceipt, setPreviewingReceipt] = useState<Receipt | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [saveError, setSaveError] = useState('');
  const receipts = useMemo(
    () => isAdmin(role) ? allReceipts : allReceipts.filter((receipt) => receipt.employeeId === user?.id),
    [allReceipts, role, user?.id]
  );
  const { projects, error: projectError } = useLiveProjects();
  const employees = useMemo(() => loadEmployees(), []);
  const canEditTransactions = canEditTransactionHistory(
    role,
    employees.find((employee) => employee.id === user?.id)
  );
  const totals = receipts.reduce(
    (summary, receipt) => {
      summary.total += receipt.totalAmount;
      summary.vat += receipt.vatAmount;
      if (receipt.status === 'approved') summary.approved += receipt.totalAmount;
      if (receipt.status === 'pending') summary.pending += receipt.totalAmount;
      return summary;
    },
    { total: 0, vat: 0, approved: 0, pending: 0 }
  );
  const projectTotals = receipts.reduce<Record<string, number>>((projects, receipt) => {
    if (receipt.status === 'approved') {
      const projectName =
        (lang === 'ar' ? receipt.projectNameAr : receipt.projectName) || t('noData', lang);
      projects[projectName] = (projects[projectName] ?? 0) + receipt.totalAmount;
    }
    return projects;
  }, {});

  const exportCsv = () => exportReceiptsToCSV(receipts, {}, lang);
  const exportSpreadsheet = () => exportReceiptsToXLSX(receipts, lang);
  const exportPdf = () => {
    try {
      exportReceiptsToPDF(receipts, lang);
      setSaveError('');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('saveFailed', lang));
    }
  };
  const updateReceipt = async (updatedReceipt: Receipt) => {
    if (!canEditTransactions) return;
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
  const attachment = (receipt: Receipt) => receipt.attachmentDataUrl || receipt.imageUrl || receipt.imageBase64 || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('reports', lang)}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('kpiTitle', lang)}</p>
        </div>
        {(transactionError || saveError || projectError) && (
          <p role="alert" className="text-sm text-red-600">{saveError || transactionError || projectError}</p>
        )}
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportSpreadsheet}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </Button>
          <Button variant="outline" size="sm" onClick={exportPdf}>
            <FileText className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          [t('totalMonthlySpend', lang), totals.total],
          [t('approvedSpend', lang), totals.approved],
          [t('pendingReview', lang), totals.pending],
          [t('recoverableVAT', lang), totals.vat],
        ].map(([label, amount]) => (
          <Card key={label}>
            <CardContent className="p-5">
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              <p className="mt-1 text-xl font-bold">
                {formatCurrency(Number(amount), config.currency, lang)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg">{t('spendPerProject', lang)}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(projectTotals).length ? Object.entries(projectTotals).map(([name, amount]) => (
            <div key={name} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
              <span className="font-medium">{name}</span>
              <span>{formatCurrency(amount, config.currency, lang)}</span>
            </div>
          )) : <p className="text-sm text-slate-500 dark:text-slate-400">{t('noData', lang)}</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-lg">{t('receipts', lang)}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {receipts.length ? receipts.map((receipt) => (
            <div key={receipt.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
              <div>
                {receipt.imageUrl && !receipt.attachmentMimeType?.includes('pdf') && (
                  <button
                    type="button"
                    className="mb-2 block overflow-hidden rounded-lg border border-slate-200"
                    onClick={() => setPreviewingReceipt(receipt)}
                    aria-label={`${t('preview', lang)}: ${receipt.vendorName}`}
                  >
                    <img src={receipt.imageUrl} alt={receipt.vendorName} className="h-16 w-24 object-cover" />
                  </button>
                )}
                <p className="font-medium">{lang === 'ar' ? receipt.vendorNameAr || receipt.vendorName : receipt.vendorName}</p>
                <p className="text-sm text-slate-500">{formatCurrency(receipt.totalAmount, receipt.currency, lang)} · {formatDate(receipt.receiptDate, lang)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{t(receipt.status, lang)}</span>
                {attachment(receipt) && (
                  <Button size="icon" variant="outline" title={t('preview', lang)} aria-label={t('preview', lang)} onClick={() => setPreviewingReceipt(receipt)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
                {canEditTransactions && (
                  <Button size="icon" variant="outline" title={t('editReceipt', lang)} aria-label={t('editReceipt', lang)} onClick={() => setEditingReceipt(receipt)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )) : <p className="text-sm text-slate-500">{t('noData', lang)}</p>}
        </CardContent>
      </Card>
      <FilePreviewModal
        src={previewingReceipt ? attachment(previewingReceipt) : null}
        name={previewingReceipt?.attachmentName || previewingReceipt?.vendorName || t('receipts', lang)}
        mimeType={previewingReceipt?.attachmentMimeType}
        onClose={() => setPreviewingReceipt(null)}
      />
      {editingReceipt && (
        <ReceiptEditDialog receipt={editingReceipt} projects={projects} onClose={() => setEditingReceipt(null)} onSave={updateReceipt} />
      )}
    </div>
  );
}
