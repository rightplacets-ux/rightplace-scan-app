import { supabase, type Json } from '@/lib/supabase';
import {
  loadAllocations,
  loadEmployees,
  loadProjects,
  replaceAllocationsFromCloud,
  replaceEmployeesFromCloud,
  replaceProjectsFromCloud,
} from '@/services/storage';
import type { Employee, PettyCashAllocation, Project } from '@/types';

type CloudObject = Record<string, unknown>;

function isObject(value: unknown): value is CloudObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function reportCloudFailure(operation: string, error: unknown): void {
  const message = isObject(error) && typeof error.message === 'string'
    ? error.message
    : error instanceof Error
      ? error.message
      : String(error);
  console.error(`Supabase ${operation} failed: ${message}`, error);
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

function toJson(value: object): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

function stringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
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
  collection: 'allocations' | 'projects' | 'employees',
  values: PettyCashAllocation[] | Project[] | Employee[]
): Promise<void> {
  if (!supabase) return;
  if (!navigator.onLine) return;
  const userId = await getActiveUserId();
  if (!userId) return;

  try {
    switch (collection) {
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
    }
  } catch (error) {
    reportCloudFailure(`${collection} sync`, error);
  }
}

export function payloadFromCloudRow<T>(value: unknown): T | null {
  if (!isObject(value) || !isObject(value.payload)) return null;
  return value.payload as T;
}

export async function restoreCloudData(): Promise<void> {
  if (!supabase || !navigator.onLine) return;
  const userId = await getActiveUserId();
  if (!userId) return;

  const [profileResult, projectResult, allocationResult] = await Promise.allSettled([
    supabase.from('profiles').select('*'),
    supabase.from('projects').select('id, payload'),
    supabase.from('petty_cash_allocations').select('id, payload'),
  ]);

  const profiles = profileResult.status === 'fulfilled' && !profileResult.value.error
    ? profileResult.value.data
    : undefined;
  if (profileResult.status === 'rejected') {
    reportCloudFailure('profiles restore', profileResult.reason);
  } else if (profileResult.value.error) {
    reportCloudFailure('profiles restore', profileResult.value.error);
  }

  const projectRows = projectResult.status === 'fulfilled' && !projectResult.value.error
    ? projectResult.value.data
    : undefined;
  if (projectResult.status === 'rejected') {
    reportCloudFailure('projects restore', projectResult.reason);
  } else if (projectResult.value.error) {
    reportCloudFailure('projects restore', projectResult.value.error);
  }

  const allocationRows = allocationResult.status === 'fulfilled' && !allocationResult.value.error
    ? allocationResult.value.data
    : undefined;
  if (allocationResult.status === 'rejected') {
    reportCloudFailure('petty_cash_allocations restore', allocationResult.reason);
  } else if (allocationResult.value.error) {
    reportCloudFailure('petty_cash_allocations restore', allocationResult.value.error);
  }

  if (profiles && profiles.length > 0) {
    const employeesById = new Map<string, Employee>();
    profiles.forEach((profile) => {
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
  } else if (profiles) {
    replaceEmployeesFromCloud([]);
  }
  const projects = projectRows?.flatMap((row) => {
    const project = payloadFromCloudRow<Project>(row);
    return project ? [project] : [];
  });
  if (projects) replaceProjectsFromCloud(projects);
  const allocations = allocationRows?.flatMap((row) => {
    const allocation = payloadFromCloudRow<PettyCashAllocation>(row);
    return allocation ? [allocation] : [];
  });
  if (allocations) replaceAllocationsFromCloud(allocations);
}

export async function syncLocalCacheToCloud(): Promise<void> {
  await Promise.all([
    syncLocalCollection('allocations', loadAllocations()),
    syncLocalCollection('projects', loadProjects()),
    syncLocalCollection('employees', loadEmployees()),
  ]);
}
