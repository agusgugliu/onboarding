import { NextRequest, NextResponse } from "next/server";

// Minimal request/response endpoint. This is the natural seam where an AI call
// goes later: swap the echo for a model call (see README "Adding AI").
//
// Example (Vercel AI SDK):
//   import { generateText } from "ai";
//   import { openai } from "@ai-sdk/openai";
//   const { text } = await generateText({ model: openai("gpt-4o-mini"), prompt: message });
//   return NextResponse.json({ reply: text });
export async function GET(req: NextRequest) {
  const message = req.nextUrl.searchParams.get("message") ?? "hello";
  return NextResponse.json({ echo: message });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const message = typeof body?.message === "string" ? body.message : "hello";
  return NextResponse.json({ echo: message });
}
