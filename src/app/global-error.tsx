"use client";

// Last-resort error screen, used when the root layout itself fails. It replaces
// the whole document, so it carries its own minimal styling.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="he" dir="rtl">
      <body style={{ margin: 0, fontFamily: "Arial, Helvetica, sans-serif", background: "#f8fafc", color: "#0f172a" }}>
        <title>תקלה - Ownit</title>
        <div style={{ maxWidth: 420, margin: "96px auto", padding: "0 16px", textAlign: "center" }}>
          <h1 style={{ fontSize: 24 }}>משהו השתבש</h1>
          <p style={{ color: "#475569" }}>אירעה תקלה בטעינת האתר. אפשר לנסות שוב בעוד רגע.</p>
          {error.digest && <p style={{ fontSize: 12, color: "#94a3b8" }} dir="ltr">קוד תקלה: {error.digest}</p>}
          <button
            onClick={() => retry()}
            style={{ marginTop: 24, padding: "12px 20px", border: 0, borderRadius: 12, background: "#ea580c", color: "#fff", fontWeight: 600, cursor: "pointer" }}
          >
            לנסות שוב
          </button>
        </div>
      </body>
    </html>
  );
}
