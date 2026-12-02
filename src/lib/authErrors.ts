// =============================================================
// AUTH HELPERS — Translates raw Firebase Auth errors into clear
// messages & handles mobile popup-blocked Google redirect fallback.
// =============================================================
import type { Auth, GoogleAuthProvider, UserCredential } from "firebase/auth";
import { signInWithPopup, signInWithRedirect } from "firebase/auth";

export async function signInWithGoogleSmart(
  authInstance: Auth,
  provider: GoogleAuthProvider
): Promise<UserCredential | null> {
  try {
    return await signInWithPopup(authInstance, provider);
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code || "")
        : "";
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(authInstance, provider);
      return null;
    }
    throw err;
  }
}

export function formatAuthErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  const rawMessage = err instanceof Error ? err.message : "";
  const lookup = `${code} ${rawMessage}`.toLowerCase();

  if (lookup.includes("auth/operation-not-allowed")) {
    return "Email/Password sign-up isn't enabled yet in Firebase Console (Authentication → Sign-in method). You can still tap 'Continue with Google' above once Google is enabled.";
  }
  if (lookup.includes("auth/unauthorized-domain")) {
    return "This domain isn't listed under Firebase Authentication → Settings → Authorized domains yet.";
  }
  if (lookup.includes("auth/email-already-in-use")) {
    return "An account with this email already exists — try logging in instead, or tap 'Continue with Google'.";
  }
  if (
    lookup.includes("auth/invalid-credential") ||
    lookup.includes("auth/wrong-password") ||
    lookup.includes("auth/user-not-found")
  ) {
    return "Email or password didn't match — double-check them or tap 'Continue with Google'.";
  }
  if (lookup.includes("auth/weak-password")) {
    return "Please choose a password with at least 6 characters.";
  }
  if (lookup.includes("auth/invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (lookup.includes("auth/popup-closed-by-user")) {
    return "Google sign-in window closed before finishing — tap again when ready.";
  }
  if (lookup.includes("auth/popup-blocked")) {
    return "Your browser blocked the sign-in popup — redirecting you safely instead...";
  }
  if (lookup.includes("auth/too-many-requests")) {
    return "Too many quick attempts — please wait a minute and try again.";
  }
  if (lookup.includes("auth/network-request-failed")) {
    return "Network connection dropped briefly — check your connection and try again.";
  }

  return rawMessage ? rawMessage.replace(/^Firebase:\s*/i, "") : fallback;
}
