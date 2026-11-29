/**
 * Dynamic White-Label Branding (TenantConfig).
 * Defaults to "Right Place Technical Services" / "رايت بليس للخدمات الفنية".
 * Swap this config (or load from DB) to rebrand the app for any company.
 */

import type { TenantConfig } from '@/types';

export const DEFAULT_TENANT: TenantConfig = {
  id: 'rp-001',
  nameEn: 'Right Place Technical Services LLC',
  nameAr: 'رايت بليس للخدمات الفنية',
  currency: 'AED',
  currencySymbol: 'AED',
  primaryColor: '#039844',
  logoUrl: '/logo.png',
  vatRate: 0.05,
};

export class TenantConfigService {
  private config: TenantConfig;

  constructor(config: TenantConfig = DEFAULT_TENANT) {
    this.config = config;
  }

  getConfig(): TenantConfig {
    return this.config;
  }

  setConfig(config: Partial<TenantConfig>): void {
    this.config = { ...this.config, ...config };
  }

  get name(): string {
    return this.config.nameEn;
  }

  get nameAr(): string {
    return this.config.nameAr;
  }

  get currency(): string {
    return this.config.currency;
  }

  get currencySymbol(): string {
    return this.config.currencySymbol;
  }

  get vatRate(): number {
    return this.config.vatRate;
  }

  get primaryColor(): string {
    return this.config.primaryColor;
  }

  get logoUrl(): string {
    return this.config.logoUrl;
  }
}

export const tenantConfig = new TenantConfigService();
