import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBusinessById, getSimilarBusinesses } from "@/lib/queries";
import { getBusinessViewCounts } from "@/lib/views";
import { getBusinessHealthSummary } from "@/lib/healthCheck";
import { formatNumber, formatPrice } from "@/lib/format";
import { REVENUE_RANGE_LABELS, TREND_LABELS } from "@/lib/financials";
import { isPublicListing, listingMetaDescription, listingMetaTitle, listingUrl } from "@/lib/listingMeta";
import { browsePath, cityPath, getListingPath, listingWhereFromParam } from "@/lib/seo/slugs";
import { browseHeading } from "@/lib/browse";
import { breadcrumbJsonLd, listingPageJsonLd, listingProductJsonLd } from "@/lib/seo/jsonLd";
import { listingCrumbs } from "@/lib/seo/listingCrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { socialMetadata } from "@/lib/seo/social";
import { listingShareDescription, listingShareImage } from "@/lib/seo/listingShare";
import { Badge } from "@/components/ui/Badge";
import { RelatedListings } from "@/components/business/RelatedListings";
import { RelatedListingsSkeleton } from "@/components/business/RelatedListingsSkeleton";
import { BusinessGallery } from "@/components/business/BusinessGallery";
import { BusinessViewCounter } from "@/components/business/BusinessViewCounter";
import { BusinessHealthLine } from "@/components/admin/BusinessHealthLine";
import { VerificationBadgeControl } from "@/components/admin/VerificationBadgeControl";
import { FacebookGroupInvite } from "@/components/business/FacebookGroupInvite";
import { FavoriteButton } from "@/components/business/FavoriteButton";
import { ListingInquiry } from "@/components/business/ListingInquiry";
import { whatsappShareHref } from "@/lib/listingContact";
import { ModerationActions } from "@/components/business/ModerationActions";
import { BillingAdminLine } from "@/components/admin/BillingAdminLine";
import { RemoveListingButton } from "@/components/admin/RemoveListingButton";
import { SoldToggleButton } from "@/components/admin/SoldToggleButton";
import { SoldMessageEditor } from "@/components/admin/SoldMessageEditor";
import { FeaturedToggleButton } from "@/components/admin/FeaturedToggleButton";
import { AdminListingTools } from "@/components/admin/AdminListingTools";
import { trafficSourceLabel } from "@/lib/leadSource";
import { OpenListingEditorButton } from "@/components/admin/AdminListingEditor";
import { ShareButtons, ShareChip } from "@/components/business/ShareButtons";
import { VerifiedBadge } from "@/components/business/VerifiedBadge";
import { TYPE_PAGES, typePath, typeSlugFor } from "@/lib/seo/typePages";
import {
  BUSINESS_TYPE_LABELS,
  PARTNER_TYPE_LABELS,
} from "@/lib/validations/business";

// generateMetadata and the page share one fetch per request
const getListing = cache((param: string) => getBusinessById(listingWhereFromParam(param)));

// The [id] param is "{category}-{city}-{number}" (or an old link ending in the cuid); lookup is by what follows the last hyphen
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const business = await getListing((await params).id);
  // Pending / rejected listings are visible to their owner and admins only
  // Missing (or hidden from this visitor): the page calls notFound(), and not-found.tsx sets the title
  if (!business || !isPublicListing(business.status)) {
    return { title: business ? listingMetaTitle(business) : "העסק לא נמצא", robots: { index: false } };
  }
  const url = listingUrl(business);
  return {
    title: listingMetaTitle(business),
    description: listingMetaDescription(business),
    alternates: { canonical: url },
    // Share card: price-first description and the seller's photo (or the branded card)
    ...socialMetadata({
      title: listingMetaTitle(business),
      description: listingShareDescription(business),
      url,
      image: listingShareImage(business, url),
    }),
  };
}

