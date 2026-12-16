import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import type {
  AuditLogEntry,
  CaseDocument,
  CaseStage,
  CollateralRecord,
  DistrictAccessMode,
  EncumbranceStatus,
  InvestigationNote,
  LenderRecord,
  LoanTransaction,
  OfflineSyncItem,
  PermissionKey,
  StaffInvite,
  StaffUser,
  UserRole,
  VictimCase,
} from '../types';
import {
  ROLE_PRESETS,
  computeAuthorizedUidsForCase,
  normalizeDistrictAccessMode,
  normalizeLegacyRole,
  normalizePermissions,
} from '../utils/rbac';

const BOOTSTRAPPED_ADMIN_EMAIL = 'myofficework026@gmail.com';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function emitListenerError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: Error) => void
): void {
  try {
    handleFirestoreError(error, operationType, path);
  } catch (formatted) {
    if (onError) {
      onError(formatted instanceof Error ? formatted : new Error(String(formatted)));
    } else {
      console.error('Unhandled listener error:', formatted);
    }
  }
}

function clamp(str: string, maxLen: number): string {
  return str.trim().slice(0, maxLen);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === 'string');
}

export async function computeEmailInviteId(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(normalized);
    const hashBuf = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
    return `inv-${hex}`;
  }
  // Deterministic fallback for restricted environments
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `inv-${hash.toString(16)}`;
}

export interface EnsureProfileResult {
  profile: StaffUser | null;
  authStatus: 'authorized' | 'not_invited' | 'deactivated';
}

function mapStaffDocToUser(
  uid: string,
  data: Record<string, unknown>,
  emailFallback = ''
): StaffUser {
  const role = normalizeLegacyRole(data.role);
  const districtAccessMode = normalizeDistrictAccessMode(data.districtAccessMode);
  return {
    uid,
    staffCode: String(data.staffCode || `UPRF-${uid.slice(0, 6).toUpperCase()}`),
    name: String(data.name || 'Staff Operator'),
    nameNe: String(data.nameNe || data.name || 'कर्मचारी'),
    email: String(data.email || emailFallback || ''),
    role,
    districtAccessMode,
    allowedDistricts: toStringArray(data.allowedDistricts),
    allowedCaseIds: toStringArray(data.allowedCaseIds),
    permissions: normalizePermissions(
      data.permissions as Record<string, unknown> | undefined,
      role
    ),
    active: Boolean(data.active ?? true),
    inviteId: typeof data.inviteId === 'string' ? data.inviteId : undefined,
  };
}

