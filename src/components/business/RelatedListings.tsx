import { BusinessCard } from "@/components/business/BusinessCard";
import { getRelatedListings } from "@/lib/listings/getRelatedListings";

// Card is 80% of the screen on phones, 45% on tablets, a quarter of the max-w-5xl page on desktop
const CARD_IMAGE_SIZES = "(max-width: 640px) 80vw, (max-width: 1024px) 45vw, 256px";

type Props = { listing: Parameters<typeof getRelatedListings>[0] };

/** "עסקים נוספים שעשויים לעניין אותך" at the bottom of a listing page; renders nothing under 2 matches. */
export async function RelatedListings({ listing }: Props) {
  const related = await getRelatedListings(listing);
  if (related.length === 0) return null;

  return (
    <section aria-labelledby="related-listings-heading" className="mt-12 border-t border-slate-200 pt-8">
      <h2 id="related-listings-heading" className="mb-4 text-xl font-bold text-slate-900">
        עסקים נוספים שעשויים לעניין אותך
      </h2>
      {/* Phones and tablets: one swipeable row with the next card peeking in. Desktop: a 4-column grid. */}
      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0">
        {related.map(({ listing: b }) => (
          <li key={b.id} className="grid w-[80%] shrink-0 snap-start sm:w-[45%] lg:w-auto">
            <BusinessCard business={b} imageSizes={CARD_IMAGE_SIZES} />
          </li>
        ))}
      </ul>
    </section>
  );
}
