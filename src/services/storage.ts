/** Local cache for secondary collections; receipts and petty cash stay live in Supabase. */

import type {
  Employee,
  PettyCashAllocation,
  Project,
  ProjectFile,
} from '@/types';
import { syncLocalCollection } from '@/services/supabaseSync';

const ALLOCATIONS_KEY = 'rp_allocations_v1';
const PROJECTS_KEY = 'rp_projects_v1';
const PROJECT_FILES_KEY = 'rp_project_files_v1';
const EMPLOYEES_KEY = 'rp_employees_v1';

if (typeof localStorage !== 'undefined') {
  try {
    localStorage.removeItem('rp_account_requests_v1');
    localStorage.removeItem('rp_password_credentials_v1');
  } catch (error) {
    console.error('Unable to clear legacy account-change data from local storage.', error);
  }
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
