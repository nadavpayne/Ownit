"use client";

import Image from "next/image";
import { useState } from "react";
import { getImageCredit, isIllustrativeImage, type ImageCredit } from "@/lib/images";
import { IllustrativeNote, ImageCredits } from "@/components/business/IllustrativeLabel";

export function BusinessGallery({
  mainImageUrl,
  images,
  title,
}: {
  mainImageUrl: string | null;
  images: { id: string; url: string }[];
  title: string;
}) {
  const allImages = [
    ...(mainImageUrl ? [{ id: "main", url: mainImageUrl }] : []),
    ...images,
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const credits = allImages.map((image) => getImageCredit(image.url)).filter((c): c is ImageCredit => c !== null);

  if (allImages.length === 0) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
        אין תמונות
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-100">
        <Image
          src={allImages[activeIndex].url}
          alt={title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 66vw"
          priority
        />
      </div>
      {allImages.some((image) => isIllustrativeImage(image.url)) && <IllustrativeNote />}
      <ImageCredits credits={credits} />

      {allImages.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {allImages.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setActiveIndex(index)}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                index === activeIndex ? "border-brand-600" : "border-transparent"
              }`}
            >
              <Image src={image.url} alt="" fill className="object-cover" sizes="80px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
