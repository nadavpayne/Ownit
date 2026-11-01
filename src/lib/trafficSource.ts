// Browser-side traffic source: captured on the visitor's landing page and kept in
// sessionStorage so it survives navigation until they send an inquiry, add a business or sign up.
// Every storage access is guarded — it can throw (private mode, blocked storage).

const STORAGE_KEY = "ownit:traffic";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

type TrafficSource = { ref: string; utm_source: string; utm_medium: string; utm_campaign: string };

function externalReferrer(): string {
  try {
    const ref = document.referrer;
    return ref && new URL(ref).hostname !== window.location.hostname ? ref : "";
  } catch {
    return "";
  }
}

/** Runs once per page load: keeps the first landing, but a URL with UTM tags replaces it. */
export function captureTrafficSource(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const hasUtm = UTM_KEYS.some((k) => params.get(k));
    if (sessionStorage.getItem(STORAGE_KEY) && !hasUtm) return;
    const source: TrafficSource = {
      ref: externalReferrer(),
      utm_source: params.get("utm_source") ?? "",
      utm_medium: params.get("utm_medium") ?? "",
      utm_campaign: params.get("utm_campaign") ?? "",
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(source));
  } catch {
    // Storage unavailable: the inquiry is just saved without a traffic source
  }
}

/** Adds the stored source to a form's data (src_captured=1 marks it as read). */
export function appendTrafficSource(formData: FormData): void {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const source = JSON.parse(raw) as Partial<TrafficSource>;
    formData.set("src_captured", "1");
    formData.set("src_ref", String(source.ref ?? ""));
    for (const key of UTM_KEYS) formData.set(key, String(source[key] ?? ""));
  } catch {
    // Ignore: no source is better than a failed submission
  }
}
