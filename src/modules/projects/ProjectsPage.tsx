import { useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, Eye, FileText, FolderKanban, Pencil, Upload } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { loadEmployees, loadProjectFiles, saveProjectFiles } from '@/services/storage';
import { t } from '@/services/i18n';
import { formatCurrency, formatDate, generateId, getSupportedFileMimeType, readFileAsDataUrl } from '@/lib/utils';
import { tenantConfig } from '@/services/tenant';
import { useAuth } from '@/hooks/useAuth';
import { canEditTransactionHistory } from '@/services/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FilePreviewModal } from '@/components/files/FilePreviewModal';
import { ProjectFileEditDialog } from '@/components/files/ProjectFileEditDialog';
import { ReceiptEditDialog } from '@/components/files/ReceiptEditDialog';
import { useLiveTransactions } from '@/hooks/useLiveTransactions';
import { useLiveProjects } from '@/hooks/useLiveProjects';
import { saveReceiptToCloud } from '@/services/liveTransactions';
import type { ProjectFile, Receipt } from '@/types';

export function ProjectsPage() {
  const { lang } = useLanguage();
  const { user, role } = useAuth();
  const config = tenantConfig.getConfig();
  const uploadInput = useRef<HTMLInputElement>(null);
  const { projects, error: projectError } = useLiveProjects();
  const {
    receipts: allReceipts,
    refresh: refreshTransactions,
    error: transactionError,
  } = useLiveTransactions();
  const [projectFiles, setProjectFiles] = useState<ProjectFile[]>(() => loadProjectFiles());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ src: string; name: string; mimeType?: string } | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [editingFile, setEditingFile] = useState<ProjectFile | null>(null);
  const [error, setError] = useState('');
  const visibleReceipts = useMemo(
    () => role === 'ADMIN' ? allReceipts : allReceipts.filter((receipt) => receipt.employeeId === user?.id),
    [allReceipts, role, user?.id]
  );
  const employees = useMemo(() => loadEmployees(), []);
  const canEditTransactions = canEditTransactionHistory(
    role,
    employees.find((employee) => employee.id === user?.id)
  );

  const projectSummaries = projects.map((project) => {
    const approvedReceipts = visibleReceipts.filter(
      (receipt) =>
        (receipt.projectId === project.id || receipt.projectName === project.name) &&
        receipt.status === 'approved'
    );
    const spend = role === 'ADMIN' && project.spent !== undefined
      ? project.spent
      : approvedReceipts.reduce((total, receipt) => total + receipt.totalAmount, 0);
    const budget = project.budget ?? 0;
    return {
      ...project,
      spend,
      receiptCount: approvedReceipts.length,
      budgetUsage: budget > 0 ? Math.min((spend / budget) * 100, 100) : 0,
    };
  });
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? null;
  const linkedReceipts = activeProject
    ? visibleReceipts.filter(
        (receipt) =>
          receipt.projectId === activeProject.id || receipt.projectName === activeProject.name
      )
    : [];
  const linkedFiles = activeProject
    ? projectFiles.filter((file) => file.projectId === activeProject.id)
    : [];

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setError('');
  };
  const handleProjectCardKeyDown = (event: KeyboardEvent<HTMLDivElement>, projectId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleOpenProject(projectId);
    }
  };

  const handleProjectUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeProject || !user) return;
    const mimeType = getSupportedFileMimeType(file);
    if (!mimeType) {
      setError(t('invalidReceiptFile', lang));
      return;
    }
    try {
      const newFile: ProjectFile = {
        id: generateId(),
        projectId: activeProject.id,
        name: file.name,
        mimeType,
        dataUrl: await readFileAsDataUrl(file),
        uploadedAt: new Date().toISOString(),
        uploadedBy: user.id,
      };
      const updated = [...projectFiles, newFile];
      saveProjectFiles(updated);
      setProjectFiles(updated);
      setError('');
    } catch (uploadError) {
      console.error('Unable to upload project file.', uploadError);
      setError(t('saveFailed', lang));
    }
  };

  const saveEditedProjectFile = (updatedFile: ProjectFile) => {
    const updated = projectFiles.map((file) => file.id === updatedFile.id ? updatedFile : file);
    saveProjectFiles(updated);
    setProjectFiles(updated);
    setEditingFile(null);
  };

  const saveEditedReceipt = async (updatedReceipt: Receipt) => {
    if (!canEditTransactions) return;
    try {
      await saveReceiptToCloud(updatedReceipt);
      await refreshTransactions();
      setEditingReceipt(null);
      setError('');
    } catch (saveError) {
      console.error('Unable to save edited receipt.', saveError);
      setError(t('saveFailed', lang));
    }
  };

  const receiptAttachment = (receipt: Receipt) =>
    receipt.attachmentDataUrl || receipt.imageUrl || receipt.imageBase64 || '';

  return (
    <div className="space-y-6">
      {activeProject ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setActiveProjectId(null)}>
                <ArrowLeft className="h-4 w-4 [dir=rtl]:rotate-180" /> {t('back', lang)}
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{lang === 'ar' ? activeProject.nameAr : activeProject.name}</h1>
                <p className="text-sm text-slate-500">{t('projectDetailsFiles', lang)}</p>
              </div>
            </div>
            <div>
              <input
                ref={uploadInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                className="sr-only"
                onChange={handleProjectUpload}
              />
              <Button size="sm" onClick={() => uploadInput.current?.click()}>
                <Upload className="h-4 w-4" /> {t('uploadProjectFile', lang)}
              </Button>
            </div>
          </div>
          {(error || transactionError || projectError) && (
            <p role="alert" className="text-sm text-red-600">{error || transactionError || projectError}</p>
          )}

          <Card>
            <CardHeader><CardTitle className="text-lg">{t('projectDetailsFiles', lang)}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {linkedFiles.length ? linkedFiles.map((file) => (
                <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-[#039844]" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{file.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(file.uploadedAt, lang)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPreview({ src: file.dataUrl, name: file.name, mimeType: file.mimeType })}>
                      <Eye className="h-4 w-4" /> {t('preview', lang)}
                    </Button>
                    <Button size="icon" variant="outline" title={t('edit', lang)} aria-label={t('edit', lang)} onClick={() => setEditingFile(file)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )) : <p className="text-sm text-slate-500">{t('noProjectFiles', lang)}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">{t('receipts', lang)}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {linkedReceipts.length ? linkedReceipts.map((receipt) => {
                const attachment = receiptAttachment(receipt);
                return (
                  <div key={receipt.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 dark:border-slate-700">
                    <div>
                      <p className="font-medium">{lang === 'ar' ? receipt.vendorNameAr || receipt.vendorName : receipt.vendorName}</p>
                      <p className="text-sm text-slate-500">{formatDate(receipt.receiptDate, lang)} · {formatCurrency(receipt.totalAmount, receipt.currency, lang)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={receipt.status}>{t(receipt.status, lang)}</Badge>
                      {attachment && (
                        <Button size="icon" variant="outline" title={t('preview', lang)} aria-label={t('preview', lang)} onClick={() => setPreview({ src: attachment, name: receipt.attachmentName || receipt.vendorName, mimeType: receipt.attachmentMimeType })}>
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
                );
              }) : <p className="text-sm text-slate-500">{t('noProjectReceipts', lang)}</p>}
            </CardContent>
          </Card>
        </>
      ) : (
        <>
          <div>
            <h1 className="text-2xl font-bold">{t('projects', lang)}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('spendPerProject', lang)}</p>
          </div>
          {projectError && <p role="alert" className="text-sm text-red-600">{projectError}</p>}
          {projectSummaries.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {projectSummaries.map((project) => (
                <Card
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${t('projectDetailsFiles', lang)}: ${lang === 'ar' ? project.nameAr : project.name}`}
                  onClick={() => handleOpenProject(project.id)}
                  onKeyDown={(event) => handleProjectCardKeyDown(event, project.id)}
                  className="cursor-pointer transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#039844]"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <FolderKanban className="h-5 w-5 text-[#039844]" />
                        <div>
                          <CardTitle className="text-lg">{lang === 'ar' ? project.nameAr : project.name}</CardTitle>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            {lang === 'ar' ? project.locationAr ?? project.location : project.location}
                          </p>
                        </div>
                      </div>
                      <Badge variant={project.status === 'active' ? 'success' : 'secondary'}>
                        {project.status === 'active'
                          ? t('active', lang)
                          : project.status === 'completed'
                            ? t('projectCompleted', lang)
                            : t('projectOnHold', lang)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">{t('approvedSpend', lang)}</p>
                        <p className="mt-1 font-semibold">{formatCurrency(project.spend, config.currency, lang)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">{t('receipts', lang)}</p>
                        <p className="mt-1 font-semibold">{project.receiptCount}</p>
                      </div>
                      {project.budget !== undefined && (
                        <div className="col-span-2">
                          <div className="mb-1 flex justify-between text-slate-500 dark:text-slate-400">
                            <span>{t('budget', lang)}</span>
                            <span>{formatCurrency(project.spend, config.currency, lang)} / {formatCurrency(project.budget, config.currency, lang)}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(project.budgetUsage)} aria-label={`${lang === 'ar' ? project.nameAr : project.name} — ${t('budgetUsage', lang)}`}>
                            <div className="h-full rounded-full bg-[#039844]" style={{ width: `${project.budgetUsage}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card><CardContent className="p-6 text-sm text-slate-500">{t('noData', lang)}</CardContent></Card>
          )}
        </>
      )}
      <FilePreviewModal
        src={preview?.src ?? null}
        name={preview?.name ?? ''}
        mimeType={preview?.mimeType}
        onClose={() => setPreview(null)}
      />
      {editingReceipt && (
        <ReceiptEditDialog receipt={editingReceipt} projects={projects} onClose={() => setEditingReceipt(null)} onSave={saveEditedReceipt} />
      )}
      {editingFile && (
        <ProjectFileEditDialog file={editingFile} onClose={() => setEditingFile(null)} onSave={saveEditedProjectFile} />
      )}
    </div>
  );
}
