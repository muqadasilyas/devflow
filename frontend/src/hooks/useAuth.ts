import { useSyncExternalStore } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
    sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";
import { api, ApiError } from "@/lib/api";

export type AppRole = "qa_engineer" | "developer" | "project_manager";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  title: string;
  notificationPreferences: Record<string, boolean> | null;
}

export interface AuthState {
  ready: boolean;
  signedIn: boolean;
  profile: Profile | null;
  role: AppRole | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<string | null>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}

// One shared state, so every component that calls useAuth() sees the same user.
let state: { ready: boolean; profile: Profile | null } = { ready: false, profile: null };
const listeners = new Set<() => void>();
let busy = false; // true while signIn/signUp is loading the profile itself

function setState(profile: Profile | null) {
  state = { ready: true, profile };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function fetchProfile(): Promise<Profile> {
  const user = await api<{
    uid: string;
    email: string;
    full_name: string;
    role: AppRole;
    title?: string | null;
    notification_preferences?: Record<string, boolean> | null;
  }>("/api/users/me");

  return {
    id: user.uid,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    title: user.title ?? "",
    notificationPreferences: user.notification_preferences ?? null,
  };
}

onAuthStateChanged(auth, async (user) => {
  if (busy) return;
  if (!user) return setState(null);
  try {
    setState(await fetchProfile());
  } catch {
    setState(null);
  }
});

function message(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code.includes("api-key")) return "Firebase isn't configured. Add the VITE_FIREBASE_* environment variables.";
    if (error.code === "auth/invalid-credential") return "Wrong email or password.";
    if (error.code === "auth/email-already-in-use") return "This email already has an account.";
    if (error.code === "auth/weak-password") return "Password must be at least 6 characters.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

async function signIn(email: string, password: string): Promise<string | null> {
  busy = true;
  try {
    await signInWithEmailAndPassword(auth, email, password);
    setState(await fetchProfile());
    return null;
  } catch (error) {
    await firebaseSignOut(auth);
    if (error instanceof ApiError && error.status === 404) {
      return "Your profile is missing. Use Create account with the same email and password.";
    }
    return message(error);
  } finally {
    busy = false;
  }
}

async function signUp(email: string, password: string, fullName: string, role: AppRole): Promise<string | null> {
  busy = true;
  try {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
    } catch (error) {
      // The account may exist without a profile (an earlier sign-up failed halfway).
      if (!(error instanceof FirebaseError && error.code === "auth/email-already-in-use")) throw error;
      await signInWithEmailAndPassword(auth, email, password).catch(() => {
        throw error;
      });
    }

    await api("/api/users/profile", {
      method: "POST",
      body: JSON.stringify({ full_name: fullName, role }),
    });
    setState(await fetchProfile());
    return null;
  } catch (error) {
    await firebaseSignOut(auth);
    if (error instanceof ApiError && error.status === 409) {
      return "This email already has an account. Please sign in.";
    }
    return message(error);
  } finally {
    busy = false;
  }
}

// Reload the signed-in person's profile after they change it.
async function resetPassword(email: string): Promise<string | null> {
  try {
    await sendPasswordResetEmail(auth, email);
    return null;
  } catch (error) {
    if (error instanceof FirebaseError && error.code === "auth/user-not-found") return null;
    return message(error);
  }
}
async function refreshProfile() {
  setState(await fetchProfile());
}

async function signOut() {
  await firebaseSignOut(auth);
  setState(null);
}

export function useAuth(): AuthState {
  const { ready, profile } = useSyncExternalStore(subscribe, () => state);
  return {
    ready,
    signedIn: !!profile,
    profile,
    role: profile?.role ?? null,
    signIn,
    signUp,
    signOut,
        resetPassword,
    refreshProfile,
  };
}
