"use client";

import { useActionState, useState } from "react";
import { Field, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { signupAction } from "./actions";

export function SignupForm({ defaultAccountType }: { defaultAccountType: "family" | "camp" }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  const [accountType, setAccountType] = useState<"family" | "camp">(defaultAccountType);

  return (
    <form action={action} className="space-y-4">
      <div>
        <p className="mb-1 block text-sm font-medium text-neutral-700">I am signing up as a…</p>
        <div className="grid grid-cols-2 gap-2">
          {(["family", "camp"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setAccountType(type)}
              className={cn(
                "rounded-md border px-3 py-2 text-sm font-medium",
                accountType === type
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-neutral-300 text-neutral-600",
              )}
            >
              {type === "family" ? "Family" : "Camp organization"}
            </button>
          ))}
        </div>
        <input type="hidden" name="accountType" value={accountType} />
      </div>

      <Field label="Your name" htmlFor="name">
        <Input id="name" name="name" required autoComplete="name" />
      </Field>

      {accountType === "camp" && (
        <Field label="Camp organization name" htmlFor="orgName">
          <Input id="orgName" name="orgName" required placeholder="e.g. Rocky Mountain Adventures" />
        </Field>
      )}

      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
      </Field>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>

      {accountType === "camp" && (
        <p className="text-xs text-neutral-500">
          New camp organizations are reviewed before they can publish programs — you&apos;ll get access to the
          camp portal right away to set things up.
        </p>
      )}
    </form>
  );
}
