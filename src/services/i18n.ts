export type Lang = 'en' | 'ar';

import type { ReceiptCategory } from '@/types';

export type TranslationKeys = {
  appName: string;
  tagline: string;
  signIn: string;
  welcomeBack: string;
  email: string;
  password: string;
  login: string;
  roleAdmin: string;
  roleEmployee: string;
  home: string;
  dashboard: string;
  scanner: string;
  pettyCash: string;
  paidFromPettyCash: string;
  paymentSource: string;
  companyDirect: string;
  projects: string;
  reports: string;
  admin: string;
  profile: string;
  logout: string;
  language: string;
  theme: string;
  save: string;
  cancel: string;
  edit: string;
  delete: string;
  approve: string;
  reject: string;
  correct: string;
  submit: string;
  pending: string;
  approved: string;
  rejected: string;
  actions: string;
  date: string;
  amount: string;
  status: string;
  employee: string;
  project: string;
  category: string;
  vendor: string;
  notes: string;
  receipts: string;
  noData: string;
  loading: string;
  error: string;
  success: string;
  search: string;
  filter: string;
  export: string;
  captureReceipt: string;
  uploadImage: string;
  aiExtraction: string;
  extracting: string;
  uploading: string;
  duplicateDetected: string;
  duplicateWarning: string;
  submitAnyway: string;
  pendingSync: string;
  syncing: string;
  offline: string;
  online: string;
  catFuel: string;
  catBuildingMaterials: string;
  catElectrical: string;
  catPlumbing: string;
  catOffice: string;
  catTools: string;
  catHospitality: string;
  catOther: string;
  received: string;
  approvedSpend: string;
  pendingReview: string;
  netRemaining: string;
  allocation: string;
  allocateCash: string;
  remainingBalance: string;
  transactionHistory: string;
  kpiTitle: string;
  totalMonthlySpend: string;
  recoverableVAT: string;
  spendPerProject: string;
  teamPettyCash: string;
  manageEmployees: string;
  manageProjects: string;
  approvalWorkflow: string;
  auditTrail: string;
  addEmployee: string;
  addProject: string;
  active: string;
  inactive: string;
  settings: string;
  darkMode: string;
  lightMode: string;
  account: string;
  accountCredentialsSecurity: string;
  confirmPassword: string;
  updateEmail: string;
  updatePassword: string;
  requestAccountChange: string;
  changeType: string;
  changeEmail: string;
  changePassword: string;
  newEmail: string;
  newPassword: string;
  initialPassword: string;
  resetPassword: string;
  resetPasswordOptional: string;
  editEmployee: string;
  deleteEmployee: string;
  activateAccount: string;
  deactivateAccount: string;
  employeeNameEn: string;
  employeeNameAr: string;
  jobRole: string;
  currentValue: string;
  requestedValue: string;
  requestedAt: string;
  requestSubmitted: string;
  requestSubmitFailed: string;
  requestAlreadyPending: string;
  submitRequest: string;
  myAccountRequests: string;
  noAccountRequests: string;
  employeeRequestsOnly: string;
  noPendingAccountRequests: string;
  rejectAccountRequest: string;
  rejectionReason: string;
  employeeDeletedRequestReason: string;
  cannotDeletePrimaryAdmin: string;
  confirmDeleteEmployee: string;
  emailAlreadyUsed: string;
  passwordTooShort: string;
  employeeNotFound: string;
  invalidPasswordRequest: string;
  saveFailed: string;
  loginFailed: string;
  emailUnchanged: string;
  accountChangeApproval: string;
  loginDescription: string;
  invalidCredentials: string;
  invalidImageFile: string;
  extractionFailed: string;
  receiptImageRequired: string;
  signInToSubmitReceipt: string;
  vendorDateTotalRequired: string;
  receiptSavedLocallySyncFailed: string;
  receiptQueuedForSync: string;
  receiptSubmittedSuccessfully: string;
  receiptSavedCloudUnconfigured: string;
  receiptSaveFailed: string;
  extractionConfidence: string;
  optional: string;
  selectProject: string;
  selectEmployee: string;
  subtotal: string;
  total: string;
  vat: string;
  budget: string;
  budgetUsage: string;
  projectCompleted: string;
  projectOnHold: string;
  allocateCashDescription: string;
  viewOwnCashDescription: string;
  chooseEmployeeAndAmount: string;
  allocationSaveFailed: string;
  menu: string;
  mobileNavigation: string;
  installApp: string;
  installIosInstructions: string;
  dismissInstallPrompt: string;
  rejectedByAdministrator: string;
  showPassword: string;
  hidePassword: string;
  englishLanguage: string;
  arabicLanguage: string;
  receiptDetailsExtracted: string;
  documentTitle: string;
  documentDescription: string;
  refresh: string;
  back: string;
  preview: string;
  downloadFile: string;
  zoomIn: string;
  zoomOut: string;
  rotate: string;
  cameraScan: string;
  uploadReceiptFile: string;
  takePhoto: string;
  startCamera: string;
  stopCamera: string;
  capturePhoto: string;
  cameraPermissionDenied: string;
  supportedFileTypes: string;
  invalidReceiptFile: string;
  projectDetailsFiles: string;
  uploadProjectFile: string;
  noProjectFiles: string;
  noProjectReceipts: string;
  editReceipt: string;
  replaceAttachment: string;
  fileName: string;
  canEditTransactions: string;
  canEditTransactionsDescription: string;
  editAllocation: string;
  deleteAllocation: string;
  confirmDeleteTransaction: string;
  receiptSavedLocally: string;
  januaryCashAdvance: string;
  februaryCashTopUp: string;
};

