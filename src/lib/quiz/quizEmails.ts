// Emails for quiz leads: the buyer's result, and the admin's new-lead notice.

import { escapeHtml } from "@/lib/html";
import { formatPhone } from "@/lib/format";
import { trafficSourceLabel } from "@/lib/leadSource";
import { button, layout, row, siteUrl, table } from "@/lib/leadEmails";
import { browsePath } from "@/lib/seo/slugs";
import { MATCH_KIND_LABELS, quizAnswerLines, type QuizRecord } from "@/lib/quiz/record";
import { PERSONAS } from "@/lib/quiz/personas";

/** One line per match: "ההתאמה שלך: בר (2 עסקים זמינים עכשיו)", linked to its browse page. */
function matchLines(record: QuizRecord): string {
  return record.matches
    .map((m) => {
      const available = m.fitting > 0 ? ` · ${m.fitting === 1 ? "עסק אחד זמין" : `${m.fitting} עסקים זמינים`} עכשיו` : "";
      return `<li style="margin:0 0 8px"><strong>${MATCH_KIND_LABELS[m.kind]}:</strong> <a href="${siteUrl()}${browsePath({ category: m.groupSlug })}" style="color:#ea580c;font-weight:bold">${escapeHtml(m.name)}</a>${available}</li>`;
    })
    .join("");
}

/** To the buyer, right after they leave their details on the result screen. */
export function buyerQuizResultEmail(buyerName: string, record: QuizRecord, resultUrl: string) {
  const persona = PERSONAS.find((p) => p.id === record.persona.id);
  const subject = `יצא לך: ${record.persona.name} — התוצאה שלך ב-Ownit`;
  const body = `
    <p style="margin:0 0 12px">שלום ${escapeHtml(buyerName)},</p>
    <p style="margin:0 0 12px">הנה התוצאה שלך במבחן "איזה עסק מתאים לי":</p>
    <p style="margin:0 0 8px;font-size:22px;font-weight:bold">${persona?.emoji ?? ""} ${escapeHtml(record.persona.name)}</p>
    ${persona ? `<p style="margin:0 0 16px">${escapeHtml(persona.blurb)}</p>` : ""}
    <p style="margin:0 0 8px;font-weight:bold">העסקים שהכי מתאימים לך:</p>
    <ul style="margin:0 0 12px;padding:0 20px 0 0">${matchLines(record)}</ul>
    <p style="margin:0 0 12px">צוות Ownit יעבור על התוצאה שלך ויחזור אליך עם עסקים מתאימים.</p>
    ${button(resultUrl, "לתוצאה המלאה ←")}
    <p style="margin:20px 0 0">יש שאלות? אפשר פשוט להשיב למייל הזה.</p>`;
  return { subject, html: layout(`יצא לך: ${record.persona.name}`, body) };
}

/** To the Ownit admin, on every new quiz lead. */
export function adminNewQuizLeadEmail(
  lead: { id: string; fullName: string; phone: string; email: string; newsletterOptIn: boolean; trafficReferrer: string | null; utmSource: string | null; utmCampaign: string | null },
  record: QuizRecord
) {
  const subject = `ליד חדש מהמבחן – ${record.persona.name} – ${lead.fullName}`;
  const body = `
    <p style="margin:0 0 12px"><strong>${escapeHtml(lead.fullName)}</strong> סיים/ה את מבחן ההתאמה והשאיר/ה פרטים.</p>
    ${button(`${siteUrl()}/admin/leads/${lead.id}`, "לטיפול בפנייה ←")}
    <div style="height:20px"></div>
    ${table([
      row("שם", escapeHtml(lead.fullName)),
      row("טלפון", `<span dir="ltr">${escapeHtml(formatPhone(lead.phone))}</span>`),
      row("אימייל", `<span dir="ltr">${escapeHtml(lead.email)}</span>`),
      row("סוג", escapeHtml(record.persona.name)),
      row("התאמות", escapeHtml(record.matches.map((m) => m.name).join(" · "))),
      ...quizAnswerLines(record.answers).slice(-3).map((l) => row(l.question, escapeHtml(l.answer))),
      row("עדכונים במייל", lead.newsletterOptIn ? "כן" : "לא"),
      row("מקור", escapeHtml(trafficSourceLabel(lead))),
    ])}`;
  return { subject, html: layout("ליד חדש ממבחן ההתאמה", body) };
}
