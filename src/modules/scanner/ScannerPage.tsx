import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, Send, AlertCircle, AlertTriangle, Image as ImageIcon, Eye, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { receiptCategoryLabel, t } from '@/services/i18n';
import { isDuplicateReceipt, generateId, getSupportedFileMimeType } from '@/lib/utils';
import { tenantConfig } from '@/services/tenant';
import type { Receipt, ReceiptAIExtraction, ReceiptCategory } from '@/types';
import { useLiveTransactions } from '@/hooks/useLiveTransactions';
import { useLiveProjects } from '@/hooks/useLiveProjects';
import {
  savePettyCashToCloud,
  saveReceiptToCloud,
  uploadReceiptFile,
} from '@/services/liveTransactions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { FilePreviewModal } from '@/components/files/FilePreviewModal';

const RECEIPT_CATEGORIES: ReceiptCategory[] = [
  'fuel',
  'building-materials',
  'electrical',
  'plumbing',
  'office',
  'tools',
  'hospitality',
  'other',
];

export function ScannerPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { receipts, refresh, error: transactionError } = useLiveTransactions();
  const { projects, error: projectError } = useLiveProjects();
  const config = tenantConfig.getConfig();
  const videoRef = useRef<HTMLVideoElement>(null);
  const extractionRunRef = useRef(0);
  const uploadRunRef = useRef(0);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<ReceiptAIExtraction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedDuplicateKey, setConfirmedDuplicateKey] = useState('');
  const [message, setMessage] = useState<{
    text: string;
    type: 'success' | 'warning' | 'error';
  }>({ text: '', type: 'success' });

  const [form, setForm] = useState({
    vendorName: '',
    vendorNameAr: '',
    vendorTrn: '',
    receiptDate: new Date().toISOString().slice(0, 10),
    subtotalAmount: '',
    vatAmount: '',
    totalAmount: '',
    category: 'other' as ReceiptCategory,
    projectId: '',
    notes: '',
    paidFromPettyCash: false,
  });

  const duplicateKey = `${form.receiptDate}|${form.vendorName.trim().toLowerCase()}|${form.totalAmount}`;
  const hasDuplicate = Boolean(
    form.vendorName.trim() &&
    Number(form.totalAmount) > 0 &&
    isDuplicateReceipt(receipts, {
      receiptDate: form.receiptDate,
      totalAmount: Number(form.totalAmount),
      vendorName: form.vendorName,
    })
  );

  const handleExtract = useCallback(async (file: File | null = imageFile) => {
    if (!file || !getSupportedFileMimeType(file)) return;
    const extractionRun = ++extractionRunRef.current;
    setExtracting(true);
    try {
      const { extractFromImage } = await import('@/services/aiScanner');
      const data = await extractFromImage(file);
      if (extractionRun !== extractionRunRef.current) return;
      setExtracted(data);
      setForm((prev) => ({
        ...prev,
        vendorName: data.vendorName,
        vendorNameAr: data.vendorNameAr || '',
        vendorTrn: data.vendorTrn || '',
        receiptDate: data.receiptDate,
        subtotalAmount: data.subtotalAmount.toFixed(2),
        vatAmount: data.vatAmount.toFixed(2),
        totalAmount: data.totalAmount.toFixed(2),
        category: data.category,
        notes: [data.itemsSummary, data.notes].filter(Boolean).join(' — '),
      }));
      const isDup = isDuplicateReceipt(receipts, {
        receiptDate: data.receiptDate,
        totalAmount: data.totalAmount,
        vendorName: data.vendorName,
      });
      setConfirmedDuplicateKey('');
      setMessage({
        text: isDup ? t('duplicateWarning', lang) : t('receiptDetailsExtracted', lang),
        type: isDup ? 'warning' : 'success',
      });
    } catch (error) {
      console.error('Receipt field extraction failed.', error);
      if (extractionRun === extractionRunRef.current) {
        setMessage({
          text: error instanceof Error ? error.message : t('extractionFailed', lang),
          type: 'error',
        });
      }
    } finally {
      if (extractionRun === extractionRunRef.current) setExtracting(false);
    }
  }, [imageFile, receipts, lang]);

  const handleSelectedFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const mimeType = getSupportedFileMimeType(file);
    if (!mimeType) {
      setMessage({ text: t('invalidReceiptFile', lang), type: 'error' });
      return;
    }
    if (!user) {
      setMessage({ text: t('signInToSubmitReceipt', lang), type: 'error' });
      return;
    }
    const uploadRun = ++uploadRunRef.current;
    const receiptId = generateId();
    const previewUrl = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreview(previewUrl);
    setUploadedImageUrl(null);
    setSelectedReceiptId(receiptId);
    setExtracted(null);
    setConfirmedDuplicateKey('');
    setUploading(true);
    setMessage({ text: '', type: 'success' });
    try {
      const imageUrl = await uploadReceiptFile(file, user.id, receiptId);
      if (uploadRun !== uploadRunRef.current) return;
      setUploadedImageUrl(imageUrl);
      await handleExtract(file);
    } catch (error) {
      console.error('Unable to upload receipt file to Supabase Storage.', error);
      if (uploadRun === uploadRunRef.current) {
        setMessage({
          text: error instanceof Error ? error.message : t('receiptSaveFailed', lang),
          type: 'error',
        });
      }
    } finally {
      if (uploadRun === uploadRunRef.current) setUploading(false);
    }
  }, [lang, handleExtract, user]);

  const handleImageChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    handleSelectedFile(event.target.files?.[0]);
    event.target.value = '';
  }, [handleSelectedFile]);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage({ text: t('cameraPermissionDenied', lang), type: 'error' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      setMessage({ text: '', type: 'success' });
    } catch (cameraError) {
      console.error('Unable to access the device camera.', cameraError);
      setMessage({ text: t('cameraPermissionDenied', lang), type: 'error' });
    }
  }, [lang]);

  const stopCamera = useCallback(() => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
  }, [cameraStream]);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setMessage({ text: t('extractionFailed', lang), type: 'error' });
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setMessage({ text: t('extractionFailed', lang), type: 'error' });
        return;
      }
      handleSelectedFile(new File([blob], `receipt-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      stopCamera();
    }, 'image/jpeg', 0.92);
  }, [handleSelectedFile, lang, stopCamera]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = cameraStream;
  }, [cameraStream]);

  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
  }, [cameraStream]);
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview || !imageFile || !uploadedImageUrl || !selectedReceiptId) {
      setMessage({ text: t('receiptImageRequired', lang), type: 'error' });
      return;
    }
    if (!navigator.onLine) {
      setMessage({ text: t('receiptSaveFailed', lang), type: 'error' });
      return;
    }
    const total = Number(form.totalAmount || '0');
    const duplicateCandidate = isDuplicateReceipt(receipts, {
      receiptDate: form.receiptDate,
      totalAmount: total,
      vendorName: form.vendorName,
    });
    if (duplicateCandidate && confirmedDuplicateKey !== duplicateKey) {
      setMessage({ text: t('duplicateWarning', lang), type: 'warning' });
      return;
    }
    if (!user) {
      setMessage({ text: t('signInToSubmitReceipt', lang), type: 'error' });
      return;
    }
    if (!form.vendorName.trim() || !form.receiptDate || !Number.isFinite(total) || total <= 0) {
      setMessage({ text: t('vendorDateTotalRequired', lang), type: 'error' });
      return;
    }
    setSubmitting(true);
    let receiptSaved = false;
    try {
      const attachmentMimeType = getSupportedFileMimeType(imageFile);
      if (!attachmentMimeType) throw new Error('Unsupported receipt attachment type.');
      const storedMimeType = attachmentMimeType;
      const storedFileName = imageFile.name;
      const project = projects.find((item) => item.id === form.projectId);
      const receipt: Receipt = {
        id: selectedReceiptId,
        employeeId: user.id,
        employeeName: user.name,
        employeeNameAr: user.nameAr,
        projectId: form.projectId || undefined,
        projectName: project?.name,
        projectNameAr: project?.nameAr,
        category: form.category,
        receiptDate: form.receiptDate,
        vendorName: form.vendorName,
        vendorNameAr: form.vendorNameAr || undefined,
        vendorTrn: form.vendorTrn || undefined,
        subtotalAmount: Number(form.subtotalAmount || '0'),
        vatAmount: Number(form.vatAmount || '0'),
        totalAmount: total,
        currency: config.currency,
        status: 'pending',
        notes: form.notes || undefined,
        imageUrl: uploadedImageUrl,
        attachmentName: storedFileName,
        attachmentMimeType: storedMimeType,
        attachmentDataUrl: uploadedImageUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isDuplicate: duplicateCandidate,
      };
      await saveReceiptToCloud(receipt);
      receiptSaved = true;
      if (form.paidFromPettyCash) {
        await savePettyCashToCloud({
          id: generateId(),
          receiptId: receipt.id,
          type: 'expense',
          description: receipt.vendorName,
          employeeId: receipt.employeeId,
          employeeName: receipt.employeeName,
          vendorName: receipt.vendorName,
          amount: receipt.totalAmount,
          vatAmount: receipt.vatAmount,
          currency: receipt.currency,
          category: receipt.category,
          projectName: receipt.projectName || '',
          receiptDate: receipt.receiptDate,
          imageUrl: uploadedImageUrl,
          status: receipt.status,
          notes: receipt.notes || '',
          createdAt: receipt.createdAt,
        });
      }
      await refresh();
      setMessage({
        text: t('receiptSubmittedSuccessfully', lang),
        type: 'success',
      });
      setImageFile(null);
      setImagePreview(null);
      setUploadedImageUrl(null);
      setSelectedReceiptId(null);
      setExtracted(null);
      setConfirmedDuplicateKey('');
      setForm({
        vendorName: '', vendorNameAr: '', vendorTrn: '',
        receiptDate: new Date().toISOString().slice(0, 10),
        subtotalAmount: '', vatAmount: '', totalAmount: '',
        category: 'other', projectId: '', notes: '', paidFromPettyCash: false,
      });
      setTimeout(() => navigate('/reports'), 800);
    } catch (submissionError) {
      console.error('Unable to submit receipt.', submissionError);
      if (receiptSaved) {
        setImageFile(null);
        setImagePreview(null);
        setUploadedImageUrl(null);
        setSelectedReceiptId(null);
        setExtracted(null);
        setConfirmedDuplicateKey('');
        setForm({
          vendorName: '', vendorNameAr: '', vendorTrn: '',
          receiptDate: new Date().toISOString().slice(0, 10),
          subtotalAmount: '', vatAmount: '', totalAmount: '',
          category: 'other', projectId: '', notes: '', paidFromPettyCash: false,
        });
        setMessage({
          text: lang === 'ar'
            ? 'تم حفظ الإيصال، لكن تعذرت إضافة مصروف الصندوق الصغير. يرجى إبلاغ المسؤول.'
            : 'Receipt saved, but the petty-cash entry failed. Please notify an administrator.',
          type: 'error',
        });
      } else {
        setMessage({ text: t('receiptSaveFailed', lang), type: 'error' });
      }
    } finally {
      setSubmitting(false);
    }
  }, [form, imageFile, imagePreview, uploadedImageUrl, selectedReceiptId, user, navigate, lang, receipts, confirmedDuplicateKey, duplicateKey, projects, refresh]);

  return (
    <Card className="w-full max-w-2xl shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="w-5 h-5" /> {t('scanner', lang)}
        </CardTitle>
        <CardDescription>
          {t('aiExtraction', lang)} • {t('vendor', lang)} • {t('amount', lang)} • {t('vat', lang)} 5%
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="space-y-3 rounded-2xl border border-[#039844]/15 bg-[#E4F3EC]/50 p-4">
            <div className="flex items-center gap-2 font-semibold text-[#1B5E2B]">
              <Camera className="h-5 w-5" />
              <h3>{t('cameraScan', lang)}</h3>
            </div>
            {cameraStream ? (
              <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-xl bg-slate-950 object-cover" />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-xl bg-white/80 text-[#039844]">
                <Camera className="h-8 w-8" />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {!cameraStream ? (
                <Button type="button" size="sm" onClick={startCamera}>
                  <Camera className="h-4 w-4" /> {t('startCamera', lang)}
                </Button>
              ) : (
                <>
                  <Button type="button" size="sm" onClick={capturePhoto}>
                    <Camera className="h-4 w-4" /> {t('capturePhoto', lang)}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={stopCamera}>{t('stopCamera', lang)}</Button>
                </>
              )}
              <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[#039844]/20 bg-white px-3 text-xs font-medium text-[#1B5E2B] transition-colors hover:bg-[#E4F3EC]">
                <Camera className="h-4 w-4" /> {t('takePhoto', lang)}
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleImageChange} />
              </label>
            </div>
          </section>
          <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#039844]/15 bg-white p-4">
            <div>
              <div className="flex items-center gap-2 font-semibold text-[#1B5E2B]">
                <Upload className="h-5 w-5" />
                <h3>{t('uploadReceiptFile', lang)}</h3>
              </div>
              <p className="mt-2 text-sm text-slate-500">{t('supportedFileTypes', lang)}</p>
            </div>
            <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#039844]/25 bg-[#E4F3EC]/40 text-sm font-medium transition-colors hover:bg-[#E4F3EC]">
              <Upload className="h-6 w-6 text-[#039844]" />
              <span>{t('uploadReceiptFile', lang)}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf" className="sr-only" onChange={handleImageChange} />
            </label>
          </section>
        </div>

        {imagePreview && imageFile && (
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {getSupportedFileMimeType(imageFile) === 'application/pdf'
                ? <FileText className="h-8 w-8 shrink-0 text-[#039844]" />
                : <ImageIcon className="h-8 w-8 shrink-0 text-[#039844]" />}
              <span className="truncate text-sm font-medium">{imageFile.name}</span>
              {uploading && <span className="shrink-0 text-xs text-slate-500">{t('uploading', lang)}</span>}
            </div>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setPreviewOpen(true)}>
                <Eye className="h-4 w-4" /> {t('preview', lang)}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => void handleExtract()} disabled={extracting}>
                <ImageIcon className="h-4 w-4" /> {t('aiExtraction', lang)}
              </Button>
            </div>
          </div>
        )}

        {(transactionError || projectError) && (
          <p role="alert" className="text-sm text-red-600">{transactionError || projectError}</p>
        )}
        {message.text && (
          <div className={cn(
            'rounded-xl p-3 text-sm flex items-center gap-2',
            message.type === 'success' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' : message.type === 'warning' ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'
          )}>
            {message.type === 'warning' ? <AlertTriangle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </div>
        )}
        {extracted && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('extractionConfidence', lang)}: {Math.round(extracted.confidence * 100)}%
          </p>
        )}

        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t('vendor', lang)}</Label>
            <Input
              value={form.vendorName}
              onChange={(e) => setForm({ ...form, vendorName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('date', lang)}</Label>
            <Input
              type="date"
              value={form.receiptDate}
              onChange={(e) => setForm({ ...form, receiptDate: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('category', lang)}</Label>
            <select
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus-visible:ring-2 focus-visible:ring-brand-600 dark:bg-slate-800 dark:border-slate-600 dark:text-white"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ReceiptCategory })}
            >
              {RECEIPT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {receiptCategoryLabel(category, lang)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>{t('project', lang)} ({t('optional', lang)})</Label>
            <select
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              <option value="">{t('selectProject', lang)}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {lang === 'ar' ? project.nameAr : project.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>{t('amount', lang)} ({t('subtotal', lang)})</Label>
            <Input
              type="number"
              value={form.subtotalAmount}
              onChange={(e) => setForm({ ...form, subtotalAmount: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('vat', lang)} (5%)</Label>
            <Input
              type="number"
              value={form.vatAmount}
              onChange={(e) => setForm({ ...form, vatAmount: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('amount', lang)} ({t('total', lang)})</Label>
            <Input
              type="number"
              value={form.totalAmount}
              onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>{t('notes', lang)}</Label>
          <Input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>{t('paymentSource', lang)}</Label>
          <select
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            value={form.paidFromPettyCash ? 'petty_cash' : 'company_direct'}
            onChange={(event) => setForm({
              ...form,
              paidFromPettyCash: event.target.value === 'petty_cash',
            })}
          >
            <option value="petty_cash">{t('paidFromPettyCash', lang)}</option>
            <option value="company_direct">{t('companyDirect', lang)}</option>
          </select>
        </div>

        {hasDuplicate && confirmedDuplicateKey !== duplicateKey && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/30 dark:bg-amber-900/20 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 mr-2" />
            {t('duplicateDetected', lang)}
          </div>
        )}
        {hasDuplicate && confirmedDuplicateKey !== duplicateKey && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmedDuplicateKey(duplicateKey)}
            className="w-fit"
          >
            {t('submitAnyway', lang)}
          </Button>
        )}
      </CardContent>
      <CardFooter className="flex items-center justify-between border-t">
        <div className="flex justify-between items-center">
          <Badge variant="success" className="text-[11px]">{t('online', lang)}</Badge>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || extracting || uploading || !uploadedImageUrl || !imagePreview}
            className="w-auto"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            {t('submit', lang)}
          </Button>
        </div>
      </CardFooter>
      <FilePreviewModal
        src={previewOpen ? imagePreview : null}
        name={imageFile?.name ?? t('receipts', lang)}
        mimeType={imageFile?.type}
        onClose={() => setPreviewOpen(false)}
      />
    </Card>
  );
}