async function syncStaffPrivateInfo(
  uid: string,
  emailLower: string
): Promise<void> {
  const privPath = `staffUsers/${uid}/private/info`;
  const privRef = doc(db, 'staffUsers', uid, 'private', 'info');
  const safeEmail = clamp(emailLower || 'staff@example.org', 180);
  try {
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    } else if (privSnap.data()?.email !== safeEmail) {
      await updateDoc(privRef, {
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privPath);
  }
}

async function ensureAdminBootstrapAnchor(
  uid: string,
  emailLower: string
): Promise<boolean> {
  const bootPath = 'systemConfig/adminBootstrap';
  const bootRef = doc(db, 'systemConfig', 'adminBootstrap');
  try {
    const bootSnap = await getDoc(bootRef);
    if (bootSnap.exists()) {
      const data = bootSnap.data();
      return Boolean(data?.active && data?.bootstrapAdminUid === uid);
    }
    await setDoc(bootRef, {
      bootstrapAdminUid: uid,
      email: clamp(emailLower, 180),
      active: true,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, bootPath);
  }
}

async function ensureBootAdminInviteEntry(
  uid: string,
  inviteId: string,
  profile: StaffUser,
  emailLower: string
): Promise<void> {
  if (!inviteId) return;
  const invPath = `staffInvites/${inviteId}`;
  const invRef = doc(db, 'staffInvites', inviteId);
  try {
    let invExists = false;
    try {
      const invSnap = await getDoc(invRef);
      invExists = invSnap.exists();
    } catch {
      invExists = false;
    }
    if (!invExists) {
      await setDoc(invRef, {
        id: inviteId,
        staffCode: profile.staffCode,
        email: clamp(emailLower, 180),
        name: clamp(profile.name, 120),
        nameNe: clamp(profile.nameNe, 120),
        role: 'super_admin',
        districtAccessMode: 'all',
        allowedDistricts: [],
        allowedCaseIds: [],
        permissions: { ...ROLE_PRESETS.super_admin },
        active: true,
        linkedUid: uid,
        visibleToUids: [uid],
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, invPath);
  }
}

export async function ensureStaffUserProfile(
  fbUser: User
): Promise<EnsureProfileResult> {
  const uid = sanitizeId(fbUser.uid);
  const emailLower = (fbUser.email || '').trim().toLowerCase();
  const staffPath = `staffUsers/${uid}`;
  const isBootAdminEmail =
    emailLower === BOOTSTRAPPED_ADMIN_EMAIL && Boolean(fbUser.emailVerified);
  const inviteId = emailLower ? await computeEmailInviteId(emailLower) : '';

  const safeDisplayName =
    (fbUser.displayName || '').trim() || 'Super Admin';
  const safeDisplayNameNe =
    (fbUser.displayName || '').trim() || 'सुपर प्रशासक';

  // Lock first-admin bootstrap anchor to the trusted administrator's Firebase UID
  let isBootAdmin = isBootAdminEmail;
  if (isBootAdminEmail) {
    const anchored = await ensureAdminBootstrapAnchor(uid, emailLower);
    isBootAdmin = isBootAdminEmail || anchored;
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'staffUsers', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, staffPath);
  }

  if (snap.exists()) {
    const data = snap.data() as Record<string, unknown>;
    let profile = mapStaffDocToUser(uid, data, emailLower);

    const needsLegacyUpgrade =
      isBootAdmin &&
      (data.role !== 'super_admin' ||
        'districtScope' in data ||
        !data.staffCode ||
        !data.districtAccessMode ||
        !data.inviteId ||
        !data.createdAt ||
        data.permissions === undefined ||
        (data.permissions as Record<string, unknown>)?.canVerifyFinancialDocs ===
          undefined);

    if (needsLegacyUpgrade) {
      const resolvedName = clamp(
        String(data.name || '').trim() || safeDisplayName,
        120
      );
      const resolvedNameNe = clamp(
        String(data.nameNe || '').trim() || resolvedName || safeDisplayNameNe,
        120
      );
      const upgraded: StaffUser = {
        uid,
        staffCode: 'UPRF-001',
        name: resolvedName,
        nameNe: resolvedNameNe,
        email: emailLower,
        role: 'super_admin',
        districtAccessMode: 'all',
        allowedDistricts: [],
        allowedCaseIds: [],
        permissions: { ...ROLE_PRESETS.super_admin },
        active: true,
        inviteId,
      };
      const updatePayload: Record<string, unknown> = {
        staffCode: upgraded.staffCode,
        name: upgraded.name,
        nameNe: upgraded.nameNe,
        role: upgraded.role,
        districtAccessMode: upgraded.districtAccessMode,
        allowedDistricts: upgraded.allowedDistricts,
        allowedCaseIds: upgraded.allowedCaseIds,
        permissions: upgraded.permissions,
        active: true,
        inviteId,
        updatedAt: serverTimestamp(),
      };
      if ('districtScope' in data) {
        updatePayload.districtScope = deleteField();
      }
      if (!data.createdAt) {
        updatePayload.createdAt = serverTimestamp();
      }
      try {
        await updateDoc(doc(db, 'staffUsers', uid), updatePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, staffPath);
      }
      profile = upgraded;
    }

    if (isBootAdmin) {
      await ensureBootAdminInviteEntry(uid, inviteId, profile, emailLower);
    }

    await syncStaffPrivateInfo(uid, emailLower);

    if (!profile.active && !isBootAdmin) {
      return { profile, authStatus: 'deactivated' };
    }

    return { profile, authStatus: 'authorized' };
  }

  // Profile does not exist yet
  if (isBootAdmin) {
    const profile: StaffUser = {
      uid,
      staffCode: 'UPRF-001',
      name: clamp(safeDisplayName, 120),
      nameNe: clamp(safeDisplayNameNe, 120),
      email: emailLower,
      role: 'super_admin',
      districtAccessMode: 'all',
      allowedDistricts: [],
      allowedCaseIds: [],
      permissions: { ...ROLE_PRESETS.super_admin },
      active: true,
      inviteId,
    };

    try {
      await setDoc(doc(db, 'staffUsers', uid), {
        uid: profile.uid,
        staffCode: profile.staffCode,
        name: profile.name,
        nameNe: profile.nameNe,
        role: profile.role,
        districtAccessMode: profile.districtAccessMode,
        allowedDistricts: [],
        allowedCaseIds: [],
        permissions: profile.permissions,
        active: true,
        inviteId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, staffPath);
    }

    await syncStaffPrivateInfo(uid, emailLower);
    await ensureBootAdminInviteEntry(uid, inviteId, profile, emailLower);

    return { profile, authStatus: 'authorized' };
  }

  // Non-bootstrapped user: check trusted invitation created by an Admin
  if (!inviteId) {
    return { profile: null, authStatus: 'not_invited' };
  }

  let invData: Record<string, unknown> | null = null;
  try {
    const inviteSnap = await getDoc(doc(db, 'staffInvites', inviteId));
    if (inviteSnap.exists()) {
      invData = inviteSnap.data() as Record<string, unknown>;
    }
  } catch {
    // Uninvited users get permission-denied on non-existent staffInvites doc
    return { profile: null, authStatus: 'not_invited' };
  }

  if (!invData) {
    return { profile: null, authStatus: 'not_invited' };
  }

  if (invData.active === false) {
    return { profile: null, authStatus: 'deactivated' };
  }

  const role = normalizeLegacyRole(invData.role);
  const permissions = normalizePermissions(
    invData.permissions as Record<string, unknown> | undefined,
    role
  );
  const districtAccessMode = normalizeDistrictAccessMode(
    invData.districtAccessMode
  );
  const allowedDistricts = toStringArray(invData.allowedDistricts);
  const allowedCaseIds = toStringArray(invData.allowedCaseIds);
  const staffCode = String(invData.staffCode || 'UPRF-002');
  const name = clamp(
    String(invData.name || '').trim() ||
      (fbUser.displayName || '').trim() ||
      'Staff User',
    120
  );
  const nameNe = clamp(String(invData.nameNe || '').trim() || name, 120);

  const profile: StaffUser = {
    uid,
    staffCode,
    name,
    nameNe,
    email: emailLower,
    role,
    districtAccessMode,
    allowedDistricts,
    allowedCaseIds,
    permissions,
    active: true,
    inviteId,
  };

  try {
    await setDoc(doc(db, 'staffUsers', uid), {
      uid,
      staffCode,
      name,
      nameNe,
      role,
      districtAccessMode,
      allowedDistricts,
      allowedCaseIds,
      permissions,
      active: true,
      inviteId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, staffPath);
  }

  await syncStaffPrivateInfo(uid, emailLower);

  if (!invData.linkedUid) {
    try {
      await updateDoc(doc(db, 'staffInvites', inviteId), {
        linkedUid: uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `staffInvites/${inviteId}`
      );
    }
  }

  return { profile, authStatus: 'authorized' };
}

export function subscribeToCases(
  uid: string,
  isBootstrappedAdmin: boolean,
  onData: (cases: VictimCase[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const casesRef = collection(db, 'cases');
  const q = isBootstrappedAdmin
    ? query(casesRef, orderBy('updatedAt', 'desc'))
    : query(casesRef, where('authorizedUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: VictimCase[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            caseNumber: String(data.caseNumber || d.id),
            pseudonymCode: String(data.pseudonymCode || 'CASE'),
            fullName: String(data.fullName || ''),
            fullNameNe: String(data.fullNameNe || ''),
            citizenshipRefMasked: String(data.citizenshipRefMasked || ''),
            phoneMasked: String(data.phoneMasked || ''),
            district: String(data.district || ''),
            municipality: String(data.municipality || ''),
            wardNo: String(data.wardNo || '1'),
            age: Number(data.age || 35),
            gender: (data.gender as 'female' | 'male' | 'other') || 'female',
            registeredDateAd: String(data.registeredDateAd || '2026-11-17'),
            stage: (data.stage as CaseStage) || 'intake',
            riskLevel: (data.riskLevel as VictimCase['riskLevel']) || 'moderate',
            primaryIssueSummary: String(data.primaryIssueSummary || ''),
            primaryIssueSummaryNe: String(data.primaryIssueSummaryNe || ''),
            assignedOfficerId: String(data.assignedOfficerId || uid),
            assignedOfficerName: String(data.assignedOfficerName || ''),
            ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
            authorizedUids: toStringArray(data.authorizedUids),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
            syncStatus: 'synced' as const,
          };
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(next);
    },
    (error) => {
      emitListenerError(error, OperationType.LIST, 'cases', onError);
    }
  );
}

export function subscribeToAuditLogs(
  uid: string,
  isBootstrappedAdmin: boolean,
  onData: (logs: AuditLogEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const logsRef = collection(db, 'auditLogs');
  const q = isBootstrappedAdmin
    ? query(logsRef, orderBy('timestamp', 'desc'))
    : query(logsRef, where('visibleToUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: AuditLogEntry[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            timestampIso: toIsoString(data.timestamp),
            actorId: String(data.actorId || ''),
            actorName: String(data.actorName || ''),
            actorRole: normalizeLegacyRole(data.actorRole),
            action: String(data.action || ''),
            entityType: (data.entityType as AuditLogEntry['entityType']) || 'victim_case',
            entityId: String(data.entityId || ''),
            summary: String(data.summary || ''),
            offlineOrigin: Boolean(data.offlineOrigin),
            visibleToUids: toStringArray(data.visibleToUids),
          };
        })
        .sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
      onData(next);
    },
    (error) => {
      emitListenerError(error, OperationType.LIST, 'auditLogs', onError);
    }
  );
}

export function subscribeToStaffUsers(
  uid: string,
  isBootstrappedAdmin: boolean,
  onData: (users: StaffUser[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const usersRef = collection(db, 'staffUsers');
  const q = isBootstrappedAdmin
    ? query(usersRef)
    : query(usersRef, where('uid', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: StaffUser[] = snapshot.docs
        .map((d) => mapStaffDocToUser(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.staffCode.localeCompare(b.staffCode));
      onData(next);
    },
    (error) => {
      emitListenerError(error, OperationType.LIST, 'staffUsers', onError);
    }
  );
}

export function subscribeToStaffInvites(
  uid: string,
  isBootstrappedAdmin: boolean,
  onData: (invites: StaffInvite[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const invitesRef = collection(db, 'staffInvites');
  const q = isBootstrappedAdmin
    ? query(invitesRef)
    : query(invitesRef, where('visibleToUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const next: StaffInvite[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const role = normalizeLegacyRole(data.role);
          return {
            id: d.id,
            staffCode: String(data.staffCode || 'UPRF-002'),
            email: String(data.email || ''),
            name: String(data.name || ''),
            nameNe: String(data.nameNe || data.name || ''),
            role,
            districtAccessMode: normalizeDistrictAccessMode(data.districtAccessMode),
            allowedDistricts: toStringArray(data.allowedDistricts),
            allowedCaseIds: toStringArray(data.allowedCaseIds),
            permissions: normalizePermissions(
              data.permissions as Record<string, unknown> | undefined,
              role
            ),
            active: Boolean(data.active ?? true),
            linkedUid: String(data.linkedUid || ''),
            visibleToUids: toStringArray(data.visibleToUids),
            createdBy: String(data.createdBy || ''),
            createdAtIso: toIsoString(data.createdAt),
            updatedAtIso: toIsoString(data.updatedAt),
          };
        })
        .sort((a, b) => a.staffCode.localeCompare(b.staffCode));
      onData(next);
    },
    (error) => {
      emitListenerError(error, OperationType.LIST, 'staffInvites', onError);
    }
  );
}

export function subscribeToCaseSubcollections(
  caseId: string,
  uid: string,
  isBootstrappedAdmin: boolean,
  callbacks: {
    onLenders: (items: LenderRecord[]) => void;
    onTransactions: (items: LoanTransaction[]) => void;
    onCollaterals: (items: CollateralRecord[]) => void;
    onDocuments: (items: CaseDocument[]) => void;
    onInvestigations: (items: InvestigationNote[]) => void;
    onError?: (err: Error) => void;
  }
): Unsubscribe {
  const makeQuery = (sub: string) => {
    const ref = collection(db, 'cases', caseId, sub);
    return isBootstrappedAdmin
      ? query(ref)
      : query(ref, where('authorizedUids', 'array-contains', uid));
  };

  const unsubs: Unsubscribe[] = [
    onSnapshot(
      makeQuery('lenders'),
      (snap) => {
        callbacks.onLenders(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              caseId,
              lenderName: String(x.lenderName || ''),
              lenderNameNe: String(x.lenderNameNe || ''),
              lenderType: x.lenderType,
              district: String(x.district || ''),
              contactMasked: String(x.contactMasked || ''),
              coercedInstrument: x.coercedInstrument,
              notes: String(x.notes || ''),
              createdAt: toIsoString(x.createdAt),
              syncStatus: 'synced',
            };
          })
        );
      },
      (err) =>
        emitListenerError(
          err,
          OperationType.LIST,
          `cases/${caseId}/lenders`,
          callbacks.onError
        )
    ),
    onSnapshot(
      makeQuery('transactions'),
      (snap) => {
        callbacks.onTransactions(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              caseId,
              lenderId: String(x.lenderId || ''),
              transactionType: x.transactionType,
              principalNpr: Number(x.principalNpr || 0),
              claimedAmountNpr: Number(x.claimedAmountNpr || 0),
              claimedAnnualRatePct: Number(x.claimedAnnualRatePct || 0),
              statutoryAnnualRatePct: Number(x.statutoryAnnualRatePct || 10),
              paidAmountNpr: Number(x.paidAmountNpr || 0),
              transactionDateAd: String(x.transactionDateAd || '2026-11-17'),
              receiptRef: String(x.receiptRef || ''),
              notes: String(x.notes || ''),
              createdAt: toIsoString(x.createdAt),
              syncStatus: 'synced',
            };
          })
        );
      },
      (err) =>
        emitListenerError(
          err,
          OperationType.LIST,
          `cases/${caseId}/transactions`,
          callbacks.onError
        )
    ),
    onSnapshot(
      makeQuery('collaterals'),
      (snap) => {
        callbacks.onCollaterals(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              caseId,
              lenderId: String(x.lenderId || ''),
              assetType: x.assetType,
              provinceDistrict: String(x.provinceDistrict || ''),
              parcelKittaNo: String(x.parcelKittaNo || ''),
              areaDisplay: String(x.areaDisplay || ''),
              areaUnit: x.areaUnit,
              estimatedValueNpr: Number(x.estimatedValueNpr || 0),
              encumbranceStatus: x.encumbranceStatus,
              deedTransferred: Boolean(x.deedTransferred),
              notes: String(x.notes || ''),
              createdAt: toIsoString(x.createdAt),
              syncStatus: 'synced',
            };
          })
        );
      },
      (err) =>
        emitListenerError(
          err,
          OperationType.LIST,
          `cases/${caseId}/collaterals`,
          callbacks.onError
        )
    ),
    onSnapshot(
      makeQuery('documents'),
      (snap) => {
        callbacks.onDocuments(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              caseId,
              title: String(x.title || ''),
              category: x.category,
              fileName: String(x.fileName || ''),
              mimeType: x.mimeType,
              sizeBytes: Number(x.sizeBytes || 0),
              uploadedDateAd: String(x.uploadedDateAd || '2026-11-17'),
              uploadedBy: String(x.uploadedBy || ''),
              verified: Boolean(x.verified),
              syncStatus: 'synced',
            };
          })
        );
      },
      (err) =>
        emitListenerError(
          err,
          OperationType.LIST,
          `cases/${caseId}/documents`,
          callbacks.onError
        )
    ),
    onSnapshot(
      makeQuery('investigations'),
      (snap) => {
        callbacks.onInvestigations(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              caseId,
              milestoneStage: x.milestoneStage,
              actionTitle: String(x.actionTitle || ''),
              actionTitleNe: String(x.actionTitleNe || ''),
              details: String(x.details || ''),
              officerName: String(x.officerName || ''),
              entryDateAd: String(x.entryDateAd || '2026-11-17'),
              nextHearingDateAd: x.nextHearingDateAd
                ? String(x.nextHearingDateAd)
                : undefined,
              syncStatus: 'synced',
            };
          })
        );
      },
      (err) =>
        emitListenerError(
          err,
          OperationType.LIST,
          `cases/${caseId}/investigations`,
          callbacks.onError
        )
    ),
  ];

  return () => unsubs.forEach((fn) => fn());
}

