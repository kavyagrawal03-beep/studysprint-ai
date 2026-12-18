import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

// OAuth access token kept strictly in memory only — never written to localStorage/sessionStorage
let memoryAccessToken: string | null = null;
let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function hasFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig &&
      typeof firebaseConfig.apiKey === 'string' &&
      firebaseConfig.apiKey.trim().length > 0 &&
      typeof firebaseConfig.projectId === 'string' &&
      firebaseConfig.projectId.trim().length > 0
  );
}

function getFirebaseAuth(): Auth {
  if (cachedAuth) return cachedAuth;
  if (!hasFirebaseConfig()) {
    throw new Error('Firebase authentication configuration is missing.');
  }
  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
  cachedAuth = getAuth(cachedApp);
  return cachedAuth;
}

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Student',
    email: user.email || '',
    photoURL: user.photoURL || null,
  };
}

export function getInMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

export function initAuthListener(onChange: (user: AuthUser | null) => void): () => void {
  if (!hasFirebaseConfig()) {
    onChange(null);
    return () => undefined;
  }

  try {
    const auth = getFirebaseAuth();
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        memoryAccessToken = null;
        onChange(null);
      } else {
        onChange(toAuthUser(user));
      }
    });
  } catch {
    onChange(null);
    return () => undefined;
  }
}

export async function signInWithGoogle(): Promise<AuthUser> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/userinfo.profile');
  provider.addScope('https://www.googleapis.com/auth/userinfo.email');
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    memoryAccessToken = credential?.accessToken ?? null;
    return toAuthUser(result.user);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google sign-in popup was closed before completing.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Browser blocked the sign-in popup. Please allow popups for this site or continue as Guest.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('This preview domain is not authorized for Google OAuth popups yet. You can continue as Guest anytime.');
    }
    const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
    throw new Error(msg);
  }
}

export async function signOutGoogle(): Promise<void> {
  memoryAccessToken = null;
  if (!hasFirebaseConfig()) return;
  try {
    const auth = getFirebaseAuth();
    await signOut(auth);
  } catch {
    // ignore sign-out transport errors; local state still resets cleanly
  }
}
