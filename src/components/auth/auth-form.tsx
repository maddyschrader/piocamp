"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { sendMagicLink, signIn, signUp } from "@/lib/auth/actions";
import type { AuthFormState } from "@/lib/auth/schemas";
import type { Portal } from "@/lib/auth/roles";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

const initial: AuthFormState = {};

export function SignUpForm({ portal, submitLabel }: { portal: Portal; submitLabel: string }) {
  const [state, action, pending] = useActionState(signUp, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="portal" value={portal} />
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.message && <Alert variant="success">{state.message}</Alert>}
      <FormField id={`${portal}-fullName`} label="Your name" error={state.fieldErrors?.fullName}>
        {(aria) => (
          <Input {...aria} name="fullName" autoComplete="name" required defaultValue={state.values?.fullName} />
        )}
      </FormField>
      <FormField id={`${portal}-email`} label="Email" error={state.fieldErrors?.email}>
        {(aria) => (
          <Input {...aria} name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
        )}
      </FormField>
      <FormField
        id={`${portal}-password`}
        label="Password"
        hint="At least 10 characters."
        error={state.fieldErrors?.password}
      >
        {(aria) => (
          <Input {...aria} name="password" type="password" autoComplete="new-password" required minLength={10} />
        )}
      </FormField>
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? "Creating your account…" : submitLabel}
      </Button>
    </form>
  );
}

export function SignInForm({ portal, next, signUpHref }: { portal: Portal; next?: string; signUpHref?: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction, pwPending] = useActionState(signIn, initial);
  const [mlState, mlAction, mlPending] = useActionState(sendMagicLink, initial);
  const state = mode === "password" ? pwState : mlState;
  const pending = mode === "password" ? pwPending : mlPending;

  return (
    <div className="flex flex-col gap-4">
      <form action={mode === "password" ? pwAction : mlAction} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="portal" value={portal} />
        {next && <input type="hidden" name="next" value={next} />}
        {state.error && <Alert variant="error">{state.error}</Alert>}
        {state.message && <Alert variant="success">{state.message}</Alert>}
        <FormField id={`${portal}-signin-email`} label="Email" error={state.fieldErrors?.email}>
          {(aria) => (
            <Input
              {...aria}
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={state.values?.email}
            />
          )}
        </FormField>
        {mode === "password" && (
          <FormField id={`${portal}-signin-password`} label="Password" error={state.fieldErrors?.password}>
            {(aria) => <Input {...aria} name="password" type="password" autoComplete="current-password" required />}
          </FormField>
        )}
        <Button type="submit" disabled={pending} className="mt-2">
          {mode === "password"
            ? pending
              ? "Signing in…"
              : "Sign in"
            : pending
              ? "Sending…"
              : "Email me a sign-in link"}
        </Button>
      </form>
      <Button
        type="button"
        variant="link"
        className="self-center"
        onClick={() => setMode(mode === "password" ? "magic" : "password")}
      >
        {mode === "password" ? "Email me a sign-in link instead" : "Use my password instead"}
      </Button>
      {signUpHref && (
        <p className="text-muted text-center text-sm">
          New here?{" "}
          <Link href={signUpHref} className="font-semibold">
            Create an account
          </Link>
        </p>
      )}
    </div>
  );
}
