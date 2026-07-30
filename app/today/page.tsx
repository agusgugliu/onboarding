import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import type { WorkItem } from "../../lib/supabase";
import { isStale, STALE_ITEM_DAYS } from "../../lib/supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Always render live status, never a build-time snapshot.
export const dynamic = "force-dynamic";

const SHIPPED_WINDOW_DAYS = 2;

export default async function TodayPage() {
  const { data } = await db()
    .from("TRK_work_items")
    .select("*")
    .order("updated_at", { ascending: false });

  const items = (data ?? []) as WorkItem[];

  const blocked = items.filter((i) => i.status === "blocked");
  const moving = items.filter((i) => i.status === "in_progress");
  const stale = items.filter(
    (i) => i.status !== "done" && isStale(i.updated_at, STALE_ITEM_DAYS)
  );
  const shipped = items.filter((i) => i.status === "done" && isStale(i.updated_at, 0) && !isStale(i.updated_at, SHIPPED_WINDOW_DAYS));

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Today</h1>
      <p style={{ color: "#555e7a", fontSize: 13, marginBottom: 24 }}>
        {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
      </p>

      <Section title="🚧 Blocked now" count={blocked.length} emptyMsg="Nothing blocked.">
        {blocked.map((i) => <ItemRow key={i.id} item={i} detail={i.blocked_reason} />)}
      </Section>

      <Section title="⚡ Moving" count={moving.length} emptyMsg="Nothing in progress.">
        {moving.map((i) => <ItemRow key={i.id} item={i} />)}
      </Section>

      <Section title={`⏳ Stale (no update ${STALE_ITEM_DAYS}+ days)`} count={stale.length} emptyMsg="Nothing stale.">
        {stale.map((i) => (
          <ItemRow key={i.id} item={i} detail={`Last updated ${Math.floor((Date.now() - new Date(i.updated_at).getTime()) / 86400000)}d ago`} />
        ))}
      </Section>

      <Section title="✅ Just shipped (last 48h)" count={shipped.length} emptyMsg="Nothing shipped recently.">
        {shipped.map((i) => <ItemRow key={i.id} item={i} />)}
      </Section>
    </div>
  );
}

function Section({ title, count, emptyMsg, children }: { title: string; count: number; emptyMsg: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{title}</h2>
        <span style={{ fontSize: 12, background: "#2a2e46", borderRadius: 10, padding: "1px 8px", color: "#9ba3c4" }}>{count}</span>
      </div>
      {count === 0 ? (
        <p style={{ color: "#555e7a", fontSize: 13, margin: 0 }}>{emptyMsg}</p>
      ) : children}
    </div>
  );
}

function ItemRow({ item, detail }: { item: WorkItem; detail?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#13151e", borderRadius: 7, marginBottom: 6, border: "1px solid #222636" }}>
      <Link href={`/items/${item.id}`} style={{ color: "#e6e8ee", fontWeight: 500, fontSize: 14, flex: 1, textDecoration: "none" }}>{item.title}</Link>
      {item.owner && <span style={{ fontSize: 12, color: "#555e7a" }}>{item.owner}</span>}
      {detail && <span style={{ fontSize: 12, color: "#c07020" }}>{detail}</span>}
    </div>
  );
}
