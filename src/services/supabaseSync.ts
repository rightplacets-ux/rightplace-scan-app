import { supabase, type Json } from '@/lib/supabase';
import {
  loadAccountChangeRequests,
  loadAllocations,
  loadEmployees,
  loadProjects,
  loadReceipts,
  replaceAccountChangeRequestsFromCloud,
  replaceAllocationsFromCloud,
  replaceEmployeesFromCloud,
  replaceProjectsFromCloud,
  replaceReceiptsFromCloud,
} from '@/services/storage';
import type {
  AccountChangeRequest,
  Employee,
  PettyCashAllocation,
  Project,
  Receipt,
} from '@/types';

type CloudObject = Record<string, unknown>;

function isObject(value: unknown): value is CloudObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function reportCloudFailure(operation: string, error: unknown): void {
  console.error(`Supabase ${operation} failed; the local copy was retained.`, error);
}

async function getActiveUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    reportCloudFailure('session lookup', error);
    return null;
  }
  return data.session?.user.id ?? null;
}

function isDataUrl(value: string | undefined): value is string {
  return Boolean(value?.startsWith('data:'));
}

function toJson(value: object): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function withoutLargeAttachmentData(receipt: Receipt, publicUrl?: string): Receipt {
  return {
    ...receipt,
    imageUrl: isDataUrl(receipt.imageUrl) ? publicUrl : receipt.imageUrl,
    imageBase64: undefined,
    attachmentDataUrl: publicUrl ?? (isDataUrl(receipt.attachmentDataUrl)
      ? undefined
      : receipt.attachmentDataUrl),
  };
}