export const enTranslations: TranslationKeys = {
  appName: 'Right Place Technical Services LLC',
  tagline: 'Receipt Scanner • Expense Tracker • Petty Cash',
  signIn: 'Sign In',
  welcomeBack: 'Welcome back',
  email: 'Email',
  password: 'Password',
  login: 'Login',
  roleAdmin: 'Admin',
  roleEmployee: 'Employee',
  home: 'Home',
  dashboard: 'Dashboard',
  scanner: 'Receipt Scanner',
  pettyCash: 'Petty Cash',
  paidFromPettyCash: 'Paid from petty cash',
  paymentSource: 'Payment source',
  companyDirect: 'Company direct',
  projects: 'Projects',
  reports: 'Reports',
  admin: 'Admin',
  profile: 'Profile',
  logout: 'Logout',
  language: 'Language',
  theme: 'Theme',
  save: 'Save',
  cancel: 'Cancel',
  edit: 'Edit',
  delete: 'Delete',
  approve: 'Approve',
  reject: 'Reject',
  correct: 'Correct',
  submit: 'Submit',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  actions: 'Actions',
  date: 'Date',
  amount: 'Amount',
  status: 'Status',
  employee: 'Employee',
  project: 'Project',
  category: 'Category',
  vendor: 'Vendor',
  notes: 'Notes',
  receipts: 'Receipts',
  noData: 'No data available',
  loading: 'Loading...',
  error: 'Error',
  success: 'Success',
  search: 'Search',
  filter: 'Filter',
  export: 'Export',
  captureReceipt: 'Capture Receipt',
  uploadImage: 'Upload Image',
  aiExtraction: 'AI Extraction',
  extracting: 'Extracting receipt details...',
  uploading: 'Uploading receipt...',
  duplicateDetected: 'Duplicate Receipt Detected',
  duplicateWarning: 'Duplicate receipt with same date, vendor, and total exists.',
  submitAnyway: 'Submit Anyway',
  pendingSync: 'Pending Sync',
  syncing: 'Syncing...',
  offline: 'You are offline',
  online: 'Back online',
  catFuel: 'Fuel',
  catBuildingMaterials: 'Building Materials',
  catElectrical: 'Electrical',
  catPlumbing: 'Plumbing',
  catOffice: 'Office',
  catTools: 'Tools',
  catHospitality: 'Hospitality',
  catOther: 'Other',
  received: 'Received',
  approvedSpend: 'Approved Spend',
  pendingReview: 'Pending Review',
  netRemaining: 'Net Remaining',
  allocation: 'Allocation',
  allocateCash: 'Allocate Cash',
  remainingBalance: 'Remaining Balance',
  transactionHistory: 'Transaction History',
  kpiTitle: 'Key Performance Indicators',
  totalMonthlySpend: 'Total Monthly Spend',
  recoverableVAT: 'Recoverable VAT (5%)',
  spendPerProject: 'Spend per Project',
  teamPettyCash: 'Team Petty Cash',
  manageEmployees: 'Manage Employees',
  manageProjects: 'Manage Projects',
  approvalWorkflow: 'Approval Workflow',
  auditTrail: 'Audit Trail',
  addEmployee: 'Add Employee',
  addProject: 'Add Project',
  active: 'Active',
  inactive: 'Inactive',
  settings: 'Settings',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
  account: 'Account',
  accountCredentialsSecurity: 'Account Credentials & Security',
  confirmPassword: 'Confirm password',
  updateEmail: 'Update email',
  updatePassword: 'Update password',
  requestAccountChange: 'Request an account change',
  changeType: 'Change type',
  changeEmail: 'Email address',
  changePassword: 'Password',
  newEmail: 'New email address',
  newPassword: 'New password',
  initialPassword: 'Initial password',
  resetPassword: 'Reset password',
  resetPasswordOptional: 'Reset password (optional)',
  editEmployee: 'Edit employee',
  deleteEmployee: 'Delete employee',
  activateAccount: 'Activate account',
  deactivateAccount: 'Deactivate account',
  employeeNameEn: 'Name (English)',
  employeeNameAr: 'Name (Arabic)',
  jobRole: 'Job role',
  currentValue: 'Current value',
  requestedValue: 'Requested value',
  requestedAt: 'Requested at',
  requestSubmitted: 'Your request was sent to an administrator.',
  requestSubmitFailed: 'Unable to send the request. Please try again.',
  requestAlreadyPending: 'A request of this type is already awaiting approval.',
  submitRequest: 'Submit request',
  myAccountRequests: 'My account requests',
  noAccountRequests: 'You have no account change requests.',
  employeeRequestsOnly: 'Account change requests are available to employee accounts.',
  noPendingAccountRequests: 'No pending account change requests.',
  rejectAccountRequest: 'Reject account change request',
  rejectionReason: 'Reason for rejection',
  employeeDeletedRequestReason: 'Closed because the employee account was deleted.',
  cannotDeletePrimaryAdmin: 'The primary administrator account cannot be deleted.',
  confirmDeleteEmployee: 'Delete this employee account? This action cannot be undone.',
  emailAlreadyUsed: 'That email address is already assigned to an account.',
  passwordTooShort: 'Password must be at least 8 characters long.',
  employeeNotFound: 'The employee account could not be found.',
  invalidPasswordRequest: 'This password change request is invalid.',
  saveFailed: 'Unable to save changes. Please try again.',
  loginFailed: 'Unable to sign in. Please check your details and try again.',
  emailUnchanged: 'The new email address must be different from the current one.',
  accountChangeApproval: 'Account change requests',
  loginDescription: 'Petty cash, expenses & receipt management',
  invalidCredentials: 'Invalid email or password.',
  invalidImageFile: 'Please select an image file.',
  extractionFailed: 'Extraction failed. Enter details manually.',
  receiptImageRequired: 'Please capture or upload a receipt image.',
  signInToSubmitReceipt: 'Sign in before submitting a receipt.',
  vendorDateTotalRequired: 'Enter a vendor, date, and total amount greater than zero.',
  receiptSavedLocallySyncFailed: 'Receipt saved locally. Cloud sync failed and is pending.',
  receiptQueuedForSync: 'Receipt saved locally and queued for sync.',
  receiptSubmittedSuccessfully: 'Receipt submitted successfully.',
  receiptSavedCloudUnconfigured: 'Receipt saved locally. Cloud sync is not configured.',
  receiptSaveFailed: 'Unable to save the receipt. Please try again.',
  extractionConfidence: 'Extraction confidence',
  optional: 'Optional',
  selectProject: 'Select project',
  selectEmployee: 'Select employee',
  subtotal: 'Subtotal',
  total: 'Total',
  vat: 'VAT',
  budget: 'Budget',
  budgetUsage: 'Budget usage',
  projectCompleted: 'Completed',
  projectOnHold: 'On hold',
  allocateCashDescription: 'Allocate cash advances and track every employee balance.',
  viewOwnCashDescription: 'View your petty cash balance and transaction history.',
  chooseEmployeeAndAmount: 'Choose an employee and enter an amount greater than zero.',
  allocationSaveFailed: 'Unable to save the allocation. Please try again.',
  menu: 'Menu',
  mobileNavigation: 'Mobile navigation',
  installApp: 'Install App',
  installIosInstructions: 'In Safari, tap Share, then Add to Home Screen.',
  dismissInstallPrompt: 'Dismiss install prompt',
  rejectedByAdministrator: 'Rejected by administrator.',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  englishLanguage: 'English',
  arabicLanguage: 'Arabic',
  receiptDetailsExtracted: 'Receipt details extracted.',
  documentTitle: 'Right Place Technical Services LLC | Receipt Scanner & Petty Cash',
  documentDescription: 'Right Place Technical Services LLC - AI-Powered Receipt Scanner, Expense Tracker & Petty Cash Management',
  refresh: 'Refresh',
  back: 'Back',
  preview: 'Preview',
  downloadFile: 'Download file',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotate: 'Rotate',
  cameraScan: 'Instant mobile camera scan',
  uploadReceiptFile: 'Upload receipt file',
  takePhoto: 'Use phone camera',
  startCamera: 'Start camera',
  stopCamera: 'Stop camera',
  capturePhoto: 'Capture photo',
  cameraPermissionDenied: 'Camera access is unavailable. Check your browser permissions or use file upload.',
  supportedFileTypes: 'Supported files: JPG, PNG, WEBP, PDF',
  invalidReceiptFile: 'Choose a JPG, PNG, WEBP, or PDF file.',
  projectDetailsFiles: 'Project details & files',
  uploadProjectFile: 'Upload project file',
  noProjectFiles: 'No project files have been uploaded.',
  noProjectReceipts: 'No receipts are linked to this project.',
  editReceipt: 'Edit receipt',
  replaceAttachment: 'Replace attachment',
  fileName: 'File name',
  canEditTransactions: 'Can edit transactions',
  canEditTransactionsDescription: 'Allow this employee to edit and delete transaction history.',
  editAllocation: 'Edit allocation',
  deleteAllocation: 'Delete allocation',
  confirmDeleteTransaction: 'Delete this transaction? This action cannot be undone.',
  receiptSavedLocally: 'Receipt saved locally. Cloud sync is unavailable for this file.',
  januaryCashAdvance: 'January petty cash advance',
  februaryCashTopUp: 'February top-up',
};

