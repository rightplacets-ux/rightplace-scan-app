/**
 * Shared domain types for Right Place Technical Services PWA.
 * Strongly typed throughout — no `any` in business logic.
 */

export type Role = 'ADMIN' | 'EMPLOYEE';
export type Lang = 'en' | 'ar';
export type Theme = 'light' | 'dark';
export type Dir = 'ltr' | 'rtl';

export type ReceiptStatus = 'pending' | 'approved' | 'rejected';

export type ReceiptCategory =
  | 'fuel'
  | 'building-materials'
  | 'electrical'
  | 'plumbing'
  | 'tools'
  | 'hospitality'
  | 'other';

export type AllocationType = 'allocation' | 'expense' | 'correction';

export interface User {
  id: string;
  email: string;
  name: string;
  nameAr: string;
  role: Role;
  avatar?: string;
  employeeId: string;
}

export interface TenantConfig {
  id: string;
  nameEn: string;
  nameAr: string;
  currency: string;
  currencySymbol: string;
  primaryColor: string;
  logoUrl: string;
  vatRate: number;
}

export interface Project {
  id: string;
  name: string;
  nameAr: string;
  location: string;
  locationAr?: string;
  status: 'active' | 'completed' | 'on-hold';
  budget?: number;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface Employee {
  id: string;
  userId: string;
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  role: Role;
  hireDate: string;
  pettyCashLimit: number;
  isActive: boolean;
  canEditTransactions?: boolean;
}

export interface PasswordCredential {
  salt: string;
  hash: string;
  iterations: number;
}

export type AccountChangeType = 'email' | 'password';
export type AccountChangeStatus = 'pending' | 'approved' | 'rejected';

export interface AccountChangeRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameAr?: string;
  changeType: AccountChangeType;
  currentValue: string;
  newValue: string;
  passwordCredential?: PasswordCredential;
  requestedAt: string;
  status: AccountChangeStatus;
  rejectionReason?: string;
}

export interface PettyCashAllocation {
  id: string;
  employeeId: string;
  amount: number;
  allocationDate: string;
  referenceNote: string;
  allocatedBy: string;
  allocatedByName: string;
}

export interface PettyCashTransaction {
  id: string;
  employeeId: string;
  type: AllocationType;
  amount: number;
  date: string;
  reference: string;
  receiptId?: string;
  status?: ReceiptStatus;
}

export interface Receipt {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameAr: string;
  projectId?: string;
  projectName?: string;
  projectNameAr?: string;
  category: ReceiptCategory;
  receiptDate: string;
  vendorName: string;
  vendorNameAr?: string;
  vendorTrn?: string;
  subtotalAmount: number;
  vatAmount: number;
  totalAmount: number;
  currency: string;
  status: ReceiptStatus;
  adminNotes?: string;
  rejectionReason?: string;
  notes?: string;
  imageUrl?: string;
  imageBase64?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentDataUrl?: string;
  createdAt: string;
  updatedAt: string;
  isDuplicate: boolean;
  offlinePending: boolean;
}

export interface FilterState {
  dateFrom?: string;
  dateTo?: string;
  employeeId?: string;
  projectId?: string;
  category?: ReceiptCategory;
  status?: ReceiptStatus;
  search?: string;
}

export interface KPISummary {
  totalSpend: number;
  totalVAT: number;
  totalReceipts: number;
  pendingAmount: number;
  approvedAmount: number;
  rejectedAmount: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface ReceiptAIExtraction {
  receiptDate: string;
  vendorName: string;
  vendorNameAr?: string;
  vendorTrn?: string;
  subtotalAmount: number;
  vatAmount: number;
  totalAmount: number;
  category: ReceiptCategory;
  projectId?: string;
  notes?: string;
  confidence: number;
}
