/**
 * Authentication & RBAC service.
 * Authentication is handled exclusively by Supabase Auth.
 */

import type { Employee, PasswordCredential, User, Role } from '@/types';
import { loadEmployees, replaceEmployeesFromCloud } from '@/services/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { restoreCloudData, syncLocalCacheToCloud } from '@/services/supabaseSync';

const PASSWORD_ITERATIONS = 120_000;

export function findUserById(id: string): User | undefined {
  const employee = loadEmployees().find((candidate) => candidate.id === id && candidate.isActive);
  return employee ? userFromEmployee(employee) : undefined;
}

function userFromEmployee(employee: Employee): User {
  return {
    id: employee.id,
    employeeId: employee.userId,
    email: employee.email,
    name: employee.name,
    nameAr: employee.nameAr,
    role: employee.role,
  };
}

export async function createPasswordCredential(password: string): Promise<PasswordCredential> {
  if (password.length < 8) {
    throw new Error('Password must contain at least 8 characters.');
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable in this browser.');
  }
  const salt = new Uint8Array(16);
  globalThis.crypto.getRandomValues(salt);
  const saltHex = bytesToHex(salt);
  const hash = await derivePasswordHash(password, hexToArrayBuffer(saltHex), PASSWORD_ITERATIONS);
  return { salt: saltHex, hash, iterations: PASSWORD_ITERATIONS };
}

async function derivePasswordHash(
  password: string,
  salt: ArrayBuffer,
  iterations: number
): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const buffer = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < hex.length; index += 2) {
    bytes[index / 2] = Number.parseInt(hex.slice(index, index + 2), 16);
  }
  return buffer;
}

export async function authenticate(email: string, password: string): Promise<User | null> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase authentication is not configured.');
  }
  if (!navigator.onLine) {
    throw new Error('An internet connection is required to sign in.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    if (error.name === 'AuthApiError' || error.name === 'AuthInvalidCredentialsError') {
      return null;
    }
    throw error;
  }

  let profile;
  try {
    profile = await loadCurrentSupabaseProfile(data.user.id, data.user.email ?? email);
  } catch (profileError) {
    await supabase.auth.signOut();
    throw profileError;
  }
  if (!profile.is_active) {
    await supabase.auth.signOut();
    return null;
  }

  const employee: Employee = {
    id: profile.id,
    userId: profile.auth_user_id,
    name: profile.name,
    nameAr: profile.name_ar,
    email: profile.email,
    phone: profile.phone,
    role: profile.role === 'admin' ? 'ADMIN' : 'EMPLOYEE',
    hireDate: profile.hire_date ?? new Date().toISOString().slice(0, 10),
    pettyCashLimit: profile.petty_cash_limit,
    isActive: profile.is_active,
    canEditTransactions: profile.can_edit_transactions,
  };
  const employeesById = new Map(loadEmployees().map((item) => [item.id, item]));
  employeesById.set(employee.id, employee);
  replaceEmployeesFromCloud([...employeesById.values()]);
  await restoreCloudData();
  await syncLocalCacheToCloud();
  return userFromEmployee(employee);
}

export async function restoreSupabaseSession(): Promise<User | null> {
  if (!supabase || !navigator.onLine) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const sessionUser = data.session?.user;
  if (!sessionUser) return null;

  const profile = await loadCurrentSupabaseProfile(
    sessionUser.id,
    sessionUser.email ?? ''
  );
  if (!profile.is_active) return null;

  const employee: Employee = {
    id: profile.id,
    userId: profile.auth_user_id,
    name: profile.name,
    nameAr: profile.name_ar,
    email: profile.email,
    phone: profile.phone,
    role: profile.role === 'admin' ? 'ADMIN' : 'EMPLOYEE',
    hireDate: profile.hire_date ?? new Date().toISOString().slice(0, 10),
    pettyCashLimit: profile.petty_cash_limit,
    isActive: profile.is_active,
    canEditTransactions: profile.can_edit_transactions,
  };
  const employeesById = new Map(loadEmployees().map((item) => [item.id, item]));
  employeesById.set(employee.id, employee);
  replaceEmployeesFromCloud([...employeesById.values()]);
  await restoreCloudData();
  await syncLocalCacheToCloud();
  return userFromEmployee(employee);
}

async function loadCurrentSupabaseProfile(userId: string, email: string) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error: syncError } = await supabase.rpc('sync_current_profile_auth_id');
  if (syncError) {
    console.warn('Supabase profile ID synchronization failed; checking existing profile links.', syncError);
  }

  const { data: authProfile, error: authProfileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (authProfileError) throw authProfileError;
  if (authProfile) return authProfile;

  const { data: idProfile, error: idProfileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (idProfileError) throw idProfileError;
  if (idProfile) return idProfile;

  const { data: emailProfile, error: emailProfileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle();
  if (emailProfileError) throw emailProfileError;
  if (emailProfile) return emailProfile;
  if (syncError) throw syncError;
  throw new Error('No profile matches the authenticated Supabase user ID or email.');
}

/**
 * Global RBAC matrix. Transaction-history editing has a separate employee grant.
 */
export const permissions = {
  canViewAll: (role: Role) => role === 'ADMIN',
  canEditAny: (role: Role) => role === 'ADMIN',
  canApproveReject: (role: Role) => role === 'ADMIN',
  canCorrect: (role: Role) => role === 'ADMIN',
  canDeleteAny: (role: Role) => role === 'ADMIN',
  canManageEmployees: (role: Role) => role === 'ADMIN',
  canManageProjects: (role: Role) => role === 'ADMIN',
  canViewOwn: () => true,
  canSubmitOwn: () => true,
  canViewOwnPettyCash: () => true,
} as const;

export type Permission = keyof typeof permissions;

export function can(role: Role | null, permission: Permission): boolean {
  if (!role) return false;
  const fn = permissions[permission];
  if (!fn) return false;
  return fn(role);
}

export function isAdmin(role: Role | null): boolean {
  return role === 'ADMIN';
}

export function isEmployee(role: Role | null): boolean {
  return role === 'EMPLOYEE';
}

export function canEditTransactionHistory(
  role: Role | null,
  employee: Employee | undefined
): boolean {
  return isAdmin(role) || (role === 'EMPLOYEE' && employee?.canEditTransactions === true);
}
