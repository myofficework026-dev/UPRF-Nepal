import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  AppStateSnapshot,
  CalendarSystem,
  CaseDocument,
  CaseStage,
  CollateralRecord,
  DistrictAccessMode,
  EncumbranceStatus,
  InvestigationNote,
  Language,
  LenderRecord,
  LoanTransaction,
  PermissionKey,
  StaffInvite,
  StaffUser,
  UserRole,
  VictimCase,
} from './types';
import { ROLE_LABELS, t } from './i18n/translations';
import { loadLocalState, saveLocalState } from './services/storageEngine';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  ROLE_PRESETS,
  canAccessCase,
  canAccessDistrict,
  computeAuditVisibleUids,
  computeAuthorizedUidsForCase,
  createAuditEntry,
  filterCasesForUser,
  hasPermission,
} from './utils/rbac';
import { enqueueMutation, processSyncQueue } from './utils/offlineSync';
import { toDevanagariDigits } from './utils/bsDate';
import {
  auth,
  formatFirestoreFriendlyError,
  getFriendlyGoogleAuthError,
  googleProvider,
} from './firebase/config';
import {
  computeEmailInviteId,
  createOrUpdateStaffInviteInFirestore,
  dispatchOfflineSyncItemToFirestore,
  ensureStaffUserProfile,
  fetchMoreAuditLogsPage,
  fetchMoreCasesPage,
  subscribeToAuditLogs,
  subscribeToCases,
  subscribeToCaseSubcollections,
  subscribeToStaffInvites,
  subscribeToStaffUsers,
  syncAuthorizedUidsAcrossCasesInFirestore,
  updateCollateralStatusInFirestore,
  updateDocumentVerifyInFirestore,
  updateStaffAccountInFirestore,
  updateVictimStageInFirestore,
  writeAuditLogToFirestore,
  writeCollateralToFirestore,
  writeDocumentMetaToFirestore,
  writeInvestigationToFirestore,
  writeLenderToFirestore,
  writeTransactionToFirestore,
  writeVictimCaseToFirestore,
  type FirestoreCursor,
} from './services/firestoreSync';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DashboardView } from './components/DashboardView';
import { CasesDirectoryView } from './components/CasesDirectoryView';
import { CaseDetailView } from './components/CaseDetailView';
import { ReportsView } from './components/ReportsView';
import {
  AdminRbacView,
  type NewStaffPayload,
  type StaffDirectoryMember,
} from './components/AdminRbacView';
import { WebsiteCmsView } from './components/WebsiteCmsView';
import { VictimRegisterModal } from './components/VictimRegisterModal';
import { HomeLandingPage } from './components/HomeLandingPage';
import { StaffLoginView } from './components/StaffLoginView';
import {
  getOrganizationBySlug,
  type OrganizationSlug,
} from './data/organizationsContent';

type NavSection = 'dashboard' | 'cases' | 'reports' | 'admin' | 'website';
type AuthStatus = 'signed_out' | 'authorized' | 'not_invited' | 'deactivated';

const BOOTSTRAPPED_ADMIN_EMAIL = 'myofficework026@gmail.com';

const EMPTY_LIVE_STATE: AppStateSnapshot = {
  cases: [],
  lenders: [],
  transactions: [],
  collaterals: [],
  documents: [],
  investigations: [],
  staffUsers: [],
  staffInvites: [],
  auditLogs: [],
  syncQueue: [],
};

function mergeStaffForAuthorization(
  staffUsers: StaffUser[],
  staffInvites: StaffInvite[],
  currentUser: StaffUser | null
): StaffUser[] {
  const byUid = new Map<string, StaffUser>();
  for (const inv of staffInvites) {
    if (inv.linkedUid && !inv.linkedUid.startsWith('pending-')) {
      byUid.set(inv.linkedUid, {
        uid: inv.linkedUid,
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
        inviteId: inv.id,
      });
    }
  }
  for (const usr of staffUsers) {
    byUid.set(usr.uid, usr);
  }
  if (currentUser) {
    byUid.set(currentUser.uid, currentUser);
  }
  return Array.from(byUid.values());
}

