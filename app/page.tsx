// Prefix for links so they resolve under a GitHub Pages sub-path when the site
// is statically exported. Empty for local dev and Vercel (served at root).
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: "0.8rem",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "#7aa2ff",
        }}
      >
        Onboarding · Founding Engineer
      </div>
      <h1 style={{ fontSize: "2.5rem", margin: 0 }}>Hello, world 👋</h1>
      <p style={{ maxWidth: "42ch", lineHeight: 1.6, color: "#aab0bd" }}>
        This is the company skeleton: a lean, AI-friendly stack that runs locally and ships
        continuously to Vercel. Edit <code>app/page.tsx</code> and push — CI builds it and Vercel
        deploys it.
      </p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
        <a
          href={`${BASE}/api/health`}
          style={{
            padding: "0.6rem 1rem",
            borderRadius: "0.5rem",
            background: "#1a1f2b",
            color: "#e6e8ee",
            textDecoration: "none",
            border: "1px solid #2a3140",
          }}
        >
          GET /api/health
        </a>
      </div>
      <p style={{ color: "#7f8798", fontSize: "0.85rem", margin: 0 }}>
        Dynamic API seam (run locally or on Vercel):{" "}
        <code>curl &quot;localhost:3000/api/echo?message=hi&quot;</code>
      </p>
    </main>
  );
}
