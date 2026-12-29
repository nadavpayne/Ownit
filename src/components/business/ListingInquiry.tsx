"use client";

import { useCallback, useState, type ComponentProps } from "react";
import { InquiryForm } from "@/components/business/InquiryForm";
import { ContactBar } from "@/components/business/ContactBar";
import { ContactSheet } from "@/components/business/ContactSheet";
import type { SharedListing } from "@/components/business/ShareButtons";
import { INQUIRY_ANCHOR } from "@/lib/listingContact";

/**
 * A published listing's inquiry form, plus the phone contact bar whose "השאירו פרטים" opens it in a sheet.
 * The form's fields have fixed ids, so it is rendered once: in its place on the page, or in the sheet.
 */
export function ListingInquiry({
  form,
  priceLabel,
  price,
  listingNumber,
  share,
}: {
  form: ComponentProps<typeof InquiryForm>;
  priceLabel: string;
  price: string;
  listingNumber: number;
  share: SharedListing;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <>
      <div id={INQUIRY_ANCHOR}>{!sheetOpen && <InquiryForm {...form} />}</div>

      <ContactBar
        priceLabel={priceLabel}
        price={price}
        share={share}
        onContact={() => setSheetOpen(true)}
        hidden={sheetOpen}
      />

      <ContactSheet open={sheetOpen} onClose={closeSheet} title="השאירו פרטים למוכר" subtitle={`מודעה ${listingNumber} · ${price}`}>
        <InquiryForm {...form} />
      </ContactSheet>
    </>
  );
}
