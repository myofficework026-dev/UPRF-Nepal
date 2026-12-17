import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  DistrictAccessMode,
  Language,
  PermissionKey,
  StaffInvite,
  StaffUser,
  UserRole,
} from '../types';
import {
  NEPAL_DISTRICTS,
  PERMISSION_LABELS,
  ROLE_LABELS,
  t,
} from '../i18n/translations';
import { formatCompactDate } from '../utils/bsDate';
import {
  ALL_PERMISSION_KEYS,
  ROLE_PRESETS,
  formatDistrictScopeLabel,
  hasPermission,
} from '../utils/rbac';

export interface StaffDirectoryMember {
  key: string;
  inviteId?: string;
  linkedUid?: string;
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
  isLinked: boolean;
}

export interface NewStaffPayload {
  staffCode: string;
  name: string;
  nameNe: string;
  email: string;
  role: UserRole;
  districtAccessMode: DistrictAccessMode;
  allowedDistricts: string[];
  allowedCaseIds: string[];
  active: boolean;
}

interface AdminRbacViewProps {
  state: AppStateSnapshot;
  currentUser: StaffUser | null;
  firebaseUserEmail: string | null;
  authStatus: 'signed_out' | 'authorized' | 'not_invited' | 'deactivated';
  isFirebaseLive: boolean;
  lang: Language;
  calendarSystem: CalendarSystem;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onCreateStaffInvite: (payload: NewStaffPayload) => Promise<void>;
  onChangeUserRole: (member: StaffDirectoryMember, role: UserRole) => Promise<void>;
  onToggleUserPermission: (
    member: StaffDirectoryMember,
    permission: PermissionKey
  ) => Promise<void>;
  onUpdateDistrictAccess: (
    member: StaffDirectoryMember,
    mode: DistrictAccessMode,
    allowedDistricts: string[],
    allowedCaseIds: string[]
  ) => Promise<void>;
  onToggleUserActive: (member: StaffDirectoryMember) => Promise<void>;
  hasMoreAuditLogs?: boolean;
  loadingMoreAuditLogs?: boolean;
  onLoadMoreAuditLogs?: () => void;
}

const ROLE_OPTIONS: UserRole[] = [
  'super_admin',
  'data_entry_officer',
  'investigation_officer',
  'viewer',
];

function buildStaffDirectory(
  staffUsers: StaffUser[],
  staffInvites: StaffInvite[],
  currentUser: StaffUser | null,
  firebaseUserEmail: string | null
): StaffDirectoryMember[] {
  const byKey = new Map<string, StaffDirectoryMember>();

  for (const inv of staffInvites) {
    const key = inv.linkedUid || inv.id;
    byKey.set(key, {
      key,
      inviteId: inv.id,
      linkedUid: inv.linkedUid || undefined,
      staffCode: inv.staffCode,
      name: inv.name,
      nameNe: inv.nameNe,
      email: inv.email,
      role: inv.role,
      districtAccessMode: inv.districtAccessMode,
      allowedDistricts: inv.allowedDistricts,
      allowedCaseIds: inv.allowedCaseIds,
      permissions: inv.permissions,
      active: inv.active,
      isLinked: Boolean(inv.linkedUid),
    });
  }

  for (const usr of staffUsers) {
    const existing = byKey.get(usr.uid);
    const resolvedEmail =
      usr.email ||
      existing?.email ||
      (currentUser?.uid === usr.uid && firebaseUserEmail ? firebaseUserEmail : '');
    byKey.set(usr.uid, {
      key: usr.uid,
      inviteId: usr.inviteId || existing?.inviteId,
      linkedUid: usr.uid,
      staffCode: usr.staffCode || existing?.staffCode || 'UPRF-001',
      name: usr.name,
      nameNe: usr.nameNe,
      email: resolvedEmail,
      role: usr.role,
      districtAccessMode: usr.districtAccessMode,
      allowedDistricts: usr.allowedDistricts,
      allowedCaseIds: usr.allowedCaseIds,
      permissions: usr.permissions,
      active: usr.active,
      isLinked: true,
    });
  }

  return Array.from(byKey.values()).sort((a, b) =>
    a.staffCode.localeCompare(b.staffCode)
  );
}

