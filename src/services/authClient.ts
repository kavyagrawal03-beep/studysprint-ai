import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  provider: 'google' | 'email';
}

export class AuthActionError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AuthActionError';
    this.code = code;
  }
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
    throw new AuthActionError('auth/not-configured', 'Authentication configuration is missing in this environment.');
  }
  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0] : initializeApp(firebaseConfig);
  cachedAuth = getAuth(cachedApp);
  return cachedAuth;
}

function detectProvider(user: User): 'google' | 'email' {
  const hasGoogle = user.providerData?.some((p) => p?.providerId === 'google.com');
  return hasGoogle ? 'google' : 'email';
}

function toAuthUser(user: User, providerOverride?: 'google' | 'email'): AuthUser {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Student',
    email: user.email || '',
    photoURL: user.photoURL || null,
    provider: providerOverride || detectProvider(user),
  };
}

function mapFirebaseError(err: unknown, fallback: string): AuthActionError {
  const code = (err as { code?: string })?.code || 'auth/unknown';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new AuthActionError(code, 'Google sign-in popup was closed before completing.');
    case 'auth/popup-blocked':
      return new AuthActionError(code, 'Your browser blocked the sign-in popup. Allow popups for this site or continue as Guest.');
    case 'auth/unauthorized-domain':
      return new AuthActionError(code, 'This domain is not yet authorized for Google OAuth popups in Firebase. You can continue as Guest anytime.');
    case 'auth/operation-not-allowed':
      return new AuthActionError(
        code,
        'Email/Password sign-in is not enabled in the Firebase Console for this project yet. Please use Google Sign-In or Continue as Guest.'
      );
    case 'auth/email-already-in-use':
      return new AuthActionError(code, 'An account with this email already exists. Please switch to Log In instead.');
    case 'auth/invalid-email':
      return new AuthActionError(code, 'Please enter a valid email address.');
    case 'auth/weak-password':
      return new AuthActionError(code, 'Password is too weak. Use at least 6 characters (8+ with letters and numbers recommended).');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new AuthActionError(code, 'Incorrect email or password. Please check your credentials and try again.');
    case 'auth/user-disabled':
      return new AuthActionError(code, 'This account has been disabled.');
    case 'auth/too-many-requests':
      return new AuthActionError(code, 'Too many attempts. Please wait a moment and try again.');
    case 'auth/network-request-failed':
      return new AuthActionError(code, 'Network connection failed. Check your connection and try again.');
    default: {
      const msg = err instanceof Error ? err.message : fallback;
      return new AuthActionError(code, msg || fallback);
    }
  }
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
    return toAuthUser(result.user, 'google');
  } catch (err: unknown) {
    throw mapFirebaseError(err, 'Unable to complete Google sign-in.');
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AuthActionError('auth/invalid-email', 'Please enter a valid email address.');
  }
  if (!password) {
    throw new AuthActionError('auth/missing-password', 'Please enter your password.');
  }

  const auth = getFirebaseAuth();
  try {
    const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
    memoryAccessToken = null;
    return toAuthUser(result.user, 'email');
  } catch (err: unknown) {
    throw mapFirebaseError(err, 'Unable to sign in with email and password.');
  }
}

export async function signUpWithEmail(name: string, email: string, password: string): Promise<AuthUser> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanName || cleanName.length < 2) {
    throw new AuthActionError('auth/invalid-name', 'Please enter your full name (at least 2 characters).');
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AuthActionError('auth/invalid-email', 'Please enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new AuthActionError('auth/weak-password', 'Password must be at least 6 characters long.');
  }

  const auth = getFirebaseAuth();
  try {
    const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(result.user, { displayName: cleanName });
    memoryAccessToken = null;
    return {
      uid: result.user.uid,
      displayName: cleanName,
      email: result.user.email || cleanEmail,
      photoURL: result.user.photoURL || null,
      provider: 'email',
    };
  } catch (err: unknown) {
    throw mapFirebaseError(err, 'Unable to create your account right now.');
  }
}

export async function resetUserPassword(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AuthActionError('auth/invalid-email', 'Enter your email address first to receive a password reset link.');
  }

  const auth = getFirebaseAuth();
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
  } catch (err: unknown) {
    throw mapFirebaseError(err, 'Unable to send password reset email.');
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
