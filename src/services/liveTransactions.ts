import { supabase, type Database } from '@/lib/supabase';
import type { Receipt, ReceiptCategory, ReceiptStatus } from '@/types';

type ReceiptRow = Database['public']['Tables']['receipts']['Row'];
type PettyCashRow = Database['public']['Tables']['petty_cash']['Row'];

export interface PettyCashEntry {
  id: string;
  receiptId: string | null;
  type: 'expense' | 'allocation' | 'correction';
  description: string;
  employeeId: string;
  employeeName: string;
  vendorName: string;
  amount: number;
  vatAmount: number;
  currency: string;
  category: ReceiptCategory;
  projectName: string;
  receiptDate: string;
  imageUrl: string | null;
  status: ReceiptStatus;
  notes: string;
  createdAt: string;
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function categoryValue(value: string): ReceiptCategory {
  const categories: ReceiptCategory[] = [
    'fuel',
    'building-materials',
    'electrical',
    'plumbing',
    'office',
    'tools',
    'hospitality',
    'other',
  ];
  return categories.includes(value as ReceiptCategory)
    ? value as ReceiptCategory
    : 'other';
}

function statusValue(value: string): ReceiptStatus {
  const status = value.trim().toLowerCase();
  return status === 'approved' || status === 'rejected' ? status : 'pending';
}

function numericValue(value: number | string | null | undefined): number {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function receiptFromRow(row: ReceiptRow): Receipt {
  const amount = numericValue(row.amount);
  const vatAmount = numericValue(row.vat_amount);
  const imageUrl = row.image_url || undefined;
  const filename = imageUrl?.split('/').pop()?.split('?')[0];
  return {
    id: row.id,
    employeeId: row.user_id || '',
    employeeName: row.user_name || '',
    employeeNameAr: '',
    projectId: row.project_name || undefined,
    projectName: row.project_name || undefined,
    category: categoryValue(row.category),
    receiptDate: row.receipt_date || row.created_at.slice(0, 10),
    vendorName: row.vendor || '',
    subtotalAmount: Math.max(amount - vatAmount, 0),
    vatAmount,
    totalAmount: amount,
    currency: row.currency || 'AED',
    status: statusValue(row.status),
    notes: row.notes || undefined,
    imageUrl,
    attachmentDataUrl: imageUrl,
    attachmentName: filename || undefined,
    attachmentMimeType: filename?.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : undefined,
    createdAt: row.created_at,
    updatedAt: row.created_at,
    isDuplicate: false,
  };
}

function pettyCashFromRow(row: PettyCashRow): PettyCashEntry {
  return {
    id: row.id,
    receiptId: row.receipt_id,
    type: row.type === 'allocation' || row.type === 'correction' ? row.type : 'expense',
    description: row.description || row.vendor || '',
    employeeId: row.user_id || '',
    employeeName: row.user_name || '',
    vendorName: row.vendor || '',
    amount: numericValue(row.amount),
    vatAmount: numericValue(row.vat_amount),
    currency: row.currency || 'AED',
    category: categoryValue(row.category),
    projectName: row.project_name || '',
    receiptDate: row.receipt_date,
    imageUrl: row.image_url,
    status: statusValue(row.status),
    notes: row.notes || '',
    createdAt: row.created_at,
  };
}

function receiptRow(receipt: Receipt): ReceiptRow {
  return {
    id: receipt.id,
    user_id: receipt.employeeId,
    user_name: receipt.employeeName,
    vendor: receipt.vendorName,
    amount: receipt.totalAmount,
    vat_amount: receipt.vatAmount,
    currency: receipt.currency,
    category: receipt.category,
    project_name: receipt.projectName || null,
    receipt_date: receipt.receiptDate,
    image_url: receipt.imageUrl || null,
    status: receipt.status,
    notes: receipt.notes || null,
    created_at: receipt.createdAt,
  };
}

export async function fetchLiveReceipts(): Promise<Receipt[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('receipts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(receiptFromRow);
}

export async function fetchLivePettyCash(): Promise<PettyCashEntry[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('petty_cash')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(pettyCashFromRow);
}

export async function uploadReceiptFile(file: File, userId: string, receiptId: string): Promise<string> {
  const client = requireSupabase();
  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^\w]/g, '') || 'bin';
  const path = `${userId}/${receiptId}.${extension}`;
  const { error } = await client.storage.from('receipts').upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: true,
  });
  if (error) throw error;
  return client.storage.from('receipts').getPublicUrl(path).data.publicUrl;
}

