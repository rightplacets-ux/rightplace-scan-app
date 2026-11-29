import { useEffect, useState } from 'react';
import { Download, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';
import { Button } from '@/components/ui/button';

interface FilePreviewModalProps {
  src: string | null;
  name: string;
  mimeType?: string;
  onClose: () => void;
}

export function FilePreviewModal({ src, name, mimeType, onClose }: FilePreviewModalProps) {
  const { lang } = useLanguage();
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const isPdf = mimeType === 'application/pdf' || name.toLowerCase().endsWith('.pdf');

  useEffect(() => {
    setZoom(1);
    setRotation(0);
  }, [src]);

  if (!src) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-preview-title"
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-slate-900"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-3 dark:border-slate-700">
          <h2 id="file-preview-title" className="min-w-0 truncate font-semibold">{name}</h2>
          <div className="flex items-center gap-2">
            {!isPdf && (
              <>
                <Button variant="outline" size="icon" title={t('zoomOut', lang)} aria-label={t('zoomOut', lang)} onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}>
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" title={t('zoomIn', lang)} aria-label={t('zoomIn', lang)} onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" title={t('rotate', lang)} aria-label={t('rotate', lang)} onClick={() => setRotation((value) => (value + 90) % 360)}>
                  <RotateCw className="h-4 w-4" />
                </Button>
              </>
            )}
            <a
              href={src}
              download={name}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">{t('downloadFile', lang)}</span>
            </a>
            <Button variant="outline" size="sm" onClick={onClose}>{t('back', lang)}</Button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-100 p-3 dark:bg-slate-950">
          {isPdf ? (
            <iframe title={name} src={src} className="h-[75vh] w-full rounded-lg bg-white" />
          ) : (
            <img
              src={src}
              alt={name}
              className="max-h-[75vh] max-w-full object-contain transition-transform"
              style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
            />
          )}
        </div>
      </section>
    </div>
  );
}
