import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side proxy for the CronOS backend /api/analyze endpoint.
 *
 * Why proxy instead of calling the backend directly from the browser?
 *   1. Eliminates CORS — the client calls its own origin (/api/analyze).
 *   2. Backend URL stays server-side (not leaked via NEXT_PUBLIC_*).
 *   3. Works reliably on Vercel even when the Render backend needs a cold-start.
 */

const BACKEND_URL = (
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://cronos-flow.onrender.com"
).replace(/\/$/, "");

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const backendRes = await fetch(`${BACKEND_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Render free-tier can take up to 60s on cold start + ~90s for agent pipeline
      signal: AbortSignal.timeout(180_000),
    });

    const data = await backendRes.json();

    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Proxy request failed";

    return NextResponse.json(
      { status: "error", detail: message },
      { status: 502 },
    );
  }
}