export const arTranslations: TranslationKeys = {
  appName: 'رايت بليس للخدمات الفنية',
  tagline: 'ماسح الفواتير • تتبع المصروفات • إدارة الصندوق الصغير',
  signIn: 'تسجيل الدخول',
  welcomeBack: 'مرحباً بعودتك',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  login: 'تسجيل الدخول',
  roleAdmin: 'مدير النظام',
  roleEmployee: 'الموظف',
  home: 'الرئيسية',
  dashboard: 'لوحة القيادة',
  scanner: 'ماسح الفواتير',
  pettyCash: 'الصندوق الصغير',
  paidFromPettyCash: 'تم الدفع من الصندوق الصغير',
  paymentSource: 'مصدر الدفع',
  companyDirect: 'مباشرة من الشركة',
  projects: 'المشاريع',
  reports: 'التقارير',
  admin: 'مدير النظام',
  profile: 'الملف الشخصي',
  logout: 'تسجيل الخروج',
  language: 'اللغة',
  theme: 'السمة',
  save: 'حفظ',
  cancel: 'إلغاء',
  edit: 'تعديل',
  delete: 'حذف',
  approve: 'اعتماد',
  reject: 'رفض',
  correct: 'تصحيح',
  submit: 'إرسال',
  pending: 'قيد المراجعة',
  approved: 'معتمد',
  rejected: 'مرفوض',
  actions: 'الإجراءات',
  date: 'التاريخ',
  amount: 'المبلغ',
  status: 'الحالة',
  employee: 'الموظف',
  project: 'المشروع',
  category: 'الفئة',
  vendor: 'المورد',
  notes: 'ملاحظات',
  receipts: 'الإيصالات',
  noData: 'لا توجد بيانات',
  loading: 'جاري التحميل...',
  error: 'خطأ',
  success: 'نجح',
  search: 'بحث',
  filter: 'تصفية',
  export: 'تصدير',
  captureReceipt: 'التقاط فاتورة',
  uploadImage: 'تحميل ملف فاتورة',
  aiExtraction: 'الاستخراج بالذكاء الاصطناعي',
  extracting: 'جاري استخراج تفاصيل الإيصال...',
  uploading: 'جاري تحميل الإيصال...',
  duplicateDetected: 'تم اكتشاف إيصال مكرر',
  duplicateWarning: 'يوجد إيصال بنفس التاريخ والمورد والمبلغ مسبقاً.',
  submitAnyway: 'الإرسال على أية حال',
  pendingSync: 'في انتظار المزامنة',
  syncing: 'جاري المزامنة...',
  offline: 'أنت غير متصل بالإنترنت',
  online: 'تم استعادة الاتصال',
  catFuel: 'بترول',
  catBuildingMaterials: 'مواد بناء',
  catElectrical: 'كهرباء',
  catPlumbing: 'سباكة',
  catOffice: 'مكتبي',
  catTools: 'معدات',
  catHospitality: 'ضيافة',
  catOther: 'أخرى',
  received: 'المستلم',
  approvedSpend: 'المصروف المعتمد',
  pendingReview: 'قيد المراجعة',
  netRemaining: 'المتبقي الفعلي',
  allocation: 'تخصيص',
  allocateCash: 'تخصيص مبلغ',
  remainingBalance: 'الرصيد المتبقي',
  transactionHistory: 'سجل المعاملات',
  kpiTitle: 'مؤشرات الأداء الرئيسية',
  totalMonthlySpend: 'إجمالي الإنفاق الشهري',
  recoverableVAT: 'ضريبة القيمة المضافة القابلة للاسترداد (5%)',
  spendPerProject: 'الإنفاق لكل مشروع',
  teamPettyCash: 'العهد النقدية للفريق',
  manageEmployees: 'إدارة الموظفين',
  manageProjects: 'إدارة المشاريع',
  approvalWorkflow: 'سير عمل الموافقات',
  auditTrail: 'سجل التدقيق',
  addEmployee: 'إضافة موظف',
  addProject: 'إضافة مشروع',
  active: 'نشط',
  inactive: 'غير نشط',
  settings: 'الإعدادات',
  darkMode: 'الوضع الليلي',
  lightMode: 'الوضع النهاري',
  account: 'الحساب',
  accountCredentialsSecurity: 'بيانات الحساب والأمان',
  confirmPassword: 'تأكيد كلمة المرور',
  updateEmail: 'تحديث البريد',
  updatePassword: 'تحديث كلمة المرور',
  requestAccountChange: 'طلب تغيير بيانات الحساب',
  changeType: 'نوع التغيير',
  changeEmail: 'عنوان البريد الإلكتروني',
  changePassword: 'كلمة المرور',
  newEmail: 'البريد الإلكتروني الجديد',
  newPassword: 'كلمة المرور الجديدة',
  initialPassword: 'كلمة المرور الأولية',
  resetPassword: 'إعادة تعيين كلمة المرور',
  resetPasswordOptional: 'إعادة تعيين كلمة المرور (اختياري)',
  editEmployee: 'تعديل بيانات الموظف',
  deleteEmployee: 'حذف الموظف',
  activateAccount: 'تفعيل الحساب',
  deactivateAccount: 'إيقاف الحساب',
  employeeNameEn: 'الاسم بالإنجليزية',
  employeeNameAr: 'الاسم بالعربية',
  jobRole: 'الدور الوظيفي',
  currentValue: 'القيمة الحالية',
  requestedValue: 'القيمة المطلوبة',
  requestedAt: 'تاريخ الطلب',
  requestSubmitted: 'تم إرسال طلبك إلى المدير.',
  requestSubmitFailed: 'تعذر إرسال الطلب. حاول مرة أخرى.',
  requestAlreadyPending: 'يوجد طلب من هذا النوع بانتظار الموافقة.',
  submitRequest: 'إرسال الطلب',
  myAccountRequests: 'طلباتي لتغيير الحساب',
  noAccountRequests: 'لا توجد طلبات تغيير للحساب.',
  employeeRequestsOnly: 'طلبات تغيير الحساب متاحة لحسابات الموظفين.',
  noPendingAccountRequests: 'لا توجد طلبات تغيير حساب بانتظار الموافقة.',
  rejectAccountRequest: 'رفض طلب تغيير الحساب',
  rejectionReason: 'سبب الرفض',
  employeeDeletedRequestReason: 'أُغلق الطلب بسبب حذف حساب الموظف.',
  cannotDeletePrimaryAdmin: 'لا يمكن حذف حساب المدير الرئيسي.',
  confirmDeleteEmployee: 'هل تريد حذف حساب هذا الموظف؟ لا يمكن التراجع عن هذا الإجراء.',
  emailAlreadyUsed: 'هذا البريد الإلكتروني مستخدم في حساب آخر.',
  passwordTooShort: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
  employeeNotFound: 'تعذر العثور على حساب الموظف.',
  invalidPasswordRequest: 'طلب تغيير كلمة المرور غير صالح.',
  saveFailed: 'تعذر حفظ التغييرات. حاول مرة أخرى.',
  loginFailed: 'تعذر تسجيل الدخول. تحقق من بياناتك وحاول مرة أخرى.',
  emailUnchanged: 'يجب أن يختلف البريد الإلكتروني الجديد عن الحالي.',
  accountChangeApproval: 'طلبات تغيير الحساب',
  loginDescription: 'نظام إدارة المصروفات والعهدة والفواتير',
  invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  invalidImageFile: 'يرجى اختيار ملف صورة.',
  extractionFailed: 'تعذر استخراج البيانات. أدخل التفاصيل يدوياً.',
  receiptImageRequired: 'يرجى التقاط صورة الفاتورة أو تحميل ملفها.',
  signInToSubmitReceipt: 'يرجى تسجيل الدخول قبل إرسال الإيصال.',
  vendorDateTotalRequired: 'أدخل اسم المورد والتاريخ ومبلغاً إجمالياً أكبر من صفر.',
  receiptSavedLocallySyncFailed: 'حُفظ الإيصال محلياً، وتعذرت المزامنة السحابية وهي قيد الانتظار.',
  receiptQueuedForSync: 'حُفظ الإيصال محلياً وأُضيف إلى قائمة انتظار المزامنة.',
  receiptSubmittedSuccessfully: 'تم إرسال الإيصال بنجاح.',
  receiptSavedCloudUnconfigured: 'حُفظ الإيصال محلياً. لم تُعَدّ المزامنة السحابية.',
  receiptSaveFailed: 'تعذر حفظ الإيصال. حاول مرة أخرى.',
  extractionConfidence: 'موثوقية الاستخراج',
  optional: 'اختياري',
  selectProject: 'اختر المشروع',
  selectEmployee: 'اختر الموظف',
  subtotal: 'المجموع الفرعي',
  total: 'الإجمالي',
  vat: 'ضريبة القيمة المضافة',
  budget: 'الميزانية',
  budgetUsage: 'استخدام الميزانية',
  projectCompleted: 'مكتمل',
  projectOnHold: 'متوقف مؤقتاً',
  allocateCashDescription: 'خصص السلف النقدية وتابع أرصدة الموظفين.',
  viewOwnCashDescription: 'اعرض رصيد عهدتك النقدية وسجل معاملاتها.',
  chooseEmployeeAndAmount: 'اختر موظفاً وأدخل مبلغاً أكبر من صفر.',
  allocationSaveFailed: 'تعذر حفظ التخصيص. حاول مرة أخرى.',
  menu: 'القائمة',
  mobileNavigation: 'قائمة التنقل',
  installApp: 'تثبيت التطبيق',
  installIosInstructions: 'في Safari، اضغط على «مشاركة»، ثم اختر «إضافة إلى الشاشة الرئيسية».',
  dismissInstallPrompt: 'إخفاء خيار تثبيت التطبيق',
  rejectedByAdministrator: 'مرفوض من المدير.',
  showPassword: 'إظهار كلمة المرور',
  hidePassword: 'إخفاء كلمة المرور',
  englishLanguage: 'الإنجليزية',
  arabicLanguage: 'العربية',
  receiptDetailsExtracted: 'تم استخراج تفاصيل الإيصال.',
  documentTitle: 'رايت بليس للخدمات الفنية | ماسح الفواتير وإدارة العهد',
  documentDescription: 'نظام رايت بليس لإدارة الفواتير والمصروفات والعهد النقدية.',
  refresh: 'تحديث',
  back: 'رجوع',
  preview: 'معاينة الملف',
  downloadFile: 'تنزيل الملف',
  zoomIn: 'تكبير',
  zoomOut: 'تصغير',
  rotate: 'تدوير',
  cameraScan: 'التصوير الفوري بكاميرا الموبايل',
  uploadReceiptFile: 'تحميل ملف فاتورة',
  takePhoto: 'استخدام كاميرا الهاتف',
  startCamera: 'تشغيل الكاميرا',
  stopCamera: 'إيقاف الكاميرا',
  capturePhoto: 'التقاط صورة',
  cameraPermissionDenied: 'الكاميرا غير متاحة. تحقق من أذونات المتصفح أو حمّل ملفاً.',
  supportedFileTypes: 'الملفات المدعومة: JPG وPNG وWEBP وPDF',
  invalidReceiptFile: 'اختر ملفاً بصيغة JPG أو PNG أو WEBP أو PDF.',
  projectDetailsFiles: 'ملف المشروع ومرفقاته',
  uploadProjectFile: 'رفع ملف جديد للمشروع',
  noProjectFiles: 'لم تُرفع ملفات لهذا المشروع.',
  noProjectReceipts: 'لا توجد فواتير مرتبطة بهذا المشروع.',
  editReceipt: 'تعديل الفاتورة',
  replaceAttachment: 'استبدال المرفق',
  fileName: 'اسم الملف',
  canEditTransactions: 'صلاحية تعديل سجل المعاملات',
  canEditTransactionsDescription: 'السماح لهذا الموظف بتعديل سجل المعاملات وحذف قيوده.',
  editAllocation: 'تعديل التخصيص',
  deleteAllocation: 'حذف التخصيص',
  confirmDeleteTransaction: 'هل تريد حذف هذه المعاملة؟ لا يمكن التراجع عن هذا الإجراء.',
  receiptSavedLocally: 'حُفظت الفاتورة محلياً. المزامنة السحابية غير متاحة لهذا الملف.',
  januaryCashAdvance: 'سلفة العهدة النقدية لشهر يناير',
  februaryCashTopUp: 'تعزيز العهدة لشهر فبراير',
};

export const translations: Record<Lang, TranslationKeys> = {
  en: enTranslations,
  ar: arTranslations,
};

export function t(key: keyof TranslationKeys, lang: Lang): string {
  return translations[lang][key] ?? key;
}

const receiptCategoryKeys: Record<ReceiptCategory, keyof TranslationKeys> = {
  fuel: 'catFuel',
  'building-materials': 'catBuildingMaterials',
  electrical: 'catElectrical',
  plumbing: 'catPlumbing',
  office: 'catOffice',
  tools: 'catTools',
  hospitality: 'catHospitality',
  other: 'catOther',
};

export function receiptCategoryLabel(category: ReceiptCategory, lang: Lang): string {
  return t(receiptCategoryKeys[category], lang);
}


