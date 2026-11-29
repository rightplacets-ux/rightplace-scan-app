import { useState, type FormEvent } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { getSupportedFileMimeType, readFileAsDataUrl } from '@/lib/utils';
import type { ProjectFile } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ProjectFileEditDialogProps {
  file: ProjectFile;
  onClose: () => void;
  onSave: (file: ProjectFile) => void;
}

export function ProjectFileEditDialog({ file, onClose, onSave }: ProjectFileEditDialogProps) {
  const { lang } = useLanguage();
  const [name, setName] = useState(file.name);
  const [replacement, setReplacement] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(t('fileName', lang));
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
      const dataUrl = replacement ? await readFileAsDataUrl(replacement) : undefined;
      onSave({
        ...file,
        name: name.trim(),
        ...(replacement && dataUrl && replacementMimeType ? { mimeType: replacementMimeType, dataUrl } : {}),
      });
      onClose();
    } catch (saveError) {
      console.error('Unable to update project file.', saveError);
      setError(t('saveFailed', lang));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-3">
      <Card role="dialog" aria-modal="true" aria-labelledby="edit-project-file-title" className="w-full max-w-lg">
        <CardHeader><CardTitle id="edit-project-file-title">{t('edit', lang)}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-file-name">{t('fileName', lang)}</Label>
              <Input id="project-file-name" required value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-file-replacement">{t('replaceAttachment', lang)}</Label>
              <Input
                id="project-file-replacement"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) => {
                  const selectedFile = event.target.files?.[0] ?? null;
                  setReplacement(selectedFile);
                  if (selectedFile) setName(selectedFile.name);
                }}
              />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" onClick={onClose}>{t('back', lang)}</Button>
              <Button type="submit" size="sm" disabled={saving}>{t('save', lang)}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
