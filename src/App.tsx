import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Bell,
  Check,
  Copy,
  Eye,
  KeyRound,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AdminNotification,
  Language,
  StaffInvite,
  StaffUser,
} from './types';
import {
  auth,
  formatFirestoreFriendlyError,
  getFriendlyGoogleAuthError,
  googleProvider,
} from './firebase/config';
import {
  ensureStaffUserProfile,
  markAdminNotificationReadInFirestore,
  requestAdminVerificationCodeInFirestore,
  subscribeToAdminNotifications,
  subscribeToStaffInvites,
  subscribeToStaffUsers,
  verifyStaffAccessCodeInFirestore,
} from './services/firestoreSync';
import { PWAInstallButton } from './components/PWAInstallButton';
import type { CmsTabId } from './components/WebsiteCmsView';
import { HomeLandingPage } from './components/HomeLandingPage';
import {
  getOrganizationBySlug,
  type OrganizationSlug,
} from './data/organizationsContent';
import {
  DEFAULT_ORGANIZATIONS,
  DEFAULT_PORTAL_ARCHIVES,
  DEFAULT_PORTAL_ARTICLES,
  DEFAULT_PORTAL_GALLERY,
  DEFAULT_PORTAL_PUBLICATIONS,
  DEFAULT_SOLIDARITY_CAMPAIGNS,
} from './data/defaultPortalRegistry';
import {
  filterItemsForPortal,
  loadMultiTenantPublicData,
} from './services/multiTenantStore';
import {
  buildPortalUrl,
  isPreviewDeployment,
  resolveTenantFromLocation,
  sanitizeSubdomain,
} from './services/tenantResolver';
import type { MultiTenantDataset } from './types/multiTenant';
import { PreviewPortalSwitcher } from './components/portal/PreviewPortalSwitcher';

const OrganizationPortalView = lazy(() =>
  import('./components/portal/OrganizationPortalView').then((mod) => ({
    default: mod.OrganizationPortalView,
  }))
);

const WebsiteCmsView = lazy(() =>
  import('./components/WebsiteCmsView').then((mod) => ({
    default: mod.WebsiteCmsView,
  }))
);

const StaffLoginView = lazy(() =>
  import('./components/StaffLoginView').then((mod) => ({
    default: mod.StaffLoginView,
  }))
);

type AuthStatus =
  | 'signed_out'
  | 'authorized'
  | 'needs_verification'
  | 'not_invited'
  | 'deactivated'
  | 'unauthorized_role';

const BOOTSTRAPPED_ADMIN_EMAIL = 'myofficework026@gmail.com';

function isCmsLoginHash(hash: string): boolean {
  return hash === '#staff-login' || hash === '#cms-login';
}

