import type {
  AuditEntityType,
  AuditLogEntry,
  DistrictAccessMode,
  Language,
  PermissionKey,
  StaffInvite,
  StaffUser,
  UserRole,
  VictimCase,
} from '../types';

export const ALL_PERMISSION_KEYS: PermissionKey[] = [
  'canRegisterVictim',
  'canViewVictims',
  'canEditCases',
  'canManageLenders',
  'canRecordTransactions',
  'canVerifyFinancialDocs',
  'canManageCollateral',
  'canUploadDocuments',
  'canUpdateInvestigation',
  'canExportReports',
  'canViewAuditLogs',
  'canManageUsers',
];

export const ROLE_PRESETS: Record<UserRole, Record<PermissionKey, boolean>> = {
  super_admin: {
    canRegisterVictim: true,
    canViewVictims: true,
    canEditCases: true,
    canManageLenders: true,
    canRecordTransactions: true,
    canVerifyFinancialDocs: true,
    canManageCollateral: true,
    canUploadDocuments: true,
    canUpdateInvestigation: true,
    canExportReports: true,
    canViewAuditLogs: true,
    canManageUsers: true,
  },
  data_entry_officer: {
    canRegisterVictim: true,
    canViewVictims: true,
    canEditCases: true,
    canManageLenders: true,
    canRecordTransactions: true,
    canVerifyFinancialDocs: false,
    canManageCollateral: true,
    canUploadDocuments: true,
    canUpdateInvestigation: false,
    canExportReports: false,
    canViewAuditLogs: false,
    canManageUsers: false,
  },
  investigation_officer: {
    canRegisterVictim: true,
    canViewVictims: true,
    canEditCases: true,
    canManageLenders: true,
    canRecordTransactions: true,
    canVerifyFinancialDocs: true,
    canManageCollateral: true,
    canUploadDocuments: true,
    canUpdateInvestigation: true,
    canExportReports: true,
    canViewAuditLogs: true,
    canManageUsers: false,
  },
  viewer: {
    canRegisterVictim: false,
    canViewVictims: true,
    canEditCases: false,
    canManageLenders: false,
    canRecordTransactions: false,
    canVerifyFinancialDocs: false,
    canManageCollateral: false,
    canUploadDocuments: false,
    canUpdateInvestigation: false,
    canExportReports: true,
    canViewAuditLogs: false,
    canManageUsers: false,
  },
};

export function normalizeLegacyRole(rawRole: unknown): UserRole {
  if (rawRole === 'super_admin' || rawRole === 'admin') return 'super_admin';
  if (
    rawRole === 'investigation_officer' ||
    rawRole === 'case_officer' ||
    rawRole === 'legal_aid'
  ) {
    return 'investigation_officer';
  }
  if (rawRole === 'data_entry_officer' || rawRole === 'field_staff') {
    return 'data_entry_officer';
  }
  if (rawRole === 'viewer' || rawRole === 'auditor') {
    return 'viewer';
  }
  return 'viewer';
}

export function normalizePermissions(
  raw: Record<string, unknown> | undefined | null,
  fallbackRole: UserRole
): Record<PermissionKey, boolean> {
  const preset = ROLE_PRESETS[fallbackRole];
  const normalized = { ...preset };
  if (!raw) return normalized;

  for (const key of ALL_PERMISSION_KEYS) {
    if (typeof raw[key] === 'boolean') {
      normalized[key] = raw[key] as boolean;
    } else if (key === 'canVerifyFinancialDocs' && typeof raw.canUpdateInvestigation === 'boolean') {
      // Legacy fallback: previous investigation officers could verify docs
      normalized[key] = raw.canUpdateInvestigation as boolean;
    } else if (key === 'canViewVictims') {
      normalized[key] = preset.canViewVictims;
    }
  }
  return normalized;
}

export function hasPermission(
  user: StaffUser | null | undefined,
  permission: PermissionKey
): boolean {
  if (!user || !user.active) return false;
  return Boolean(user.permissions?.[permission]);
}

export function canAccessDistrict(
  user: StaffUser | null | undefined,
  district: string
): boolean {
  if (!user || !user.active) return false;
  if (!hasPermission(user, 'canViewVictims')) return false;
  if (user.role === 'super_admin') return true;
  if (user.districtAccessMode === 'all') return true;
  if (user.districtAccessMode === 'selected_districts') {
    return user.allowedDistricts.includes(district);
  }
  return false;
}

