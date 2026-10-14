"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  DEFAULT_SETTINGS,
  TEXT_STEPS,
  applySettings,
  pauseAutoplayMedia,
  readSettings,
  saveSettings,
  type A11ySettings,
  type ToggleKey,
} from "@/components/accessibility/a11ySettings";

const PANEL_ID = "a11y-panel";
const TITLE_ID = "a11y-panel-title";
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

const TOGGLES: { key: ToggleKey; label: string; icon: ReactNode }[] = [
  {
    key: "contrast",
    label: "ניגודיות גבוהה",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 0 0 17Z" fill="currentColor" />
      </>
    ),
  },
  {
    key: "grayscale",
    label: "גווני אפור",
    icon: <path d="M12 3.5s-6 6.6-6 10.6a6 6 0 0 0 12 0c0-4-6-10.6-6-10.6Z" />,
  },
  {
    key: "links",
    label: "הדגשת קישורים",
    icon: (
      <>
        <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
      </>
    ),
  },
  {
    key: "readable",
    label: "גופן קריא",
    icon: (
      <>
        <path d="M3.5 18 8 6l4.5 12M5.2 13.5h5.6" />
        <path d="M20.5 18v-5.5a2.5 2.5 0 0 0-5 0M20.5 15.5c0 1.4-1.1 2.5-2.5 2.5s-2.5-.8-2.5-2 1.1-2 2.5-2h2.5" />
      </>
    ),
  },
  {
    key: "spacing",
    label: "ריווח טקסט",
    icon: (
      <>
        <path d="M10 6h10M10 12h10M10 18h10" />
        <path d="M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2" />
      </>
    ),
  },
  {
    key: "noMotion",
    label: "עצירת אנימציות",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M10 9v6M14 9v6" />
      </>
    ),
  },
  {
    key: "cursor",
    label: "סמן גדול",
    icon: <path d="M6 3.5v15l4-4 3 6.5 2.5-1.2-3-6.3H18Z" />,
  },
  {
    key: "focus",
    label: "הדגשת פוקוס",
    icon: (
      <>
        <rect x="6.5" y="9" width="11" height="6" rx="1.5" />
        <path d="M3.5 7.5v-3h3M17.5 4.5h3v3M20.5 16.5v3h-3M6.5 19.5h-3v-3" />
      </>
    ),
  },
];

