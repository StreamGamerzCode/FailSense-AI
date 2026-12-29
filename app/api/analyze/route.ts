import { assist } from "@/lib/assist";
import { NextResponse } from "next/server";
import { analyzeLocally } from "@/lib/local-analysis";
import { saveAnalysis } from "@/lib/database";
import { sampleReport, type Idea } from "@/lib/report";
import { getClientKey, takeRateLimit } from "@/lib/security";
import { normalizeIdeaInput } from "@/lib/input-normalization";

export const runtime = "nodejs";

type RequestBody = Partial<Idea>;

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  const rate = takeRateLimit(getClientKey(request));
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many analysis requests. Please try again shortly.", requestId },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 32_000) {
    return NextResponse.json({ error: "This request is too large. Please shorten the idea and try again.", requestId }, { status: 413 });
  }

  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Please send a valid analysis request.", requestId }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({error:"Invalid idea."},{status:400});
  const input: Idea = normalizeIdeaInput(body);

  if (input.idea.length < 20) {
    return NextResponse.json({ error: "Describe the idea in at least 20 characters so the analysis has enough context.", requestId }, { status: 400 });
  }

  try {
    const report = await analyzeLocally(input);
    if ("assist" in body && body.assist === true) await assist(input,report);
    const analysisId = process.env.VERCEL ? null : await saveAnalysis(input, report, requestId).catch(()=>null);
    return NextResponse.json(
      {
        report,
        input,
        requestId,
        analysisId,
        notice: analysisId ? "" : "Storage unavailable. This report is available in this page only.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "The local analysis database is unavailable. Please try again.", requestId },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
