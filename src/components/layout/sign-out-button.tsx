import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function SignOutButton({ onDark = false }: { onDark?: boolean }) {
  return (
    <form action={signOut}>
      <Button type="submit" variant={onDark ? "outline" : "ghost"} size="sm">
        Sign out
      </Button>
    </form>
  );
}
