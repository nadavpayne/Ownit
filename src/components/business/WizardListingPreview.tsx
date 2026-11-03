"use client";

import { useEffect, useState } from "react";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";

/**
 * The listing card as it will appear on the site, built from what the seller typed in
 * the wizard (nothing is saved yet). The main photo is shown from the local file.
 */
export function WizardListingPreview({
  mainImage,
  ...listing
}: Omit<BusinessCardData, "id" | "listingNumber" | "mainImageUrl" | "status"> & { mainImage: File | null }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!mainImage) return;
    const url = URL.createObjectURL(mainImage);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the object URL is an external resource created and revoked here
    setImageUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setImageUrl(null);
    };
  }, [mainImage]);

  return <BusinessCard business={{ ...listing, id: "preview", listingNumber: 0, status: "PUBLISHED", mainImageUrl: imageUrl }} />;
}
