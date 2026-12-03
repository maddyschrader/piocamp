"use client";

import { useActionState } from "react";
import { Field, Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { inviteStaffAction } from "./actions";

type InviteResult = { tempPasswordFor: string | null; tempPassword: string | null };

export function InviteStaffForm() {
  const [state, action, pending] = useActionState<InviteResult | undefined, FormData>(
    async (_prev, formData) => inviteStaffAction(formData),
    undefined,
  );

  return (
    <form action={action} className="space-y-3">
      <Field label="Email" htmlFor="invite-email">
        <Input id="invite-email" name="email" type="email" required />
      </Field>
      <Field label="Title (optional)" htmlFor="invite-title">
        <Input id="invite-title" name="title" placeholder="e.g. Head Counselor" />
      </Field>
      <Field label="Role" htmlFor="invite-role">
        <Select id="invite-role" name="role" defaultValue="STAFF">
          <option value="STAFF">Staff</option>
          <option value="NURSE">Nurse</option>
          <option value="ADMIN">Admin</option>
        </Select>
      </Field>
      <Button type="submit" variant="secondary" className="w-full" disabled={pending}>
        {pending ? "Inviting…" : "Add team member"}
      </Button>
      {state?.tempPassword && (
        <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
          Created a new login for {state.tempPasswordFor}. Share this temporary password with them — it won&apos;t
          be shown again: <code className="font-mono font-semibold">{state.tempPassword}</code>
        </p>
      )}
    </form>
  );
}