export const AdminRbacView: React.FC<AdminRbacViewProps> = ({
  state,
  currentUser,
  firebaseUserEmail,
  authStatus,
  isFirebaseLive,
  lang,
  calendarSystem,
  onSignInGoogle,
  onSignOut,
  onCreateStaffInvite,
  onChangeUserRole,
  onToggleUserPermission,
  onUpdateDistrictAccess,
  onToggleUserActive,
  hasMoreAuditLogs = false,
  loadingMoreAuditLogs = false,
  onLoadMoreAuditLogs,
}) => {
  const copy = t(lang);

  const directoryMembers = useMemo(
    () =>
      buildStaffDirectory(
        state.staffUsers,
        state.staffInvites,
        currentUser,
        firebaseUserEmail
      ),
    [state.staffUsers, state.staffInvites, currentUser, firebaseUserEmail]
  );

  const [selectedKey, setSelectedKey] = useState<string>('');
  const inspectedMember = useMemo(() => {
    return (
      directoryMembers.find((m) => m.key === selectedKey) ??
      directoryMembers.find((m) => m.linkedUid === currentUser?.uid) ??
      directoryMembers[0] ??
      null
    );
  }, [directoryMembers, selectedKey, currentUser]);

  // Add New Staff Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStaffCode, setNewStaffCode] = useState(
    `UPRF-00${Math.min(9, directoryMembers.length + 1)}`
  );
  const [newName, setNewName] = useState('');
  const [newNameNe, setNewNameNe] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('data_entry_officer');
  const [newMode, setNewMode] = useState<DistrictAccessMode>('selected_districts');
  const [newDistricts, setNewDistricts] = useState<string[]>(['Sarlahi']);
  const [newCaseIds, setNewCaseIds] = useState<string[]>([]);
  const [newActive, setNewActive] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // District Access Editor Draft State synced with inspectedMember
  const [draftMode, setDraftMode] = useState<DistrictAccessMode>('all');
  const [draftDistricts, setDraftDistricts] = useState<string[]>([]);
  const [draftCaseIds, setDraftCaseIds] = useState<string[]>([]);
  const [districtSaving, setDistrictSaving] = useState(false);
  const [districtSavedNote, setDistrictSavedNote] = useState(false);
  const [districtError, setDistrictError] = useState('');

  useEffect(() => {
    if (!inspectedMember) return;
    setDraftMode(inspectedMember.districtAccessMode);
    setDraftDistricts(inspectedMember.allowedDistricts);
    setDraftCaseIds(inspectedMember.allowedCaseIds);
    setDistrictSavedNote(false);
    setDistrictError('');
  }, [inspectedMember]);

  // User Activity History Filters
  const [historyActorFilter, setHistoryActorFilter] = useState<string>('all');
  const [historyActionFilter, setHistoryActionFilter] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState<string>('');

  const canManageUsers =
    isFirebaseLive &&
    authStatus === 'authorized' &&
    hasPermission(currentUser, 'canManageUsers');
  const canViewAuditLogs =
    isFirebaseLive &&
    authStatus === 'authorized' &&
    hasPermission(currentUser, 'canViewAuditLogs');
  const isSuperAdminActor =
    isFirebaseLive &&
    authStatus === 'authorized' &&
    currentUser?.role === 'super_admin';

  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    state.auditLogs.forEach((l) => {
      if (l.action) set.add(l.action);
    });
    return Array.from(set).sort();
  }, [state.auditLogs]);

  const distinctActors = useMemo(() => {
    const map = new Map<string, string>();
    state.auditLogs.forEach((l) => {
      if (l.actorId) map.set(l.actorId, l.actorName || l.actorId);
    });
    return Array.from(map.entries());
  }, [state.auditLogs]);

  const filteredAuditLogs = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (historyActorFilter !== 'all' && log.actorId !== historyActorFilter) {
        return false;
      }
      if (historyActionFilter !== 'all' && log.action !== historyActionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        log.summary.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.entityId.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, historyActorFilter, historyActionFilter, historySearch]);

  const handleOpenAddForm = () => {
    const nextIdx = directoryMembers.length + 1;
    setNewStaffCode(`UPRF-${String(nextIdx).padStart(3, '0')}`);
    setFormFeedback(null);
    setShowAddForm((prev) => !prev);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) return;
    const cleanEmail = newEmail.trim().toLowerCase();
    const cleanCode = newStaffCode.trim().toUpperCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !newName.trim() || !cleanCode) {
      setFormFeedback({
        type: 'error',
        message:
          lang === 'ne'
            ? 'कृपया वैध कर्मचारी आईडी, नाम र इमेल भर्नुहोस्।'
            : 'Please provide a valid Staff ID, full name, and Google email address.',
      });
      return;
    }

    if (directoryMembers.length >= 5) {
      setFormFeedback({
        type: 'error',
        message:
          lang === 'ne'
            ? 'तपाईंको संगठनमा अधिकतम ५ कर्मचारी खाता मात्र अनुमति छ।'
            : 'Your organization plan supports up to 5 staff accounts.',
      });
      return;
    }

    setFormSubmitting(true);
    setFormFeedback(null);
    try {
      await onCreateStaffInvite({
        staffCode: cleanCode,
        name: newName.trim(),
        nameNe: newNameNe.trim() || newName.trim(),
        email: cleanEmail,
        role: newRole,
        districtAccessMode: newRole === 'super_admin' ? 'all' : newMode,
        allowedDistricts:
          newRole !== 'super_admin' && newMode === 'selected_districts'
            ? newDistricts
            : [],
        allowedCaseIds:
          newRole !== 'super_admin' && newMode === 'selected_cases'
            ? newCaseIds
            : [],
        active: newActive,
      });
      setNewName('');
      setNewNameNe('');
      setNewEmail('');
      setNewDistricts(['Sarlahi']);
      setNewCaseIds([]);
      setShowAddForm(false);
      setFormFeedback({
        type: 'success',
        message:
          lang === 'ne'
            ? `${cleanEmail} का लागि कर्मचारी खाता निमन्त्रणा Cloud Firestore मा सुरक्षित गरियो।`
            : `Staff invitation provisioned in Firestore for ${cleanEmail}. They can now sign in with Google.`,
      });
    } catch (err) {
      setFormFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to create staff invite.',
      });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleSaveDistrictAccess = async () => {
    if (!inspectedMember || !canManageUsers) return;
    setDistrictSaving(true);
    setDistrictSavedNote(false);
    setDistrictError('');
    try {
      await onUpdateDistrictAccess(
        inspectedMember,
        inspectedMember.role === 'super_admin' ? 'all' : draftMode,
        draftMode === 'selected_districts' ? draftDistricts : [],
        draftMode === 'selected_cases' ? draftCaseIds : []
      );
      setDistrictSavedNote(true);
    } catch (err) {
      setDistrictError(
        err instanceof Error ? err.message : 'Failed to update district access.'
      );
    } finally {
      setDistrictSaving(false);
    }
  };

  const runSafeUserAction = async (fn: () => Promise<void>) => {
    setFormFeedback(null);
    try {
      await fn();
    } catch (err) {
      setFormFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update staff account.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Authenticated Session Status Card (No Demo Role Switching) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#1e3a5f] shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                {copy.activeOperator}
              </h2>
              {isFirebaseLive && authStatus === 'authorized' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>{lang === 'ne' ? 'प्रमाणित' : 'Verified'}</span>
                </span>
              )}
            </div>

            {isFirebaseLive && currentUser && authStatus === 'authorized' ? (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span className="font-mono font-semibold text-[#1e3a5f]">
                  {currentUser.staffCode}
                </span>
                <span className="font-medium text-slate-900">
                  {lang === 'ne' ? currentUser.nameNe : currentUser.name}
                </span>
                <span className="font-mono text-slate-500">
                  {firebaseUserEmail}
                </span>
                <span>·</span>
                <span className="font-medium text-slate-800">
                  {ROLE_LABELS[currentUser.role][lang]}
                </span>
                <span>·</span>
                <span>{formatDistrictScopeLabel(currentUser, lang)}</span>
              </div>
            ) : isFirebaseLive && authStatus === 'not_invited' ? (
              <p className="mt-1.5 text-xs font-medium text-amber-800">
                {lang === 'ne'
                  ? `${firebaseUserEmail} यो संगठनमा आमन्त्रित छैन। कृपया प्रशासकलाई तपाईंको इमेल थप्न अनुरोध गर्नुहोस्।`
                  : `${firebaseUserEmail} is not registered in the organization directory. Ask a Super Admin to add your email first.`}
              </p>
            ) : isFirebaseLive && authStatus === 'deactivated' ? (
              <p className="mt-1.5 text-xs font-medium text-red-700">
                {lang === 'ne'
                  ? `${firebaseUserEmail} हाल प्रशासकद्वारा निष्क्रिय पारिएको छ।`
                  : `Staff account ${firebaseUserEmail} has been deactivated by an Administrator.`}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                {lang === 'ne'
                  ? 'नमुना भूमिका स्विच हटाइएको छ। कर्मचारी खाता, अनुमति र अडिट लग व्यवस्थापन गर्न आधिकारिक Google खाताबाट साइन इन गर्नुहोस्।'
                  : 'Authenticated Firebase access control is enforced. Sign in with an authorized staff Google account to manage directory access, roles, districts, and audit logs.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {firebaseUserEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.signInGoogle}</span>
              </button>
            )}

            {canManageUsers && (
              <button
                type="button"
                onClick={handleOpenAddForm}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'ne' ? 'नयाँ कर्मचारी थप्नुहोस्' : 'Add New Staff'}</span>
              </button>
            )}
          </div>
        </div>

        {formFeedback && (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
              formFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {formFeedback.message}
          </div>
        )}
      </section>

      {/* 2. Add New Staff Drawer/Card */}
      {showAddForm && canManageUsers && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                {lang === 'ne'
                  ? 'नयाँ कर्मचारी खाता थप्नुहोस् (१–५ सदस्य सीमा)'
                  : 'Add New Staff Member (1–5 Staff Organization)'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              {lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Cancel'}
            </button>
          </div>

          <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="add-staff-code"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'कर्मचारी आईडी (Unique ID)' : 'Unique Staff ID'} *
                </label>
                <input
                  id="add-staff-code"
                  type="text"
                  required
                  value={newStaffCode}
                  onChange={(e) => setNewStaffCode(e.target.value)}
                  placeholder="UPRF-002"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="add-staff-name"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'पूरा नाम (अंग्रेजी)' : 'Full Name (English)'} *
                </label>
                <input
                  id="add-staff-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Sita Tamang"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="add-staff-name-ne"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'पूरा नाम (नेपाली)' : 'Full Name (Nepali)'}
                </label>
                <input
                  id="add-staff-name-ne"
                  type="text"
                  value={newNameNe}
                  onChange={(e) => setNewNameNe(e.target.value)}
                  placeholder="उदा: सीता तामाङ"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="add-staff-email"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'Google इमेल ठेगाना' : 'Staff Google Email'} *
                </label>
                <input
                  id="add-staff-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="staff.member@gmail.com"
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="add-staff-role"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'भूमिका (Role)' : 'Assigned Role'} *
                </label>
                <select
                  id="add-staff-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  {ROLE_OPTIONS.map((rl) => (
                    <option
                      key={rl}
                      value={rl}
                      disabled={rl === 'super_admin' && !isSuperAdminActor}
                    >
                      {ROLE_LABELS[rl][lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="add-staff-mode"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  {lang === 'ne' ? 'जिल्ला / मुद्दा पहुँच' : 'District Access Scope'}
                </label>
                <select
                  id="add-staff-mode"
                  disabled={newRole === 'super_admin'}
                  value={newRole === 'super_admin' ? 'all' : newMode}
                  onChange={(e) =>
                    setNewMode(e.target.value as DistrictAccessMode)
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm disabled:bg-slate-100"
                >
                  <option value="all">
                    {lang === 'ne' ? 'सबै जिल्लाहरू' : 'All Districts'}
                  </option>
                  <option value="selected_districts">
                    {lang === 'ne' ? 'छानिएका जिल्लाहरू मात्र' : 'Selected Districts Only'}
                  </option>
                  <option value="selected_cases">
                    {lang === 'ne' ? 'छानिएका मुद्दाहरू मात्र' : 'Selected Cases Only'}
                  </option>
                </select>
              </div>
            </div>

            {newRole !== 'super_admin' && newMode === 'selected_districts' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-700">
                  {lang === 'ne' ? 'अनुमति प्राप्त जिल्लाहरू छान्नुहोस्:' : 'Select Authorized Districts:'}
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:grid-cols-5">
                  {NEPAL_DISTRICTS.map((dist) => {
                    const checked = newDistricts.includes(dist);
                    return (
                      <label
                        key={dist}
                        className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewDistricts((prev) =>
                              checked
                                ? prev.filter((d) => d !== dist)
                                : [...prev, dist]
                            )
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a5f]"
                        />
                        <span className="truncate">{dist}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {newRole !== 'super_admin' && newMode === 'selected_cases' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-700">
                  {lang === 'ne' ? 'अनुमति प्राप्त मुद्दाहरू छान्नुहोस्:' : 'Select Authorized Cases:'}
                </p>
                {state.cases.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {lang === 'ne'
                      ? 'हालसम्म कुनै मुद्दा दर्ता भएको छैन।'
                      : 'No victim cases exist yet to assign.'}
                  </p>
                ) : (
                  <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {state.cases.map((vc) => {
                      const checked = newCaseIds.includes(vc.id);
                      return (
                        <label
                          key={vc.id}
                          className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewCaseIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== vc.id)
                                  : [...prev, vc.id]
                              )
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a5f]"
                          />
                          <span className="font-mono font-semibold text-[#1e3a5f]">
                            {vc.caseNumber}
                          </span>
                          <span className="truncate text-slate-600">
                            {vc.district}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newActive}
                  onChange={(e) => setNewActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1e3a5f]"
                />
                <span>
                  {lang === 'ne'
                    ? 'खाता तुरुन्त सक्रिय राख्नुहोस्'
                    : 'Account Active on Creation'}
                </span>
              </label>

              <button
                type="submit"
                disabled={formSubmitting}
                className="min-h-[42px] rounded-lg bg-[#1e3a5f] px-5 text-xs font-medium text-white hover:bg-[#162d4a] disabled:opacity-50"
              >
                {formSubmitting
                  ? lang === 'ne'
                    ? 'सुरक्षित हुँदै...'
                    : 'Saving...'
                  : lang === 'ne'
                  ? 'कर्मचारी निमन्त्रणा सुरक्षित गर्नुहोस्'
                  : 'Create Staff Invitation'}
              </button>
            </div>

            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed">
              {lang === 'ne'
                ? 'नोट: निमन्त्रणा गरिएका कर्मचारीले सोही इमेलबाट Google Sign-In गर्दा स्वतः भूमिका र जिल्ला पहुँच सक्रिय हुन्छ। स्वचालित इमेल पठाउन वा पासवर्ड खाता सिर्जना गर्न Firebase Admin SDK / Cloud Functions आवश्यक पर्दछ।'
                : 'Security note: Staff activate their pre-assigned role and district scope automatically upon signing in with Google using the invited email. Automated invitation emails or server-created email/password credentials require Firebase Admin SDK / Cloud Functions.'}
            </p>
          </form>
        </section>
      )}

      {/* 3. Staff Directory + Edit Permissions + District Access Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 5 cols: Staff Directory */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne' ? 'कर्मचारी निर्देशिका' : 'Staff Directory'}
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500">
              {directoryMembers.length} / 5
            </span>
          </div>

          {!isFirebaseLive || authStatus !== 'authorized' ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center">
              <ShieldAlert
                className="mx-auto h-6 w-6 text-slate-400"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-medium text-slate-700">
                {lang === 'ne'
                  ? 'प्रत्यक्ष कर्मचारी निर्देशिका हेर्न र व्यवस्थापन गर्न साइन इन गर्नुहोस्।'
                  : 'Sign in with your authorized Firebase account to view and manage the live Staff Directory.'}
              </p>
            </div>
          ) : directoryMembers.length === 0 ? (
            <p className="text-xs text-slate-500">
              {lang === 'ne' ? 'कुनै कर्मचारी अभिलेख भेटिएन।' : 'No staff profiles loaded.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {directoryMembers.map((member) => {
                const isSelected = inspectedMember?.key === member.key;
                return (
                  <button
                    key={member.key}
                    type="button"
                    onClick={() => setSelectedKey(member.key)}
                    className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#1e3a5f] bg-[#1e3a5f]/5'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-[#1e3a5f] shrink-0">
                          {member.staffCode}
                        </span>
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {lang === 'ne' ? member.nameNe : member.name}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          !member.active
                            ? 'text-red-600'
                            : member.isLinked
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {!member.active
                          ? lang === 'ne'
                            ? 'निष्क्रिय'
                            : 'Inactive'
                          : member.isLinked
                          ? lang === 'ne'
                            ? 'सक्रिय'
                            : 'Active'
                          : lang === 'ne'
                          ? 'साइन-इन बाँकी'
                          : 'Invited'}
                      </span>
                    </div>
                    {member.email && (
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                        {member.email}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-600">
                      {ROLE_LABELS[member.role][lang]} ·{' '}
                      {formatDistrictScopeLabel(member, lang)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 7 cols: Selected Staff Role, 12 Permissions, District Access, Status */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 space-y-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              {lang === 'ne'
                ? 'भूमिका, अनुमति तथा जिल्ला पहुँच व्यवस्थापन'
                : 'Permissions & District Access Control'}
            </h2>
          </div>

          {!inspectedMember || !isFirebaseLive || authStatus !== 'authorized' ? (
            <p className="text-xs text-slate-500">
              {lang === 'ne'
                ? 'विवरण सम्पादन गर्न प्रमाणित प्रशासकको रूपमा साइन इन गरी कर्मचारी छान्नुहोस्।'
                : 'Sign in as an authorized administrator and select a staff member from the directory.'}
            </p>
          ) : (
            <>
              {!canManageUsers && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                  {copy.permissionDenied}{' '}
                  {lang === 'ne'
                    ? '(तपाईं केवल आफ्नो प्रोफाइल मात्र हेर्न सक्नुहुन्छ।)'
                    : '(Staff account modification is restricted by Firestore Security Rules.)'}
                </div>
              )}

              {/* Selected Member Header + Role Select + Activation Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1e3a5f]">
                      {inspectedMember.staffCode}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {lang === 'ne' ? inspectedMember.nameNe : inspectedMember.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-mono text-slate-500">
                    {inspectedMember.email || inspectedMember.linkedUid}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Edit staff role"
                    disabled={
                      !canManageUsers ||
                      (inspectedMember.role === 'super_admin' && !isSuperAdminActor)
                    }
                    value={inspectedMember.role}
                    onChange={(e) =>
                      void runSafeUserAction(() =>
                        onChangeUserRole(
                          inspectedMember,
                          e.target.value as UserRole
                        )
                      )
                    }
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium disabled:bg-slate-100"
                  >
                    {ROLE_OPTIONS.map((rl) => (
                      <option
                        key={rl}
                        value={rl}
                        disabled={rl === 'super_admin' && !isSuperAdminActor}
                      >
                        {ROLE_LABELS[rl][lang]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={
                      !canManageUsers ||
                      inspectedMember.linkedUid === currentUser?.uid ||
                      (inspectedMember.role === 'super_admin' && !isSuperAdminActor)
                    }
                    onClick={() =>
                      void runSafeUserAction(() => onToggleUserActive(inspectedMember))
                    }
                    className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium disabled:opacity-50 ${
                      inspectedMember.active
                        ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {inspectedMember.active
                      ? lang === 'ne'
                        ? 'खाता निष्क्रिय पार्नुहोस्'
                        : 'Deactivate Account'
                      : lang === 'ne'
                      ? 'खाता सक्रिय पार्नुहोस्'
                      : 'Activate Account'}
                  </button>
                </div>
              </div>

              {/* 12 Custom Permissions Matrix */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {lang === 'ne' ? '१२ अनुकूलन अनुमतिहरू' : 'Custom Permissions (12)'}
                  </h3>
                  {canManageUsers && (
                    <button
                      type="button"
                      onClick={() => {
                        const preset = ROLE_PRESETS[inspectedMember.role];
                        if (preset) {
                          void runSafeUserAction(() =>
                            onChangeUserRole(inspectedMember, inspectedMember.role)
                          );
                        }
                      }}
                      className="text-[11px] font-medium text-[#1e3a5f] hover:underline"
                    >
                      {lang === 'ne' ? 'भूमिका पूर्वनिर्धारित रिसेट' : 'Reset to Role Defaults'}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ALL_PERMISSION_KEYS.map((perm) => {
                    const enabled = Boolean(inspectedMember.permissions[perm]);
                    const lockedByAdminRule =
                      !canManageUsers ||
                      (inspectedMember.role === 'super_admin' && !isSuperAdminActor);
                    return (
                      <label
                        key={perm}
                        className={`flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                          !lockedByAdminRule
                            ? 'cursor-pointer border-slate-200 hover:bg-slate-50'
                            : 'border-slate-100 bg-slate-50 text-slate-500'
                        }`}
                      >
                        <span className="font-medium text-slate-800">
                          {PERMISSION_LABELS[perm][lang]}
                        </span>
                        <input
                          type="checkbox"
                          disabled={lockedByAdminRule}
                          checked={enabled}
                          onChange={() =>
                            void runSafeUserAction(() =>
                              onToggleUserPermission(inspectedMember, perm)
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 text-[#1e3a5f]"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* District Access Management */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      {lang === 'ne'
                        ? 'जिल्ला तथा मुद्दा पहुँच व्यवस्थापन'
                        : 'District & Case Access Management'}
                    </h3>
                  </div>
                  {districtSavedNote && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      {lang === 'ne' ? 'सुरक्षित गरियो' : 'Saved to Firestore'}
                    </span>
                  )}
                  {districtError && (
                    <span className="text-[11px] font-medium text-red-700">
                      {districtError}
                    </span>
                  )}
                </div>

                {inspectedMember.role === 'super_admin' ? (
                  <p className="text-xs text-slate-500">
                    {lang === 'ne'
                      ? 'सुपर प्रशासकसँग स्वतः सबै जिल्ला र मुद्दाहरूमा पूर्ण पहुँच हुन्छ।'
                      : 'Super Admin accounts always have access to All Districts and all cases.'}
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(
                        [
                          {
                            id: 'all',
                            en: 'All Districts',
                            ne: 'सबै जिल्लाहरू',
                          },
                          {
                            id: 'selected_districts',
                            en: 'Selected Districts Only',
                            ne: 'छानिएका जिल्लाहरू मात्र',
                          },
                          {
                            id: 'selected_cases',
                            en: 'Selected Cases Only',
                            ne: 'छानिएका मुद्दाहरू मात्र',
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!canManageUsers}
                          onClick={() => {
                            setDraftMode(opt.id);
                            setDistrictSavedNote(false);
                          }}
                          className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                            draftMode === opt.id
                              ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          } disabled:opacity-60`}
                        >
                          {lang === 'ne' ? opt.ne : opt.en}
                        </button>
                      ))}
                    </div>

                    {draftMode === 'selected_districts' && (
                      <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-2.5 sm:grid-cols-3 md:grid-cols-4">
                        {NEPAL_DISTRICTS.map((dist) => {
                          const checked = draftDistricts.includes(dist);
                          return (
                            <label
                              key={dist}
                              className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            >
                              <input
                                type="checkbox"
                                disabled={!canManageUsers}
                                checked={checked}
                                onChange={() => {
                                  setDistrictSavedNote(false);
                                  setDraftDistricts((prev) =>
                                    checked
                                      ? prev.filter((d) => d !== dist)
                                      : [...prev, dist]
                                  );
                                }}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a5f]"
                              />
                              <span className="truncate">{dist}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {draftMode === 'selected_cases' && (
                      <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-2.5 sm:grid-cols-2">
                        {state.cases.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            {lang === 'ne'
                              ? 'मुद्दा सूची खाली छ।'
                              : 'No cases registered in Firestore yet.'}
                          </p>
                        ) : (
                          state.cases.map((vc) => {
                            const checked = draftCaseIds.includes(vc.id);
                            return (
                              <label
                                key={vc.id}
                                className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                              >
                                <input
                                  type="checkbox"
                                  disabled={!canManageUsers}
                                  checked={checked}
                                  onChange={() => {
                                    setDistrictSavedNote(false);
                                    setDraftCaseIds((prev) =>
                                      checked
                                        ? prev.filter((id) => id !== vc.id)
                                        : [...prev, vc.id]
                                    );
                                  }}
                                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#1e3a5f]"
                                />
                                <span className="font-mono font-semibold text-[#1e3a5f]">
                                  {vc.caseNumber}
                                </span>
                                <span className="truncate text-slate-600">
                                  {vc.district}
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    )}

                    {canManageUsers && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={districtSaving}
                          onClick={() => void handleSaveDistrictAccess()}
                          className="min-h-[38px] rounded-lg bg-[#1e3a5f] px-4 text-xs font-medium text-white hover:bg-[#162d4a] disabled:opacity-50"
                        >
                          {districtSaving
                            ? lang === 'ne'
                              ? 'अद्यावधिक हुँदै...'
                              : 'Updating Access...'
                            : lang === 'ne'
                            ? 'जिल्ला / मुद्दा पहुँच सुरक्षित गर्नुहोस्'
                            : 'Save District Access'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* 4. Immutable User Activity History */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {lang === 'ne'
                  ? 'प्रयोगकर्ता गतिविधि तथा अडिट इतिहास'
                  : 'User Activity History & Security Audit Trail'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {lang === 'ne'
                  ? 'अपरिवर्तनीय अभिलेख · Firestore नियमद्वारा मेटाउन निषेधित'
                  : 'Append-only audit trail · Modification & deletion blocked by Firestore Security Rules'}
              </p>
            </div>
          </div>

          {canViewAuditLogs && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Filter activity history"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={lang === 'ne' ? 'गतिविधि खोज्नुहोस्...' : 'Filter summary...'}
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white pl-8 pr-2.5 text-xs"
                />
              </div>

              <select
                aria-label="Filter by staff member"
                value={historyActorFilter}
                onChange={(e) => setHistoryActorFilter(e.target.value)}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="all">
                  {lang === 'ne' ? 'सबै कर्मचारी' : 'All Staff'}
                </option>
                {distinctActors.map(([actorId, actorName]) => (
                  <option key={actorId} value={actorId}>
                    {actorName}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by action"
                value={historyActionFilter}
                onChange={(e) => setHistoryActionFilter(e.target.value)}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono"
              >
                <option value="all">
                  {lang === 'ne' ? 'सबै कार्यहरू' : 'All Actions'}
                </option>
                {distinctActions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!isFirebaseLive || authStatus !== 'authorized' ? (
          <p className="p-5 text-xs text-slate-500">
            {lang === 'ne'
              ? 'प्रयोगकर्ता गतिविधि इतिहास हेर्न प्रमाणित कर्मचारी खाताबाट साइन इन गर्नुहोस्।'
              : 'Sign in with an authorized staff account with Audit Log permission to inspect live activity history.'}
          </p>
        ) : !canViewAuditLogs ? (
          <p className="p-5 text-xs text-amber-700">{copy.permissionDenied}</p>
        ) : filteredAuditLogs.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">
            {lang === 'ne'
              ? 'चयन गरिएको फिल्टरसँग मिल्ने गतिविधि अभिलेख भेटिएन।'
              : 'No user activity logs match the selected filters.'}
          </p>
        ) : (
          <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
            {filteredAuditLogs.map((log) => (
              <li key={log.id} className="px-5 py-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#1e3a5f]">
                      {log.action}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {log.entityType} ({log.entityId})
                    </span>
                  </div>
                  <span className="font-mono text-slate-500">
                    {formatCompactDate(
                      log.timestampIso.slice(0, 10),
                      calendarSystem,
                      lang
                    )}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{log.summary}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {log.actorName} ({ROLE_LABELS[log.actorRole]?.[lang] ?? log.actorRole})
                  {log.offlineOrigin ? ' · Offline Queue Origin' : ''}
                </p>
              </li>
            ))}
          </ul>
        )}

        {hasMoreAuditLogs && onLoadMoreAuditLogs && canViewAuditLogs && (
          <div className="flex justify-center border-t border-slate-100 p-3">
            <button
              type="button"
              disabled={loadingMoreAuditLogs}
              onClick={onLoadMoreAuditLogs}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingMoreAuditLogs
                ? lang === 'ne'
                  ? 'लोड हुँदै...'
                  : 'Loading more...'
                : lang === 'ne'
                ? 'थप गतिविधि अभिलेख लोड गर्नुहोस्'
                : 'Load More Activity Logs'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
