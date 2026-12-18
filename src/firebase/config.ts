import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

const viteEnv =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : ({} as Record<string, string | undefined>);

const resolvedConfig = {
  apiKey: String(viteEnv.VITE_FIREBASE_API_KEY || firebaseAppletConfig.apiKey || '').trim(),
  authDomain: String(
    viteEnv.VITE_FIREBASE_AUTH_DOMAIN || firebaseAppletConfig.authDomain || ''
  ).trim(),
  projectId: String(
    viteEnv.VITE_FIREBASE_PROJECT_ID || firebaseAppletConfig.projectId || ''
  ).trim(),
  storageBucket: String(
    viteEnv.VITE_FIREBASE_STORAGE_BUCKET || firebaseAppletConfig.storageBucket || ''
  ).trim(),
  messagingSenderId: String(
    viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID ||
      firebaseAppletConfig.messagingSenderId ||
      ''
  ).trim(),
  appId: String(viteEnv.VITE_FIREBASE_APP_ID || firebaseAppletConfig.appId || '').trim(),
  measurementId: String(
    viteEnv.VITE_FIREBASE_MEASUREMENT_ID || firebaseAppletConfig.measurementId || ''
  ).trim(),
  firestoreDatabaseId: String(
    viteEnv.VITE_FIREBASE_DATABASE_ID ||
      firebaseAppletConfig.firestoreDatabaseId ||
      '(default)'
  ).trim(),
};

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey && resolvedConfig.projectId && resolvedConfig.appId
);

