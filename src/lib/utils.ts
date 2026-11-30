import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const LOCALES: Record<'en' | 'ar', typeof enUS> = {
  en: enUS,
  ar: arSA as unknown as typeof enUS,
};

export function formatDate(dateString: string, lang: 'en' | 'ar' = 'en'): string {
  const d = parseISO(dateString);
  return format(d, 'PPP', { locale: LOCALES[lang] });
}

export function formatRelative(dateString: string, lang: 'en' | 'ar' = 'en'): string {
  const d = parseISO(dateString);
  return formatDistanceToNowStrict(d, { addSuffix: true, locale: LOCALES[lang] });
}

export function formatCurrency(
  amount: number,
  currency = 'AED',
  lang: 'en' | 'ar' = 'en'
): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-AE' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(amount: number, lang: 'en' | 'ar' = 'en'): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-AE' : 'en-US').format(amount);
}

export function generateId(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read the selected file.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function getSupportedFileMimeType(file: File): string | null {
  const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
  if (supportedTypes.has(file.type)) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase();
  const inferredTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    pdf: 'application/pdf',
  };
  return extension ? inferredTypes[extension] ?? null : null;
}

export function isToday(dateString: string): boolean {
  const d = parseISO(dateString);
  const today = new Date();
  return d.toDateString() === today.toDateString();
}

export function computeVAT(subtotal: number, vatRate: number): number {
  return Math.round((subtotal * vatRate + Number.EPSILON) * 100) / 100;
}

export function isDuplicateReceipt(
  existing: ReceiptLike[],
  candidate: { receiptDate: string; totalAmount: number; vendorName: string }
): boolean {
  return existing.some(
    (r) =>
      r.receiptDate === candidate.receiptDate &&
      Math.abs(r.totalAmount - candidate.totalAmount) < 0.001 &&
      r.vendorName.toLowerCase().trim() === candidate.vendorName.toLowerCase().trim()
  );
}

export interface ReceiptLike {
  receiptDate: string;
  totalAmount: number;
  vendorName: string;
}
