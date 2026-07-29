"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import type { Status } from "./supabase";

function db() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ── Work Items ────────────────────────────────────────────────────────────────

export async function createWorkItem(data: {
  title: string;
  details?: string;
  status?: Status;
  owner?: string;
}) {
  const { error } = await db()
    .from("TRK_work_items")
    .insert({
      title: data.title,
      details: data.details ?? "",
      status: data.status ?? "todo",
      owner: data.owner ?? "",
    });
  if (error) throw error;
  revalidatePath("/board");
  revalidatePath("/today");
}

export async function updateWorkItem(
  id: string,
  patch: Partial<{
    title: string;
    details: string;
    status: Status;
    owner: string;
    blocked_reason: string;
    notes: string;
  }>
) {
  const { error } = await db()
    .from("TRK_work_items")
    .update(patch)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/board");
  revalidatePath(`/items/${id}`);
  revalidatePath("/today");
}

export async function deleteWorkItem(id: string) {
  const { error } = await db()
    .from("TRK_work_items")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/board");
  revalidatePath("/today");
}

// ── Docs ──────────────────────────────────────────────────────────────────────

export async function createDoc(data: {
  title: string;
  body?: string;
  url?: string;
  type?: string;
}) {
  const { data: doc, error } = await db()
    .from("TRK_documents")
    .insert({
      title: data.title,
      body: data.body ?? "",
      url: data.url ?? "",
      type: data.type ?? "note",
    })
    .select()
    .single();
  if (error) throw error;
  revalidatePath("/docs");
  return doc;
}

export async function updateDoc(
  id: string,
  patch: Partial<{ title: string; body: string; url: string; type: string }>
) {
  const { error } = await db()
    .from("TRK_documents")
    .update(patch)
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/docs");
  revalidatePath(`/docs/${id}`);
}

export async function deleteDoc(id: string) {
  const { error } = await db()
    .from("TRK_documents")
    .delete()
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/docs");
}

// ── Links ─────────────────────────────────────────────────────────────────────

export async function linkDocToItem(workItemId: string, docId: string) {
  await db()
    .from("TRK_item_doc_links")
    .upsert({ work_item_id: workItemId, doc_id: docId });
  revalidatePath(`/items/${workItemId}`);
  revalidatePath(`/docs/${docId}`);
}

export async function unlinkDocFromItem(workItemId: string, docId: string) {
  await db()
    .from("TRK_item_doc_links")
    .delete()
    .match({ work_item_id: workItemId, doc_id: docId });
  revalidatePath(`/items/${workItemId}`);
  revalidatePath(`/docs/${docId}`);
}

export async function createDocAndLink(
  workItemId: string,
  data: { title: string; body?: string; type?: string }
) {
  const doc = await createDoc(data);
  await linkDocToItem(workItemId, doc.id);
  revalidatePath(`/items/${workItemId}`);
  return doc;
}
