import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/GoogleButton";
import { getCurrentProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { googleLoginEnabled } from "@/lib/env";

export const metadata: Metadata = { title: "Log in" };

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next = "/", error } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (await getCurrentProfile()) redirect(safeNext);
  const forCooks = safeNext.startsWith("/cook");

  return (
    <div className="mx-auto max-w-sm space-y-6 pt-16 text-center">
      <div>
        <h1 className="font-display text-2xl font-semibold">
          {forCooks ? "Open your kitchen" : `Welcome to ${APP_NAME}`}
        </h1>
        <p className="mt-2 text-muted">
          {forCooks
            ? "Sign in with your Gmail to start listing your dishes. It’s free."
            : "Sign in to keep track of your orders."}
        </p>
      </div>
      {googleLoginEnabled ? (
        <GoogleButton next={safeNext} />
      ) : (
        <p className="card p-4 text-sm text-muted">
          Google login isn’t set up yet. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to the environment variables.
        </p>
      )}
      {error && <p className="text-sm text-brand-dark">That didn’t work. Please try again.</p>}
      {/* Visitors were reaching this page and leaving: say what signing in leads to, and what it doesn't touch. */}
      <div className="space-y-2 text-sm text-muted">
        {forCooks ? (
          <p>Takes about a minute: name your kitchen, add a dish, and you’ll get a link to share with customers.</p>
        ) : (
          <p>Ordering food doesn’t need an account. Just open the link your cook shared.</p>
        )}
        <p>We only use your name and email address. We never see your Gmail or post anything for you.</p>
      </div>
    </div>
  );
}