if (!isFirebaseConfigured && typeof console !== 'undefined') {
  console.warn(
    'Firebase configuration is incomplete. Set VITE_FIREBASE_* environment variables or update firebase-applet-config.json.'
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);
export const db =
  resolvedConfig.firestoreDatabaseId &&
  resolvedConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, resolvedConfig.firestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyGoogleAuthError(
  error: unknown,
  lang: 'ne' | 'en' = 'ne'
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message : String(error || '');
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain';

  const lower = msg.toLowerCase();

  if (code === 'auth/popup-blocked' || lower.includes('popup-blocked')) {
    return lang === 'ne'
      ? 'ब्राउजर वा एम्बेडेड प्रिभ्यूले Google लगइन पपअप रोक्यो। कृपया पपअप अनुमति दिनुहोस् वा तलको "नयाँ ब्राउजर ट्याबमा खोलेर लगइन गर्नुहोस्" बटन प्रयोग गर्नुहोस्।'
      : 'The browser blocked the Google sign-in popup. Please allow popups for this site or click "Open Staff Login in New Browser Tab" below.';
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    lower.includes('popup-closed-by-user')
  ) {
    return lang === 'ne'
      ? 'Google लगइन पपअप पूरा हुनुअघि नै बन्द भयो। कृपया पुनः प्रयास गर्नुहोस्।'
      : 'The Google sign-in popup was closed before completing. Please try again.';
  }
  if (
    code === 'auth/cancelled-popup-request' ||
    lower.includes('cancelled-popup-request')
  ) {
    return lang === 'ne'
      ? 'अर्को लगइन अनुरोध पहिले नै सक्रिय छ। एकछिन पर्खेर पुनः प्रयास गर्नुहोस्।'
      : 'Another sign-in request was already in progress. Please try again.';
  }
  if (
    code === 'auth/unauthorized-domain' ||
    lower.includes('unauthorized-domain')
  ) {
    return lang === 'ne'
      ? `यो डोमेन (${host}) Firebase Authentication मा अधिकृत छैन। Firebase Console → Authentication → Settings → Authorized domains मा "${host}" थप्नुहोस्।`
      : `Domain "${host}" is not authorized for Google Sign-In. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (
    lower.includes('disallowed_useragent') ||
    lower.includes('403') ||
    lower.includes('requests-from-referer') ||
    lower.includes('access_denied') ||
    lower.includes('admin_policy_enforced') ||
    lower.includes('org_internal')
  ) {
    return lang === 'ne'
      ? 'Google ले यो एम्बेडेड फ्रेम वा इन-एप ब्राउजरबाट लगइन रोक्यो (Error 403)। कृपया तलको बटन थिचेर Staff Login लाई Chrome/Safari को नयाँ ट्याबमा खोल्नुहोस्।'
      : 'Google blocked sign-in inside this embedded frame or in-app browser (Error 403). Please open Staff Login in a new Chrome/Safari browser tab using the button below.';
  }
  if (
    code === 'auth/operation-not-allowed' ||
    lower.includes('operation-not-allowed')
  ) {
    return lang === 'ne'
      ? 'Firebase Authentication मा Google Sign-In प्रदायक सक्षम गरिएको छैन। कृपया Firebase Console मा Google प्रदायक अन गर्नुहोस्।'
      : 'Google Sign-In provider is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.';
  }
  if (
    code === 'auth/network-request-failed' ||
    lower.includes('network-request-failed')
  ) {
    return lang === 'ne'
      ? 'इन्टरनेट वा नेटवर्क जडान असफल भयो। कृपया जडान जाँच गरेर पुनः प्रयास गर्नुहोस्।'
      : 'Network error during Google sign-in. Please check your internet connection and try again.';
  }
  if (
    code === 'auth/account-exists-with-different-credential' ||
    lower.includes('account-exists-with-different-credential')
  ) {
    return lang === 'ne'
      ? 'यो इमेल अर्को लगइन विधिसँग पहिले नै दर्ता छ। कृपया त्यही विधिबाट प्रवेश गर्नुहोस्।'
      : 'An account already exists with the same email using a different sign-in method.';
  }
  return msg || (lang === 'ne' ? 'Google लगइन असफल भयो।' : 'Google sign-in failed.');
}

export function formatFirestoreFriendlyError(
  error: unknown,
  lang: 'ne' | 'en' = 'ne'
): {
  message: string;
  isPermission: boolean;
  isQuota: boolean;
  path: string | null;
} {
  const raw = error instanceof Error ? error.message : String(error || '');
  let parsed: Partial<FirestoreErrorInfo> | null = null;
  try {
    if (raw.trim().startsWith('{')) {
      parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    }
  } catch {
    parsed = null;
  }

  const underlying = parsed?.error || raw;
  const path = parsed?.path ?? null;
  const lower = underlying.toLowerCase();
  const isPermission =
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions');
  const isQuota =
    lower.includes('resource-exhausted') || lower.includes('quota');
  const isOffline =
    lower.includes('client is offline') || lower.includes('unavailable');

  if (isPermission) {
    return {
      isPermission: true,
      isQuota: false,
      path,
      message:
        lang === 'ne'
          ? `Firestore अनुमति त्रुटि${path ? ` (${path})` : ''}: तपाईंको खाता वा भूमिका अनुमति जाँच गर्नुहोस् वा पुनः साइन इन गर्नुहोस्।`
          : `Firestore permission denied${path ? ` (${path})` : ''}: verify your staff role/account permissions or sign in again.`,
    };
  }
  if (isQuota) {
    return {
      isPermission: false,
      isQuota: true,
      path,
      message:
        lang === 'ne'
          ? 'Firebase दैनिक कोटा सीमा पुगेको छ। कृपया Firebase Console मा कोटा जाँच गर्नुहोस्।'
          : 'Firebase daily quota limit exceeded. Please check Firebase Console billing/quota limits.',
    };
  }
  if (isOffline) {
    return {
      isPermission: false,
      isQuota: false,
      path,
      message:
        lang === 'ne'
          ? 'डेटाबेस जडान अस्थायी रूपमा उपलब्ध छैन। इन्टरनेट जडान जाँच गर्नुहोस्।'
          : 'Database connection is temporarily unavailable. Check your internet connection.',
    };
  }

  return {
    isPermission: false,
    isQuota: false,
    path,
    message:
      underlying ||
      (lang === 'ne'
        ? 'Firebase डेटा समक्रमणमा समस्या देखियो।'
        : 'A Firebase sync error occurred.'),
  };
}

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured || typeof window === 'undefined') {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

if (typeof window !== 'undefined' && isFirebaseConfigured) {
  void testConnection();
}
