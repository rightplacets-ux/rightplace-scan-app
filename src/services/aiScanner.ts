import type { ReceiptAIExtraction, ReceiptCategory } from '@/types';

const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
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

function dataUrlParts(dataUrl: string): { mimeType: string; data: string } {
  const [metadata, data] = dataUrl.split(',', 2);
  const mimeType = metadata.match(/^data:([^;]+)/)?.[1];
  if (!mimeType || !data) throw new Error('Could not encode the receipt for extraction.');
  return { mimeType, data };
}

function mimeTypeForFile(file: File): string {
  if (file.type) return file.type;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return 'image/jpeg';
}

function amountValue(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return Number.NaN;
  return Number(value.replace(/[^\d.-]/g, ''));
}

function asExtraction(value: unknown): ReceiptAIExtraction | null {
  if (!value || typeof value !== 'object') return null;
  const parsed = value as Record<string, unknown>;
  const totalAmount = amountValue(parsed.totalAmount ?? parsed.total_amount ?? parsed.amount);
  const vatAmount = amountValue(parsed.vatAmount ?? parsed.vat_amount);
  const receiptDate = typeof parsed.receiptDate === 'string'
    ? parsed.receiptDate
    : typeof parsed.receipt_date === 'string'
      ? parsed.receipt_date
      : '';
  const vendorName = typeof parsed.vendorName === 'string'
    ? parsed.vendorName
    : typeof parsed.vendor === 'string'
      ? parsed.vendor
      : '';
  if (!vendorName.trim() || !Number.isFinite(totalAmount) || totalAmount <= 0) return null;

  const categoryText = typeof parsed.category === 'string'
    ? parsed.category.trim().toLowerCase().replace(/[\s_]+/g, '-')
    : '';
  const categoryAliases: Record<string, ReceiptCategory> = {
    materials: 'building-materials',
    'building-material': 'building-materials',
    office: 'office',
  };
  const normalizedCategory = categoryAliases[categoryText] ?? categoryText;
  const category = RECEIPT_CATEGORIES.includes(normalizedCategory as ReceiptCategory)
    ? normalizedCategory as ReceiptCategory
    : 'other';
  const computedVat = Math.round((totalAmount * 5 / 105 + Number.EPSILON) * 100) / 100;
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(receiptDate)
    ? new Date(`${receiptDate}T00:00:00`)
    : new Date(Number.NaN);
  const safeDate = !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === receiptDate
    ? receiptDate
    : new Date().toISOString().slice(0, 10);
  const actualVat = Number.isFinite(vatAmount) && vatAmount > 0 ? vatAmount : computedVat;
  const confidence = Number(parsed.confidence ?? 0.85);

  return {
    receiptDate: safeDate,
    vendorName: vendorName.trim(),
    vendorNameAr: typeof parsed.vendorNameAr === 'string' ? parsed.vendorNameAr : undefined,
    vendorTrn: typeof parsed.vendorTrn === 'string'
      ? parsed.vendorTrn
      : typeof parsed.vendor_trn === 'string'
        ? parsed.vendor_trn
        : undefined,
    subtotalAmount: Math.max(0, totalAmount - actualVat),
    vatAmount: actualVat,
    totalAmount,
    category,
    notes: typeof parsed.notes === 'string' ? parsed.notes : undefined,
    itemsSummary: typeof parsed.itemsSummary === 'string'
      ? parsed.itemsSummary
      : typeof parsed.items_summary === 'string'
        ? parsed.items_summary
        : undefined,
    confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0.85,
  };
}

async function extractWithGemini(file: File): Promise<ReceiptAIExtraction> {
  const { data } = dataUrlParts(await fileToDataUrl(file));
  const mimeType = mimeTypeForFile(file);
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              text: 'Read this receipt and return only JSON with vendor, receipt_date (YYYY-MM-DD), amount (total including VAT), vat_amount, category (one of Electrical, Plumbing, Materials, Fuel, Tools, Office, Other), vendor_trn, items_summary, and confidence (0-1). Map category labels to these exact values. Use the printed VAT amount; when VAT is not printed, calculate VAT as 5/105 of the tax-inclusive total. Do not guess missing values: use an empty vendor and 0 for an unreadable total.',
            },
            { inline_data: { mime_type: mimeType, data } },
          ],
        }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
    }
  );
  if (!response.ok) {
    throw new Error(`Gemini receipt extraction failed (${response.status}).`);
  }
  const result: unknown = await response.json();
  if (!result || typeof result !== 'object') throw new Error('Gemini returned an invalid response.');
  const candidates = (result as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }).candidates;
  const text = candidates?.[0]?.content?.parts?.find((part) => part.text)?.text;
  if (!text) throw new Error('Gemini returned no receipt details.');
  const extraction = asExtraction(JSON.parse(text));
  if (!extraction) throw new Error('Gemini did not recognize the receipt total and vendor.');
  return extraction;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result)
      : reject(new Error('Could not read the selected receipt.'));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the selected receipt.'));
    reader.readAsDataURL(file);
  });
}

async function imageForOcr(file: File): Promise<Blob | HTMLCanvasElement> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return file;
  const [pdfjs, pdfWorker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker.default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not render the PDF receipt for OCR.');
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  return canvas;
}

