import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  if (!query) {
    return (
      <div>
        <h1 style={{ fontSize: 22 }}>Search</h1>
        <p style={{ color: "#555e7a" }}>Type a query in the search bar above.</p>
      </div>
    );
  }

  const [{ data: items }, { data: docs }] = await Promise.all([
    db().from("TRK_work_items").select("id, title, status").ilike("title", `%${query}%`).limit(20),
    db().from("TRK_documents").select("id, title, type").or(`title.ilike.%${query}%,body.ilike.%${query}%`).limit(20),
  ]);

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Search</h1>
      <p style={{ color: "#555e7a", fontSize: 13, marginBottom: 24 }}>Results for &quot;{query}&quot;</p>

      {(items ?? []).length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 14, color: "#9ba3c4", marginBottom: 8 }}>Work items ({items?.length})</h2>
          {(items ?? []).map((i) => (
            <Link key={i.id} href={`/items/${i.id}`} style={{ display: "block", padding: "8px 12px", background: "#13151e", borderRadius: 7, marginBottom: 6, color: "#e6e8ee", textDecoration: "none", fontSize: 14 }}>
              <span style={{ marginRight: 8, fontSize: 11, background: "#2a2e46", padding: "1px 6px", borderRadius: 4, color: "#9ba3c4" }}>{i.status}</span>
              {i.title}
            </Link>
          ))}
        </div>
      )}

      {(docs ?? []).length > 0 && (
        <div>
          <h2 style={{ fontSize: 14, color: "#9ba3c4", marginBottom: 8 }}>Docs ({docs?.length})</h2>
          {(docs ?? []).map((d) => (
            <Link key={d.id} href={`/docs/${d.id}`} style={{ display: "block", padding: "8px 12px", background: "#13151e", borderRadius: 7, marginBottom: 6, color: "#e6e8ee", textDecoration: "none", fontSize: 14 }}>
              <span style={{ marginRight: 8, fontSize: 11, background: "#2a2e46", padding: "1px 6px", borderRadius: 4, color: "#9ba3c4" }}>{d.type}</span>
              {d.title}
            </Link>
          ))}
        </div>
      )}

      {(items ?? []).length === 0 && (docs ?? []).length === 0 && (
        <p style={{ color: "#555e7a" }}>No results found.</p>
      )}
    </div>
  );
}
