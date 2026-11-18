"use client";

import { useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toggleFavorite } from "@/actions/interactions";
import { Button } from "@/components/ui/Button";
import { trackMetaEvent } from "@/lib/metaPixel";

export function FavoriteButton({
  businessId,
  initiallyFavorited,
}: {
  businessId: string;
  initiallyFavorited: boolean;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [favorited, setFavorited] = useState(initiallyFavorited);
  const [isPending, startTransition] = useTransition();

  if (status !== "authenticated") {
    return (
      <Button variant="outline" onClick={() => router.push("/login")}>
        ♡ הוספה למועדפים
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await toggleFavorite(businessId);
          if (!result.success) return;
          setFavorited(!!result.favorited);
          if (result.favorited) trackMetaEvent("AddToWishlist", { content_ids: [businessId], content_type: "product" });
        })
      }
    >
      {favorited ? "♥ במועדפים" : "♡ הוספה למועדפים"}
    </Button>
  );
}
