import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { createDoc } from "../../lib/actions";
import type { Doc } from "../../lib/supabase";
import { isStale, STALE_DOC_DAYS } from "../../lib/supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

const DOC_TYPES = ["note", "spec", "decision", "reference", "runbook", "other"];

export default async function DocsPage({ searchParams }: { searchParams: Promise<{ type?: string; q?: string }> }) {
  const sp = await searchParams;
  const typeFilter = sp.type;
  const q = sp.q?.toLowerCase();

  let query = db().from("TRK_documents").select("*").order("updated_at", { ascending: false });
  if (typeFilter) query = query.eq("type", typeFilter);

  const { data } = await query;
  const docs = ((data ?? []) as Doc[]).filter((d) =>
    q ? d.title.toLowerCase().includes(q) || d.body.toLowerCase().includes(q) : true
  );

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Docs</h1>
        <form action={async (fd: FormData) => {
          "use server";
          const title = fd.get("title") as string;
          const type = fd.get("type") as string;
          if (title?.trim()) await createDoc({ title: title.trim(), type });
        }} style={{ display: "flex", gap: 8 }}>
          <input name="title" placeholder="New doc title…" required style={inputStyle} />
          <select name="type" style={selectStyle}>
            {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button type="submit" style={btnStyle}>+ Add</button>
        </form>
      </div>

      {/* Type filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <Link href="/docs" style={typeFilter ? chipStyle : activeChipStyle}>All</Link>
        {DOC_TYPES.map((t) => (
          <Link key={t} href={`/docs?type=${t}`} style={t === typeFilter ? activeChipStyle : chipStyle}>{t}</Link>
        ))}
      </div>

      {/* Search */}
      <form method="get" style={{ marginBottom: 16 }}>
        {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
        <input name="q" defaultValue={q} placeholder="Filter by title or body…" style={{ ...inputStyle, width: 280 }} />
      </form>

      <div style={{ display: "grid", gap: 10 }}>
        {docs.length === 0 && <p style={{ color: "#555e7a" }}>No docs yet.</p>}
        {docs.map((doc) => {
          const stale = isStale(doc.updated_at, STALE_DOC_DAYS);
          return (
            <Link key={doc.id} href={`/docs/${doc.id}`} style={{ textDecoration: "none" }}>
              <div style={{ background: "#13151e", borderRadius: 8, padding: "12px 14px", border: "1px solid #222636", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12, padding: "2px 7px", borderRadius: 4, background: "#2a2e46", color: "#9ba3c4" }}>{doc.type}</span>
                <span style={{ color: "#e6e8ee", fontWeight: 500, fontSize: 14, flex: 1 }}>{doc.title}</span>
                {stale && <span style={{ fontSize: 11, color: "#c07020" }}>stale</span>}
                <span style={{ fontSize: 12, color: "#555e7a" }}>{new Date(doc.updated_at).toLocaleDateString()}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = { background: "#1c1f2e", border: "1px solid #2a2e46", borderRadius: 6, padding: "7px 12px", color: "#e6e8ee", fontSize: 14 };
const selectStyle: React.CSSProperties = { background: "#1c1f2e", border: "1px solid #2a2e46", borderRadius: 6, padding: "7px 10px", color: "#e6e8ee", fontSize: 14 };
const btnStyle: React.CSSProperties = { background: "#7c9cff", border: "none", borderRadius: 6, padding: "7px 14px", color: "#0b0d12", fontWeight: 600, fontSize: 14, cursor: "pointer" };
const chipStyle: React.CSSProperties = { fontSize: 12, padding: "3px 10px", borderRadius: 20, background: "#1c1f2e", color: "#9ba3c4", border: "1px solid #2a2e46", textDecoration: "none" };
const activeChipStyle: React.CSSProperties = { ...chipStyle, background: "#7c9cff22", color: "#7c9cff", borderColor: "#7c9cff44" };
