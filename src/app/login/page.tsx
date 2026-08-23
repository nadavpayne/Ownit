import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">התחברות</h1>
      <p className="mt-2 text-sm text-slate-500">התחברו כדי לפרסם עסק, לשמור מועדפים וליצור קשר עם מוכרים</p>

      <div className="mt-8">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        אין לכם חשבון?{" "}
        <Link href="/register" className="font-semibold text-brand-600">
          הרשמה
        </Link>
      </p>
    </div>
  );
}
