/**
 * Centralized FeatureFlags config.
 * Flip any flag to false to disable a module/feature across the whole app
 * without touching core code. New modules can be added here and gated
 * in the router / layout with `isFeatureEnabled`.
 */

export interface FeatureFlags {
  scanner: boolean;
  pettyCash: boolean;
  projects: boolean;
  reports: boolean;
  admin: boolean;
  aiExtraction: boolean;
  offlineQueue: boolean;
  googleSheetsSync: boolean;
  excelExport: boolean;
  duplicateDetection: boolean;
  roleSwitcher: boolean;
}

export const FEATURE_FLAGS: FeatureFlags = {
  scanner: true,
  pettyCash: true,
  projects: true,
  reports: true,
  admin: true,
  aiExtraction: true,
  offlineQueue: true,
  googleSheetsSync: true,
  excelExport: true,
  duplicateDetection: true,
  roleSwitcher: true,
};

export const isFeatureEnabled = (key: keyof FeatureFlags): boolean =>
  FEATURE_FLAGS[key];

export const MODULE_ROUTES = {
  scanner: '/scanner',
  pettyCash: '/petty-cash',
  projects: '/projects',
  reports: '/reports',
  admin: '/admin',
} as const;
