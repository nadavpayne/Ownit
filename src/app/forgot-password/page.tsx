import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "שכחתי סיסמה - Ownit", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-extrabold text-slate-900">שכחתי סיסמה</h1>
      <p className="mt-2 text-sm text-slate-500">הזינו את כתובת האימייל של החשבון ונשלח אליה קישור לבחירת סיסמה חדשה</p>

      <div className="mt-8">
        <ForgotPasswordForm />
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        נזכרתם?{" "}
        <Link href="/login" className="font-semibold text-brand-600">
          התחברות
        </Link>
      </p>
    </div>
  );
}