export async function writeVictimCaseToFirestore(
  vc: VictimCase,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const id = sanitizeId(vc.id);
  const path = `cases/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    await setDoc(doc(db, 'cases', id), {
      id,
      ownerId: ownerUid,
      authorizedUids: uids,
      caseNumber: clamp(vc.caseNumber, 40),
      pseudonymCode: clamp(vc.pseudonymCode, 40),
      fullName: clamp(vc.fullName, 140),
      fullNameNe: clamp(vc.fullNameNe, 140),
      citizenshipRefMasked: clamp(vc.citizenshipRefMasked, 64),
      phoneMasked: clamp(vc.phoneMasked, 32),
      district: clamp(vc.district, 64),
      municipality: clamp(vc.municipality, 100),
      wardNo: clamp(vc.wardNo, 12),
      age: Math.max(18, Math.min(120, Math.round(vc.age))),
      gender: vc.gender,
      registeredDateAd: vc.registeredDateAd,
      stage: vc.stage,
      riskLevel: vc.riskLevel,
      primaryIssueSummary: clamp(vc.primaryIssueSummary, 1000),
      primaryIssueSummaryNe: clamp(vc.primaryIssueSummaryNe, 1000),
      assignedOfficerId: sanitizeId(vc.assignedOfficerId || ownerUid),
      assignedOfficerName: clamp(vc.assignedOfficerName, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVictimStageInFirestore(
  caseId: string,
  stage: CaseStage
): Promise<void> {
  const id = sanitizeId(caseId);
  const path = `cases/${id}`;
  try {
    await updateDoc(doc(db, 'cases', id), {
      stage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeLenderToFirestore(
  lnd: LenderRecord,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const caseId = sanitizeId(lnd.caseId);
  const id = sanitizeId(lnd.id);
  const path = `cases/${caseId}/lenders/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    await setDoc(doc(db, 'cases', caseId, 'lenders', id), {
      id,
      caseId,
      ownerId: ownerUid,
      authorizedUids: uids,
      lenderName: clamp(lnd.lenderName, 140),
      lenderNameNe: clamp(lnd.lenderNameNe, 140),
      lenderType: lnd.lenderType,
      district: clamp(lnd.district, 64),
      contactMasked: clamp(lnd.contactMasked, 40),
      coercedInstrument: lnd.coercedInstrument,
      notes: clamp(lnd.notes, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function writeTransactionToFirestore(
  tx: LoanTransaction,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const caseId = sanitizeId(tx.caseId);
  const id = sanitizeId(tx.id);
  const path = `cases/${caseId}/transactions/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    await setDoc(doc(db, 'cases', caseId, 'transactions', id), {
      id,
      caseId,
      lenderId: sanitizeId(tx.lenderId),
      ownerId: ownerUid,
      authorizedUids: uids,
      transactionType: tx.transactionType,
      principalNpr: Math.max(0, Number(tx.principalNpr)),
      claimedAmountNpr: Math.max(0, Number(tx.claimedAmountNpr)),
      claimedAnnualRatePct: Math.max(0, Math.min(500, Number(tx.claimedAnnualRatePct))),
      statutoryAnnualRatePct: Math.max(0, Math.min(25, Number(tx.statutoryAnnualRatePct))),
      paidAmountNpr: Math.max(0, Number(tx.paidAmountNpr)),
      transactionDateAd: tx.transactionDateAd,
      receiptRef: clamp(tx.receiptRef, 64),
      notes: clamp(tx.notes, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function writeCollateralToFirestore(
  col: CollateralRecord,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const caseId = sanitizeId(col.caseId);
  const id = sanitizeId(col.id);
  const path = `cases/${caseId}/collaterals/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    await setDoc(doc(db, 'cases', caseId, 'collaterals', id), {
      id,
      caseId,
      lenderId: sanitizeId(col.lenderId || 'unassigned'),
      ownerId: ownerUid,
      authorizedUids: uids,
      assetType: col.assetType,
      provinceDistrict: clamp(col.provinceDistrict, 100),
      parcelKittaNo: clamp(col.parcelKittaNo, 64),
      areaDisplay: clamp(col.areaDisplay, 40),
      areaUnit: col.areaUnit,
      estimatedValueNpr: Math.max(0, Number(col.estimatedValueNpr)),
      encumbranceStatus: col.encumbranceStatus,
      deedTransferred: Boolean(col.deedTransferred),
      notes: clamp(col.notes, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCollateralStatusInFirestore(
  caseId: string,
  colId: string,
  encumbranceStatus: EncumbranceStatus,
  deedTransferred: boolean
): Promise<void> {
  const cid = sanitizeId(caseId);
  const id = sanitizeId(colId);
  const path = `cases/${cid}/collaterals/${id}`;
  try {
    await updateDoc(doc(db, 'cases', cid, 'collaterals', id), {
      encumbranceStatus,
      deedTransferred,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeDocumentMetaToFirestore(
  docItem: CaseDocument,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const caseId = sanitizeId(docItem.caseId);
  const id = sanitizeId(docItem.id);
  const path = `cases/${caseId}/documents/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    await setDoc(doc(db, 'cases', caseId, 'documents', id), {
      id,
      caseId,
      ownerId: ownerUid,
      authorizedUids: uids,
      title: clamp(docItem.title, 140),
      category: docItem.category,
      fileName: clamp(docItem.fileName, 180),
      mimeType: docItem.mimeType,
      sizeBytes: Math.max(0, Math.min(10485760, Math.round(docItem.sizeBytes))),
      uploadedDateAd: docItem.uploadedDateAd,
      uploadedBy: clamp(docItem.uploadedBy, 120),
      verified: Boolean(docItem.verified),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDocumentVerifyInFirestore(
  caseId: string,
  docId: string,
  verified: boolean
): Promise<void> {
  const cid = sanitizeId(caseId);
  const id = sanitizeId(docId);
  const path = `cases/${cid}/documents/${id}`;
  try {
    await updateDoc(doc(db, 'cases', cid, 'documents', id), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeInvestigationToFirestore(
  inv: InvestigationNote,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  const caseId = sanitizeId(inv.caseId);
  const id = sanitizeId(inv.id);
  const path = `cases/${caseId}/investigations/${id}`;
  const uids =
    authorizedUids && authorizedUids.length > 0
      ? Array.from(new Set([ownerUid, ...authorizedUids])).slice(0, 20)
      : [ownerUid];
  try {
    const payload: Record<string, unknown> = {
      id,
      caseId,
      ownerId: ownerUid,
      authorizedUids: uids,
      milestoneStage: inv.milestoneStage,
      actionTitle: clamp(inv.actionTitle, 160),
      actionTitleNe: clamp(inv.actionTitleNe, 160),
      details: clamp(inv.details, 1000),
      officerName: clamp(inv.officerName, 120),
      entryDateAd: inv.entryDateAd,
      createdAt: serverTimestamp(),
    };
    if (inv.nextHearingDateAd && /^\d{4}-\d{2}-\d{2}$/.test(inv.nextHearingDateAd)) {
      payload.nextHearingDateAd = inv.nextHearingDateAd;
    }
    await setDoc(doc(db, 'cases', caseId, 'investigations', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function writeAuditLogToFirestore(
  entry: AuditLogEntry,
  actorUid: string
): Promise<void> {
  const id = sanitizeId(entry.id);
  const path = `auditLogs/${id}`;
  const visibleToUids =
    entry.visibleToUids && entry.visibleToUids.length > 0
      ? entry.visibleToUids.slice(0, 20)
      : [actorUid];
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      timestamp: serverTimestamp(),
      actorId: actorUid,
      actorName: clamp(entry.actorName, 120),
      actorRole: entry.actorRole,
      action: clamp(entry.action, 64),
      entityType: entry.entityType,
      entityId: clamp(entry.entityId, 128),
      summary: clamp(entry.summary, 240),
      offlineOrigin: Boolean(entry.offlineOrigin),
      visibleToUids,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createOrUpdateStaffInviteInFirestore(params: {
  invite: StaffInvite;
}): Promise<void> {
  const { invite } = params;
  const id = sanitizeId(invite.id);
  const path = `staffInvites/${id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'staffInvites', id));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'staffInvites', id), {
        staffCode: sanitizeId(invite.staffCode),
        email: clamp(invite.email.toLowerCase(), 180),
        name: clamp(invite.name, 120),
        nameNe: clamp(invite.nameNe, 120),
        role: invite.role,
        districtAccessMode: invite.districtAccessMode,
        allowedDistricts: invite.allowedDistricts.slice(0, 30),
        allowedCaseIds: invite.allowedCaseIds.slice(0, 50),
        permissions: invite.permissions,
        active: invite.active,
        linkedUid: invite.linkedUid,
        visibleToUids: invite.visibleToUids.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'staffInvites', id), {
        id,
        staffCode: sanitizeId(invite.staffCode),
        email: clamp(invite.email.toLowerCase(), 180),
        name: clamp(invite.name, 120),
        nameNe: clamp(invite.nameNe, 120),
        role: invite.role,
        districtAccessMode: invite.districtAccessMode,
        allowedDistricts: invite.allowedDistricts.slice(0, 30),
        allowedCaseIds: invite.allowedCaseIds.slice(0, 50),
        permissions: invite.permissions,
        active: invite.active,
        linkedUid: invite.linkedUid,
        visibleToUids: invite.visibleToUids.slice(0, 20),
        createdBy: sanitizeId(invite.createdBy),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffInviteInFirestore(inviteId: string): Promise<void> {
  const id = sanitizeId(inviteId);
  try {
    await deleteDoc(doc(db, 'staffInvites', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staffInvites/${id}`);
  }
}

export async function updateStaffAccountInFirestore(params: {
  staffCode: string;
  name: string;
  nameNe: string;
  role: UserRole;
  districtAccessMode: DistrictAccessMode;
  allowedDistricts: string[];
  allowedCaseIds: string[];
  permissions: Record<PermissionKey, boolean>;
  active: boolean;
  inviteId?: string;
  linkedUid?: string;
  visibleToUids: string[];
}): Promise<void> {
  const {
    staffCode,
    name,
    nameNe,
    role,
    districtAccessMode,
    allowedDistricts,
    allowedCaseIds,
    permissions,
    active,
    inviteId,
    linkedUid,
    visibleToUids,
  } = params;

  if (linkedUid && !linkedUid.startsWith('pending-')) {
    const uid = sanitizeId(linkedUid);
    const staffPath = `staffUsers/${uid}`;
    try {
      await updateDoc(doc(db, 'staffUsers', uid), {
        staffCode: sanitizeId(staffCode),
        name: clamp(name, 120),
        nameNe: clamp(nameNe || name, 120),
        role,
        districtAccessMode,
        allowedDistricts: allowedDistricts.slice(0, 30),
        allowedCaseIds: allowedCaseIds.slice(0, 50),
        permissions,
        active,
        inviteId: inviteId ?? '',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, staffPath);
    }
  }

  if (inviteId) {
    const cleanInviteId = sanitizeId(inviteId);
    const invPath = `staffInvites/${cleanInviteId}`;
    try {
      await updateDoc(doc(db, 'staffInvites', cleanInviteId), {
        staffCode: sanitizeId(staffCode),
        name: clamp(name, 120),
        nameNe: clamp(nameNe || name, 120),
        role,
        districtAccessMode,
        allowedDistricts: allowedDistricts.slice(0, 30),
        allowedCaseIds: allowedCaseIds.slice(0, 50),
        permissions,
        active,
        visibleToUids: visibleToUids.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, invPath);
    }
  }
}

export async function syncAuthorizedUidsAcrossCasesInFirestore(params: {
  cases: VictimCase[];
  staffMembers: StaffUser[];
  fallbackUid: string;
  isSuperAdminActor: boolean;
}): Promise<void> {
  const { cases, staffMembers, fallbackUid, isSuperAdminActor } = params;
  const subcollections = [
    'lenders',
    'transactions',
    'collaterals',
    'documents',
    'investigations',
  ] as const;

  for (const vc of cases) {
    const nextAuthorized = computeAuthorizedUidsForCase(
      vc,
      staffMembers,
      vc.ownerId || fallbackUid
    );
    const prevSorted = [...(vc.authorizedUids ?? [])].sort().join(',');
    const nextSorted = [...nextAuthorized].sort().join(',');

    if (prevSorted !== nextSorted) {
      try {
        await updateDoc(doc(db, 'cases', vc.id), {
          authorizedUids: nextAuthorized,
          updatedAt: serverTimestamp(),
        });

        // Subcollections can also be synced by super_admin (rules allow super_admin on subcollection updates)
        if (isSuperAdminActor) {
          for (const sub of subcollections) {
            const subSnap = await getDocs(collection(db, 'cases', vc.id, sub));
            for (const subDoc of subSnap.docs) {
              const payload: Record<string, unknown> = {
                authorizedUids: nextAuthorized,
              };
              if (sub === 'collaterals' || sub === 'documents') {
                payload.updatedAt = serverTimestamp();
              }
              await updateDoc(subDoc.ref, payload);
            }
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `cases/${vc.id}`);
      }
    }
  }
}

export async function dispatchOfflineSyncItemToFirestore(
  item: OfflineSyncItem,
  ownerUid: string,
  authorizedUids?: string[]
): Promise<void> {
  if (item.collection === 'cases' && item.opType === 'create') {
    await writeVictimCaseToFirestore(
      item.payload as VictimCase,
      ownerUid,
      authorizedUids
    );
    return;
  }
  if (item.collection === 'cases' && item.opType === 'update') {
    const p = item.payload as { stage?: CaseStage };
    if (p.stage) {
      await updateVictimStageInFirestore(item.entityId, p.stage);
    }
    return;
  }
  if (item.collection === 'lenders' && item.opType === 'create') {
    await writeLenderToFirestore(
      item.payload as LenderRecord,
      ownerUid,
      authorizedUids
    );
    return;
  }
  if (item.collection === 'transactions' && item.opType === 'create') {
    await writeTransactionToFirestore(
      item.payload as LoanTransaction,
      ownerUid,
      authorizedUids
    );
    return;
  }
  if (item.collection === 'collaterals' && item.opType === 'create') {
    await writeCollateralToFirestore(
      item.payload as CollateralRecord,
      ownerUid,
      authorizedUids
    );
    return;
  }
  if (item.collection === 'collaterals' && item.opType === 'update' && item.caseId) {
    const p = item.payload as {
      encumbranceStatus: EncumbranceStatus;
      deedTransferred: boolean;
    };
    await updateCollateralStatusInFirestore(
      item.caseId,
      item.entityId,
      p.encumbranceStatus,
      p.deedTransferred
    );
    return;
  }
  if (item.collection === 'documents' && item.opType === 'create') {
    await writeDocumentMetaToFirestore(
      item.payload as CaseDocument,
      ownerUid,
      authorizedUids
    );
    return;
  }
  if (item.collection === 'investigations' && item.opType === 'create') {
    await writeInvestigationToFirestore(
      item.payload as InvestigationNote,
      ownerUid,
      authorizedUids
    );
  }
}
