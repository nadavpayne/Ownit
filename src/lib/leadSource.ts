// Turns a lead's raw source metadata into short Hebrew labels for the admin
// screen and emails. The raw values stay in the database.

/** e.g. "Chrome · Windows · מחשב", "Safari · iOS · נייד". */
export function describeUserAgent(ua: string | null | undefined): string | null {
  if (!ua) return null;

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /CriOS|Chrome\//.test(ua)
          ? "Chrome"
          : /FxiOS|Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : "דפדפן אחר";

  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "מערכת אחרת";

  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
    ? "טאבלט"
    : /Mobi|iPhone|iPod/.test(ua)
      ? "נייד"
      : "מחשב";

  return `${browser} · ${os} · ${device}`;
}

const KNOWN_SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)yad2\.co\.il$/, "יד2"],
];

// Plain utm_source values ("facebook", "fb", "ig"…)
const KNOWN_NAMES: Record<string, string> = {
  google: "Google", facebook: "Facebook", fb: "Facebook", instagram: "Instagram", ig: "Instagram",
  twitter: "X", x: "X", linkedin: "LinkedIn", whatsapp: "WhatsApp", tiktok: "TikTok", bing: "Bing",
  yad2: "יד2", newsletter: "ניוזלטר", email: "מייל",
};

function sourceName(value: string): string {
  const lower = value.toLowerCase();
  if (KNOWN_NAMES[lower]) return KNOWN_NAMES[lower];
  for (const [pattern, name] of KNOWN_SOURCES) if (pattern.test(lower)) return name;
  return value;
}

/**
 * "Google", "Facebook / summer_sale", "ישיר", or "לא ידוע" for leads from before
 * traffic tracking existed (trafficReferrer null and no UTM values).
 */
export function trafficSourceLabel(lead: {
  trafficReferrer: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
}): string {
  const campaign = lead.utmCampaign ? ` / ${lead.utmCampaign}` : "";
  if (lead.utmSource) return sourceName(lead.utmSource) + campaign;
  if (lead.trafficReferrer) {
    try {
      return sourceName(new URL(lead.trafficReferrer).hostname.replace(/^www\./, "")) + campaign;
    } catch {
      return lead.trafficReferrer + campaign;
    }
  }
  if (lead.trafficReferrer === "") return lead.utmCampaign ? lead.utmCampaign : "ישיר";
  return lead.utmCampaign ?? "לא ידוע";
}
