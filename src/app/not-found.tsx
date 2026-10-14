import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="text-5xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">העמוד לא נמצא</h1>
      <p className="mt-3 text-slate-600">ייתכן שהקישור שגוי, או שהעסק כבר הוסר מהאתר.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/businesses" className="inline-flex items-center rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700">
          לכל העסקים
        </Link>
        <Link href="/" className="inline-flex items-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          לדף הבית
        </Link>
      </div>
    </div>
  );
}
