import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { t } from '@/services/i18n';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function isIosDevice() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isInstalled() {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    standaloneNavigator.standalone === true
  );
}

export function InstallAppButton() {
  const { lang } = useLanguage();
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showIosInstructions, setShowIosInstructions] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isInstalled()) return;
    setIsIos(isIosDevice());

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (isIos) {
      setShowIosInstructions((visible) => !visible);
      return;
    }
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstallPrompt(null);
    } catch (error) {
      console.error('Unable to open the app installation prompt.', error);
    }
  };

  if (dismissed || (!installPrompt && !isIos)) return null;

  return (
    <div className="relative flex items-center gap-0.5 md:hidden">
      <button
        type="button"
        onClick={() => void handleInstall()}
        aria-label={t('installApp', lang)}
        title={t('installApp', lang)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-[#E4F3EC] hover:text-[#1B5E2B] dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Download className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          setShowIosInstructions(false);
        }}
        aria-label={t('dismissInstallPrompt', lang)}
        title={t('dismissInstallPrompt', lang)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      {isIos && showIosInstructions && (
        <div
          role="dialog"
          aria-label={t('installApp', lang)}
          className="absolute end-0 top-full z-50 mt-2 w-64 rounded-xl border border-[#039844]/15 bg-white p-3 text-start text-xs shadow-lg dark:bg-slate-900"
        >
          <p className="font-semibold text-[#1B5E2B] dark:text-emerald-300">
            {t('installApp', lang)}
          </p>
          <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
            {t('installIosInstructions', lang)}
          </p>
        </div>
      )}
    </div>
  );
}
