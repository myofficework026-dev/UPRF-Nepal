export type Language = 'en' | 'ne';
export type CalendarSystem = 'BS' | 'AD';

export type CaseStage =
  | 'intake'
  | 'investigation'
  | 'mediation'
  | 'legal_action'
  | 'resolved';

export type RiskLevel = 'critical' | 'high' | 'moderate' | 'low';

export type SyncStatus = 'synced' | 'pending_offline' | 'conflict';

export type UserRole =
  | 'super_admin'
  | 'data_entry_officer'
  | 'investigation_officer'
  | 'viewer';

export type DistrictAccessMode =
  | 'all'
  | 'selected_districts'
  | 'selected_cases';

export type PermissionKey =
  | 'canRegisterVictim'
  | 'canViewVictims'
  | 'canEditCases'
  | 'canManageLenders'
  | 'canRecordTransactions'
  | 'canVerifyFinancialDocs'
  | 'canManageCollateral'
  | 'canUploadDocuments'
  | 'canUpdateInvestigation'
  | 'canExportReports'
  | 'canViewAuditLogs'
  | 'canManageUsers';

export interface StaffUser {
  uid: string;
  staffCode: string;
  name: string;
  nameNe: string;
  email: string;
  role: UserRole;
  districtAccessMode: DistrictAccessMode;
  allowedDistricts: string[];
  allowedCaseIds: string[];
  permissions: Record<PermissionKey, boolean>;
  active: boolean;
  cmsVerified?: boolean;
  inviteId?: string;
}

export interface StaffInvite {
  id: string;
  staffCode: string;
  email: string;
  name: string;
  nameNe: string;
  role: UserRole;
  districtAccessMode: DistrictAccessMode;
  allowedDistricts: string[];
  allowedCaseIds: string[];
  permissions: Record<PermissionKey, boolean>;
  active: boolean;
  linkedUid: string;
  visibleToUids: string[];
  createdBy: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface AdminNotification {
  id: string;
  type: 'staff_access_code' | 'code_requested';
  inviteId: string;
  staffEmail: string;
  staffName: string;
  verificationCode: string;
  requestedByUid: string;
  read: boolean;
  createdAtIso: string;
}

export interface VictimCase {
  id: string;
  caseNumber: string;
  pseudonymCode: string;
  fullName: string;
  fullNameNe: string;
  citizenshipRefMasked: string;
  phoneMasked: string;
  district: string;
  municipality: string;
  wardNo: string;
  age: number;
  gender: 'female' | 'male' | 'other';
  registeredDateAd: string; // YYYY-MM-DD
  stage: CaseStage;
  riskLevel: RiskLevel;
  primaryIssueSummary: string;
  primaryIssueSummaryNe: string;
  assignedOfficerId: string;
  assignedOfficerName: string;
  ownerId?: string;
  authorizedUids?: string[];
  lenderCount?: number;
  totalPrincipalNpr?: number;
  totalClaimedNpr?: number;
  totalRepaidNpr?: number;
  totalCollateralValueNpr?: number;
  seizedCollateralCount?: number;
  deedTransferredCount?: number;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export type LenderType = 'individual' | 'informal_group' | 'shopkeeper' | 'broker';
export type CoercedInstrument =
  | 'tamasuk'
  | 'blank_cheque'
  | 'land_deed'
  | 'verbal'
  | 'other';

export interface LenderRecord {
  id: string;
  caseId: string;
  lenderName: string;
  lenderNameNe: string;
  lenderType: LenderType;
  district: string;
  contactMasked: string;
  coercedInstrument: CoercedInstrument;
  notes: string;
  createdAt: string;
  syncStatus: SyncStatus;
}

export type TransactionType =
  | 'loan_disbursement'
  | 'repayment'
  | 'interest_demand'
  | 'penalty_charge'
  | 'settlement_payment';

export interface LoanTransaction {
  id: string;
  caseId: string;
  lenderId: string;
  transactionType: TransactionType;
  principalNpr: number;
  claimedAmountNpr: number;
  claimedAnnualRatePct: number;
  statutoryAnnualRatePct: number;
  paidAmountNpr: number;
  transactionDateAd: string; // YYYY-MM-DD
  receiptRef: string;
  notes: string;
  createdAt: string;
  syncStatus: SyncStatus;
}

export type CollateralAssetType =
  | 'agricultural_land'
  | 'residential_plot'
  | 'house_building'
  | 'livestock_gold'
  | 'other';

export type EncumbranceStatus =
  | 'seized_by_lender'
  | 'rokkha_hold'
  | 'under_dispute'
  | 'released';

export interface CollateralRecord {
  id: string;
  caseId: string;
  lenderId: string;
  assetType: CollateralAssetType;
  provinceDistrict: string;
  parcelKittaNo: string;
  areaDisplay: string;
  areaUnit: 'bigha_kattha_dhur' | 'ropani_aana_paisa' | 'sq_m';
  estimatedValueNpr: number;
  encumbranceStatus: EncumbranceStatus;
  deedTransferred: boolean;
  notes: string;
  createdAt: string;
  syncStatus: SyncStatus;
}

export type DocumentCategory =
  | 'tamasuk_deed'
  | 'citizenship_copy'
  | 'land_lalpurja'
  | 'bank_receipt'
  | 'police_complaint'
  | 'court_order'
  | 'other';

export interface CaseDocument {
  id: string;
  caseId: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  uploadedDateAd: string;
  uploadedBy: string;
  previewDataUrl?: string;
  verified: boolean;
  syncStatus: SyncStatus;
}

export interface InvestigationNote {
  id: string;
  caseId: string;
  milestoneStage: CaseStage;
  actionTitle: string;
  actionTitleNe: string;
  details: string;
  officerName: string;
  entryDateAd: string;
  nextHearingDateAd?: string;
  syncStatus: SyncStatus;
}

export type AuditEntityType =
  | 'victim_case'
  | 'lender'
  | 'transaction'
  | 'collateral'
  | 'document'
  | 'investigation'
  | 'rbac_policy'
  | 'staff_user'
  | 'sync';

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  summary: string;
  offlineOrigin: boolean;
  visibleToUids?: string[];
}

export interface OfflineSyncItem {
  id: string;
  opType: 'create' | 'update' | 'delete';
  collection:
    | 'cases'
    | 'lenders'
    | 'transactions'
    | 'collaterals'
    | 'documents'
    | 'investigations'
    | 'users';
  entityId: string;
  caseId?: string;
  label: string;
  payload: unknown;
  queuedAtIso: string;
  attempts: number;
  status: 'pending' | 'syncing' | 'error';
  errorMessage?: string;
}

export interface AppStateSnapshot {
  cases: VictimCase[];
  lenders: LenderRecord[];
  transactions: LoanTransaction[];
  collaterals: CollateralRecord[];
  documents: CaseDocument[];
  investigations: InvestigationNote[];
  staffUsers: StaffUser[];
  staffInvites: StaffInvite[];
  auditLogs: AuditLogEntry[];
  syncQueue: OfflineSyncItem[];
}
