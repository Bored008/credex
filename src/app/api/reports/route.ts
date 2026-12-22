import { NextResponse } from "next/server";
import { SaveReportPayloadSchema } from "@/lib/schema";
import { calculateAuditCost, formatUsd } from "@/lib/cost-engine";
import { saveReport } from "@/lib/db";
import { sendReportLinkEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function resolveBaseUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_SITE_URL and fall back
    }
  }
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Reject malformed or non-HTTP Origin headers
    }
  }
  return "http://localhost:3000";
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit({
    key: `save-report:${ip}`,
    limit: 5,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached (5 saved reports/hour). Try again later." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = SaveReportPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid report payload.",
        details: parsed.error.issues.map(
          (i) => `${i.path.join(".")}: ${i.message}`,
        ),
      },
      { status: 400 },
    );
  }

  try {
    const saved = await saveReport({
      workloads: parsed.data.workloads,
      lead: parsed.data.lead,
    });

    const baseUrl = resolveBaseUrl(request);
    const sharePath = `/r/${saved.slug}`;
    const shareUrl = `${baseUrl}${sharePath}`;
    const audit = calculateAuditCost(parsed.data.workloads);

    let emailSent = false;
    let emailSkipped = true;
    if (parsed.data.lead?.email) {
      const emailResult = await sendReportLinkEmail({
        to: parsed.data.lead.email,
        reportUrl: shareUrl,
        annualSavingsFormatted: formatUsd(audit.totalSavingsAnnualUsd),
        topLeverLabel: audit.topLever.label,
      });
      emailSent = emailResult.sent;
      emailSkipped = Boolean(emailResult.skipped);
    }

    return NextResponse.json(
      {
        ok: true,
        slug: saved.slug,
        sharePath,
        shareUrl,
        persistenceMode: saved.persistenceMode,
        emailSent,
        emailSkipped,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save report. Please try again." },
      { status: 500 },
    );
  }
}
