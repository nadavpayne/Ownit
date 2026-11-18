"use client";

import { useEffect, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { getMyFavoriteIds } from "@/actions/favoriteIds";
import { toggleFavorite } from "@/actions/interactions";
import { trackMetaEvent } from "@/lib/metaPixel";

// A business the visitor tried to save before signing up; saved once they come back signed in
const PENDING_KEY = "pendingFavorite";

// One request per page load for every heart on the page
let favoriteIds: Promise<Set<string>> | null = null;
function loadFavoriteIds() {
  favoriteIds ??= getMyFavoriteIds().then((ids) => new Set(ids));
  return favoriteIds;
}

/**
 * The heart on a business card: an empty outline that fills orange once the business is saved
 * to "מועדפים". A signed-out visitor is sent to sign up, and the business is saved when they return.
 */
export function CardFavoriteHeart({ businessId, className = "" }: { businessId: string; className?: string }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    loadFavoriteIds().then((ids) => {
      if (cancelled) return;
      if (sessionStorage.getItem(PENDING_KEY) === businessId) {
        sessionStorage.removeItem(PENDING_KEY);
        if (!ids.has(businessId)) {
          startTransition(async () => {
            const result = await toggleFavorite(businessId);
            if (result.success && result.favorited) {
              trackMetaEvent("AddToWishlist", { content_ids: [businessId], content_type: "product" });
              ids.add(businessId);
              setSaved(true);
            }
          });
          return;
        }
      }
      setSaved(ids.has(businessId));
    });
    return () => {
      cancelled = true;
    };
  }, [status, businessId]);

  function onClick() {
    if (status !== "authenticated") {
      sessionStorage.setItem(PENDING_KEY, businessId);
      router.push(`/register?reason=favorite&callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    startTransition(async () => {
      const result = await toggleFavorite(businessId);
      if (!result.success) return;
      setSaved(!!result.favorited);
      if (result.favorited) trackMetaEvent("AddToWishlist", { content_ids: [businessId], content_type: "product" });
      const ids = await loadFavoriteIds();
      if (result.favorited) ids.add(businessId);
      else ids.delete(businessId);
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isPending}
      aria-pressed={saved}
      aria-label={saved ? "הסרה מהמועדפים" : "שמירה למועדפים"}
      className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/90 transition-transform active:scale-90 disabled:opacity-60 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path
          d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.2 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 5.5 3.7 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
          fill={saved ? "#ea580c" : "none"}
          stroke={saved ? "#ea580c" : "#64748b"}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
