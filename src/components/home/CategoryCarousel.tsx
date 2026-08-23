import Link from "next/link";

export function CategoryCarousel({
  groups,
}: {
  groups: { id: string; name: string; slug: string }[];
}) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {groups.map((group) => (
        <Link
          key={group.id}
          href={`/businesses?groupId=${group.id}`}
          className="flex shrink-0 items-center rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-brand-400 hover:text-brand-700"
        >
          {group.name}
        </Link>
      ))}
    </div>
  );
}
