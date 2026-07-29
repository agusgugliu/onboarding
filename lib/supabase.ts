import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type Status = "todo" | "in_progress" | "blocked" | "done";

export type WorkItem = {
  id: string;
  title: string;
  details: string;
  status: Status;
  owner: string;
  blocked_reason: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type Doc = {
  id: string;
  title: string;
  url: string;
  body: string;
  type: string;
  created_at: string;
  updated_at: string;
};

export type ItemDocLink = {
  id: string;
  work_item_id: string;
  doc_id: string;
  created_at: string;
};

export const STALE_ITEM_DAYS = 5;
export const STALE_DOC_DAYS = 30;

export function isStale(updatedAt: string, days: number) {
  const ms = Date.now() - new Date(updatedAt).getTime();
  return ms > days * 24 * 60 * 60 * 1000;
}
