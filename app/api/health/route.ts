import { NextResponse } from "next/server";

// Health check — used by uptime monitors and CI smoke tests.
// force-static lets this render to a plain JSON file in the static export
// (GitHub Pages); on Vercel/local it behaves identically.
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "onboarding-skeleton",
    time: new Date().toISOString(),
  });
}
