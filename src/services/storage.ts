/**
 * Offline-first localStorage queue.
 * Receipts drafted while offline are saved here with an "offlinePending" flag
 * and a "Pending Sync" badge. When connectivity returns, cloudSync can push
 * them to Supabase / Google Workspace automatically.
 */

import type {
  AccountChangeRequest,
  Employee,
  PasswordCredential,
  PettyCashAllocation,
  Project,
  ProjectFile,
  Receipt,
} from '@/types';
import { syncLocalCollection } from '@/services/supabaseSync';

const STORAGE_KEY = 'rp_receipts_v1';
const ALLOCATIONS_KEY = 'rp_allocations_v1';
const PROJECTS_KEY = 'rp_projects_v1';
const PROJECT_FILES_KEY = 'rp_project_files_v1';
const EMPLOYEES_KEY = 'rp_employees_v1';
const ACCOUNT_REQUESTS_KEY = 'rp_account_requests_v1';
const PASSWORD_CREDENTIALS_KEY = 'rp_password_credentials_v1';

export function loadReceipts(): Receipt[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Receipt[]) : [];
  } catch {
    return [];
  }
}

export function saveReceipts(receipts: Receipt[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
  void syncLocalCollection('receipts', receipts);
}

export function replaceReceiptsFromCloud(receipts: Receipt[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
}

export function addOfflineReceipt(receipt: Receipt): void {
  const receipts = loadReceipts();
  receipts.push(receipt);
  saveReceipts(receipts);
}

export function markSynced(receiptId: string): void {
  const receipts = loadReceipts().map((r) =>
    r.id === receiptId ? { ...r, offlinePending: false } : r
  );
  saveReceipts(receipts);
}

// Allocations
export function loadAllocations(): PettyCashAllocation[] {
  try {
    const raw = localStorage.getItem(ALLOCATIONS_KEY);
    return raw ? (JSON.parse(raw) as PettyCashAllocation[]) : [];
  } catch {
    return [];
  }
}
export function saveAllocations(allocations: PettyCashAllocation[]): void {
  localStorage.setItem(ALLOCATIONS_KEY, JSON.stringify(allocations));
  void syncLocalCollection('allocations', allocations);
}

export function replaceAllocationsFromCloud(allocations: PettyCashAllocation[]): void {
  localStorage.setItem(ALLOCATIONS_KEY, JSON.stringify(allocations));
}

// Projects
export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    return [];
  }
}
export function saveProjects(projects: Project[]): void {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  void syncLocalCollection('projects', projects);
}

export function replaceProjectsFromCloud(projects: Project[]): void {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function loadProjectFiles(): ProjectFile[] {
  try {
    const raw = localStorage.getItem(PROJECT_FILES_KEY);
    return raw ? (JSON.parse(raw) as ProjectFile[]) : [];
  } catch {
    return [];
  }
}

export function saveProjectFiles(files: ProjectFile[]): void {
  localStorage.setItem(PROJECT_FILES_KEY, JSON.stringify(files));
}

// Employees
export function loadEmployees(): Employee[] {
  try {
    const raw = localStorage.getItem(EMPLOYEES_KEY);
    return raw ? (JSON.parse(raw) as Employee[]) : [];
  } catch {
    return [];
  }
}
export function saveEmployees(employees: Employee[]): void {
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
  void syncLocalCollection('employees', employees);
}

export function replaceEmployeesFromCloud(employees: Employee[]): void {
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
}

export function loadAccountChangeRequests(): AccountChangeRequest[] {
  try {
    const raw = localStorage.getItem(ACCOUNT_REQUESTS_KEY);
    return raw ? (JSON.parse(raw) as AccountChangeRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveAccountChangeRequests(requests: AccountChangeRequest[]): void {
  localStorage.setItem(ACCOUNT_REQUESTS_KEY, JSON.stringify(requests));
  void syncLocalCollection('accountRequests', requests);
}

export function replaceAccountChangeRequestsFromCloud(
  requests: AccountChangeRequest[]
): void {
  localStorage.setItem(ACCOUNT_REQUESTS_KEY, JSON.stringify(requests));
}

export function loadPasswordCredential(employeeId: string): PasswordCredential | undefined {
  try {
    const raw = localStorage.getItem(PASSWORD_CREDENTIALS_KEY);
    if (!raw) return undefined;
    const credentials = JSON.parse(raw) as Record<string, PasswordCredential>;
    return credentials[employeeId];
  } catch {
    return undefined;
  }
}

export function savePasswordCredential(
  employeeId: string,
  credential: PasswordCredential
): void {
  let credentials: Record<string, PasswordCredential> = {};
  try {
    const raw = localStorage.getItem(PASSWORD_CREDENTIALS_KEY);
    if (raw) credentials = JSON.parse(raw) as Record<string, PasswordCredential>;
  } catch {
    throw new Error('Stored password credentials are invalid.');
  }
  credentials[employeeId] = credential;
  localStorage.setItem(PASSWORD_CREDENTIALS_KEY, JSON.stringify(credentials));
}

export function removePasswordCredential(employeeId: string): void {
  const raw = localStorage.getItem(PASSWORD_CREDENTIALS_KEY);
  if (!raw) return;
  const credentials = JSON.parse(raw) as Record<string, PasswordCredential>;
  delete credentials[employeeId];
  localStorage.setItem(PASSWORD_CREDENTIALS_KEY, JSON.stringify(credentials));
}
