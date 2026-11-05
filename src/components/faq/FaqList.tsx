import { FAQ_ITEMS } from "@/components/faq/faqItems";

export function FaqList({ className = "", items = FAQ_ITEMS }: { className?: string; items?: { question: string; answer: string }[] }) {
  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {items.map((item) => (
        <details
          key={item.question}
          className="group rounded-xl border border-slate-200 bg-white p-5 open:border-brand-300"
        >
          <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:content-none">
            <span className="flex items-center justify-between gap-3">
              {item.question}
              <span className="shrink-0 text-brand-600 transition-transform group-open:rotate-45">+</span>
            </span>
          </summary>
          <p className="mt-3 leading-relaxed text-slate-600">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
