import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateDoc, deleteDoc } from "../../../lib/actions";
import type { Doc, WorkItem } from "../../../lib/supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

const DOC_TYPES = ["note", "spec", "decision", "reference", "runbook", "other"];

export default async function DocDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { data: doc } = await db().from("TRK_documents").select("*").eq("id", id).single();
  if (!doc) notFound();

  const { data: links } = await db()
    .from("TRK_item_doc_links")
    .select("work_item_id, TRK_work_items(*)")
    .eq("doc_id", id);

  const linkedItems = (links ?? []).map((l: { work_item_id: string; TRK_work_items: WorkItem | WorkItem[] }) => Array.isArray(l.TRK_work_items) ? l.TRK_work_items[0] : l.TRK_work_items).filter(Boolean) as WorkItem[];

  const d = doc as Doc;

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <Link href="/docs" style={{ color: "#7c9cff", fontSize: 13, textDecoration: "none" }}>← Docs</Link>
        <form action={async () => {
          "use server";
          await deleteDoc(id);
        }} style={{ marginLeft: "auto" }}>
          <button type="submit" style={{ background: "none", border: "1px solid #e0525222", borderRadius: 5, color: "#e05252", cursor: "pointer", fontSize: 12, padding: "3px 10px" }}>Delete doc</button>
        </form>
      </div>

      <form action={async (fd: FormData) => {
        "use server";
        await updateDoc(id, {
          title: fd.get("title") as string,
          type: fd.get("type") as string,
          url: fd.get("url") as string,
          body: fd.get("body") as string,
        });
      }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
          <input name="title" defaultValue={d.title} required style={{ ...inputStyle, flex: 1, fontSize: 20, fontWeight: 600 }} />
          <select name="type" defaultValue={d.type} style={selectStyle}>
            {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <label style={labelStyle}>
          URL (optional)
          <input name="url" defaultValue={d.url} style={inputStyle} placeholder="https://…" />
        </label>
        <label style={{ ...labelStyle, marginTop: 12 }}>
          Body (markdown)
          <textarea
            name="body"
            defaultValue={d.body}
            rows={18}
            style={{ ...inputStyle, resize: "vertical", fontFamily: "ui-monospace,monospace", fontSize: 13 }}
          />
        </label>
        <button type="submit" style={{ ...btnStyle, marginTop: 12 }}>Save</button>
      </form>

      {/* Linked items */}
      {linkedItems.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 14, color: "#9ba3c4", marginBottom: 8 }}>Linked work items</h2>
          {linkedItems.map((item: WorkItem) => (
            <Link key={item.id} href={`/items/${item.id}`} style={{ display: "block", color: "#7c9cff", fontSize: 14, textDecoration: "none", marginBottom: 4 }}>
              {item.title}
            </Link>
          ))}
        </div>
      )}

      <div style={{ marginTop: 20, fontSize: 12, color: "#555e7a" }}>
        Last updated: {new Date(d.updated_at).toLocaleString()}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: "#1c1f2e",
  border: "1px solid #2a2e46",
  borderRadius: 6,
  padding: "7px 12px",
  color: "#e6e8ee",
  fontSize: 14,
  width: "100%",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = {
  background: "#1c1f2e",
  border: "1px solid #2a2e46",
  borderRadius: 6,
  padding: "7px 10px",
  color: "#e6e8ee",
  fontSize: 14,
};

const labelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  fontSize: 12,
  color: "#9ba3c4",
};

const btnStyle: React.CSSProperties = {
  background: "#7c9cff",
  border: "none",
  borderRadius: 6,
  padding: "7px 16px",
  color: "#0b0d12",
  fontWeight: 600,
  fontSize: 14,
  cursor: "pointer",
};
