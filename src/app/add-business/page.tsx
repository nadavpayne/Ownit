import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { socialMetadata } from "@/lib/seo/social";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCategoryGroups, getCities } from "@/lib/queries";
import { getComparablesByGroup } from "@/lib/valuationQueries";
import { AddBusinessWizard } from "@/components/business/AddBusinessWizard";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { ADD_BUSINESS_DESCRIPTION } from "@/content/addBusiness/sellContent";
import { getPricingPlan } from "@/lib/pricing";
import { getInstagramFollowers } from "@/lib/instagramFollowers";
import { fastSlotsLeft } from "@/lib/payments/fastCap";

const TITLE = "פרסום עסק למכירה";
const DESCRIPTION = ADD_BUSINESS_DESCRIPTION;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/add-business" }),
  alternates: { canonical: "/add-business" },
};

export default async function AddBusinessPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  // Account first (owner's request 13.12): sign-up, email code, then back here with the seller details filled in
  const session = await auth();
  if (!session?.user) {
    const back = plan ? `/add-business?plan=${encodeURIComponent(plan)}` : "/add-business";
    redirect(`/register?reason=sell&callbackUrl=${encodeURIComponent(back)}`);
  }
  const [slotsLeft, instagramFollowers] = await Promise.all([fastSlotsLeft(), getInstagramFollowers()]);
  const chosen = getPricingPlan(plan)?.id;
  // A full מכירה מהירה can't start preselected; the wizard falls back to its default
  const initialPlan = chosen === "fast" && slotsLeft === 0 ? undefined : chosen;

  const [categoryGroups, cities, comparables, currentUser] = await Promise.all([
    getCategoryGroups(),
    getCities(),
    // For the valuation calculator on the price step
    getComparablesByGroup(),
    session?.user
      ? prisma.user.findUnique({
          where: { id: session.user.id },
          select: { fullName: true, email: true, phone: true },
        })
      : null,
  ]);

  return (
    <div>
      {/* Same photo header as the home page and /businesses, above every wizard step */}
      <div className="relative overflow-hidden py-8 text-center text-white md:py-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`mx-auto max-w-2xl px-4 text-2xl font-extrabold md:text-4xl ${HERO_TITLE_SHADOW}`}>
            המקום הטוב ביותר למכור את העסק שלך
          </h1>
          <p className={`mt-2 px-4 text-white/90 ${HERO_TITLE_SHADOW}`}>הציגו את העסק לקונים רציניים – בלי לשלם עמלת תיווך</p>
          {/* Orange text doesn't read on the photo: a light pill instead */}
          <p className="mx-auto mt-4 w-fit max-w-[calc(100%-2rem)] rounded-xl bg-white/90 px-4 py-2 text-sm font-medium text-brand-700">
            ✓ עסקים שמצרפים מסמכים כספיים מקבלים תג &apos;מחזור מאומת&apos;, יותר חשיפה וסיכוי גבוה יותר להימכר.
          </p>
        </div>
      </div>

      <AddBusinessWizard
        categoryGroups={categoryGroups}
        cities={cities}
        comparables={comparables}
        userFullName={currentUser?.fullName ?? session?.user?.name ?? ""}
        userEmail={currentUser?.email ?? session?.user?.email ?? ""}
        userPhone={currentUser?.phone ?? null}
        isSignedIn={!!session?.user}
        initialPlan={initialPlan}
        fastSlotsLeft={slotsLeft}
        instagramFollowers={instagramFollowers}
      />
      {/* Nothing under the form on purpose (owner's request 26.12): how selling works is on /sell-business */}
    </div>
  );
}
