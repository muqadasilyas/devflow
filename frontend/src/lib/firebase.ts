import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const apiKey = process.env.VITE_FIREBASE_API_KEY || undefined;

export const firebaseConfigured = Boolean(apiKey);

// getAuth throws on a missing API key, which blanks the whole app; a placeholder keeps the
// sign-in screen rendering and sign-in attempts report the missing configuration instead.
const app = initializeApp({
  apiKey: apiKey || "missing-firebase-api-key",
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