export default async function BusinessDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id: param } = await params;
  const query = await searchParams;
  const view = query.view;
  const signedIn = await auth();
  // "צפה כמשתמש": an admin sees the page as a signed-out visitor would
  const asVisitor = signedIn?.user?.role === "ADMIN" && view === "visitor";
  const session = asVisitor ? null : signedIn;

  const business = await getListing(param);
  if (!business) notFound();
  const { id } = business;

  // Old links ending in the cuid and outdated slugs (category or city changed) → 308 to the canonical path, keeping the query
  const path = getListingPath(business);
  if (decodeURIComponent(param) !== path.slice("/businesses/".length)) {
    const qs = new URLSearchParams(
      Object.entries(query).flatMap(([k, v]) => (Array.isArray(v) ? v : v == null ? [] : [v]).map((x) => [k, x]))
    ).toString();
    permanentRedirect(qs ? `${path}?${qs}` : path);
  }

  const isOwnerOrAdmin =
    session?.user?.id === business.sellerId || session?.user?.role === "ADMIN";

  if ((business.status === "PENDING" || business.status === "REJECTED") && !isOwnerOrAdmin && !asVisitor) {
    notFound();
  }

  // The visit itself is recorded by BusinessViewCounter once the page loads in a browser
  const viewCounts = await getBusinessViewCounts(id);
  const isAdmin = session?.user?.role === "ADMIN";
  const health = isAdmin ? await getBusinessHealthSummary(id) : null;
  const verificationDocuments = isAdmin
    ? await prisma.verificationDocument.findMany({
        where: { businessId: id },
        select: { id: true, fileName: true },
        orderBy: { uploadedAt: "asc" },
      })
    : [];
  // Where the seller came from, for the admin box (the public listing query leaves it out)
  const trafficSource = isAdmin
    ? await prisma.business.findUnique({ where: { id }, select: { trafficReferrer: true, utmSource: true, utmCampaign: true } })
    : null;

  // The package ordered for this listing and whether it is paid, for the admin's "סמן כשולם"
  const billing = isAdmin
    ? await prisma.business.findUnique({
        where: { id },
        select: { tier: true, billingStatus: true, planAmount: true, planInstallments: true, planEndsAt: true },
      })
    : null;

  const favorite = session?.user
    ? await prisma.favorite.findUnique({
        where: { userId_businessId: { userId: session.user.id, businessId: id } },
      })
    : null;

  // Shown in the inquiry form's thank-you state; only published listings take inquiries
  const similar = business.status === "PUBLISHED" ? await getSimilarBusinesses(business) : [];

  // Exact amounts are already null here when the seller chose "range only"
  // (getBusinessById strips them), so this just shows whatever came back.
  const financials = business.financials;
  const financialItems: { label: string; value: string }[] = [];
  if (financials) {
    // annualRevenue is only set when the seller chose exact numbers
    if (financials.annualRevenue != null) {
      financialItems.push({ label: "מחזור שנתי", value: formatPrice(financials.annualRevenue) });
      // Derived, not entered by the seller: the yearly figure spread evenly over 12 months
      financialItems.push({ label: "מחזור חודשי ממוצע", value: formatPrice(Math.round(financials.annualRevenue / 12)) });
    } else if (financials.revenueRange) {
      financialItems.push({ label: "טווח מחזור שנתי", value: REVENUE_RANGE_LABELS[financials.revenueRange] });
    }
    if (financials.ownerMonthlyProfit != null) {
      financialItems.push({ label: "רווח נקי חודשי לבעלים", value: formatPrice(financials.ownerMonthlyProfit) });
    }
    if (financials.monthlyRent != null) {
      financialItems.push({ label: "שכירות חודשית", value: formatPrice(financials.monthlyRent) });
    }
    if (financials.otherMonthlyCosts != null) {
      financialItems.push({ label: "עלויות תפעול חודשיות (ללא שכירות)", value: formatPrice(financials.otherMonthlyCosts) });
    }
    if (financials.trend) {
      financialItems.push({ label: "מגמה בשנתיים האחרונות", value: TREND_LABELS[financials.trend] });
    }
    if (financials.businessAgeYears != null) {
      financialItems.push({ label: "ותק העסק", value: `${financials.businessAgeYears} שנים` });
    }
    if (financials.employeeCount != null) {
      financialItems.push({ label: "מספר עובדים", value: String(financials.employeeCount) });
    }
  }

  const isOwner = session?.user?.id === business.sellerId;

  // For the phone contact bar and its WhatsApp share button
  const priceLabel = business.type === "RENT" ? "שכירות חודשית" : "מחיר";
  const whatsappHref = whatsappShareHref({
    url: listingUrl(business),
    title: business.title,
    city: business.city.name,
    priceText: business.price == null ? null : formatNumber(business.price.toString()),
  });

  // The visible breadcrumb and its JSON-LD share these steps; the city page link goes under the details
  const crumbs = listingCrumbs(business, path);
  const moreInCity = cityPath(business.city.name);
  // "עוד מאפיות למכירה": the type page for this listing's category, if it has one
  const typeSlug = typeSlugFor(business.category.slug);
  // No type page: the category group's page instead ("מסעדות ובתי קפה למכירה")
  const group = business.category.group;
  const moreOfType = typeSlug
    ? { href: typePath(typeSlug), name: `עוד ${TYPE_PAGES[typeSlug].linkName}` }
    : { href: browsePath({ category: group.slug }), name: browseHeading({ group }) };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {isPublicListing(business.status) && (
        <JsonLd
          data={[
            breadcrumbJsonLd(crumbs),
            listingPageJsonLd(business, listingUrl(business)),
            listingProductJsonLd(business, listingUrl(business), listingMetaDescription(business)),
          ]}
        />
      )}
      <Breadcrumbs crumbs={crumbs} />
      {isAdmin && <AdminListingTools businessId={business.id} />}
      {asVisitor && (
        <div className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          <span>
            תצוגה כמשתמש
            {business.status !== "PUBLISHED" && business.status !== "SOLD" && " · המודעה לא מוצגת לציבור כרגע"}
          </span>
          <Link href={path} className="font-semibold text-brand-200 underline hover:text-white">
            חזרה לתצוגת מנהל
          </Link>
        </div>
      )}
      {isOwner && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
          <p className="text-sm font-medium text-slate-700">זו המודעה שלך</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/my-businesses/${business.id}/edit`}
              className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              עריכת המודעה
            </Link>
            <Link
              href="/my-businesses"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              העסקים שלי
            </Link>
          </div>
        </div>
      )}

      {/* Admin, on a listing the public can see: fix it or take it off the site */}
      {isAdmin && (business.status === "PUBLISHED" || business.status === "SOLD") && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-slate-700">ניהול המודעה</p>
            {trafficSource && <p className="mt-0.5 text-xs text-slate-500">מקור הגעה: {trafficSourceLabel(trafficSource)}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OpenListingEditorButton className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50">
              עריכה
            </OpenListingEditorButton>
            {business.images.length > 0 && (
              <a
                href={`/api/listings/${business.id}/photos`}
                download
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                הורדת התמונות
              </a>
            )}
            {/* "עסקים נבחרים" on the home page shows live listings only */}
            {business.status === "PUBLISHED" && (
              <FeaturedToggleButton businessId={business.id} isFeatured={business.isFeatured} />
            )}
            <SoldToggleButton businessId={business.id} isSold={business.status === "SOLD"} />
            <RemoveListingButton businessId={business.id} />
          </div>
          {/* A sold listing can carry the seller's WhatsApp message, shown on the home page's sold card */}
          {business.status === "SOLD" && (
            <SoldMessageEditor businessId={business.id} message={business.soldMessage} sentAt={business.soldMessageAt?.toISOString() ?? null} />
          )}
        </div>
      )}

      {business.status === "REJECTED" && isOwnerOrAdmin && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          <p>
            המודעה לא אושרה ואינה מוצגת באתר.
            {isOwner && " אפשר לערוך אותה, והיא תישלח שוב לאישור."}
          </p>
          {isAdmin && (
            <div className="mt-3">
              <ModerationActions businessId={business.id} hasDocuments={verificationDocuments.length > 0} />
            </div>
          )}
        </div>
      )}

      {business.status === "PENDING" && isOwnerOrAdmin && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          <p>העסק ממתין לאישור אדמין ואינו מוצג עדיין באתר לציבור.</p>
          {billing && <BillingAdminLine businessId={business.id} billing={billing} />}
          {trafficSource && <p className="mt-1 text-xs text-amber-800">מקור הגעה: {trafficSourceLabel(trafficSource)}</p>}
          {isAdmin && (
            <div className="mt-3">
              <ModerationActions businessId={business.id} hasDocuments={verificationDocuments.length > 0} />
            </div>
          )}
        </div>
      )}

      {isAdmin && verificationDocuments.length > 0 && (
        <VerificationBadgeControl
          businessId={business.id}
          verificationStatus={business.verificationStatus}
          awaitingApproval={business.status === "PENDING"}
          documents={verificationDocuments}
        />
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BusinessGallery
            mainImageUrl={business.mainImageUrl}
            images={business.images}
            title={business.title}
          />

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge color="brand">{business.category.name}</Badge>
            <Badge color="slate">{BUSINESS_TYPE_LABELS[business.type]}</Badge>
            {business.verificationStatus === "VERIFIED" && <VerifiedBadge className="shadow-none ring-0" />}
            {business.status === "SOLD" && <Badge color="slate">נמכר</Badge>}
            {business.status === "PUBLISHED" && (
              <ShareChip
                url={listingUrl(business)}
                title={business.title}
                city={business.city.name}
                priceText={business.price == null ? null : formatNumber(business.price.toString())}
              />
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 md:text-3xl">
            {business.title}
          </h1>
          <p className="mt-1 text-slate-500">
            {business.city.name}
            {business.address && (!business.addressPrivate || isOwnerOrAdmin) ? ` · ${business.address}` : ""}
          </p>
          <p className="mt-1 text-xs text-slate-500">מס&apos; מודעה: {business.listingNumber}</p>
          {business.address && business.addressPrivate && (
            <p className="mt-1 text-xs text-slate-500">
              {isOwnerOrAdmin ? "הכתובת מוצגת רק לך ולצוות Ownit" : "הכתובת המדויקת חסויה — תוצג לאחר יצירת קשר עם המוכר"}
            </p>
          )}
          <BusinessViewCounter businessId={business.id} initial={viewCounts} visible={isOwnerOrAdmin} />
          {health && <BusinessHealthLine summary={health} />}

          {/* Numbers first: buyers look for them before reading the description */}
          {financialItems.length > 0 && (
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="mb-4 text-lg font-bold text-slate-900">נתונים פיננסיים</h2>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {financialItems.map((item) => (
                  <FinancialItem key={item.label} label={item.label} value={item.value} />
                ))}
              </dl>
            </div>
          )}

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="mb-3 text-lg font-bold text-slate-900">תיאור העסק</h2>
            <p className="whitespace-pre-line leading-relaxed text-slate-700">
              {business.description}
            </p>
          </div>

          {business.reasonForSale && (
            <div className="mt-6">
              <h2 className="mb-2 text-lg font-bold text-slate-900">סיבת המכירה</h2>
              <p className="leading-relaxed text-slate-700">{business.reasonForSale}</p>
            </div>
          )}

          {business.partnershipDetails && (
            <div className="mt-6">
              <h2 className="mb-2 text-lg font-bold text-slate-900">סוג שותפות מבוקש</h2>
              <p className="text-slate-700">
                {PARTNER_TYPE_LABELS[business.partnershipDetails.partnerType]}
              </p>
            </div>
          )}

          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-6">
            <a href={moreOfType.href} className="font-semibold text-brand-700 hover:underline">
              {moreOfType.name}
            </a>
            {moreInCity && (
              <a href={moreInCity} className="font-semibold text-brand-700 hover:underline">
                עוד עסקים למכירה ב{business.city.name}
              </a>
            )}
            <a href="/businesses" className="font-semibold text-brand-700 hover:underline">
              כל העסקים למכירה
            </a>
          </p>

          {isPublicListing(business.status) && <FacebookGroupInvite source="listing" className="mt-6" />}
        </div>

        {/* Not sticky: with the inquiry form it's taller than the screen */}
        <aside className="h-fit rounded-2xl border border-slate-200 p-6">
          <p className="text-sm text-slate-500">{business.type === "RENT" ? "שכירות חודשית" : "מחיר"}</p>
          <p className="mt-1 text-3xl font-extrabold text-brand-700">
            {formatPrice(business.price)}
          </p>
          {/* What the seller marked in the wizard; older listings weren't asked */}
          {business.viaBroker != null && (
            <p className="mt-2 text-sm font-semibold text-slate-600">
              {business.viaBroker ? (
                "מפורסם דרך מתווך"
              ) : (
                <Link href="/businesses/without-broker" className="underline underline-offset-2 hover:text-brand-700">
                  ללא תיווך – ישירות מהבעלים
                </Link>
              )}
            </p>
          )}
          {/* Only a "yes" is shown; a "no" would read as a minus */}
          {business.ownerSupport && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              כולל ליווי מהבעלים
            </p>
          )}

          <div className="mt-4">
            <FavoriteButton businessId={business.id} initiallyFavorited={!!favorite} />
          </div>

          {business.status === "PUBLISHED" && (
            <div className="mt-4">
              <ShareButtons
                url={listingUrl(business)}
                title={business.title}
                city={business.city.name}
                priceText={business.price == null ? null : formatNumber(business.price.toString())}
              />
            </div>
          )}

          <div className="mt-6 border-t border-slate-200 pt-6">
            {business.status === "PUBLISHED" ? (
              <ListingInquiry
                priceLabel={priceLabel}
                price={formatPrice(business.price)}
                listingNumber={business.listingNumber}
                whatsappHref={whatsappHref}
                form={{
                  listingId: business.id,
                  defaultName: session?.user?.name ?? "",
                  defaultEmail: session?.user?.email ?? "",
                  similar: similar.map((b) => ({
                    id: b.id,
                    href: getListingPath(b),
                    title: b.title,
                    price: b.price?.toString() ?? null,
                    mainImageUrl: b.mainImageUrl,
                    city: { name: b.city.name },
                  })),
                }}
              />
            ) : (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {business.status === "SOLD"
                  ? "העסק נמכר ואינו מקבל פניות."
                  : "טופס הפנייה יופיע אחרי שהעסק יאושר ויפורסם."}
              </p>
            )}
            {business.status === "PUBLISHED" && (
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link href="/guides/buying-an-existing-business" className="font-semibold text-brand-700 underline-offset-2 hover:underline">מה לבדוק לפני שקונים</Link>
                <Link href="/guides/business-sale-agreement" className="font-semibold text-brand-700 underline-offset-2 hover:underline">מה צריך להיות בחוזה</Link>
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Streams in after the listing itself */}
      {isPublicListing(business.status) && (
        <Suspense fallback={<RelatedListingsSkeleton />}>
          <RelatedListings listing={business} />
        </Suspense>
      )}
    </div>
  );
}

function FinancialItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}