export default function App() {
  const [lang, setLang] = useState<Language>('ne');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [liveStaffProfile, setLiveStaffProfile] = useState<StaffUser | null>(
    null
  );
  const [authStatus, setAuthStatus] = useState<AuthStatus>('signed_out');
  const [authError, setAuthError] = useState<string>('');
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [popupBlocked, setPopupBlocked] = useState<boolean>(false);
  const [portalError, setPortalError] = useState<string>('');

  // Two-step security verification state
  const [verifyingCode, setVerifyingCode] = useState<boolean>(false);
  const [verificationError, setVerificationError] = useState<string>('');
  const [requestingCode, setRequestingCode] = useState<boolean>(false);
  const [codeRequestedNotice, setCodeRequestedNotice] = useState<string>('');

  // Admin staff & security notification state
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<
    AdminNotification[]
  >([]);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const [copiedNotifId, setCopiedNotifId] = useState<string | null>(null);
  const [requestedCmsTab, setRequestedCmsTab] = useState<CmsTabId | null>(null);

  const isEmbeddedFrame = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const [portalDataset, setPortalDataset] = useState<MultiTenantDataset>({
    organizations: DEFAULT_ORGANIZATIONS,
    articles: DEFAULT_PORTAL_ARTICLES,
    archives: DEFAULT_PORTAL_ARCHIVES,
    publications: DEFAULT_PORTAL_PUBLICATIONS,
    galleryItems: DEFAULT_PORTAL_GALLERY,
    solidarityCampaigns: DEFAULT_SOLIDARITY_CAMPAIGNS,
    source: 'fallback',
  });

  const [activeSubdomain, setActiveSubdomain] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const t = resolveTenantFromLocation(window.location);
    return t.mode === 'org' ? t.subdomain : null;
  });

  const [viewMode, setViewMode] = useState<'home' | 'staff_login' | 'portal'>(
    () => {
      if (typeof window === 'undefined') return 'home';
      const t = resolveTenantFromLocation(window.location);
      if (t.mode === 'cms') return 'staff_login';
      return isCmsLoginHash(window.location.hash) ? 'staff_login' : 'home';
    }
  );

  const [activeOrgSlug, setActiveOrgSlug] = useState<OrganizationSlug | null>(
    () => {
      if (typeof window === 'undefined') return null;
      const hash = window.location.hash;
      if (hash.startsWith('#org/')) {
        const org = getOrganizationBySlug(hash.replace('#org/', ''));
        return org ? org.slug : null;
      }
      return null;
    }
  );

  const reloadPortalDataset = useCallback(async () => {
    const data = await loadMultiTenantPublicData();
    setPortalDataset(data);
  }, []);

  useEffect(() => {
    void reloadPortalDataset();
  }, [reloadPortalDataset]);

  useEffect(() => {
    const syncTenant = () => {
      const t = resolveTenantFromLocation(window.location);
      if (t.mode === 'cms') {
        setActiveSubdomain(null);
        setViewMode((prev) => (prev === 'portal' ? 'portal' : 'staff_login'));
      } else if (t.mode === 'org') {
        setActiveSubdomain(t.subdomain);
        setViewMode('home');
      } else {
        setActiveSubdomain(null);
      }
    };
    window.addEventListener('popstate', syncTenant);
    return () => window.removeEventListener('popstate', syncTenant);
  }, []);

  const activeSubdomainOrg = useMemo(() => {
    if (!activeSubdomain) return null;
    return (
      portalDataset.organizations.find(
        (o) =>
          o.subdomain.toLowerCase() === activeSubdomain.toLowerCase() ||
          o.slug.toLowerCase() === activeSubdomain.toLowerCase()
      ) ?? null
    );
  }, [activeSubdomain, portalDataset.organizations]);

  const isFirebaseLive = Boolean(authReady && firebaseUser?.emailVerified);
  const isBootstrappedAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  const isAuthorizedCmsAdmin = Boolean(
    isFirebaseLive &&
      authStatus === 'authorized' &&
      liveStaffProfile &&
      (isBootstrappedAdmin ||
        (liveStaffProfile.role === 'super_admin' &&
          liveStaffProfile.cmsVerified === true))
  );

  const effectiveLoginStatus: AuthStatus =
    isFirebaseLive &&
    authStatus === 'authorized' &&
    !isAuthorizedCmsAdmin
      ? 'unauthorized_role'
      : authStatus;

  const unreadNotifications = useMemo(
    () => adminNotifications.filter((n) => !n.read),
    [adminNotifications]
  );

  // Sync URL hash for organization detail pages and CMS login route
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (isCmsLoginHash(hash)) {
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

  const evaluateUserAccess = useCallback(
    async (user: User, promoteToPortal = true) => {
      const result = await ensureStaffUserProfile(user);
      const isBootEmail =
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
      const hasCmsPrivilege =
        result.authStatus === 'authorized' &&
        Boolean(result.profile) &&
        (isBootEmail ||
          (result.profile?.role === 'super_admin' &&
            result.profile?.cmsVerified === true));

      setLiveStaffProfile(result.profile);
      if (result.authStatus === 'authorized' && !hasCmsPrivilege) {
        setAuthStatus('unauthorized_role');
      } else {
        setAuthStatus(result.authStatus);
      }

      if (hasCmsPrivilege && promoteToPortal) {
        setViewMode((prev) =>
          prev === 'staff_login' || prev === 'portal' ? 'portal' : prev
        );
      } else if (result.authStatus === 'needs_verification') {
        setViewMode((prev) => (prev === 'portal' ? 'staff_login' : prev));
      }
    },
    []
  );

  // Listen for Firebase Authentication state changes (CMS Admin Gate)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        setAuthError('');
        setPortalError('');
        setVerificationError('');
        setCodeRequestedNotice('');
        try {
          await evaluateUserAccess(user, true);
        } catch (err) {
          const formatted = formatFirestoreFriendlyError(err, lang);
          setAuthError(formatted.message);
          setPortalError(formatted.message);
        }
      } else {
        setLiveStaffProfile(null);
        setAuthStatus('signed_out');
        setStaffUsers([]);
        setStaffInvites([]);
        setAdminNotifications([]);
        if (user && !user.emailVerified) {
          setAuthError(
            lang === 'ne'
              ? 'तपाईंको Google खाताको इमेल प्रमाणित (verified) छैन। कृपया प्रमाणित Google खाता प्रयोग गर्नुहोस्।'
              : 'Your Google account email is not verified. Please sign in with a verified Google account.'
          );
        }
        setViewMode((prev) => (prev === 'staff_login' ? 'staff_login' : 'home'));
      }
    });
    return () => unsub();
  }, [lang, evaluateUserAccess]);

  // Subscribe to staff directory & admin security notifications only when authorized
  useEffect(() => {
    if (!isAuthorizedCmsAdmin || !firebaseUser?.uid) {
      setStaffUsers([]);
      setStaffInvites([]);
      setAdminNotifications([]);
      return;
    }

    const uid = firebaseUser.uid;
    const onListenerErr = (err: Error) => {
      setPortalError(formatFirestoreFriendlyError(err, lang).message);
    };

    const unsubUsers = subscribeToStaffUsers(
      uid,
      true,
      setStaffUsers,
      onListenerErr
    );
    const unsubInvites = subscribeToStaffInvites(
      uid,
      true,
      setStaffInvites,
      onListenerErr
    );
    const unsubNotifs = subscribeToAdminNotifications(
      setAdminNotifications,
      onListenerErr
    );

    return () => {
      unsubUsers();
      unsubInvites();
      unsubNotifs();
    };
  }, [isAuthorizedCmsAdmin, firebaseUser?.uid, lang]);

  const handleSignInGoogle = useCallback(async () => {
    if (isSigningIn) return;
    setAuthError('');
    setPortalError('');
    setVerificationError('');
    setCodeRequestedNotice('');
    setPopupBlocked(false);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      // Do not force viewMode='portal' here; onAuthStateChanged routes to portal ONLY if verified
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
  }, [isSigningIn, lang]);

  const handleVerifyAccessCode = useCallback(
    async (enteredCode: string) => {
      if (!firebaseUser || !liveStaffProfile?.inviteId || verifyingCode) {
        return;
      }
      setVerificationError('');
      setVerifyingCode(true);
      try {
        await verifyStaffAccessCodeInFirestore({
          uid: firebaseUser.uid,
          inviteId: liveStaffProfile.inviteId,
          codeAttempt: enteredCode,
        });
        await evaluateUserAccess(firebaseUser, true);
        setViewMode('portal');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'INVALID_CODE_FORMAT') {
          setVerificationError('कृपया ठीक ६ अङ्कको सुरक्षा नम्बर प्रविष्ट गर्नुहोस्।');
        } else if (msg === 'INVALID_OR_EXPIRED_VERIFICATION_CODE') {
          setVerificationError(
            'तपाईंले प्रविष्ट गर्नुभएको ६-अङ्कको सुरक्षा नम्बर मिलेन वा म्याद सकिएको छ। कृपया एडमिनसँग सही नम्बर सोधेर पुनः प्रयास गर्नुहोस्।'
          );
        } else {
          setVerificationError(formatFirestoreFriendlyError(err, lang).message);
        }
      } finally {
        setVerifyingCode(false);
      }
    },
    [firebaseUser, liveStaffProfile?.inviteId, verifyingCode, evaluateUserAccess, lang]
  );

  const handleRequestAdminCode = useCallback(async () => {
    if (
      !firebaseUser ||
      !firebaseUser.email ||
      !liveStaffProfile?.inviteId ||
      requestingCode
    ) {
      return;
    }
    setRequestingCode(true);
    setVerificationError('');
    setCodeRequestedNotice('');
    try {
      await requestAdminVerificationCodeInFirestore({
        uid: firebaseUser.uid,
        inviteId: liveStaffProfile.inviteId,
        staffEmail: firebaseUser.email,
        staffName: liveStaffProfile.nameNe || liveStaffProfile.name,
      });
      setCodeRequestedNotice(
        'एडमिनको CMS पोर्टलमा सूचना पठाइएको छ। एडमिनले पठाउनुभएको ६-अङ्कको सुरक्षा नम्बर माथि राख्नुहोस्।'
      );
    } catch (err) {
      setVerificationError(formatFirestoreFriendlyError(err, lang).message);
    } finally {
      setRequestingCode(false);
    }
  }, [firebaseUser, liveStaffProfile, requestingCode, lang]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setLiveStaffProfile(null);
    setAuthStatus('signed_out');
    setAuthError('');
    setVerificationError('');
    setCodeRequestedNotice('');
    setPopupBlocked(false);
    setPortalError('');
    setNotifOpen(false);
    setViewMode('home');
    if (isCmsLoginHash(window.location.hash)) {
      window.history.replaceState(null, '', '#top');
    }
  }, []);

  const handleSelectOrganization = (slug: OrganizationSlug | null) => {
    setActiveOrgSlug(slug);
    setViewMode('home');
    if (slug) {
      window.history.replaceState(null, '', `#org/${slug}`);
    } else if (
      window.location.hash.startsWith('#org/') ||
      isCmsLoginHash(window.location.hash)
    ) {
      window.history.replaceState(null, '', '#top');
    }
  };

  const handleOpenOrgPortal = useCallback((subdomain: string) => {
    const clean = sanitizeSubdomain(subdomain);
    if (!clean) return;
    if (!isPreviewDeployment()) {
      window.location.href = buildPortalUrl(clean, '/');
      return;
    }
    setActiveSubdomain(clean);
    setActiveOrgSlug(null);
    setViewMode('home');
    window.history.pushState(null, '', `/?tenant=${encodeURIComponent(clean)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenCmsAccess = () => {
    if (isAuthorizedCmsAdmin) {
      setViewMode('portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!isPreviewDeployment()) {
      window.location.href = buildPortalUrl('cms', '/');
      return;
    }
    setActiveSubdomain(null);
    setViewMode('staff_login');
    window.history.pushState(null, '', '/?tenant=cms#cms-login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToPublicHome = () => {
    if (!isPreviewDeployment() && activeSubdomain) {
      window.location.href = buildPortalUrl('hub', '/');
      return;
    }
    setViewMode('home');
    setActiveOrgSlug(null);
    setActiveSubdomain(null);
    setNotifOpen(false);
    window.history.pushState(null, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyNotifCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedNotifId(id);
      setTimeout(
        () => setCopiedNotifId((prev) => (prev === id ? null : prev)),
        2000
      );
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  if (viewMode === 'staff_login' && !isAuthorizedCmsAdmin) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm font-medium text-slate-600">
              {lang === 'ne' ? 'सुरक्षित लगइन खुल्दैछ...' : 'Loading secure login...'}
            </div>
          }
        >
          <StaffLoginView
            isSignedIn={Boolean(isFirebaseLive)}
            isAuthorizedCmsAdmin={isAuthorizedCmsAdmin}
            firebaseUserEmail={firebaseUser?.email ?? null}
            authStatus={effectiveLoginStatus}
            authError={authError}
            isSigningIn={isSigningIn}
            isEmbeddedFrame={isEmbeddedFrame}
            popupBlocked={popupBlocked}
            verifyingCode={verifyingCode}
            verificationError={verificationError}
            requestingCode={requestingCode}
            codeRequestedNotice={codeRequestedNotice}
            onVerifyAccessCode={(code) => void handleVerifyAccessCode(code)}
            onRequestAdminCode={() => void handleRequestAdminCode()}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignOut={() => void handleSignOut()}
            onEnterWebsiteCms={() => setViewMode('portal')}
            onBackHome={handleBackToPublicHome}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  if (viewMode !== 'portal' || !isAuthorizedCmsAdmin) {
    return (
      <MotionConfig reducedMotion="user">
        <AnimatePresence mode="wait" initial={false}>
          {activeSubdomainOrg ? (
            <motion.div
              key={`org-${activeSubdomainOrg.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <PreviewPortalSwitcher
                organizations={portalDataset.organizations}
                activeMode="org"
                activeSubdomain={activeSubdomainOrg.subdomain}
                onSelectHub={handleBackToPublicHome}
                onSelectOrg={handleOpenOrgPortal}
                onSelectCms={handleOpenCmsAccess}
              />
              <Suspense
                fallback={
                  <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 text-sm font-medium text-stone-600">
                    पोर्टल लोड हुँदैछ...
                  </div>
                }
              >
                <OrganizationPortalView
                  org={activeSubdomainOrg}
                  allOrganizations={portalDataset.organizations}
                  articles={filterItemsForPortal(portalDataset.articles, activeSubdomainOrg.id)}
                  archives={filterItemsForPortal(portalDataset.archives, activeSubdomainOrg.id)}
                  publications={filterItemsForPortal(portalDataset.publications, activeSubdomainOrg.id)}
                  galleryItems={filterItemsForPortal(portalDataset.galleryItems, activeSubdomainOrg.id)}
                  onBackToHub={handleBackToPublicHome}
                  onSwitchOrg={handleOpenOrgPortal}
                />
              </Suspense>
            </motion.div>
          ) : (
            <motion.div
              key="uprf-hub"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <PreviewPortalSwitcher
                organizations={portalDataset.organizations}
                activeMode="hub"
                activeSubdomain={null}
                onSelectHub={handleBackToPublicHome}
                onSelectOrg={handleOpenOrgPortal}
                onSelectCms={handleOpenCmsAccess}
              />
              <HomeLandingPage
                activeOrgSlug={activeOrgSlug}
                portalDataset={portalDataset}
                onSelectOrganization={handleSelectOrganization}
                onOpenOrgPortal={handleOpenOrgPortal}
                onOpenStaffAccess={handleOpenCmsAccess}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Dedicated Secure CMS Studio Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icon.svg"
              alt="UPRF Emblem"
              className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white p-0.5"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#1e3a5f] sm:text-base">
                UPRF Nepal — Website CMS Studio
              </p>
              <p className="hidden items-center gap-1.5 truncate text-[11px] font-medium text-slate-500 sm:flex">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>
                  {liveStaffProfile?.nameNe || liveStaffProfile?.name || 'CMS Admin'} ·{' '}
                  {firebaseUser?.email}
                </span>
              </p>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-2">
            {/* Admin Security Notification Bell */}
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="सुरक्षा सूचनाहरू"
              className="relative inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Bell className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
              <span className="hidden md:inline">सूचना</span>
              {unreadNotifications.length > 0 && (
                <span className="inline-flex min-w-[18px] items-center justify-center rounded-md bg-[#991b1b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadNotifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                role="dialog"
                aria-label="एडमिन सुरक्षा सूचनाहरू"
                className="absolute right-0 top-12 z-40 w-[330px] max-w-[90vw] rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <KeyRound className="h-3.5 w-3.5 text-[#991b1b]" />
                    <span>स्टाफ सुरक्षा नम्बर सूचनाहरू</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="बन्द गर्नुहोस्"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {adminNotifications.length === 0 ? (
                  <p className="py-3 text-xs text-slate-500">
                    अहिले कुनै सुरक्षा सूचना छैन।
                  </p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {adminNotifications.slice(0, 6).map((notif) => (
                      <div
                        key={notif.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          notif.read
                            ? 'border-slate-200 bg-white'
                            : 'border-amber-300 bg-amber-50'
                        }`}
                      >
                        <p className="font-semibold text-slate-900">
                          {notif.type === 'code_requested'
                            ? `कोड अनुरोध: ${notif.staffName}`
                            : `नयाँ पहुँच नम्बर: ${notif.staffName}`}
                        </p>
                        <p className="truncate text-[11px] text-slate-600">
                          {notif.staffEmail}
                        </p>
                        {notif.verificationCode && (
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-sm font-extrabold tracking-widest text-[#1e3a5f]">
                              {notif.verificationCode}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyNotifCode(
                                    notif.id,
                                    notif.verificationCode
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                              >
                                {copiedNotifId === notif.id ? (
                                  <Check className="h-3 w-3 text-emerald-700" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                <span>
                                  {copiedNotifId === notif.id ? 'कपी भयो' : 'कपी'}
                                </span>
                              </button>
                              {!notif.read && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void markAdminNotificationReadInFirestore(
                                      notif.id
                                    )
                                  }
                                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                                >
                                  पढियो
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setRequestedCmsTab('staff_access');
                    setNotifOpen(false);
                  }}
                  className="mt-3 w-full rounded-lg bg-[#1e3a5f] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162d4a]"
                >
                  स्टाफ पहुँच र सुरक्षा केन्द्र खोल्नुहोस्
                </button>
              </div>
            )}

            {/* Language Switcher NE / EN */}
            <div
              role="group"
              aria-label="Language toggle"
              className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('ne')}
                className={`min-h-[30px] rounded-md px-2 text-xs font-semibold transition-colors ${
                  lang === 'ne'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                नेपाली
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[30px] rounded-md px-2 text-xs font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <div className="hidden md:block">
              <PWAInstallButton lang={lang} />
            </div>

            <button
              type="button"
              onClick={handleBackToPublicHome}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">सार्वजनिक साइट हेर्नुहोस्</span>
              <span className="sm:hidden">वेबसाइट</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>साइन आउट</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Unread Security Number Banner for Admins */}
      {unreadNotifications.length > 0 && (
        <div
          role="status"
          className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950 sm:px-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound className="h-4 w-4 shrink-0 text-[#991b1b]" aria-hidden="true" />
            <span>
              {unreadNotifications[0].type === 'code_requested'
                ? `${unreadNotifications[0].staffName} (${unreadNotifications[0].staffEmail}) ले नयाँ सुरक्षा नम्बर अनुरोध गर्नुभएको छ।`
                : `नयाँ स्टाफ सुरक्षा नम्बर (${unreadNotifications[0].staffName} · ${unreadNotifications[0].staffEmail}): `}
            </span>
            {unreadNotifications[0].verificationCode && (
              <span className="rounded border border-amber-400 bg-white px-2 py-0.5 font-mono text-sm font-extrabold tracking-widest text-[#1e3a5f]">
                {unreadNotifications[0].verificationCode}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setRequestedCmsTab('staff_access')}
            className="font-bold text-[#1e3a5f] underline"
          >
            स्टाफ पहुँच र सूचना हेर्नुहोस्
          </button>
        </div>
      )}

      {authError && (
        <div
          role="alert"
          className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-800 sm:px-6"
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
          className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 sm:px-6"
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm font-medium text-slate-600">
              {lang === 'ne' ? 'CMS स्टुडियो लोड हुँदैछ...' : 'Loading CMS Studio...'}
            </div>
          }
        >
          <WebsiteCmsView
            currentUser={liveStaffProfile}
            isAdmin={isAuthorizedCmsAdmin}
            adminEmail={firebaseUser?.email ?? null}
            staffUsers={staffUsers}
            staffInvites={staffInvites}
            adminNotifications={adminNotifications}
            portalDataset={portalDataset}
            onRefreshPortalDataset={reloadPortalDataset}
            onOpenPortalPreview={handleOpenOrgPortal}
            requestedTab={requestedCmsTab}
            onClearRequestedTab={() => setRequestedCmsTab(null)}
            onPreviewSite={handleBackToPublicHome}
          />
        </Suspense>
      </main>
    </div>
  );
}
