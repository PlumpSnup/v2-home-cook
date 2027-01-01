"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { normalizeEmail, sendLoginCode } from "@/lib/loginCode";

const safe = (next: string) => (next.startsWith("/") && !next.startsWith("//") ? next : "/");

export async function signInWithGoogle(next: string) {
  await signIn("google", { redirectTo: safe(next) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export type EmailLoginState = { step: "email" | "code"; email?: string; error?: string; resent?: boolean };

/** The email login form: "send" emails a code, "verify" checks it and logs in, "change" goes back. */
export async function emailLogin(next: string, _prev: EmailLoginState, form: FormData): Promise<EmailLoginState> {
  const intent = form.get("intent");
  const email = normalizeEmail(form.get("email"));
  if (intent === "change") return { step: "email", email: email ?? undefined };
  if (!email) return { step: "email", error: "Please enter a valid email address." };

  if (intent === "send" || intent === "resend") {
    const error = await sendLoginCode(email);
    if (error) return { step: intent === "resend" ? "code" : "email", email, error };
    return { step: "code", email, resent: intent === "resend" };
  }

  try {
    await signIn("email-code", { email, code: String(form.get("code") ?? ""), redirectTo: safe(next) });
  } catch (error) {
    // A wrong or expired code. Anything else (including the redirect after a successful login) passes through.
    if (error instanceof AuthError) {
      return { step: "code", email, error: "That code didn’t work. Check it, or send a new one." };
    }
    throw error;
  }
  return { step: "code", email };
}
