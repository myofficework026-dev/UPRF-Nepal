import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserX,
} from 'lucide-react';
import type { AdminNotification, StaffInvite, StaffUser } from '../../types';
import { formatFirestoreFriendlyError } from '../../firebase/config';
import {
  deleteAdminNotificationInFirestore,
  grantCmsStaffAccessInFirestore,
  markAdminNotificationReadInFirestore,
  regenerateStaffVerificationCodeInFirestore,
  toggleCmsStaffActiveInFirestore,
} from '../../services/firestoreSync';

interface Props {
  currentUser: StaffUser | null;
  adminEmail: string | null;
  staffUsers: StaffUser[];
  staffInvites: StaffInvite[];
  adminNotifications: AdminNotification[];
  onNotify?: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'myofficework026@gmail.com';

export const CmsStaffAccessPanel: React.FC<Props> = ({
  currentUser,
  adminEmail,
  staffUsers,
  staffInvites,
  adminNotifications,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [nameNe, setNameNe] = useState('');
  const [email, setEmail] = useState('');
  const [staffCode, setStaffCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastIssued, setLastIssued] = useState<{
    name: string;
    email: string;
    code: string;
  } | null>(null);

  const actorUid = currentUser?.uid ?? '';
  const normalizedActorEmail = (adminEmail || currentUser?.email || '')
    .trim()
    .toLowerCase();

  const suggestedCode = useMemo(() => {
    const count = Math.max(staffInvites.length, staffUsers.length) + 1;
    return `UPRF-${String(count).padStart(3, '0')}`;
  }, [staffInvites.length, staffUsers.length]);

  const userByUid = useMemo(() => {
    const map = new Map<string, StaffUser>();
    for (const u of staffUsers) {
      map.set(u.uid, u);
    }
    return map;
  }, [staffUsers]);

  const unreadCount = useMemo(
    () => adminNotifications.filter((n) => !n.read).length,
    [adminNotifications]
  );

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onNotify?.(`सुरक्षा नम्बर: ${code}`, 'info');
    }
  };

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actorUid) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanCode = (staffCode.trim() || suggestedCode).replace(
      /[^a-zA-Z0-9_-]/g,
      '-'
    );

    if (!cleanName) {
      onNotify?.('कृपया नयाँ स्टाफको नाम राख्नुहोस्।', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      onNotify?.('कृपया मान्य Google इमेल ठेगाना राख्नुहोस्।', 'error');
      return;
    }
    if (cleanEmail === normalizedActorEmail) {
      onNotify?.(
        'तपाईंले आफ्नै खातामा होइन, अन्य स्टाफको Google इमेलमा पहुँच दिन सक्नुहुन्छ।',
        'error'
      );
      return;
    }
    if (cleanEmail === BOOTSTRAPPED_ADMIN_EMAIL) {
      onNotify?.('मुख्य एडमिन खाता पहिले नै स्थायी रूपमा अधिकृत छ।', 'info');
      return;
    }

    setSubmitting(true);
    try {
      const res = await grantCmsStaffAccessInFirestore({
        email: cleanEmail,
        name: cleanName,
        nameNe: nameNe.trim() || cleanName,
        staffCode: cleanCode,
        actorUid,
      });
      setLastIssued({
        name: cleanName,
        email: cleanEmail,
        code: res.verificationCode,
      });
      setName('');
      setNameNe('');
      setEmail('');
      setStaffCode('');
      onNotify?.(
        `${cleanName} (${cleanEmail}) का लागि CMS पहुँच सिर्जना भयो। सुरक्षा नम्बर: ${res.verificationCode}`,
        'success'
      );
    } catch (err) {
      onNotify?.(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegenerateCode = async (inv: StaffInvite) => {
    if (!actorUid) return;
    setBusyId(inv.id);
    try {
      const res = await regenerateStaffVerificationCodeInFirestore({
        inviteId: inv.id,
        staffEmail: inv.email,
        staffName: inv.nameNe || inv.name,
        actorUid,
        linkedUid: inv.linkedUid,
      });
      setLastIssued({
        name: inv.nameNe || inv.name,
        email: inv.email,
        code: res.verificationCode,
      });
      onNotify?.(
        `${inv.email} का लागि नयाँ ६-अङ्कको सुरक्षा नम्बर जारी गरियो: ${res.verificationCode}`,
        'success'
      );
    } catch (err) {
      onNotify?.(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (inv: StaffInvite, nextActive: boolean) => {
    if (!actorUid) return;
    setBusyId(inv.id);
    setConfirmRevokeId(null);
    try {
      await toggleCmsStaffActiveInFirestore({
        inviteId: inv.id,
        linkedUid: inv.linkedUid,
        active: nextActive,
        actorUid,
      });
      onNotify?.(
        nextActive
          ? `${inv.email} को CMS पहुँच पुनः खोलियो। प्रवेश गर्न नयाँ सुरक्षा नम्बर जारी गर्नुहोस्।`
          : `${inv.email} को CMS पहुँच बन्द गरिएको छ।`,
        nextActive ? 'success' : 'info'
      );
    } catch (err) {
      onNotify?.(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkRead = async (notifId: string) => {
    try {
      await markAdminNotificationReadInFirestore(notifId);
    } catch (err) {
      onNotify?.(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    }
  };

  const handleDeleteNotification = async (notifId: string) => {
    try {
      await deleteAdminNotificationInFirestore(notifId);
    } catch (err) {
      onNotify?.(formatFirestoreFriendlyError(err, 'ne').message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Security Explanation */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                स्टाफ CMS पहुँच र २-चरणीय सुरक्षा नम्बर प्रणाली
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                यहाँबाट अन्य स्टाफलाई Website CMS पोर्टल चलाउने पहुँच दिन सक्नुहुन्छ। पहुँच दिएपछि प्रणालीले ६-अङ्कको गोप्य सुरक्षा नम्बर तयार पारी एडमिन सूचनामा देखाउँछ — नयाँ स्टाफले त्यो नम्बर प्रविष्ट गरेपछि मात्र CMS पोर्टल खुल्छ।
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            अपठित सूचना: {unreadCount}
          </div>
        </div>
      </div>

      {/* Latest Generated Code Banner */}
      {lastIssued && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>सुरक्षा प्रमाणीकरण नम्बर तयार भयो</span>
              </p>
              <p className="text-sm font-semibold">
                {lastIssued.name} ({lastIssued.email})
              </p>
              <p className="text-xs text-emerald-900">
                नयाँ स्टाफले Google बाट लगइन गरेपछि यो ६-अङ्कको नम्बर प्रविष्ट गरेपछि मात्र CMS पहुँच खुल्नेछ (२४ घण्टा मान्य)।
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg border border-emerald-300 bg-white px-4 py-2.5 font-mono text-2xl font-extrabold tracking-[0.25em] text-[#1e3a5f]">
                {lastIssued.code}
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCode('last-issued', lastIssued.code)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162d4a]"
              >
                {copiedId === 'last-issued' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>कपी भयो</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>नम्बर कपी</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Security Notifications Stream */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
            <h4 className="text-sm font-bold text-slate-900 sm:text-base">
              एडमिन सुरक्षा सूचनाहरू (Security Verification Notifications)
            </h4>
          </div>
          <span className="text-xs text-slate-500">
            पछिल्लो {adminNotifications.length} सूचना
          </span>
        </div>

        {adminNotifications.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 sm:text-sm">
            अहिलेसम्म कुनै सुरक्षा नम्बर सूचना छैन। तलको फारमबाट नयाँ स्टाफ थप्दा यहाँ तुरुन्तै ६-अङ्कको सुरक्षा नम्बर सहित सूचना देखिनेछ।
          </p>
        ) : (
          <div className="space-y-2.5">
            {adminNotifications.map((notif) => {
              const matchingInvite = staffInvites.find(
                (i) => i.id === notif.inviteId
              );
              return (
                <div
                  key={notif.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    notif.read
                      ? 'border-slate-200 bg-white'
                      : 'border-amber-300 bg-amber-50/70'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notif.read && (
                        <span className="rounded bg-[#991b1b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          नयाँ
                        </span>
                      )}
                      <p className="text-xs font-bold text-slate-900 sm:text-sm">
                        {notif.type === 'code_requested'
                          ? `नयाँ सुरक्षा नम्बर अनुरोध: ${notif.staffName}`
                          : `CMS पहुँच सुरक्षा नम्बर: ${notif.staffName}`}
                      </p>
                    </div>
                    <p className="text-xs text-slate-600">
                      इमेल: <span className="font-medium">{notif.staffEmail}</span>{' '}
                      ·{' '}
                      {new Date(notif.createdAtIso).toLocaleString('en-NP', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {notif.type === 'staff_access_code' && notif.verificationCode ? (
                      <>
                        <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base font-extrabold tracking-[0.2em] text-[#1e3a5f]">
                          {notif.verificationCode}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyCode(notif.id, notif.verificationCode)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {copiedId === notif.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === notif.id ? 'कपी भयो' : 'कपी'}</span>
                        </button>
                      </>
                    ) : (
                      matchingInvite && (
                        <button
                          type="button"
                          disabled={busyId === matchingInvite.id}
                          onClick={() => void handleRegenerateCode(matchingInvite)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162d4a] disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>नयाँ नम्बर जारी गर्नुहोस्</span>
                        </button>
                      )
                    )}

                    {!notif.read && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(notif.id)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        पढियो
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDeleteNotification(notif.id)}
                      aria-label="सूचना हटाउनुहोस्"
                      className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Grant CMS Staff Form */}
      <form
        onSubmit={(e) => void handleGrantAccess(e)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#1e3a5f]" aria-hidden="true" />
          <h4 className="text-sm font-bold text-slate-900 sm:text-base">
            अन्य स्टाफलाई CMS पोर्टल पहुँच दिनुहोस्
          </h4>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-slate-700 sm:text-sm">
            स्टाफको पूरा नाम *
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="उदाहरण: Ram Bahadur Thapa"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700 sm:text-sm">
            नेपाली नाम (ऐच्छिक)
            <input
              type="text"
              value={nameNe}
              onChange={(e) => setNameNe(e.target.value)}
              placeholder="उदाहरण: राम बहादुर थापा"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700 sm:text-sm">
            प्रमाणित Google इमेल *
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staffname@gmail.com"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-slate-700 sm:text-sm">
            स्टाफ कोड
            <input
              type="text"
              value={staffCode}
              onChange={(e) => setStaffCode(e.target.value)}
              placeholder={suggestedCode}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm font-normal"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#991b1b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>
            {submitting
              ? 'सुरक्षा नम्बर तयार हुँदैछ...'
              : 'CMS पहुँच दिनुहोस् र सुरक्षा नम्बर बनाउनुहोस्'}
          </span>
        </button>
      </form>

      {/* Authorized & Pending CMS Staff List */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="mb-3 text-sm font-bold text-slate-900 sm:text-base">
          अधिकृत तथा प्रतीक्षारत CMS स्टाफ सूची ({staffInvites.length})
        </h4>

        {staffInvites.length === 0 ? (
          <p className="text-xs text-slate-500">
            हाल अन्य स्टाफ निमन्त्रणा सूची खाली छ।
          </p>
        ) : (
          <div className="space-y-2.5">
            {staffInvites.map((inv) => {
              const linkedUser = inv.linkedUid
                ? userByUid.get(inv.linkedUid)
                : undefined;
              const isSelfOrBoot =
                inv.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ||
                inv.email.toLowerCase() === normalizedActorEmail;
              const isVerified =
                inv.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ||
                Boolean(linkedUser?.cmsVerified);

              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {inv.staffCode}
                      </span>
                      <p className="font-semibold text-slate-900">
                        {inv.nameNe || inv.name}
                      </p>
                      {!inv.active ? (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">
                          <UserX className="h-3 w-3" aria-hidden="true" />
                          <span>पहुँच बन्द</span>
                        </span>
                      ) : isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          <span>प्रमाणित CMS पहुँच</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          <span>सुरक्षा नम्बर प्रतीक्षारत</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {inv.email}
                      {inv.linkedUid
                        ? ` · Google UID लिंक भएको`
                        : ` · अहिलेसम्म लगइन भएको छैन`}
                    </p>
                  </div>

                  {!isSelfOrBoot && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === inv.id}
                        onClick={() => void handleRegenerateCode(inv)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>नयाँ नम्बर पठाउनुहोस्</span>
                      </button>

                      {inv.active ? (
                        confirmRevokeId === inv.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() => void handleToggleActive(inv, false)}
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              निश्चित बन्द गर्नुहोस्
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(null)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                            >
                              रद्द
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => setConfirmRevokeId(inv.id)}
                            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            पहुँच बन्द गर्नुहोस्
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === inv.id}
                          onClick={() => void handleToggleActive(inv, true)}
                          className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          पहुँच पुनः खोल्नुहोस्
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
