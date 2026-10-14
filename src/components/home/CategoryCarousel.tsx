import Link from "next/link";

/**
 * Phones: one swipeable row that runs to the screen edge. Every pill is at least 1/2.5 of the
 * screen wide, so the third one is always cut off — that's the hint there's more to scroll.
 * From sm up the pills wrap onto several lines instead, since a mouse can't swipe.
 */
export function CategoryCarousel({
  groups,
}: {
  groups: { id: string; name: string; slug: string }[];
}) {
  return (
    <div
      // Bottom padding keeps the iPhone scroll indicator clear of the pills
      className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      {groups.map((group) => (
        <Link
          key={group.id}
          href={`/businesses?groupId=${group.id}`}
          className="flex min-w-[calc((100vw-2.5rem)/2.5)] shrink-0 items-center justify-center rounded-full border border-brand-500 bg-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-brand-600 transition-colors hover:bg-brand-50 sm:min-w-0"
        >
          {group.name}
        </Link>
      ))}
    </div>
  );
}
