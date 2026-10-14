"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { deleteAccount } from "@/actions/account";
import { Button } from "@/components/ui/Button";
import { ErrorText, Label } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";

export function DeleteAccountForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button type="button" variant="outline" className="mt-4" onClick={() => setOpen(true)}>
        מחיקת החשבון שלי
      </Button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const result = await deleteAccount(formData);
          if (!result.success) {
            setError(result.error);
            return;
          }
          // Navigate client-side: a server-built signOut URL can carry the dev server's bind address
          await signOut({ redirect: false });
          router.push("/?accountDeleted=1");
          router.refresh();
        });
      }}
      className="mt-4 flex flex-col gap-4"
    >
      <div>
        <Label htmlFor="delete-password" required>לאישור, הקלידו את הסיסמה שלכם</Label>
        <PasswordInput id="delete-password" name="password" required autoComplete="current-password" />
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="danger" disabled={isPending}>
          {isPending ? "מוחק..." : "מחיקה סופית של החשבון"}
        </Button>
        <Button type="button" variant="ghost" disabled={isPending} onClick={() => setOpen(false)}>
          ביטול
        </Button>
      </div>
    </form>
  );
}
