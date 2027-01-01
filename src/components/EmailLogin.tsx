"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { emailLogin, type EmailLoginState } from "@/app/actions/auth";
import { track } from "@/components/Analytics";

/** Log in with a 6-digit code sent by email. Works anywhere, including Instagram's and Facebook's built-in browsers. */
export function EmailLogin({ next }: { next: string }) {
  const [state, action] = useActionState<EmailLoginState, FormData>(emailLogin.bind(null, next), { step: "email" });
  const codeInput = useRef<HTMLInputElement>(null);
  const props = { next, is_cook_signup: next.startsWith("/cook"), method: "email" };

  useEffect(() => {
    if (state.step === "code") codeInput.current?.focus();
    if (state.step === "code" && !state.error) track(state.resent ? "login_code_resent" : "login_code_sent", props);
    if (state.error) track("login_code_error", { ...props, step: state.step });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (state.step === "email") {
    return (
      <form action={action} onSubmit={() => track("login_started", props)} className="space-y-3 text-left">
        <label className="block text-sm font-medium" htmlFor="login-email">
          Email address
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder="you@example.com"
          className="input"
        />
        {state.error && <p className="text-sm text-brand-dark">{state.error}</p>}
        <Submit intent="send" label="Email me a code" pendingLabel="Sending…" />
      </form>
    );
  }

  return (
    <form action={action} className="space-y-3 text-left">
      <input type="hidden" name="email" value={state.email} />
      <p className="text-sm">
        {state.resent ? "We sent a new code to " : "We sent a 6-digit code to "}
        <strong>{state.email}</strong>. It can take a minute, and may land in spam.
      </p>
      <label className="block text-sm font-medium" htmlFor="login-code">
        Code
      </label>
      <input
        ref={codeInput}
        id="login-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        placeholder="123456"
        className="input text-center text-2xl tracking-[0.4em]"
      />
      {state.error && <p className="text-sm text-brand-dark">{state.error}</p>}
      <Submit intent="verify" label="Log in" pendingLabel="Checking…" />
      <div className="flex justify-between text-sm text-muted">
        <button type="submit" name="intent" value="change" formNoValidate className="underline">
          Use a different email
        </button>
        <button type="submit" name="intent" value="resend" formNoValidate className="underline">
          Send a new code
        </button>
      </div>
    </form>
  );
}

function Submit({ intent, label, pendingLabel }: { intent: string; label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="intent" value={intent} disabled={pending} className="btn-primary w-full py-4 text-base">
      {pending ? pendingLabel : label}
    </button>
  );
}
