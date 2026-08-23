"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          const result = await signIn("credentials", {
            email: formData.get("email"),
            password: formData.get("password"),
            redirect: false,
          });
          if (result?.error) {
            setError("אימייל או סיסמה שגויים");
            return;
          }
          router.push(searchParams.get("callbackUrl") || "/");
          router.refresh();
        });
      }}
      className="flex flex-col gap-4"
    >
      <div>
        <Label htmlFor="email" required>אימייל</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>

      <div>
        <Label htmlFor="password" required>סיסמה</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "מתחבר..." : "התחברות"}
      </Button>
    </form>
  );
}
