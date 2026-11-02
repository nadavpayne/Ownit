import type { ReactNode } from "react";
import { CONTACT } from "@/lib/seo/site";

const FILLED = { viewBox: "0 0 24 24", fill: "currentColor", className: "h-5 w-5", "aria-hidden": true } as const;

const NETWORKS: { label: string; url: string; icon: ReactNode }[] = [
  {
    label: "LinkedIn",
    url: CONTACT.linkedinUrl,
    icon: (
      <svg {...FILLED}>
        <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    url: CONTACT.facebookUrl,
    icon: (
      <svg {...FILLED}>
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    url: CONTACT.instagramUrl,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

const CIRCLE = "flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-slate-600";

/** Round social icons for the footer. A network with no URL in CONTACT shows as a plain icon, not a link. */
export function SocialLinks() {
  return (
    <ul className="mt-4 flex gap-3 border-t border-slate-200 pt-4">
      {NETWORKS.map((n) => (
        <li key={n.label}>
          {n.url ? (
            <a
              href={n.url}
              target="_blank"
              rel="noopener"
              aria-label={`Ownit ב-${n.label}`}
              className={`${CIRCLE} transition-colors hover:bg-brand-600 hover:text-white`}
            >
              {n.icon}
            </a>
          ) : (
            // shortcut: no page address yet, so nothing to open. Set the URL in CONTACT to make it a link.
            <span aria-hidden="true" className={CIRCLE}>
              {n.icon}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
