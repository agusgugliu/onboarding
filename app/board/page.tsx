import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { createWorkItem, updateWorkItem, deleteWorkItem } from "../../lib/actions";
import type { WorkItem, Status } from "../../lib/supabase";
import { isStale, STALE_ITEM_DAYS } from "../../lib/supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// The board must always reflect live status, never a build-time snapshot.
export const dynamic = "force-dynamic";

const STATUS_ORDER: Status[] = ["blocked", "in_progress", "todo", "done"];

const STATUS_LABELS: Record<Status, string> = {
  blocked: "Blocked",
  in_progress: "In Progress",
  todo: "To Do",
  done: "Done",
};

const STATUS_COLORS: Record<Status, string> = {
  blocked: "#e05252",
  in_progress: "#7c9cff",
  todo: "#9ba3c4",
  done: "#52c052",
};

const col: React.CSSProperties = {
  background: "#13151e",
  borderRadius: 10,
  padding: "16px 14px",
  minWidth: 240,
  flex: "1 1 240px",
};

export default async function BoardPage() {
  const { data: items } = await db()
    .from("TRK_work_items")
    .select("*")
    .order("updated_at", { ascending: false });

  const grouped: Record<Status, WorkItem[]> = {
    blocked: [],
    in_progress: [],
    todo: [],
    done: [],
  };
  for (const item of (items ?? []) as WorkItem[]) {
    grouped[item.status as Status]?.push(item);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Board</h1>
        <form action={async (fd: FormData) => {
          "use server";
          const title = fd.get("title") as string;
          if (title?.trim()) await createWorkItem({ title: title.trim() });
        }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input name="title" placeholder="New item title…" required style={inputStyle} />
            <button type="submit" style={btnStyle}>+ Add</button>
          </div>
        </form>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
        {STATUS_ORDER.map((status) => (
          <div key={status} style={col}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: STATUS_COLORS[status], display: "inline-block" }} />
              <span style={{ fontWeight: 600, fontSize: 13, color: STATUS_COLORS[status] }}>{STATUS_LABELS[status]}</span>
              <span style={{ marginLeft: "auto", fontSize: 12, color: "#555e7a" }}>{grouped[status].length}</span>
            </div>
            {grouped[status].map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ItemCard({ item }: { item: WorkItem }) {
  const stale = isStale(item.updated_at, STALE_ITEM_DAYS);
  return (
    <div style={{ background: "#1c1f2e", borderRadius: 8, padding: "10px 12px", marginBottom: 8, borderLeft: `3px solid ${STATUS_COLORS[item.status as Status]}` }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
        <Link href={`/items/${item.id}`} style={{ color: "#e6e8ee", textDecoration: "none", fontWeight: 500, fontSize: 14, flex: 1 }}>
          {item.title}
        </Link>
        <form action={async () => {
          "use server";
          await deleteWorkItem(item.id);
        }}>
          <button type="submit" style={{ background: "none", border: "none", color: "#555e7a", cursor: "pointer", fontSize: 16, padding: "0 2px" }} title="Delete">×</button>
        </form>
      </div>
      {item.blocked_reason && (
        <div style={{ marginTop: 4, fontSize: 12, color: "#e05252" }}>⚠ {item.blocked_reason}</div>
      )}
      <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
        {stale && <Badge color="#c07020" label={`Stale ${STALE_ITEM_DAYS}d+`} />}
        {item.owner && <Badge color="#555e7a" label={item.owner} />}
      </div>
      <form style={{ marginTop: 8 }} action={async (fd: FormData) => {
        "use server";
        await updateWorkItem(item.id, { status: fd.get("status") as Status });
      }}>
        <select name="status" defaultValue={item.status} onChange={undefined} style={{ background: "#13151e", border: "1px solid #2a2e46", borderRadius: 4, color: "#9ba3c4", fontSize: 12, padding: "2px 6px" }}>
          {(["todo", "in_progress", "blocked", "done"] as Status[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <button type="submit" style={{ marginLeft: 6, ...smallBtnStyle }}>Move</button>
      </form>
    </div>
  );
}

function Badge({ color, label }: { color: string; label: string }) {
  return <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 4, background: color + "22", color, border: `1px solid ${color}44` }}>{label}</span>;
}

const inputStyle: React.CSSProperties = {
  background: "#1c1f2e",
  border: "1px solid #2a2e46",
  borderRadius: 6,
  padding: "7px 12px",
  color: "#e6e8ee",
  fontSize: 14,
  width: 260,
};

const btnStyle: React.CSSProperties = {
  background: "#7c9cff",
  border: "none",
  borderRadius: 6,
  padding: "7px 14px",
  color: "#0b0d12",
  fontWeight: 600,
  fontSize: 14,
  cursor: "pointer",
};

const smallBtnStyle: React.CSSProperties = {
  background: "#2a2e46",
  border: "none",
  borderRadius: 4,
  padding: "2px 8px",
  color: "#9ba3c4",
  fontSize: 12,
  cursor: "pointer",
};