export default function App() {
  const [state, setState] = useState<AppStateSnapshot>(() => loadLocalState());
  const [lang, setLang] = useState<Language>('en');
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystem>('BS');
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [liveStaffProfile, setLiveStaffProfile] = useState<StaffUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('signed_out');
  const [authError, setAuthError] = useState<string>('');
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [popupBlocked, setPopupBlocked] = useState<boolean>(false);
  const [portalError, setPortalError] = useState<string>('');
  const isEmbeddedFrame = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);
  const [casesCursor, setCasesCursor] = useState<FirestoreCursor>(null);
  const [hasMoreCases, setHasMoreCases] = useState<boolean>(false);
  const [loadingMoreCases, setLoadingMoreCases] = useState<boolean>(false);
  const casesExtraPagesRef = useRef<VictimCase[]>([]);
  const [auditCursor, setAuditCursor] = useState<FirestoreCursor>(null);
  const [hasMoreAuditLogs, setHasMoreAuditLogs] = useState<boolean>(false);
  const [loadingMoreAuditLogs, setLoadingMoreAuditLogs] = useState<boolean>(false);
  const auditExtraPagesRef = useRef<AppStateSnapshot['auditLogs']>([]);
  const [viewMode, setViewMode] = useState<'home' | 'staff_login' | 'portal'>(
    () => (window.location.hash === '#staff-login' ? 'staff_login' : 'home')
  );
  const [activeOrgSlug, setActiveOrgSlug] = useState<OrganizationSlug | null>(
    () => {
      const hash = window.location.hash;
      if (hash.startsWith('#org/')) {
        const org = getOrganizationBySlug(hash.replace('#org/', ''));
        return org ? org.slug : null;
      }
      return null;
    }
  );

  const { isOnline, simulatedOffline, setSimulatedOffline } = useOnlineStatus();
  const prevOnlineRef = useRef<boolean>(isOnline);

  const reportFirestoreError = useCallback(
    (err: unknown) => {
      const formatted = formatFirestoreFriendlyError(err, lang);
      setPortalError(formatted.message);
    },
    [lang]
  );

  const copy = t(lang);
  const isFirebaseLive = Boolean(authReady && firebaseUser?.emailVerified);
  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  const currentUser: StaffUser | null =
    isFirebaseLive && authStatus === 'authorized' ? liveStaffProfile : null;

  const mergedStaff = useMemo(
    () =>
      mergeStaffForAuthorization(
        state.staffUsers,
        state.staffInvites,
        currentUser
      ),
    [state.staffUsers, state.staffInvites, currentUser]
  );

  const canRegister = hasPermission(currentUser, 'canRegisterVictim');
  const canViewAuditLogs = hasPermission(currentUser, 'canViewAuditLogs');
  const canManageUsers = hasPermission(currentUser, 'canManageUsers');

  // Persist local cache whenever state updates in signed-out preview mode
  useEffect(() => {
    if (!isFirebaseLive) {
      saveLocalState(state);
    }
  }, [state, isFirebaseLive]);

  // Sync URL hash for organization detail pages and discreet staff login route
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#staff-login') {
        setViewMode('staff_login');
        setActiveOrgSlug(null);
      } else if (hash.startsWith('#org/')) {
        const org = getOrganizationBySlug(hash.replace('#org/', ''));
        setActiveOrgSlug(org ? org.slug : null);
        setViewMode((prev) => (prev === 'portal' ? 'portal' : 'home'));
      } else if (hash === '' || hash === '#top') {
        setActiveOrgSlug(null);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Handle redirect-based Google sign-in results outside embedded frames
  useEffect(() => {
    if (isEmbeddedFrame) return;
    void getRedirectResult(auth).catch((err) => {
      setAuthError(getFriendlyGoogleAuthError(err, lang));
    });
  }, [lang, isEmbeddedFrame]);

  // Listen for Firebase Authentication state changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        setAuthError('');
        setPortalError('');
        // Clear any synthetic preview data immediately on live auth
        setState((prev) => ({
          ...EMPTY_LIVE_STATE,
          syncQueue: prev.syncQueue,
        }));
        try {
          const result = await ensureStaffUserProfile(user);
          setLiveStaffProfile(result.profile);
          setAuthStatus(result.authStatus);
          if (result.authStatus === 'authorized') {
            setViewMode('portal');
          }
        } catch (err) {
          const formatted = formatFirestoreFriendlyError(err, lang);
          setAuthError(formatted.message);
          setPortalError(formatted.message);
        }
      } else {
        setLiveStaffProfile(null);
        setAuthStatus('signed_out');
        if (user && !user.emailVerified) {
          setAuthError(
            lang === 'ne'
              ? 'तपाईंको Google खाताको इमेल प्रमाणित (verified) छैन। कृपया प्रमाणित Google खाता प्रयोग गर्नुहोस्।'
              : 'Your Google account email is not verified. Please sign in with a verified Google account.'
          );
        }
        setViewMode((prev) => (prev === 'staff_login' ? 'staff_login' : 'home'));
        setState(loadLocalState());
      }
    });
    return () => unsub();
  }, [lang]);

  // Attach core Firestore real-time listeners for authorized active staff
  useEffect(() => {
    if (!isFirebaseLive || authStatus !== 'authorized' || !firebaseUser) {
      casesExtraPagesRef.current = [];
      setCasesCursor(null);
      setHasMoreCases(false);
      return;
    }

    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    try {
      unsubs.push(
        subscribeToCases(
          uid,
          isBootstrappedAdmin,
          (casesPage, meta) => {
            const pageIds = new Set(casesPage.map((c) => c.id));
            const merged = [
              ...casesPage,
              ...casesExtraPagesRef.current.filter((c) => !pageIds.has(c.id)),
            ];
            setState((prev) => ({
              ...prev,
              cases: merged,
            }));
            if (casesExtraPagesRef.current.length === 0) {
              setCasesCursor(meta.lastDoc);
              setHasMoreCases(meta.hasMore);
            }
          },
          reportFirestoreError
        )
      );

      unsubs.push(
        subscribeToStaffUsers(
          uid,
          isBootstrappedAdmin,
          (staffUsers) => {
            setState((prev) => ({ ...prev, staffUsers }));
            const mine = staffUsers.find((s) => s.uid === uid);
            if (mine) {
              setLiveStaffProfile(mine);
              if (!mine.active && !isBootstrappedAdmin) {
                setAuthStatus('deactivated');
              } else {
                setAuthStatus('authorized');
              }
            }
          },
          reportFirestoreError
        )
      );
    } catch (err) {
      reportFirestoreError(err);
    }

    return () => unsubs.forEach((fn) => fn());
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    isBootstrappedAdmin,
    reportFirestoreError,
  ]);

  // Attach Audit Log listener strictly when user has canViewAuditLogs
  useEffect(() => {
    if (
      !isFirebaseLive ||
      authStatus !== 'authorized' ||
      !firebaseUser ||
      !(isBootstrappedAdmin || canViewAuditLogs)
    ) {
      auditExtraPagesRef.current = [];
      setAuditCursor(null);
      setHasMoreAuditLogs(false);
      return;
    }

    const unsub = subscribeToAuditLogs(
      firebaseUser.uid,
      isBootstrappedAdmin,
      (auditPage, meta) => {
        const pageIds = new Set(auditPage.map((l) => l.id));
        const merged = [
          ...auditPage,
          ...auditExtraPagesRef.current.filter((l) => !pageIds.has(l.id)),
        ];
        setState((prev) => ({ ...prev, auditLogs: merged }));
        if (auditExtraPagesRef.current.length === 0) {
          setAuditCursor(meta.lastDoc);
          setHasMoreAuditLogs(meta.hasMore);
        }
      },
      reportFirestoreError
    );
    return () => unsub();
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    isBootstrappedAdmin,
    canViewAuditLogs,
    reportFirestoreError,
  ]);

  // Attach StaffInvites listener strictly when user has canManageUsers
  useEffect(() => {
    if (
      !isFirebaseLive ||
      authStatus !== 'authorized' ||
      !firebaseUser ||
      !(isBootstrappedAdmin || canManageUsers)
    ) {
      return;
    }

    const unsub = subscribeToStaffInvites(
      firebaseUser.uid,
      isBootstrappedAdmin,
      (staffInvites) => {
        setState((prev) => ({ ...prev, staffInvites }));
      },
      reportFirestoreError
    );
    return () => unsub();
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    isBootstrappedAdmin,
    canManageUsers,
    reportFirestoreError,
  ]);

  // Subscribe to subcollections when inspecting an individual case in live Firestore mode
  useEffect(() => {
    if (
      !isFirebaseLive ||
      authStatus !== 'authorized' ||
      !firebaseUser ||
      !selectedCaseId
    ) {
      return;
    }

    const unsub = subscribeToCaseSubcollections(
      selectedCaseId,
      firebaseUser.uid,
      isBootstrappedAdmin,
      {
        onLenders: (items) =>
          setState((prev) => ({
            ...prev,
            lenders: [
              ...prev.lenders.filter((x) => x.caseId !== selectedCaseId),
              ...items,
            ],
          })),
        onTransactions: (items) =>
          setState((prev) => ({
            ...prev,
            transactions: [
              ...prev.transactions.filter((x) => x.caseId !== selectedCaseId),
              ...items,
            ],
          })),
        onCollaterals: (items) =>
          setState((prev) => ({
            ...prev,
            collaterals: [
              ...prev.collaterals.filter((x) => x.caseId !== selectedCaseId),
              ...items,
            ],
          })),
        onDocuments: (items) =>
          setState((prev) => ({
            ...prev,
            documents: [
              ...prev.documents.filter((x) => x.caseId !== selectedCaseId),
              ...items,
            ],
          })),
        onInvestigations: (items) =>
          setState((prev) => ({
            ...prev,
            investigations: [
              ...prev.investigations.filter((x) => x.caseId !== selectedCaseId),
              ...items,
            ],
          })),
        onError: reportFirestoreError,
      }
    );

    return () => unsub();
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    selectedCaseId,
    isBootstrappedAdmin,
    reportFirestoreError,
  ]);

  // Scoped snapshot for UI views: enforces district & case isolation in live mode
  const scopedState: AppStateSnapshot = useMemo(() => {
    if (!isFirebaseLive) {
      return state;
    }
    if (authStatus !== 'authorized' || !currentUser) {
      return EMPTY_LIVE_STATE;
    }
    const visibleCases = filterCasesForUser(currentUser, state.cases);
    const visibleCaseIds = new Set(visibleCases.map((c) => c.id));
    return {
      ...state,
      cases: visibleCases,
      lenders: state.lenders.filter((l) => visibleCaseIds.has(l.caseId)),
      transactions: state.transactions.filter((tx) =>
        visibleCaseIds.has(tx.caseId)
      ),
      collaterals: state.collaterals.filter((col) =>
        visibleCaseIds.has(col.caseId)
      ),
      documents: state.documents.filter((doc) => visibleCaseIds.has(doc.caseId)),
      investigations: state.investigations.filter((inv) =>
        visibleCaseIds.has(inv.caseId)
      ),
      auditLogs: canViewAuditLogs ? state.auditLogs : [],
    };
  }, [isFirebaseLive, authStatus, currentUser, state, canViewAuditLogs]);

  const handleSignInGoogle = async () => {
    if (isSigningIn) return;
    setAuthError('');
    setPortalError('');
    setPopupBlocked(false);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/popup-blocked') {
        setPopupBlocked(true);
      }
      setAuthError(getFriendlyGoogleAuthError(err, lang));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    casesExtraPagesRef.current = [];
    auditExtraPagesRef.current = [];
    setCasesCursor(null);
    setHasMoreCases(false);
    setAuditCursor(null);
    setHasMoreAuditLogs(false);
    setLiveStaffProfile(null);
    setAuthStatus('signed_out');
    setAuthError('');
    setPopupBlocked(false);
    setPortalError('');
    setViewMode('home');
    setSelectedCaseId(null);
    setState(loadLocalState());
  };

  const handleLoadMoreCases = useCallback(async () => {
    if (
      !isFirebaseLive ||
      authStatus !== 'authorized' ||
      !firebaseUser ||
      !casesCursor ||
      loadingMoreCases
    ) {
      return;
    }
    setLoadingMoreCases(true);
    try {
      const res = await fetchMoreCasesPage(
        firebaseUser.uid,
        isBootstrappedAdmin,
        casesCursor
      );
      const existingExtraIds = new Set(casesExtraPagesRef.current.map((c) => c.id));
      const newExtras = res.cases.filter((c) => !existingExtraIds.has(c.id));
      casesExtraPagesRef.current = [...casesExtraPagesRef.current, ...newExtras];
      setCasesCursor(res.meta.lastDoc);
      setHasMoreCases(res.meta.hasMore);
      setState((prev) => {
        const seen = new Set(prev.cases.map((c) => c.id));
        return {
          ...prev,
          cases: [...prev.cases, ...newExtras.filter((c) => !seen.has(c.id))],
        };
      });
    } catch (err) {
      reportFirestoreError(err);
    } finally {
      setLoadingMoreCases(false);
    }
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    casesCursor,
    loadingMoreCases,
    isBootstrappedAdmin,
    reportFirestoreError,
  ]);

  const handleLoadMoreAuditLogs = useCallback(async () => {
    if (
      !isFirebaseLive ||
      authStatus !== 'authorized' ||
      !firebaseUser ||
      !auditCursor ||
      loadingMoreAuditLogs
    ) {
      return;
    }
    setLoadingMoreAuditLogs(true);
    try {
      const res = await fetchMoreAuditLogsPage(
        firebaseUser.uid,
        isBootstrappedAdmin,
        auditCursor
      );
      const existingExtraIds = new Set(auditExtraPagesRef.current.map((l) => l.id));
      const newExtras = res.logs.filter((l) => !existingExtraIds.has(l.id));
      auditExtraPagesRef.current = [...auditExtraPagesRef.current, ...newExtras];
      setAuditCursor(res.meta.lastDoc);
      setHasMoreAuditLogs(res.meta.hasMore);
      setState((prev) => {
        const seen = new Set(prev.auditLogs.map((l) => l.id));
        return {
          ...prev,
          auditLogs: [
            ...prev.auditLogs,
            ...newExtras.filter((l) => !seen.has(l.id)),
          ],
        };
      });
    } catch (err) {
      reportFirestoreError(err);
    } finally {
      setLoadingMoreAuditLogs(false);
    }
  }, [
    isFirebaseLive,
    authStatus,
    firebaseUser,
    auditCursor,
    loadingMoreAuditLogs,
    isBootstrappedAdmin,
    reportFirestoreError,
  ]);

  const persistAudit = useCallback(
    async (entry: ReturnType<typeof createAuditEntry>) => {
      if (isOnline && isFirebaseLive && firebaseUser && authStatus === 'authorized') {
        await writeAuditLogToFirestore(entry, firebaseUser.uid);
      }
    },
    [isOnline, isFirebaseLive, firebaseUser, authStatus]
  );

  const runSync = useCallback(async () => {
    if (
      !isOnline ||
      isSyncing ||
      !currentUser ||
      !isFirebaseLive ||
      !firebaseUser
    ) {
      return;
    }
    setIsSyncing(true);
    try {
      const queueSnapshot = state.syncQueue;
      if (queueSnapshot.length === 0) return;

      const result = await processSyncQueue(queueSnapshot, async (item) => {
        const targetCase = state.cases.find(
          (c) => c.id === (item.caseId || item.entityId)
        );
        const authorizedUids = targetCase
          ? computeAuthorizedUidsForCase(
              targetCase,
              mergedStaff,
              firebaseUser.uid
            )
          : [firebaseUser.uid];
        await dispatchOfflineSyncItemToFirestore(
          item,
          firebaseUser.uid,
          authorizedUids
        );
      });

      const auditEntry =
        result.syncedIds.length > 0
          ? createAuditEntry({
              actor: currentUser,
              action: 'OFFLINE_SYNC_COMPLETE',
              entityType: 'sync',
              entityId: `batch-${result.syncedIds.length}`,
              summary: `Safely synchronized ${result.syncedIds.length} offline queued record(s).`,
              offlineOrigin: false,
              visibleToUids: computeAuditVisibleUids(
                currentUser.uid,
                mergedStaff,
                false
              ),
            })
          : null;

      if (auditEntry) {
        await writeAuditLogToFirestore(auditEntry, firebaseUser.uid);
      }

      setState((prev) => {
        const syncedEntitySet = new Set(
          queueSnapshot
            .filter((q) => result.syncedIds.includes(q.id))
            .map((q) => q.entityId)
        );

        return {
          ...prev,
          cases: prev.cases.map((c) =>
            syncedEntitySet.has(c.id) ? { ...c, syncStatus: 'synced' } : c
          ),
          lenders: prev.lenders.map((l) =>
            syncedEntitySet.has(l.id) ? { ...l, syncStatus: 'synced' } : l
          ),
          transactions: prev.transactions.map((tx) =>
            syncedEntitySet.has(tx.id) ? { ...tx, syncStatus: 'synced' } : tx
          ),
          collaterals: prev.collaterals.map((col) =>
            syncedEntitySet.has(col.id) ? { ...col, syncStatus: 'synced' } : col
          ),
          documents: prev.documents.map((doc) =>
            syncedEntitySet.has(doc.id) ? { ...doc, syncStatus: 'synced' } : doc
          ),
          investigations: prev.investigations.map((inv) =>
            syncedEntitySet.has(inv.id) ? { ...inv, syncStatus: 'synced' } : inv
          ),
          syncQueue: result.remainingQueue,
          auditLogs: auditEntry
            ? [auditEntry, ...prev.auditLogs]
            : prev.auditLogs,
        };
      });
    } catch (err) {
      reportFirestoreError(err);
    } finally {
      setIsSyncing(false);
    }
  }, [
    isOnline,
    isSyncing,
    state.syncQueue,
    state.cases,
    currentUser,
    isFirebaseLive,
    firebaseUser,
    mergedStaff,
    reportFirestoreError,
  ]);

  // Automatically trigger safe sync when connectivity returns
  useEffect(() => {
    if (!prevOnlineRef.current && isOnline && state.syncQueue.length > 0) {
      void runSync();
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, state.syncQueue.length, runSync]);

  const handleRegisterVictim = (
    payload: Omit<
      VictimCase,
      'id' | 'caseNumber' | 'createdAt' | 'updatedAt' | 'syncStatus'
    >
  ) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !canRegister ||
      !canAccessDistrict(currentUser, payload.district)
    ) {
      return;
    }

    const nowIso = new Date().toISOString();
    const nextNum = String(state.cases.length + 1).padStart(3, '0');
    const tempId = `case-${Date.now()}`;
    const authorizedUids = computeAuthorizedUidsForCase(
      { id: tempId, district: payload.district },
      mergedStaff,
      firebaseUser.uid
    );

    const newCase: VictimCase = {
      ...payload,
      id: tempId,
      caseNumber: `UPRF-2083-${nextNum}`,
      ownerId: firebaseUser.uid,
      authorizedUids,
      createdAt: nowIso,
      updatedAt: nowIso,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };

    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'REGISTER_VICTIM_CASE',
      entityType: 'victim_case',
      entityId: newCase.id,
      summary: `Registered ${newCase.caseNumber} (${newCase.district}).`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });

    setState((prev) => ({
      ...prev,
      cases: [newCase, ...prev.cases],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'cases',
            entityId: newCase.id,
            caseId: newCase.id,
            label: `Register ${newCase.caseNumber}`,
            payload: newCase,
          }),
    }));

    if (isOnline) {
      void writeVictimCaseToFirestore(
        newCase,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }

    setSelectedCaseId(newCase.id);
    setActiveNav('cases');
  };

  const handleUpdateStage = (caseId: string, nextStage: CaseStage) => {
    if (!currentUser || !firebaseUser || !hasPermission(currentUser, 'canEditCases')) {
      return;
    }
    const target = state.cases.find((c) => c.id === caseId);
    if (!target || !canAccessCase(currentUser, target)) return;

    const nowIso = new Date().toISOString();
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'UPDATE_CASE_STAGE',
      entityType: 'victim_case',
      entityId: caseId,
      summary: `Updated ${target.caseNumber} stage to ${nextStage}.`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });

    setState((prev) => ({
      ...prev,
      cases: prev.cases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              stage: nextStage,
              updatedAt: nowIso,
              syncStatus: isOnline ? 'synced' : 'pending_offline',
            }
          : c
      ),
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'update',
            collection: 'cases',
            entityId: caseId,
            caseId,
            label: `Stage update -> ${nextStage}`,
            payload: { stage: nextStage, updatedAt: nowIso },
          }),
    }));

    if (isOnline) {
      void updateVictimStageInFirestore(
        caseId,
        nextStage,
        auditEntry,
        firebaseUser.uid
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleAddLender = (
    payload: Omit<LenderRecord, 'id' | 'createdAt' | 'syncStatus'>
  ) => {
    if (!currentUser || !firebaseUser || !hasPermission(currentUser, 'canManageLenders')) {
      return;
    }
    const targetCase = state.cases.find((c) => c.id === payload.caseId);
    if (!targetCase || !canAccessCase(currentUser, targetCase)) return;

    const authorizedUids = computeAuthorizedUidsForCase(
      targetCase,
      mergedStaff,
      firebaseUser.uid
    );
    const nowIso = new Date().toISOString();
    const newLender: LenderRecord = {
      ...payload,
      id: `lnd-${Date.now()}`,
      createdAt: nowIso,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'ADD_LENDER',
      entityType: 'lender',
      entityId: newLender.id,
      summary: `Added lender ${newLender.lenderName} to ${targetCase.caseNumber}.`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      lenders: [...prev.lenders, newLender],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'lenders',
            entityId: newLender.id,
            caseId: newLender.caseId,
            label: `Add lender ${newLender.lenderName}`,
            payload: newLender,
          }),
    }));

    if (isOnline) {
      void writeLenderToFirestore(
        newLender,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleAddTransaction = (
    payload: Omit<LoanTransaction, 'id' | 'createdAt' | 'syncStatus'>
  ) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canRecordTransactions')
    ) {
      return;
    }
    const targetCase = state.cases.find((c) => c.id === payload.caseId);
    if (!targetCase || !canAccessCase(currentUser, targetCase)) return;

    const authorizedUids = computeAuthorizedUidsForCase(
      targetCase,
      mergedStaff,
      firebaseUser.uid
    );
    const nowIso = new Date().toISOString();
    const newTx: LoanTransaction = {
      ...payload,
      id: `tx-${Date.now()}`,
      createdAt: nowIso,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'RECORD_TRANSACTION',
      entityType: 'transaction',
      entityId: newTx.caseId,
      summary: `Recorded ${newTx.transactionType} (${newTx.receiptRef}) on ${targetCase.caseNumber}.`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'transactions',
            entityId: newTx.id,
            caseId: newTx.caseId,
            label: `Transaction ${newTx.receiptRef}`,
            payload: newTx,
          }),
    }));

    if (isOnline) {
      void writeTransactionToFirestore(
        newTx,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleAddCollateral = (
    payload: Omit<CollateralRecord, 'id' | 'createdAt' | 'syncStatus'>
  ) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canManageCollateral')
    ) {
      return;
    }
    const targetCase = state.cases.find((c) => c.id === payload.caseId);
    if (!targetCase || !canAccessCase(currentUser, targetCase)) return;

    const authorizedUids = computeAuthorizedUidsForCase(
      targetCase,
      mergedStaff,
      firebaseUser.uid
    );
    const nowIso = new Date().toISOString();
    const newCol: CollateralRecord = {
      ...payload,
      id: `col-${Date.now()}`,
      createdAt: nowIso,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'ADD_COLLATERAL',
      entityType: 'collateral',
      entityId: newCol.caseId,
      summary: `Logged collateral ${newCol.parcelKittaNo} (${newCol.assetType}).`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      collaterals: [newCol, ...prev.collaterals],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'collaterals',
            entityId: newCol.id,
            caseId: newCol.caseId,
            label: `Collateral ${newCol.parcelKittaNo}`,
            payload: newCol,
          }),
    }));

    if (isOnline) {
      void writeCollateralToFirestore(
        newCol,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleUpdateCollateralStatus = (
    colId: string,
    status: EncumbranceStatus,
    deedTransferred: boolean
  ) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canManageCollateral')
    ) {
      return;
    }
    const target = state.collaterals.find((c) => c.id === colId);
    const targetCase = target
      ? state.cases.find((c) => c.id === target.caseId)
      : undefined;
    if (!target || !targetCase || !canAccessCase(currentUser, targetCase)) return;

    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'UPDATE_COLLATERAL_STATUS',
      entityType: 'collateral',
      entityId: target.caseId,
      summary: `Updated ${target.parcelKittaNo} encumbrance to ${status}.`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      collaterals: prev.collaterals.map((c) =>
        c.id === colId
          ? {
              ...c,
              encumbranceStatus: status,
              deedTransferred,
              syncStatus: isOnline ? 'synced' : 'pending_offline',
            }
          : c
      ),
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'update',
            collection: 'collaterals',
            entityId: colId,
            caseId: target.caseId,
            label: `Collateral status -> ${status}`,
            payload: { encumbranceStatus: status, deedTransferred },
          }),
    }));

    if (isOnline) {
      void updateCollateralStatusInFirestore(
        target.caseId,
        colId,
        status,
        deedTransferred,
        {
          prevStatus: target.encumbranceStatus,
          prevDeedTransferred: target.deedTransferred,
          currentSeizedCount: targetCase.seizedCollateralCount ?? 0,
          currentDeedCount: targetCase.deedTransferredCount ?? 0,
          auditEntry,
          actorUid: firebaseUser.uid,
        }
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleAddDocument = (payload: Omit<CaseDocument, 'id' | 'syncStatus'>) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canUploadDocuments')
    ) {
      return;
    }
    const targetCase = state.cases.find((c) => c.id === payload.caseId);
    if (!targetCase || !canAccessCase(currentUser, targetCase)) return;

    const authorizedUids = computeAuthorizedUidsForCase(
      targetCase,
      mergedStaff,
      firebaseUser.uid
    );
    const newDoc: CaseDocument = {
      ...payload,
      id: `doc-${Date.now()}`,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'ATTACH_DOCUMENT',
      entityType: 'document',
      entityId: newDoc.caseId,
      summary: `Attached ${newDoc.fileName} (${newDoc.category}).`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      documents: [newDoc, ...prev.documents],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'documents',
            entityId: newDoc.id,
            caseId: newDoc.caseId,
            label: `Document ${newDoc.fileName}`,
            payload: newDoc,
          }),
    }));

    if (isOnline) {
      void writeDocumentMetaToFirestore(
        newDoc,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleToggleVerifyDocument = (docId: string) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canVerifyFinancialDocs')
    ) {
      return;
    }
    const target = state.documents.find((d) => d.id === docId);
    const targetCase = target
      ? state.cases.find((c) => c.id === target.caseId)
      : undefined;
    if (!target || !targetCase || !canAccessCase(currentUser, targetCase)) return;

    const nextVerified = !target.verified;
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'VERIFY_DOCUMENT',
      entityType: 'document',
      entityId: target.caseId,
      summary: `${nextVerified ? 'Verified' : 'Unverified'} document ${target.fileName}.`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId ? { ...d, verified: nextVerified } : d
      ),
      auditLogs: [auditEntry, ...prev.auditLogs],
    }));

    if (isOnline) {
      void updateDocumentVerifyInFirestore(
        target.caseId,
        docId,
        nextVerified,
        auditEntry,
        firebaseUser.uid
      ).catch((err) => reportFirestoreError(err));
    }
  };

  const handleAddInvestigation = (
    payload: Omit<InvestigationNote, 'id' | 'syncStatus'>
  ) => {
    if (
      !currentUser ||
      !firebaseUser ||
      !hasPermission(currentUser, 'canUpdateInvestigation')
    ) {
      return;
    }
    const targetCase = state.cases.find((c) => c.id === payload.caseId);
    if (!targetCase || !canAccessCase(currentUser, targetCase)) return;

    const authorizedUids = computeAuthorizedUidsForCase(
      targetCase,
      mergedStaff,
      firebaseUser.uid
    );
    const newNote: InvestigationNote = {
      ...payload,
      id: `inv-${Date.now()}`,
      syncStatus: isOnline ? 'synced' : 'pending_offline',
    };
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'LOG_INVESTIGATION_STEP',
      entityType: 'investigation',
      entityId: newNote.caseId,
      summary: `Logged investigation step: ${newNote.actionTitle}`,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      investigations: [newNote, ...prev.investigations],
      auditLogs: [auditEntry, ...prev.auditLogs],
      syncQueue: isOnline
        ? prev.syncQueue
        : enqueueMutation(prev.syncQueue, {
            opType: 'create',
            collection: 'investigations',
            entityId: newNote.id,
            caseId: newNote.caseId,
            label: `Investigation: ${newNote.actionTitle}`,
            payload: newNote,
          }),
    }));

    if (isOnline) {
      void writeInvestigationToFirestore(
        newNote,
        firebaseUser.uid,
        authorizedUids,
        auditEntry
      ).catch((err) => reportFirestoreError(err));
    }
  };

  // --- REAL FIREBASE STAFF & ACCESS CONTROL HANDLERS ---

  const getManagerVisibleUids = useCallback((): string[] => {
    if (!currentUser) return [];
    const uids = new Set<string>([currentUser.uid]);
    for (const s of mergedStaff) {
      if (
        s.active &&
        (s.role === 'super_admin' || s.permissions.canManageUsers)
      ) {
        uids.add(s.uid);
      }
    }
    return Array.from(uids).slice(0, 20);
  }, [currentUser, mergedStaff]);

  const handleCreateStaffInvite = async (payload: NewStaffPayload) => {
    if (!currentUser || !firebaseUser || !canManageUsers || !isOnline) {
      throw new Error('Requires online authenticated administrator.');
    }

    const inviteId = await computeEmailInviteId(payload.email);
    const visibleToUids = getManagerVisibleUids();
    const nowIso = new Date().toISOString();
    const invite: StaffInvite = {
      id: inviteId,
      staffCode: payload.staffCode,
      email: payload.email.trim().toLowerCase(),
      name: payload.name,
      nameNe: payload.nameNe,
      role: payload.role,
      districtAccessMode:
        payload.role === 'super_admin' ? 'all' : payload.districtAccessMode,
      allowedDistricts:
        payload.role === 'super_admin' ? [] : payload.allowedDistricts,
      allowedCaseIds:
        payload.role === 'super_admin' ? [] : payload.allowedCaseIds,
      permissions: { ...ROLE_PRESETS[payload.role] },
      active: payload.active,
      linkedUid: '',
      visibleToUids,
      createdBy: firebaseUser.uid,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'ADD_STAFF_INVITE',
      entityType: 'staff_user',
      entityId: inviteId,
      summary: `Provisioned ${invite.staffCode} (${invite.email}) as ${invite.role} [${invite.districtAccessMode}].`,
      offlineOrigin: false,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });

    await createOrUpdateStaffInviteInFirestore({
      invite,
      auditEntry,
      actorUid: firebaseUser.uid,
    });
  };

  const applyStaffChangeAndSyncCases = async (
    member: StaffDirectoryMember,
    updates: {
      role?: UserRole;
      permissions?: Record<PermissionKey, boolean>;
      districtAccessMode?: DistrictAccessMode;
      allowedDistricts?: string[];
      allowedCaseIds?: string[];
      active?: boolean;
    },
    auditAction: string,
    auditEntityType: 'rbac_policy' | 'staff_user',
    auditSummary: string
  ) => {
    if (!currentUser || !firebaseUser || !canManageUsers) {
      throw new Error('You do not have permission to update staff accounts.');
    }
    if (!isOnline) {
      throw new Error('Staff role and access updates require an online connection.');
    }

    const nextRole = updates.role ?? member.role;
    const nextPermissions = updates.permissions ?? member.permissions;
    const nextMode =
      nextRole === 'super_admin'
        ? 'all'
        : updates.districtAccessMode ?? member.districtAccessMode;
    const nextDistricts =
      nextMode === 'selected_districts'
        ? updates.allowedDistricts ?? member.allowedDistricts
        : [];
    const nextCaseIds =
      nextMode === 'selected_cases'
        ? updates.allowedCaseIds ?? member.allowedCaseIds
        : [];
    const nextActive = updates.active ?? member.active;

    const nextMergedStaff = mergedStaff.map((s) =>
      s.uid === member.linkedUid
        ? {
            ...s,
            role: nextRole,
            permissions: nextPermissions,
            districtAccessMode: nextMode,
            allowedDistricts: nextDistricts,
            allowedCaseIds: nextCaseIds,
            active: nextActive,
          }
        : s
    );

    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: auditAction,
      entityType: auditEntityType,
      entityId: member.linkedUid || member.inviteId || member.staffCode,
      summary: auditSummary,
      offlineOrigin: false,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        nextMergedStaff,
        false
      ),
    });

    await updateStaffAccountInFirestore({
      staffCode: member.staffCode,
      name: member.name,
      nameNe: member.nameNe,
      role: nextRole,
      districtAccessMode: nextMode,
      allowedDistricts: nextDistricts,
      allowedCaseIds: nextCaseIds,
      permissions: nextPermissions,
      active: nextActive,
      inviteId: member.inviteId,
      linkedUid: member.linkedUid,
      visibleToUids: getManagerVisibleUids(),
      auditEntry,
      actorUid: firebaseUser.uid,
    });

    if (member.linkedUid) {
      await syncAuthorizedUidsAcrossCasesInFirestore({
        cases: state.cases,
        staffMembers: nextMergedStaff,
        fallbackUid: firebaseUser.uid,
        isSuperAdminActor: currentUser.role === 'super_admin',
      });
    }
  };

  const handleChangeUserRole = async (
    member: StaffDirectoryMember,
    role: UserRole
  ) => {
    await applyStaffChangeAndSyncCases(
      member,
      {
        role,
        permissions: { ...ROLE_PRESETS[role] },
        districtAccessMode:
          role === 'super_admin' ? 'all' : member.districtAccessMode,
      },
      'UPDATE_STAFF_ROLE',
      'rbac_policy',
      `Set role of ${member.staffCode} (${member.name}) to ${role}.`
    );
  };

  const handleToggleUserPermission = async (
    member: StaffDirectoryMember,
    permission: PermissionKey
  ) => {
    const nextVal = !member.permissions[permission];
    await applyStaffChangeAndSyncCases(
      member,
      {
        permissions: { ...member.permissions, [permission]: nextVal },
      },
      'TOGGLE_PERMISSION',
      'rbac_policy',
      `Set ${permission}=${String(nextVal)} for ${member.staffCode} (${member.name}).`
    );
  };

  const handleUpdateDistrictAccess = async (
    member: StaffDirectoryMember,
    mode: DistrictAccessMode,
    allowedDistricts: string[],
    allowedCaseIds: string[]
  ) => {
    await applyStaffChangeAndSyncCases(
      member,
      {
        districtAccessMode: mode,
        allowedDistricts,
        allowedCaseIds,
      },
      'UPDATE_DISTRICT_ACCESS',
      'rbac_policy',
      `Updated access scope of ${member.staffCode} (${member.name}) to ${mode}.`
    );
  };

  const handleToggleUserActive = async (member: StaffDirectoryMember) => {
    if (member.linkedUid && member.linkedUid === currentUser?.uid) return;
    const nextActive = !member.active;
    await applyStaffChangeAndSyncCases(
      member,
      { active: nextActive },
      'TOGGLE_USER_STATUS',
      'staff_user',
      `${nextActive ? 'Activated' : 'Deactivated'} staff account ${member.staffCode} (${member.name}).`
    );
  };

  const handleExportAudit = (summary: string) => {
    if (!currentUser) return;
    const auditEntry = createAuditEntry({
      actor: currentUser,
      action: 'EXPORT_REPORT',
      entityType: 'victim_case',
      entityId: 'report-csv',
      summary,
      offlineOrigin: !isOnline,
      visibleToUids: computeAuditVisibleUids(
        currentUser.uid,
        mergedStaff,
        false
      ),
    });
    setState((prev) => ({
      ...prev,
      auditLogs: [auditEntry, ...prev.auditLogs],
    }));
    if (isOnline && isFirebaseLive && firebaseUser) {
      void persistAudit(auditEntry).catch((err) =>
        reportFirestoreError(err)
      );
    }
  };

  const selectedCase = selectedCaseId
    ? scopedState.cases.find((c) => c.id === selectedCaseId) ?? null
    : null;

  const navItems: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: copy.navDashboard, icon: LayoutDashboard },
    { id: 'cases', label: copy.navCases, icon: FolderKanban },
    { id: 'reports', label: copy.navReports, icon: BarChart3 },
    { id: 'admin', label: copy.navAdmin, icon: Shield },
      ...(currentUser?.role === 'super_admin' || firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ? [{ id: 'website' as NavSection, label: 'Website CMS', icon: Shield }] : []),
  ];

  const pageTitle = selectedCase
    ? `${selectedCase.caseNumber} · ${
        lang === 'ne' ? selectedCase.fullNameNe : selectedCase.fullName
      }`
    : navItems.find((n) => n.id === activeNav)?.label ?? copy.brandTitle;

  const syncCountDisplay =
    lang === 'ne'
      ? toDevanagariDigits(state.syncQueue.length)
      : String(state.syncQueue.length);

  const isAuthorizedPortalUser = Boolean(
    isFirebaseLive && authStatus === 'authorized' && currentUser
  );

  const handleSelectOrganization = (slug: OrganizationSlug | null) => {
    setActiveOrgSlug(slug);
    setViewMode('home');
    if (slug) {
      window.history.replaceState(null, '', `#org/${slug}`);
    } else if (window.location.hash.startsWith('#org/') || window.location.hash === '#staff-login') {
      window.history.replaceState(null, '', '#top');
    }
  };

  const handleOpenStaffAccess = () => {
    if (isAuthorizedPortalUser) {
      setViewMode('portal');
      return;
    }
    setViewMode('staff_login');
    window.history.replaceState(null, '', '#staff-login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToPublicHome = () => {
    setViewMode('home');
    setActiveOrgSlug(null);
    window.history.replaceState(null, '', '#top');
  };

  if (viewMode === 'staff_login' && !isAuthorizedPortalUser) {
    return (
      <StaffLoginView
        isSignedIn={Boolean(isFirebaseLive)}
        isAuthorizedStaff={isAuthorizedPortalUser}
        firebaseUserEmail={firebaseUser?.email ?? null}
        authStatus={authStatus}
        authError={authError}
        isSigningIn={isSigningIn}
        isEmbeddedFrame={isEmbeddedFrame}
        popupBlocked={popupBlocked}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOut={() => void handleSignOut()}
        onEnterPortal={() => setViewMode('portal')}
        onEnterWebsiteCms={
          isBootstrappedAdmin || currentUser?.role === 'super_admin'
            ? () => {
                setActiveNav('website');
                setViewMode('portal');
              }
            : undefined
        }
        onBackHome={handleBackToPublicHome}
      />
    );
  }

  if (viewMode !== 'portal' || !isAuthorizedPortalUser) {
    return (
      <div className="uprf-page-enter">
        <HomeLandingPage
          activeOrgSlug={activeOrgSlug}
          onSelectOrganization={handleSelectOrganization}
          onOpenStaffAccess={handleOpenStaffAccess}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <img
            src="/icon.svg"
            alt="UPRF Emblem"
            className="h-8 w-8 rounded-lg shrink-0"
          />
          <span className="font-display text-sm font-bold tracking-normal text-[#1e3a5f] whitespace-nowrap truncate">
            {copy.brandTitle}
          </span>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex-1 space-y-1 px-3 py-4"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  if (item.id !== 'cases') setSelectedCaseId(null);
                }}
                className={`uprf-nav-item flex w-full min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1e3a5f] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <PWAInstallButton lang={lang} />
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-500">
              {copy.activeOperator}
            </p>
            {currentUser ? (
              <>
                <p className="mt-0.5 text-xs font-semibold text-slate-900 truncate">
                  {lang === 'ne' ? currentUser.nameNe : currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {currentUser.staffCode} · {ROLE_LABELS[currentUser.role][lang]}
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-xs font-medium text-slate-700">
                {firebaseUser?.email || copy.notSignedIn}
              </p>
            )}
            {firebaseUser ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1e3a5f] hover:underline"
                >
                  <LogOut className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.signOut}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('home')}
                  className="text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:underline"
                >
                  {lang === 'ne' ? 'मुख्य पृष्ठ' : 'Home'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignInGoogle()}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#1e3a5f] hover:underline"
              >
                <LogIn className="h-3 w-3" aria-hidden="true" />
                <span>{copy.signInGoogle}</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col lg:pl-64 pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="UPRF"
              className="h-7 w-7 rounded-md lg:hidden shrink-0"
            />
            <h1 className="font-display text-sm font-semibold text-slate-900 truncate sm:text-base">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher EN / ने */}
            <div
              role="group"
              aria-label="Language toggle"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[32px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ne')}
                className={`min-h-[32px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  lang === 'ne'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                नेपाली
              </button>
            </div>

            {/* Calendar Switcher BS / AD */}
            <div
              role="group"
              aria-label="Calendar system toggle"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setCalendarSystem('BS')}
                className={`min-h-[32px] rounded-md px-2 text-xs font-mono font-medium transition-colors whitespace-nowrap ${
                  calendarSystem === 'BS'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                BS
              </button>
              <button
                type="button"
                onClick={() => setCalendarSystem('AD')}
                className={`min-h-[32px] rounded-md px-2 text-xs font-mono font-medium transition-colors whitespace-nowrap ${
                  calendarSystem === 'AD'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AD
              </button>
            </div>

            {/* Offline Simulation / Connectivity Indicator */}
            <button
              type="button"
              onClick={() => setSimulatedOffline((prev) => !prev)}
              aria-pressed={simulatedOffline}
              title={
                isOnline
                  ? 'Click to simulate offline data entry'
                  : 'Click to return online and auto-sync'
              }
              className={`hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isOnline ? copy.onlineLabel : copy.offlineLabel}</span>
            </button>

            {state.syncQueue.length > 0 && isOnline && currentUser && (
              <button
                type="button"
                onClick={() => void runSync()}
                disabled={isSyncing}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-amber-600 px-2.5 text-xs font-medium text-white hover:bg-amber-700 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="font-mono">{syncCountDisplay}</span>
              </button>
            )}

            {/* Primary CTA */}
            {canRegister && (
              <button
                type="button"
                onClick={() => setIsRegisterOpen(true)}
                className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162d4a] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{copy.registerVictim}</span>
              </button>
            )}
          </div>
        </header>

        {authError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-6 py-2 text-xs font-medium text-red-700"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError('')}
              className="font-semibold underline"
            >
              {lang === 'ne' ? 'बन्द गर्नुहोस्' : 'Dismiss'}
            </button>
          </div>
        )}

        {portalError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs font-medium text-amber-900"
          >
            <span>{portalError}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSignInGoogle()}
                className="font-semibold text-[#1e3a5f] underline"
              >
                {lang === 'ne' ? 'पुनः प्रमाणीकरण' : 'Re-sign in'}
              </button>
              <button
                type="button"
                onClick={() => setPortalError('')}
                className="font-semibold underline"
              >
                {lang === 'ne' ? 'हटाउनुहोस्' : 'Dismiss'}
              </button>
            </div>
          </div>
        )}

        {isFirebaseLive &&
          (authStatus === 'not_invited' || authStatus === 'deactivated') && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs font-medium text-amber-900"
            >
              <span>
                {authStatus === 'not_invited'
                  ? lang === 'ne'
                    ? `${firebaseUser?.email} यो संगठनमा आमन्त्रित छैन। कृपया प्रशासकलाई तपाईंको इमेल थप्न भन्नुहोस्।`
                    : `${firebaseUser?.email} is not registered in the organization directory. Contact your Administrator to be added.`
                  : lang === 'ne'
                  ? `तपाईंको खाता (${firebaseUser?.email}) प्रशासकद्वारा निष्क्रिय पारिएको छ।`
                  : `Your staff account (${firebaseUser?.email}) is currently deactivated.`}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="underline font-semibold"
              >
                {copy.signOut}
              </button>
            </div>
          )}

        {/* Mobile Connectivity Bar when offline or pending sync */}
        {(!isOnline || state.syncQueue.length > 0) && (
          <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:hidden">
            <span className="font-medium">
              {!isOnline
                ? `${copy.offlineLabel} · ${syncCountDisplay} ${copy.pendingSync}`
                : `${syncCountDisplay} ${copy.pendingSync}`}
            </span>
            <button
              type="button"
              onClick={() =>
                !isOnline ? setSimulatedOffline(false) : void runSync()
              }
              className="font-semibold underline whitespace-nowrap"
            >
              {!isOnline ? copy.onlineLabel : copy.syncNow}
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="uprf-animated-view mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeNav === 'dashboard' && (
            <DashboardView
              state={scopedState}
              lang={lang}
              calendarSystem={calendarSystem}
              isOnline={isOnline}
              isSyncing={isSyncing}
              firebaseUserEmail={firebaseUser?.email ?? null}
              onSignInGoogle={() => void handleSignInGoogle()}
              onSignOut={() => void handleSignOut()}
              onSyncNow={() => void runSync()}
              onSelectCase={(id) => {
                setSelectedCaseId(id);
                setActiveNav('cases');
              }}
              onNavigateCases={() => {
                setSelectedCaseId(null);
                setActiveNav('cases');
              }}
              onOpenRegister={() => setIsRegisterOpen(true)}
              canRegister={canRegister}
            />
          )}

          {activeNav === 'cases' && !selectedCase && (
            <CasesDirectoryView
              state={scopedState}
              lang={lang}
              calendarSystem={calendarSystem}
              onSelectCase={(id) => setSelectedCaseId(id)}
              onOpenRegister={() => setIsRegisterOpen(true)}
              canRegister={canRegister}
              hasMoreCases={hasMoreCases}
              loadingMoreCases={loadingMoreCases}
              onLoadMoreCases={() => void handleLoadMoreCases()}
            />
          )}

          {activeNav === 'cases' && selectedCase && (
            <CaseDetailView
              key={selectedCase.id}
              victimCase={selectedCase}
              state={scopedState}
              currentUser={currentUser}
              lang={lang}
              calendarSystem={calendarSystem}
              onBack={() => setSelectedCaseId(null)}
              onUpdateStage={handleUpdateStage}
              onAddLender={handleAddLender}
              onAddTransaction={handleAddTransaction}
              onAddCollateral={handleAddCollateral}
              onUpdateCollateralStatus={handleUpdateCollateralStatus}
              onAddDocument={handleAddDocument}
              onToggleVerifyDocument={handleToggleVerifyDocument}
              onAddInvestigation={handleAddInvestigation}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              state={scopedState}
              currentUser={currentUser}
              lang={lang}
              calendarSystem={calendarSystem}
              onExportAudit={handleExportAudit}
            />
          )}

          {activeNav === 'website' && (
            <WebsiteCmsView
              currentUser={currentUser}
              isAdmin={currentUser?.role === 'super_admin' || firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL}
              adminEmail={firebaseUser?.email ?? null}
              onPreviewSite={handleBackToPublicHome}
            />
          )}

          {activeNav === 'admin' && (
            <AdminRbacView
              state={scopedState}
              currentUser={currentUser}
              firebaseUserEmail={firebaseUser?.email ?? null}
              authStatus={authStatus}
              isFirebaseLive={isFirebaseLive}
              lang={lang}
              calendarSystem={calendarSystem}
              onSignInGoogle={() => void handleSignInGoogle()}
              onSignOut={() => void handleSignOut()}
              onCreateStaffInvite={handleCreateStaffInvite}
              onChangeUserRole={handleChangeUserRole}
              onToggleUserPermission={handleToggleUserPermission}
              onUpdateDistrictAccess={handleUpdateDistrictAccess}
              onToggleUserActive={handleToggleUserActive}
              hasMoreAuditLogs={hasMoreAuditLogs}
              loadingMoreAuditLogs={loadingMoreAuditLogs}
              onLoadMoreAuditLogs={() => void handleLoadMoreAuditLogs()}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (64px) */}
      <nav
        aria-label="Mobile navigation"
        className={`fixed bottom-0 left-0 right-0 z-40 grid h-16 ${
          navItems.length >= 5 ? 'grid-cols-5' : 'grid-cols-4'
        } border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveNav(item.id);
                if (item.id !== 'cases') setSelectedCaseId(null);
              }}
              className={`uprf-mobile-nav-item flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#1e3a5f] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-[78px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Victim Registration Modal */}
      <VictimRegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onSubmit={handleRegisterVictim}
        lang={lang}
        calendarSystem={calendarSystem}
        defaultOfficerId={currentUser?.uid || ''}
        defaultOfficerName={currentUser?.name || 'Staff Operator'}
        allowedDistricts={
          currentUser?.districtAccessMode === 'selected_districts'
            ? currentUser.allowedDistricts
            : undefined
        }
      />
    </div>
  );
}
