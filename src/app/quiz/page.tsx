import type { Metadata } from "next";
import { socialMetadata } from "@/lib/seo/social";
import { HeroBackground, HERO_TITLE_SHADOW } from "@/components/home/HeroBackground";
import { QuizFlow } from "@/components/quiz/QuizFlow";

const TITLE = "איזה עסק מתאים לי? מבחן של דקה";
const DESCRIPTION = "9 שאלות קצרות על איך שאתם רוצים לעבוד, עם מי ובאיזה תקציב, ותגלו איזה עסק באמת מתאים לכם.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...socialMetadata({ title: `${TITLE} | Ownit`, description: DESCRIPTION, url: "/quiz" }),
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  return (
    <div>
      {/* Same photo header as the home page and /dream-business */}
      <div className="relative overflow-hidden py-8 text-center text-white md:py-10">
        <HeroBackground imageClassName="object-cover object-[center_62%]" />
        <div className="relative">
          <h1 className={`mx-auto max-w-2xl px-4 text-2xl font-extrabold md:text-4xl ${HERO_TITLE_SHADOW}`}>איזה עסק באמת מתאים לך?</h1>
          <p className={`mx-auto mt-2 max-w-2xl px-4 text-white/90 ${HERO_TITLE_SHADOW}`}>
            איך אתם רוצים לעבוד, עם מי ובאיזה תקציב? תשע שאלות ודקה אחת, ותדעו איזה עסק באמת מתאים לכם.
          </p>
        </div>
      </div>
      <div className="px-4 pb-16 pt-8">
        <QuizFlow />
      </div>
    </div>
  );
}
