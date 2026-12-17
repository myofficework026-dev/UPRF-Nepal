import React from 'react';
import {
  ArrowLeft,
  ExternalLink,
  LogIn,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface StaffLoginViewProps {
  isSignedIn: boolean;
  isAuthorizedStaff: boolean;
  firebaseUserEmail: string | null;
  authStatus: 'signed_out' | 'authorized' | 'not_invited' | 'deactivated';
  authError: string;
  isSigningIn?: boolean;
  isEmbeddedFrame?: boolean;
  popupBlocked?: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onEnterPortal: () => void;
  onEnterWebsiteCms?: () => void;
  onBackHome: () => void;
}

export const StaffLoginView: React.FC<StaffLoginViewProps> = ({
  isSignedIn,
  isAuthorizedStaff,
  firebaseUserEmail,
  authStatus,
  authError,
  isSigningIn = false,
  isEmbeddedFrame = false,
  popupBlocked = false,
  onSignInGoogle,
  onSignOut,
  onEnterPortal,
  onEnterWebsiteCms,
  onBackHome,
}) => {
  const staffLoginTabUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}${window.location.search}#staff-login`
      : '#staff-login';

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>सार्वजनिक गृहपृष्ठमा फर्कनुहोस्</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="UPRF Emblem"
              className="h-11 w-11 rounded-xl shrink-0"
            />
            <div>
              <p className="text-xs font-semibold text-[#1e3a5f]">
                संयुक्त जनअधिकार मोर्चा, नेपाल (UPRF Nepal)
              </p>
              <h1 className="font-display text-lg font-bold text-slate-950">
                कर्मचारी पोर्टल र Website CMS प्रवेश
              </h1>
            </div>
          </div>

          <p className="mt-4 text-xs sm:text-sm leading-relaxed text-slate-600">
            पीडित अभिलेख डेटाबेस तथा सार्वजनिक वेबसाइट सम्पादन केन्द्र (Website CMS — समाचार, रङ, फन्ट, तस्बिर, पृष्ठ) मा प्रवेश गर्न अधिकृत Google खाताबाट लगइन गर्नुहोस्।
          </p>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 text-[#1e3a5f] shrink-0"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                सबै अभिलेख तथा CMS परिवर्तनहरू Firebase Authentication र Cloud Firestore Security Rules द्वारा सुरक्षित छन्।
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 leading-relaxed"
            >
              {authError}
            </div>
          )}

          {isSignedIn &&
            (authStatus === 'not_invited' || authStatus === 'deactivated') && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-950"
              >
                <p>
                  {authStatus === 'not_invited'
                    ? `${firebaseUserEmail} आन्तरिक कर्मचारी निर्देशिकामा आमन्त्रित छैन। कृपया प्रशासकलाई तपाईंको खाता थप्न भन्नुहोस्।`
                    : `तपाईंको खाता (${firebaseUserEmail}) हाल निष्क्रिय पारिएको छ।`}
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] underline"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>साइन आउट गर्नुहोस्</span>
                </button>
              </div>
            )}

          <div className="mt-6 space-y-2.5">
            {isAuthorizedStaff ? (
              <>
                <button
                  type="button"
                  onClick={onEnterPortal}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#1e3a5f] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#162d4a]"
                >
                  <span>व्यवस्थापन ड्यासबोर्ड खोल्नुहोस्</span>
                </button>
                {onEnterWebsiteCms && (
                  <button
                    type="button"
                    onClick={onEnterWebsiteCms}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#991b1b] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7f1d1d]"
                  >
                    <span>Website CMS खोल्नुहोस्</span>
                  </button>
                )}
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
                      : 'Google बाट कर्मचारी लगइन गर्नुहोस्'}
                  </span>
                </button>
                {(isEmbeddedFrame || popupBlocked || Boolean(authError)) && (
                  <a
                    href={staffLoginTabUrl}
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
        </div>
      </div>
    </div>
  );
};