export function canAccessCase(
  user: StaffUser | null | undefined,
  vc: Pick<VictimCase, 'id' | 'district'>
): boolean {
  if (!user || !user.active) return false;
  if (!hasPermission(user, 'canViewVictims')) return false;
  if (user.role === 'super_admin') return true;
  if (user.districtAccessMode === 'all') return true;
  if (user.districtAccessMode === 'selected_districts') {
    return user.allowedDistricts.includes(vc.district);
  }
  if (user.districtAccessMode === 'selected_cases') {
    return user.allowedCaseIds.includes(vc.id);
  }
  return false;
}

export function filterCasesForUser<
  T extends Pick<VictimCase, 'id' | 'district'>
>(user: StaffUser | null | undefined, cases: T[]): T[] {
  if (!user || !user.active || !hasPermission(user, 'canViewVictims')) {
    return [];
  }
  return cases.filter((vc) => canAccessCase(user, vc));
}

export function computeAuthorizedUidsForCase(
  vc: Pick<VictimCase, 'id' | 'district'>,
  staffMembers: StaffUser[],
  fallbackUid: string
): string[] {
  const uids = new Set<string>();
  for (const member of staffMembers) {
    if (!member.uid || member.uid.startsWith('pending-')) continue;
    if (canAccessCase(member, vc)) {
      uids.add(member.uid);
    }
  }
  if (uids.size === 0 && fallbackUid) {
    uids.add(fallbackUid);
  }
  return Array.from(uids).slice(0, 20);
}

export function computeAuditVisibleUids(
  actorUid: string,
  staffMembers: StaffUser[],
  includeActor: boolean = false
): string[] {
  const uids = new Set<string>();
  for (const member of staffMembers) {
    if (!member.uid || member.uid.startsWith('pending-') || !member.active) continue;
    if (member.role === 'super_admin' || member.permissions.canViewAuditLogs) {
      uids.add(member.uid);
    }
  }
  if (includeActor && actorUid) {
    uids.add(actorUid);
  }
  if (uids.size === 0 && actorUid) {
    uids.add(actorUid);
  }
  return Array.from(uids).slice(0, 20);
}

export function formatDistrictScopeLabel(
  target: Pick<
    StaffUser | StaffInvite,
    'districtAccessMode' | 'allowedDistricts' | 'allowedCaseIds'
  >,
  lang: Language
): string {
  if (target.districtAccessMode === 'all') {
    return lang === 'ne' ? 'सबै जिल्लाहरू' : 'All Districts';
  }
  if (target.districtAccessMode === 'selected_districts') {
    if (target.allowedDistricts.length === 0) {
      return lang === 'ne' ? 'जिल्ला चयन गरिएको छैन' : 'No districts selected';
    }
    return target.allowedDistricts.join(', ');
  }
  const count = target.allowedCaseIds.length;
  return lang === 'ne'
    ? `${count} छानिएका मुद्दा मात्र`
    : `${count} selected ${count === 1 ? 'case' : 'cases'} only`;
}

export function applyRolePreset(
  user: StaffUser,
  nextRole: UserRole
): StaffUser {
  return {
    ...user,
    role: nextRole,
    districtAccessMode:
      nextRole === 'super_admin' ? 'all' : user.districtAccessMode,
    permissions: { ...ROLE_PRESETS[nextRole] },
  };
}

export function normalizeDistrictAccessMode(raw: unknown): DistrictAccessMode {
  if (raw === 'selected_districts' || raw === 'selected_cases' || raw === 'all') {
    return raw;
  }
  return 'all';
}

export function createAuditEntry(params: {
  actor: StaffUser;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  summary: string;
  offlineOrigin: boolean;
  timestampIso?: string;
  visibleToUids?: string[];
}): AuditLogEntry {
  const sanitizedSummary = params.summary.trim().slice(0, 240);
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampIso: params.timestampIso ?? new Date().toISOString(),
    actorId: params.actor.uid,
    actorName: params.actor.name,
    actorRole: params.actor.role,
    action: params.action.slice(0, 64),
    entityType: params.entityType,
    entityId: params.entityId.slice(0, 128),
    summary: sanitizedSummary,
    offlineOrigin: params.offlineOrigin,
    visibleToUids: params.visibleToUids ?? [params.actor.uid],
  };
}
