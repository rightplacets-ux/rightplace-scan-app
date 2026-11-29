/**
 * AI Receipt Extraction Service.
 * Designed for Google Gemini Free API. Currently populated with a realistic
 * MOCK implementation so the full flow works instantly without an API key.
 *
 * To connect Gemini:
 *   1. Add VITE_GEMINI_API_KEY to .env
 *   2. Replace extractFromImage() with a real fetch to
 *      https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent
 */

import type { ReceiptAIExtraction } from '@/types';

const MOCK_VENDORS = [
  { en: 'Emarat Fuel Station', ar: 'محطة امارات للوقود', cat: 'fuel' as const },
  { en: 'Al Maya Electronics', ar: "مايا للإلكترونيات", cat: 'electrical' as const },
  { en: 'Bin Ham Building Supplies', ar: 'ابن حم لمواد البناء', cat: 'building-materials' as const },
  { en: 'Al Falah Plumbing Center', ar: 'الفلاح للسباكة', cat: 'plumbing' as const },
  { en: 'Golden Tools Trading', ar: 'الذهبية للمعدات', cat: 'tools' as const },
  { en: 'Arabian Hospitality Supplies', ar: 'العربية لمواد الضيافة', cat: 'hospitality' as const },
];

function pickVendor() {
  const v = MOCK_VENDORS[Math.floor(Math.random() * MOCK_VENDORS.length)];
  return v;
}

export async function extractFromImage(
  _imageBase64: string
): Promise<ReceiptAIExtraction> {
  // Simulate network latency for realism
  await new Promise((r) => setTimeout(r, 1200));

  // TODO: Replace with real Gemini call when VITE_GEMINI_API_KEY is present.
  // Example endpoint:
  // https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=API_KEY
  const vendor = pickVendor();
  const subtotal = Math.round((Math.random() * 400 + 50) * 100) / 100;
  const vat = Math.round((subtotal * 0.05 + Number.EPSILON) * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;
  const day = Math.floor(Math.random() * 28) + 1;
  const month = Math.floor(Math.random() * 6) + 1;
  const year = 2026;
  const receiptDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    receiptDate,
    vendorName: vendor.en,
    vendorNameAr: vendor.ar,
    vendorTrn: '123456789000003',
    subtotalAmount: subtotal,
    vatAmount: vat,
    totalAmount: total,
    category: vendor.cat,
    projectId: undefined,
    notes: 'Scanned via Right Place mobile app',
    confidence: 0.92,
  };
}

export function compressImage(
  file: File,
  maxWidth = 1024,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas context failed'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = event.target?.result as string;
    };
    reader.onerror = reject;
  });
}
