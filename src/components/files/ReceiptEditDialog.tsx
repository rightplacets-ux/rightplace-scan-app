import { useState, type FormEvent } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { getSupportedFileMimeType, readFileAsDataUrl } from '@/lib/utils';
import type { Project, Receipt } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ReceiptEditDialogProps {
  receipt: Receipt;
  projects: Project[];
  onClose: () => void;
  onSave: (receipt: Receipt) => void;
}

export function ReceiptEditDialog({ receipt, projects, onClose, onSave }: ReceiptEditDialogProps) {
  const { lang } = useLanguage();
  const existingProject = projects.find(
    (project) => project.id === receipt.projectId || project.name === receipt.projectName
  );
  const [vendorName, setVendorName] = useState(receipt.vendorName);
  const [receiptDate, setReceiptDate] = useState(receipt.receiptDate);
  const [subtotal, setSubtotal] = useState(String(receipt.subtotalAmount));
  const [vat, setVat] = useState(String(receipt.vatAmount));
  const [total, setTotal] = useState(String(receipt.totalAmount));
  const [projectId, setProjectId] = useState(existingProject?.id ?? '');
  const [notes, setNotes] = useState(receipt.notes ?? '');
  const [replacement, setReplacement] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedSubtotal = Number(subtotal);
    const parsedVat = Number(vat);
    const parsedTotal = Number(total);
    if (
      !vendorName.trim() ||
      !receiptDate ||
      !Number.isFinite(parsedSubtotal) ||
      parsedSubtotal < 0 ||
      !Number.isFinite(parsedVat) ||
      parsedVat < 0 ||
      !Number.isFinite(parsedTotal) ||
      parsedTotal <= 0
    ) {
      setError(t('vendorDateTotalRequired', lang));
      return;
    }
    const replacementMimeType = replacement ? getSupportedFileMimeType(replacement) : null;
    if (replacement && !replacementMimeType) {
      setError(t('invalidReceiptFile', lang));
      return;
    }

    setSaving(true);
    setError('');
    try {
      const selectedProject = projects.find((project) => project.id === projectId);
      const replacementData = replacement ? await readFileAsDataUrl(replacement) : undefined;
      onSave({
        ...receipt,
        vendorName: vendorName.trim(),
        receiptDate,
        subtotalAmount: parsedSubtotal,
        vatAmount: parsedVat,
        totalAmount: parsedTotal,
        projectId: projectId || undefined,
        projectName: selectedProject?.name ?? receipt.projectName,
        projectNameAr: selectedProject?.nameAr ?? receipt.projectNameAr,
        notes: notes.trim() || undefined,
        ...(replacement && replacementData && replacementMimeType
          ? {
              attachmentName: replacement.name,
              attachmentMimeType: replacementMimeType,
              attachmentDataUrl: replacementData,
              imageUrl: replacementData,
              imageBase64: replacementMimeType?.startsWith('image/') ? replacementData : undefined,
            }
          : {}),
        updatedAt: new Date().toISOString(),
      });
      onClose();
    } catch (saveError) {
      console.error('Unable to update receipt.', saveError);
      setError(t('saveFailed', lang));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
      <Card role="dialog" aria-modal="true" aria-labelledby="edit-receipt-title" className="my-auto w-full max-w-2xl">
        <CardHeader>
          <CardTitle id="edit-receipt-title">{t('editReceipt', lang)}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-vendor">{t('vendor', lang)}</Label>
                <Input id="edit-receipt-vendor" required value={vendorName} onChange={(event) => setVendorName(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-date">{t('date', lang)}</Label>
                <Input id="edit-receipt-date" type="date" required value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-subtotal">{t('subtotal', lang)}</Label>
                <Input id="edit-receipt-subtotal" type="number" min="0" step="0.01" value={subtotal} onChange={(event) => setSubtotal(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-vat">{t('vat', lang)}</Label>
                <Input id="edit-receipt-vat" type="number" min="0" step="0.01" value={vat} onChange={(event) => setVat(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-total">{t('total', lang)}</Label>
                <Input id="edit-receipt-total" type="number" min="0.01" step="0.01" required value={total} onChange={(event) => setTotal(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-receipt-project">{t('project', lang)}</Label>
                <select id="edit-receipt-project" className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                  <option value="">{t('selectProject', lang)}</option>
                  {projects.map((project) => <option key={project.id} value={project.id}>{lang === 'ar' ? project.nameAr : project.name}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-receipt-notes">{t('notes', lang)}</Label>
              <Input id="edit-receipt-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-receipt-attachment">{t('replaceAttachment', lang)}</Label>
              <Input id="edit-receipt-attachment" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setReplacement(event.target.files?.[0] ?? null)} />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>{t('back', lang)}</Button>
              <Button type="submit" size="sm" disabled={saving}>{t('save', lang)}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
