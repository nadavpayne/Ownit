"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { registerUser } from "@/actions/auth";
import { Input, Label, ErrorText } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

const ROLE_OPTIONS = [
  { value: "BUYER", title: "אני מחפש/ת לקנות עסק", desc: "אשמור עסקים במועדפים ואצור קשר עם מוכרים" },
  { value: "SELLER", title: "אני רוצה למכור עסק", desc: "אוכל לפרסם עסק למכירה ולעקוב אחרי הצפיות" },
] as const;

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<"BUYER" | "SELLER">("BUYER");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.set("role", role);

        startTransition(async () => {
          const result = await registerUser(formData);
          if (!result.success) {
            setError(result.error);
            return;
          }

          const signInResult = await signIn("credentials", {
            email: formData.get("email"),
            password: formData.get("password"),
            redirect: false,
          });

          const callbackUrl = searchParams.get("callbackUrl") || "/";

          if (signInResult?.error) {
            router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
            return;
          }

          router.push(callbackUrl);
          router.refresh();
        });
      }}
      className="flex flex-col gap-5"
    >
      <div>
        <Label>אני נרשם/ת בתור</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRole(option.value)}
              className={`rounded-xl border-2 p-4 text-right transition-colors ${
                role === option.value
                  ? "border-brand-600 bg-brand-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <p className="font-semibold text-slate-900">{option.title}</p>
              <p className="mt-1 text-xs text-slate-500">{option.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="fullName" required>שם מלא</Label>
        <Input id="fullName" name="fullName" required autoComplete="name" />
      </div>

      <div>
        <Label htmlFor="email" required>אימייל</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>

      <div>
        <Label htmlFor="phone" required>טלפון</Label>
        <Input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="050-1234567" />
      </div>

      <div>
        <Label htmlFor="password" required>סיסמה</Label>
        <Input id="password" name="password" type="password" required autoComplete="new-password" />
      </div>

      <ErrorText>{error}</ErrorText>

      <Button type="submit" disabled={isPending} className="mt-2">
        {isPending ? "נרשם..." : "הרשמה"}
      </Button>
    </form>
  );
}