function Icon({ children, className = "size-6" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

// Floating accessibility button + settings dialog. Settings are classes on <html> (see
// a11ySettings.ts and app/accessibility.css); the root layout re-applies saved ones before paint.
export function AccessibilityWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<A11ySettings>(DEFAULT_SETTINGS);
  const [announcement, setAnnouncement] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function openPanel() {
    setSettings(readSettings());
    setAnnouncement("");
    setOpen(true);
  }

  function closePanel({ restoreFocus = true } = {}) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function update(next: A11ySettings, message: string) {
    setSettings(next);
    applySettings(next);
    saveSettings(next);
    setAnnouncement(message);
    if (next.noMotion) pauseAutoplayMedia();
  }

  // "Stop animations" also covers media on pages reached after it was turned on.
  useEffect(() => {
    if (document.documentElement.classList.contains("a11y-no-motion")) pauseAutoplayMedia();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();

    function close() {
      setOpen(false);
      buttonRef.current?.focus();
    }

    function onKeyDown(e: KeyboardEvent) {
      const panel = panelRef.current;
      if (!panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        first?.focus();
      } else if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first?.focus();
      }
    }

    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close();
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const textPercent = TEXT_STEPS[settings.textStep];
  const canGrow = settings.textStep < TEXT_STEPS.length - 1;
  const canShrink = settings.textStep > 0;

  function changeText(delta: 1 | -1) {
    if (delta === 1 ? !canGrow : !canShrink) return;
    const textStep = settings.textStep + delta;
    update({ ...settings, textStep }, `גודל טקסט ${TEXT_STEPS[textStep]}%`);
  }

  // The valuation calculator has a fixed result bar along the bottom on phones.
  const bottom = pathname.startsWith("/calculator") ? "bottom-24 lg:bottom-5" : "bottom-5";

  return (
    <div className="a11y-widget">
      <button
        ref={buttonRef}
        type="button"
        aria-label="תפריט נגישות"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => (open ? closePanel() : openPanel())}
        className={`a11y-widget-button fixed left-5 ${bottom} flex size-[56px] items-center justify-center rounded-full bg-navy-900 text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-600`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[30px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
          <circle cx="12" cy="12" r="10.25" />
          <circle cx="12" cy="6.6" r="1.55" fill="currentColor" stroke="none" />
          <path d="M6.8 9.3c1.8.5 3.5.8 5.2.8s3.4-.3 5.2-.8M12 10.1v4.2M12 14.3l-2.6 4.4M12 14.3l2.6 4.4" />
        </svg>
      </button>

      {open && (
        <>
          <div aria-hidden="true" className="a11y-widget-backdrop fixed inset-0 bg-navy-900/40 sm:hidden" />
          <div
            ref={panelRef}
            id={PANEL_ID}
            role="dialog"
            aria-modal="true"
            aria-labelledby={TITLE_ID}
            tabIndex={-1}
            className="a11y-widget-panel fixed inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white p-5 text-navy-900 shadow-2xl outline-none sm:inset-x-auto sm:bottom-[88px] sm:left-5 sm:max-h-[calc(100dvh-112px)] sm:w-[360px] sm:rounded-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={TITLE_ID} className="text-lg font-extrabold">
                הגדרות נגישות
              </h2>
              <button
                type="button"
                aria-label="סגירה"
                onClick={() => closePanel()}
                className="flex size-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-[3px] focus-visible:outline-brand-600"
              >
                <Icon className="size-5">
                  <path d="M6 6l12 12M18 6 6 18" />
                </Icon>
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
              <span className="font-semibold">גודל טקסט</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="הקטנת טקסט"
                  aria-disabled={!canShrink}
                  onClick={() => changeText(-1)}
                  className="flex size-10 items-center justify-center rounded-lg border border-slate-300 text-lg font-bold hover:border-brand-600 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 focus-visible:outline-[3px] focus-visible:outline-brand-600"
                >
                  א-
                </button>
                <span className="w-12 text-center text-sm font-semibold tabular-nums" aria-hidden="true">
                  {textPercent}%
                </span>
                <button
                  type="button"
                  aria-label="הגדלת טקסט"
                  aria-disabled={!canGrow}
                  onClick={() => changeText(1)}
                  className="flex size-10 items-center justify-center rounded-lg border border-slate-300 text-lg font-bold hover:border-brand-600 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 focus-visible:outline-[3px] focus-visible:outline-brand-600"
                >
                  א+
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {TOGGLES.map(({ key, label, icon }) => {
                const on = settings[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ ...settings, [key]: !on }, `${label} ${on ? "כבוי" : "פעיל"}`)}
                    className="a11y-toggle relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 p-2 text-center text-sm font-semibold hover:border-brand-400 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-600 aria-pressed:border-brand-600 aria-pressed:bg-brand-50"
                  >
                    <Icon>{icon}</Icon>
                    {label}
                    {on && (
                      <Icon className="absolute top-1.5 right-1.5 size-4 text-brand-600">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </Icon>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => update(DEFAULT_SETTINGS, "כל הגדרות הנגישות אופסו")}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 font-semibold text-white hover:bg-navy-700 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <Icon className="size-5">
                <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v3.5H8" />
              </Icon>
              איפוס הגדרות
            </button>

            <p aria-live="polite" className="sr-only">
              {announcement}
            </p>

            <div className="mt-4 border-t border-slate-200 pt-3 text-center">
              <Link
                href="/accessibility"
                onClick={() => closePanel({ restoreFocus: false })}
                className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-[3px] focus-visible:outline-brand-600"
              >
                הצהרת נגישות
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
