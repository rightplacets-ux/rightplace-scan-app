import { useNavigate } from 'react-router-dom';
import { tenantConfig } from '@/services/tenant';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/hooks/useLanguage';

export function TenantBrand({ className }: { className?: string }) {
  const config = tenantConfig.getConfig();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const handleClick = () => navigate('/');
  const name = lang === 'ar' ? config.nameAr : config.nameEn;
  return (
    <button
      onClick={handleClick}
      className={cn('flex min-w-0 items-center gap-2 rounded-lg text-start transition-opacity hover:opacity-80', className)}
      aria-label={name}
    >
      <img
        src={config.logoUrl}
        alt=""
        width={36}
        height={36}
        className="shrink-0 rounded-2xl border border-[#039844]/15 bg-white p-1.5 object-contain shadow-xs"
      />
      <span className="truncate text-sm font-bold tracking-tight">{name}</span>
    </button>
  );
}

export function TenantBrandText({ className }: { className?: string }) {
  const config = tenantConfig.getConfig();
  const { lang } = useLanguage();
  const name = lang === 'ar' ? config.nameAr : config.nameEn;
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <img
        src={config.logoUrl}
        alt=""
        width={36}
        height={36}
        className="shrink-0 rounded-2xl border border-[#039844]/15 bg-white p-1.5 object-contain shadow-xs"
      />
      <span className="truncate text-sm font-bold tracking-tight">{name}</span>
    </div>
  );
}
