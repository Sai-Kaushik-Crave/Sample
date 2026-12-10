import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, type User } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const onlineConfigured = Object.values(config).every(Boolean);

const app = onlineConfigured ? (getApps().length ? getApp() : initializeApp(config)) : null;

export const onlineAuth = app ? getAuth(app) : null;
export const onlineDatabase = app ? getDatabase(app) : null;

let signingIn: Promise<User> | null = null;

export async function onlineUser(): Promise<User> {
  if (!onlineAuth) throw new Error('Online rooms have not been connected yet.');
  await onlineAuth.authStateReady();
  if (onlineAuth.currentUser) return onlineAuth.currentUser;
  signingIn ??= signInAnonymously(onlineAuth).then((result) => result.user).finally(() => { signingIn = null; });
  return signingIn;
}