export async function saveReceiptToCloud(receipt: Receipt): Promise<void> {
  const client = requireSupabase();
  let cloudReceipt = receipt;
  const imageData = receipt.attachmentDataUrl || receipt.imageBase64 || receipt.imageUrl;
  if (imageData?.startsWith('data:')) {
    const response = await fetch(imageData);
    if (!response.ok) throw new Error(`Could not read replacement receipt image (${response.status}).`);
    const blob = await response.blob();
    const extension = receipt.attachmentName?.split('.').pop()?.toLowerCase().replace(/[^\w]/g, '') ||
      (blob.type === 'application/pdf' ? 'pdf' : 'jpg');
    const path = `${receipt.employeeId}/${receipt.id}.${extension}`;
    const { error: uploadError } = await client.storage.from('receipts').upload(path, blob, {
      contentType: receipt.attachmentMimeType || blob.type || 'application/octet-stream',
      upsert: true,
    });
    if (uploadError) throw uploadError;
    const imageUrl = client.storage.from('receipts').getPublicUrl(path).data.publicUrl;
    cloudReceipt = { ...receipt, imageUrl, attachmentDataUrl: imageUrl, imageBase64: undefined };
  }
  const { error } = await client.from('receipts').upsert(receiptRow(cloudReceipt), {
    onConflict: 'id',
  });
  if (error) throw error;
  const { error: pettyCashError } = await client
    .from('petty_cash')
    .update({
      user_id: cloudReceipt.employeeId,
      user_name: cloudReceipt.employeeName,
      vendor: cloudReceipt.vendorName,
      amount: cloudReceipt.totalAmount,
      vat_amount: cloudReceipt.vatAmount,
      currency: cloudReceipt.currency,
      category: cloudReceipt.category,
      project_name: cloudReceipt.projectName || null,
      receipt_date: cloudReceipt.receiptDate,
      image_url: cloudReceipt.imageUrl || null,
      status: cloudReceipt.status,
      notes: cloudReceipt.notes || null,
    })
    .eq('receipt_id', cloudReceipt.id);
  if (pettyCashError) throw pettyCashError;
}

export async function deleteReceiptFromCloud(id: string): Promise<void> {
  const client = requireSupabase();
  const { error: pettyCashError } = await client.from('petty_cash').delete().eq('receipt_id', id);
  if (pettyCashError) throw pettyCashError;
  const { error } = await client.from('receipts').delete().eq('id', id);
  if (error) throw error;
}

export async function savePettyCashToCloud(entry: PettyCashEntry): Promise<void> {
  const client = requireSupabase();
  const row: PettyCashRow = {
    id: entry.id,
    receipt_id: entry.receiptId,
    type: entry.type,
    description: entry.description,
    user_id: entry.employeeId,
    user_name: entry.employeeName,
    vendor: entry.vendorName,
    amount: entry.amount,
    vat_amount: entry.vatAmount,
    currency: entry.currency,
    category: entry.category,
    project_name: entry.projectName || null,
    receipt_date: entry.receiptDate,
    image_url: entry.imageUrl,
    status: entry.status,
    notes: entry.notes || null,
    created_at: entry.createdAt,
  };
  const { error } = await client.from('petty_cash').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

export async function approveReceiptWithExpense(receiptId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('approve_receipt_with_expense', {
    p_receipt_id: receiptId,
  });
  if (error) throw error;
}

export function receiptRowFromReceipt(receipt: Receipt): ReceiptRow {
  return receiptRow(receipt);
}
