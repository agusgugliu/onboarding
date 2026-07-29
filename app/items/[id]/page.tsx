import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateWorkItem, linkDocToItem, unlinkDocFromItem, createDocAndLink } from "../../../lib/actions";
import type { WorkItem, Doc, Status } from "../../../lib/supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

const STATUS_LABELS: Record<Status, string> = { blocked: "Blocked", in_progress: "In Progress", todo: "To Do", done: "Done" };

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { data: item } = await db().from("TRK_work_items").select("*").eq("id", id).single();
  if (!item) notFound();

  const { data: links } = await db()
    .from("TRK_item_doc_links")
    .select("doc_id, TRK_documents(*)")
    .eq("work_item_id", id);

  const linkedDocs = (links ?? []).map((l: { doc_id: string; TRK_documents: Doc | Doc[] }) => Array.isArray(l.TRK_documents) ? l.TRK_documents[0] : l.TRK_documents).filter(Boolean) as Doc[];
  const linkedDocIds = linkedDocs.map((d: Doc) => d.id);

  const { data: allDocs } = await db()
    .from("TRK_documents")
    .select("id, title")
    .order("updated_at", { ascending: false });

  const unlinkableDocs = (allDocs ?? []).filter((d: { id: string }) => !linkedDocIds.includes(d.id));

  const wi = item as WorkItem;

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 16 }}>
        <Link href="/board" style={{ color: "#7c9cff", fontSize: 13, textDecoration: "none" }}>← Board</Link>
      </div>

      {/* Title + status */}
      <form action={async (fd: FormData) => {
        "use server";
        await updateWorkItem(id, {
          title: fd.get("title") as string,
          owner: fd.get("owner") as string,
          status: fd.get("status") as Status,
          details: fd.get("details") as string,
          blocked_reason: fd.get("blocked_reason") as string,
        });
      }}>
        <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
          <input name="title" defaultValue={wi.title} required style={{ ...inputStyle, flex: 1, fontSize: 20, fontWeight: 600 }} />
          <select name="status" defaultValue={wi.status} style={selectStyle}>
            {(["todo", "in_progress", "blocked", "done"] as Status[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <label style={labelStyle}>
            Owner
            <input name="owner" defaultValue={wi.owner} style={inputStyle} placeholder="—" />
          </label>
          <label style={labelStyle}>
            Blocked reason
            <input name="blocked_reason" defaultValue={wi.blocked_reason} style={inputStyle} placeholder="(leave empty if not blocked)" />
          </label>
        </div>
        <label style={labelStyle}>
          Details
          <textarea name="details" defaultValue={wi.details} rows={3} style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }} />
        </label>
        <button type="submit" style={{ ...btnStyle, marginTop: 12 }}>Save changes</button>
      </form>

      {/* Running notes */}
      <div style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 15, marginBottom: 8, color: "#9ba3c4" }}>Running notes</h2>
        <form action={async (fd: FormData) => {
          "use server";
          await updateWorkItem(id, { notes: fd.get("notes") as string });
        }}>
          <textarea name="notes" defaultValue={wi.notes} rows={6} style={{ ...inputStyle, width: "100%", resize: "vertical", fontFamily: "ui-monospace,monospace", fontSize: 13 }} placeholder="Freeform notes…" />
          <button type="submit" style={{ ...smallBtnStyle, marginTop: 6 }}>Save notes</button>
        </form>
      </div>

      {/* Linked docs */}
      <div style={{ marginTop: 28 }}>
        <h2 style={{ fontSize: 15, marginBottom: 8, color: "#9ba3c4" }}>Linked docs ({linkedDocs.length})</h2>
        {linkedDocs.map((doc: Doc) => (
          <div key={doc.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <Link href={`/docs/${doc.id}`} style={{ color: "#7c9cff", fontSize: 14, textDecoration: "none", flex: 1 }}>{doc.title}</Link>
            <form action={async () => { "use server"; await unlinkDocFromItem(id, doc.id); }}>
              <button type="submit" style={{ background: "none", border: "none", color: "#555e7a", cursor: "pointer", fontSize: 12 }}>unlink</button>
            </form>
          </div>
        ))}

        {/* Link existing doc */}
        {unlinkableDocs.length > 0 && (
          <form action={async (fd: FormData) => {
            "use server";
            const docId = fd.get("doc_id") as string;
            if (docId) await linkDocToItem(id, docId);
          }} style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <select name="doc_id" style={selectStyle}>
              <option value="">Link existing doc…</option>
              {unlinkableDocs.map((d: { id: string; title: string }) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
            <button type="submit" style={smallBtnStyle}>Link</button>
          </form>
        )}

        {/* Create + link new doc */}
        <form action={async (fd: FormData) => {
          "use server";
          const title = fd.get("new_doc_title") as string;
          if (title?.trim()) await createDocAndLink(id, { title: title.trim() });
        }} style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input name="new_doc_title" placeholder="New doc title…" style={{ ...inputStyle, flex: 1 }} />
          <button type="submit" style={smallBtnStyle}>+ Create & link</button>
        </form>
      </div>

      <div style={{ marginTop: 20, fontSize: 12, color: "#555e7a" }}>
        Last updated: {new Date(wi.updated_at).toLocaleString()}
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

const smallBtnStyle: React.CSSProperties = {
  background: "#2a2e46",
  border: "none",
  borderRadius: 6,
  padding: "7px 12px",
  color: "#9ba3c4",
  fontSize: 13,
  cursor: "pointer",
};