function categoryFromText(text: string): ReceiptCategory {
  const value = text.toLowerCase();
  if (/fuel|petrol|gas station|diesel|emarat|adnoc|وقود|بترول/.test(value)) return 'fuel';
  if (/electrical|cable|switch|breaker|wire|كهرباء/.test(value)) return 'electrical';
  if (/plumb|pipe|faucet|valve|سباكة/.test(value)) return 'plumbing';
  if (/tool|drill|screwdriver|hammer|معدات/.test(value)) return 'tools';
  if (/cement|tile|building material|hardware|مواد بناء/.test(value)) return 'building-materials';
  if (/office|stationery|printer|paper|مكتبي|قرطاسية/.test(value)) return 'office';
  if (/restaurant|catering|hospitality|cafe|مطعم|ضيافة/.test(value)) return 'hospitality';
  return 'other';
}

function parseOcrText(text: string): ReceiptAIExtraction {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const amountsIn = (line: string) =>
    [...line.matchAll(/(?:AED|د\.إ|دإ)?\s*([\d,]+(?:\.\d{1,2})?)/gi)]
      .map((match) => Number(match[1].replace(/,/g, '')))
      .filter((amount) => Number.isFinite(amount) && amount > 0);
  const totalLine = lines.find((line) => /grand total|total due|amount due|net payable/i.test(line)) ||
    lines.find((line) => /\btotal\b/i.test(line) && !/\bsub\s*total\b|\bvat\b|\btax\b/i.test(line));
  const totalAmount = totalLine ? amountsIn(totalLine).pop() : undefined;
  const allAmounts = lines.flatMap(amountsIn);
  const inferredTotal = totalAmount ?? Math.max(0, ...allAmounts);
  const vatLine = lines.find((line) => /\bvat\b|\btax\b/i.test(line));
  const vatAmount = vatLine ? amountsIn(vatLine).pop() : undefined;
  const dateMatch = text.match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/);
  let receiptDate = new Date().toISOString().slice(0, 10);
  if (dateMatch) {
    const iso = dateMatch[0].match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (iso) {
      receiptDate = `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    } else {
      const [first, second, yearText] = dateMatch[0].split(/[/-]/);
      const year = yearText.length === 2 ? `20${yearText}` : yearText;
      receiptDate = `${year}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`;
    }
  }
  const vendorName = lines.find((line) =>
    !/receipt|invoice|tax|vat|total|date|tel|phone|trn|www\.|https?:|^\d/.test(line.toLowerCase()) &&
    !/\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/.test(line)
  ) || '';
  const vendorTrn = text.match(/\b(?:trn|tax registration(?: number)?)\s*[:#-]?\s*([0-9][0-9\s-]{8,18}[0-9])\b/i)?.[1]
    ?.replace(/[\s-]/g, '');
  const itemsSummary = lines
    .filter((line) => amountsIn(line).length > 0 && !/total|vat|tax|subtotal|trn/i.test(line.toLowerCase()))
    .slice(0, 8)
    .join('; ');
  const computedVat = Math.round((inferredTotal * 5 / 105 + Number.EPSILON) * 100) / 100;
  const actualVat = vatAmount ?? computedVat;
  return {
    receiptDate,
    vendorName,
    vendorTrn,
    itemsSummary: itemsSummary || undefined,
    subtotalAmount: Math.max(0, inferredTotal - actualVat),
    vatAmount: actualVat,
    totalAmount: inferredTotal,
    category: categoryFromText(text),
    notes: undefined,
    confidence: inferredTotal > 0 && vendorName ? 0.65 : 0.35,
  };
}

async function extractWithTesseract(file: File): Promise<ReceiptAIExtraction> {
  const input = await imageForOcr(file);
  const [tesseract, workerAsset, coreAsset, englishDataAsset, arabicDataAsset] = await Promise.all([
    import('tesseract.js'),
    import('tesseract.js/dist/worker.min.js?url'),
    import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'),
    import('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'),
    import('@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz?url'),
  ]);
  const [englishResponse, arabicResponse] = await Promise.all([
    fetch(englishDataAsset.default),
    fetch(arabicDataAsset.default),
  ]);
  if (!englishResponse.ok || !arabicResponse.ok) {
    throw new Error('Could not load the bundled OCR language models.');
  }
  const [englishData, arabicData] = await Promise.all([
    englishResponse.arrayBuffer(),
    arabicResponse.arrayBuffer(),
  ]);
  const worker = await tesseract.createWorker(
    [
      { code: 'eng', data: new Uint8Array(englishData) },
      { code: 'ara', data: new Uint8Array(arabicData) },
    ],
    1,
    {
      workerPath: workerAsset.default,
      corePath: coreAsset.default,
      gzip: true,
    }
  );
  try {
    const { data } = await worker.recognize(input);
    const extraction = parseOcrText(data.text);
    if (!extraction.vendorName || extraction.totalAmount <= 0) {
      throw new Error('OCR could not read the receipt vendor and total.');
    }
    return {
      ...extraction,
      confidence: Math.max(0, Math.min(1, data.confidence / 100)),
    };
  } finally {
    await worker.terminate();
  }
}

export async function extractFromImage(file: File): Promise<ReceiptAIExtraction> {
  if (GEMINI_API_KEY) {
    try {
      return await extractWithGemini(file);
    } catch (error) {
      console.warn('Gemini receipt extraction failed; falling back to OCR.', error);
    }
  }
  return extractWithTesseract(file);
}
