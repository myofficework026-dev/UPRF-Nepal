import React, { useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface StaffLoginViewProps {
  isSignedIn: boolean;
  isAuthorizedCmsAdmin: boolean;
  firebaseUserEmail: string | null;
  authStatus:
    | 'signed_out'
    | 'authorized'
    | 'needs_verification'
    | 'not_invited'
    | 'deactivated'
    | 'unauthorized_role';
  authError: string;
  isSigningIn?: boolean;
  isEmbeddedFrame?: boolean;
  popupBlocked?: boolean;
  verifyingCode?: boolean;
  verificationError?: string;
  requestingCode?: boolean;
  codeRequestedNotice?: string;
  onVerifyAccessCode?: (code: string) => void;
  onRequestAdminCode?: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onEnterWebsiteCms: () => void;
  onBackHome: () => void;
}

export const StaffLoginView: React.FC<StaffLoginViewProps> = ({
  isSignedIn,
  isAuthorizedCmsAdmin,
  firebaseUserEmail,
  authStatus,
  authError,
  isSigningIn = false,
  isEmbeddedFrame = false,
  popupBlocked = false,
  verifyingCode = false,
  verificationError = '',
  requestingCode = false,
  codeRequestedNotice = '',
  onVerifyAccessCode,
  onRequestAdminCode,
  onSignInGoogle,
  onSignOut,
  onEnterWebsiteCms,
  onBackHome,
}) => {
  const [codeInput, setCodeInput] = useState('');

  const cmsLoginTabUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}${window.location.search}#cms-login`
      : '#cms-login';

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onVerifyAccessCode) return;
    onVerifyAccessCode(codeInput.replace(/\D/g, '').slice(0, 6));
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-100 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>सार्वजनिक वेबसाइटमा फर्कनुहोस्</span>
        </button>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Top institutional band */}
          <div className="border-b border-slate-200 bg-[#1e3a5f] px-6 py-5 text-white sm:px-8">
            <div className="flex items-center gap-3.5">
              <img
                src="/icon.svg"
                alt="UPRF Emblem"
                className="h-11 w-11 shrink-0 rounded-xl bg-white p-1"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-amber-200">
                  संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal)
                </p>
                <h1 className="font-display text-lg font-bold leading-snug text-white">
                  Website CMS सुरक्षित प्रवेश पोर्टल
                </h1>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              आधिकारिक वेबसाइटका समाचार, नेतृत्व विवरण, रङ, फन्ट, तस्बिर तथा पृष्ठहरू व्यवस्थापन गर्न अधिकृत Super Admin वा आमन्त्रित CMS स्टाफ Google खाताबाट प्रमाणित लगइन गर्नुहोस्।
            </p>

            {/* Security guarantees */}
            <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#1e3a5f]"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  <strong>प्रमाणित पहुँच नियन्त्रण:</strong> प्रमाणित (verified) Google खाता र Cloud Firestore Security Rules द्वारा अनधिकृत पहुँच स्वतः अस्वीकार हुन्छ।
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <KeyRound
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B3140A]"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  <strong>२-चरणीय सुरक्षा नम्बर:</strong> नयाँ आमन्त्रित स्टाफले एडमिनको सूचनामा पठाइएको ६-अङ्कको सुरक्षा नम्बर प्रविष्ट गरेपछि मात्र CMS पोर्टल खुल्छ।
                </p>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-800"
              >
                {authError}
              </div>
            )}

            {/* 2-Step Verification Gate for newly invited CMS staff */}
            {isSignedIn && authStatus === 'needs_verification' && (
              <div className="mt-5 space-y-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4">
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                    <KeyRound className="h-4 w-4 text-[#B3140A]" aria-hidden="true" />
                    <span>६-अङ्कको सुरक्षा नम्बर प्रमाणीकरण आवश्यक</span>
                  </p>
                  <p className="text-xs leading-relaxed text-amber-900">
                    तपाईंको खाता (<strong>{firebaseUserEmail}</strong>) लाई CMS पहुँच स्वीकृत गरिएको छ। अब मुख्य एडमिनको पोर्टल सूचनामा पठाइएको ६-अङ्कको सुरक्षा नम्बर यहाँ प्रविष्ट गर्नुहोस्:
                  </p>
                </div>

                {verificationError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                  >
                    {verificationError}
                  </div>
                )}

                {codeRequestedNotice && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{codeRequestedNotice}</span>
                  </div>
                )}

                <form onSubmit={handleCodeSubmit} className="space-y-3">
                  <label className="block space-y-1 text-xs font-semibold text-slate-800">
                    सुरक्षा नम्बर (६ अङ्क)
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={codeInput}
                      onChange={(e) =>
                        setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.35em] text-[#1e3a5f] outline-none focus:border-[#1e3a5f]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={verifyingCode || codeInput.length !== 6}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B3140A] disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {verifyingCode
                        ? 'प्रमाणित हुँदैछ...'
                        : 'नम्बर प्रमाणित गरी CMS खोल्नुहोस्'}
                    </span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 pt-3">
                  {onRequestAdminCode && (
                    <button
                      type="button"
                      disabled={requestingCode}
                      onClick={onRequestAdminCode}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3a5f] underline disabled:opacity-50"
                    >
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {requestingCode
                          ? 'अनुरोध पठाउँदैछ...'
                          : 'एडमिनलाई नयाँ कोड सूचना पठाउनुहोस्'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#B3140A] underline"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>साइन आउट</span>
                  </button>
                </div>
              </div>
            )}

            {isSignedIn &&
              (authStatus === 'not_invited' ||
                authStatus === 'deactivated' ||
                authStatus === 'unauthorized_role') && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs font-medium leading-relaxed text-amber-950"
                >
                  <p>
                    {authStatus === 'deactivated'
                      ? `तपाईंको खाता (${firebaseUserEmail}) हाल निष्क्रिय गरिएको छ।`
                      : authStatus === 'unauthorized_role'
                        ? `${firebaseUserEmail} सँग Website CMS सम्पादन गर्ने Super Admin अधिकार छैन।`
                        : `${firebaseUserEmail} आधिकारिक CMS प्रशासक सूचीमा अनुमति प्राप्त छैन। कृपया एडमिनबाट CMS पहुँच र ६-अङ्कको सुरक्षा नम्बर प्राप्त गर्नुहोस्।`}
                  </p>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[#B3140A] underline"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>अर्को खाताबाट प्रयास गर्न साइन आउट गर्नुहोस्</span>
                  </button>
                </div>
              )}

            {authStatus !== 'needs_verification' && (
              <div className="mt-6 space-y-2.5">
                {isAuthorizedCmsAdmin ? (
                  <>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                      प्रमाणीकरण सफल: <strong>{firebaseUserEmail}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={onEnterWebsiteCms}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#B3140A] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B3140A]"
                    >
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      <span>Website CMS स्टुडियो खोल्नुहोस्</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>साइन आउट ({firebaseUserEmail})</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={onSignInGoogle}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a5f] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#162d4a] disabled:cursor-wait disabled:opacity-70"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isSigningIn
                          ? 'Google प्रमाणीकरण हुँदैछ...'
                          : 'Google बाट सुरक्षित CMS लगइन गर्नुहोस्'}
                      </span>
                    </button>
                    {(isEmbeddedFrame || popupBlocked || Boolean(authError)) && (
                      <a
                        href={cmsLoginTabUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>नयाँ ब्राउजर ट्याबमा खोलेर लगइन गर्नुहोस्</span>
                      </a>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
