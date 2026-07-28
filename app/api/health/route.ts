import { NextResponse } from "next/server";

// Health check — used by uptime monitors and CI smoke tests.
export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "onboarding-skeleton",
    time: new Date().toISOString(),
  });
}