async function uploadReceiptAttachment(receipt: Receipt): Promise<{
  path: string | null;
  publicUrl: string | undefined;
}> {
  if (!supabase) return { path: null, publicUrl: undefined };
  const dataUrl = isDataUrl(receipt.attachmentDataUrl)
    ? receipt.attachmentDataUrl
    : isDataUrl(receipt.imageBase64)
      ? receipt.imageBase64
      : isDataUrl(receipt.imageUrl)
        ? receipt.imageUrl
        : undefined;
  if (!dataUrl) {
    const publicUrl = receipt.attachmentDataUrl ?? receipt.imageUrl;
    const bucketMarker = '/storage/v1/object/public/receipts/';
    const bucketIndex = publicUrl?.indexOf(bucketMarker) ?? -1;
    const path =
      publicUrl && bucketIndex >= 0
        ? decodeURIComponent(publicUrl.slice(bucketIndex + bucketMarker.length))
        : null;
    return { path, publicUrl };
  }

  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error(`Could not read receipt attachment (${response.status}).`);
  const blob = await response.blob();
  const filename = (receipt.attachmentName || 'attachment')
    .replace(/[^\w.-]/g, '_')
    .slice(0, 100);
  const path = `${receipt.employeeId}/${receipt.id}/${filename}`;
  const { error } = await supabase.storage
    .from('receipts')
    .upload(path, blob, {
      contentType: receipt.attachmentMimeType || blob.type || 'application/octet-stream',
      upsert: true,
    });
  if (error) throw error;
  const { data } = supabase.storage.from('receipts').getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

async function syncReceipts(receipts: Receipt[], userId: string): Promise<void> {
  if (!supabase) return;
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, can_edit_transactions')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new Error('Authenticated Supabase user has no profile.');
  const canEditAll = profile.role === 'admin' || profile.can_edit_transactions;
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id');
  if (profilesError) throw profilesError;
  const knownProfileIds = new Set(profiles.map((item) => item.id));
  const owned = receipts.filter(
    (receipt) =>
      knownProfileIds.has(receipt.employeeId) &&
      (canEditAll || receipt.employeeId === profile.id)
  );
  for (const receipt of owned) {
    const { path, publicUrl } = await uploadReceiptAttachment(receipt);
    const payload = withoutLargeAttachmentData(receipt, publicUrl);
    const { error } = await supabase.from('receipts').upsert({
      id: receipt.id,
      employee_id: receipt.employeeId,
      project_id: receipt.projectId ?? null,
      attachment_path: path,
      payload: toJson(payload),
      updated_at: receipt.updatedAt,
    }, { onConflict: 'id' });
    if (error) throw error;
  }
}

async function syncAllocations(
  allocations: PettyCashAllocation[],
  userId: string
): Promise<void> {
  if (!supabase || allocations.length === 0) return;
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, role, can_edit_transactions')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new Error('Authenticated Supabase user has no profile.');
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id');
  if (profilesError) throw profilesError;
  const knownProfileIds = new Set(profiles.map((item) => item.id));
  const allowed = allocations.filter(
    (allocation) =>
      knownProfileIds.has(allocation.employeeId) &&
      (profile.role === 'admin' ||
        profile.can_edit_transactions ||
        allocation.employeeId === profile.id)
  );
  if (allowed.length === 0) return;
  const { error } = await supabase.from('petty_cash_allocations').upsert(
    allowed.map((allocation) => ({
      id: allocation.id,
      employee_id: allocation.employeeId,
      payload: toJson(allocation),
      updated_at: new Date().toISOString(),
    })),
    { onConflict: 'id' }
  );
  if (error) throw error;
}

export async function syncLocalCollection(
  collection: 'receipts',
  values: Receipt[]
): Promise<void>;
export async function syncLocalCollection(
  collection: 'allocations',
  values: PettyCashAllocation[]
): Promise<void>;
export async function syncLocalCollection(
  collection: 'projects',
  values: Project[]
): Promise<void>;
export async function syncLocalCollection(
  collection: 'employees',
  values: Employee[]
): Promise<void>;
export async function syncLocalCollection(
  collection: 'accountRequests',
  values: AccountChangeRequest[]
): Promise<void>;
export async function syncLocalCollection(
  collection: 'receipts' | 'allocations' | 'projects' | 'employees' | 'accountRequests',
  values: Receipt[] | PettyCashAllocation[] | Project[] | Employee[] | AccountChangeRequest[]
): Promise<void> {
  if (!supabase) return;
  if (!navigator.onLine) return;
  const userId = await getActiveUserId();
  if (!userId) return;

  try {
    switch (collection) {
      case 'receipts':
        await syncReceipts(values as Receipt[], userId);
        break;
      case 'allocations':
        await syncAllocations(values as PettyCashAllocation[], userId);
        break;
      case 'projects': {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('auth_user_id', userId)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile?.role !== 'admin') return;
        const { error } = await supabase.from('projects').upsert(
          (values as Project[]).map((project) => ({
            id: project.id,
            payload: toJson(project),
            updated_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (error) throw error;
        break;
      }
      case 'employees': {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('auth_user_id', userId)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile?.role !== 'admin') return;
        const employees = values as Employee[];
        const { error } = await supabase.from('profiles').upsert(
          employees
            .filter((employee) =>
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                employee.id
              )
            )
            .map((employee) => ({
              id: employee.id,
              auth_user_id: employee.userId,
              email: employee.email,
              name: employee.name,
              name_ar: employee.nameAr,
              role: employee.role === 'ADMIN' ? 'admin' as const : 'employee' as const,
              phone: employee.phone,
              hire_date: employee.hireDate || null,
              petty_cash_limit: employee.pettyCashLimit,
              is_active: employee.isActive,
              can_edit_transactions: employee.canEditTransactions === true,
              payload: toJson(employee),
              updated_at: new Date().toISOString(),
            })),
          { onConflict: 'auth_user_id' }
        );
        if (error) throw error;
        break;
      }
      case 'accountRequests': {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, role')
          .eq('auth_user_id', userId)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!profile) throw new Error('Authenticated Supabase user has no profile.');
        const requests = values as AccountChangeRequest[];
        const allowed = requests.filter(
          (request) => profile.role === 'admin' || request.employeeId === profile.id
        );
        if (allowed.length === 0) return;
        const { error } = await supabase.from('account_change_requests').upsert(
          allowed.map((request) => ({
            id: request.id,
            employee_id: request.employeeId,
            change_type: request.changeType,
            status: request.status,
            payload: toJson(request),
            updated_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (error) throw error;
        break;
      }
    }
  } catch (error) {
    reportCloudFailure(`${collection} sync`, error);
  }
}

export function receiptFromCloudPayload(value: unknown): Receipt | null {
  if (!isObject(value) || typeof value.id !== 'string') return null;
  const receipt = value as unknown as Receipt;
  return {
    ...receipt,
    imageUrl: isDataUrl(receipt.imageUrl) ? undefined : receipt.imageUrl,
    imageBase64: undefined,
    attachmentDataUrl: isDataUrl(receipt.attachmentDataUrl)
      ? undefined
      : receipt.attachmentDataUrl ?? receipt.imageUrl,
  };
}

export function payloadFromCloudRow<T>(value: unknown): T | null {
  if (!isObject(value) || !isObject(value.payload)) return null;
  return value.payload as T;
}

export async function restoreCloudData(): Promise<void> {
  if (!supabase || !navigator.onLine) return;
  const userId = await getActiveUserId();
  if (!userId) return;

  const [
    profileResult,
    projectResult,
    allocationResult,
    receiptResult,
    requestResult,
  ] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('projects').select('id, payload'),
    supabase.from('petty_cash_allocations').select('id, payload'),
    supabase.from('receipts').select('id, payload'),
    supabase.from('account_change_requests').select('id, payload'),
  ]);
  if (profileResult.error) throw profileResult.error;
  if (projectResult.error) throw projectResult.error;
  if (allocationResult.error) throw allocationResult.error;
  if (receiptResult.error) throw receiptResult.error;
  if (requestResult.error) throw requestResult.error;

  if (profileResult.data.length > 0) {
    const employeesById = new Map(loadEmployees().map((employee) => [employee.id, employee]));
    profileResult.data.forEach((profile) => {
      const payload = isObject(profile.payload) ? profile.payload : {};
      employeesById.set(profile.id, {
        id: profile.id,
        userId: profile.auth_user_id,
        email: profile.email,
        name: profile.name,
        nameAr: profile.name_ar,
        role: profile.role === 'admin' ? 'ADMIN' as const : 'EMPLOYEE' as const,
        phone: profile.phone,
        hireDate: profile.hire_date ?? stringValue(payload.hireDate),
        pettyCashLimit: profile.petty_cash_limit,
        isActive: profile.is_active,
        canEditTransactions: profile.can_edit_transactions,
      });
    });
    replaceEmployeesFromCloud(Array.from(employeesById.values()));
  }
  if (projectResult.data.length > 0) {
    const localById = new Map(loadProjects().map((project) => [project.id, project]));
    projectResult.data.forEach((row) => {
      const project = payloadFromCloudRow<Project>(row);
      if (project) localById.set(project.id, project);
    });
    replaceProjectsFromCloud(Array.from(localById.values()));
  }
  if (allocationResult.data.length > 0) {
    const localById = new Map(loadAllocations().map((allocation) => [allocation.id, allocation]));
    allocationResult.data.forEach((row) => {
      const allocation = payloadFromCloudRow<PettyCashAllocation>(row);
      if (allocation) localById.set(allocation.id, allocation);
    });
    replaceAllocationsFromCloud(Array.from(localById.values()));
  }
  if (receiptResult.data.length > 0) {
    const localById = new Map(loadReceipts().map((receipt) => [receipt.id, receipt]));
    receiptResult.data.forEach((row) => {
      const receipt = payloadFromCloudRow<Receipt>(row);
      const restored = receipt ? receiptFromCloudPayload(receipt) : null;
      if (restored) localById.set(restored.id, restored);
    });
    replaceReceiptsFromCloud(Array.from(localById.values()));
  }
  if (requestResult.data.length > 0) {
    const localById = new Map(
      loadAccountChangeRequests().map((request) => [request.id, request])
    );
    requestResult.data.forEach((row) => {
      const request = payloadFromCloudRow<AccountChangeRequest>(row);
      if (request) localById.set(request.id, request);
    });
    replaceAccountChangeRequestsFromCloud(Array.from(localById.values()));
  }
}

export async function syncLocalCacheToCloud(): Promise<void> {
  await Promise.all([
    syncLocalCollection('receipts', loadReceipts()),
    syncLocalCollection('allocations', loadAllocations()),
    syncLocalCollection('projects', loadProjects()),
    syncLocalCollection('employees', loadEmployees()),
    syncLocalCollection('accountRequests', loadAccountChangeRequests()),
  ]);
}
