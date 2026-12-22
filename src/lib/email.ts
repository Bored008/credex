export interface SendReportEmailResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHttpUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Fall back to safe empty anchor if URL is invalid
  }
  return "#";
}

/**
 * Send a transactional email with the shareable report link via Resend REST API.
 * Gracefully skips when RESEND_API_KEY is not configured.
 */
export async function sendReportLinkEmail(params: {
  to: string;
  reportUrl: string;
  annualSavingsFormatted: string;
  topLeverLabel: string;
}): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "LLMLeaks <reports@example.com>";

  if (!apiKey) {
    return {
      sent: false,
      skipped: true,
      reason: "RESEND_API_KEY is not configured; email delivery skipped.",
    };
  }

  const safeSavings = escapeHtml(params.annualSavingsFormatted);
  const safeLever = escapeHtml(params.topLeverLabel);
  const safeUrl = escapeHtml(sanitizeHttpUrl(params.reportUrl));

  const subject = `Your LLMLeaks savings report (${params.annualSavingsFormatted}/yr opportunity)`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; line-height: 1.5; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h2 style="margin: 0 0 12px;">Your LLM Cost Audit is Ready</h2>
      <p style="margin: 0 0 16px; color: #334155;">
        We found an estimated <strong>${safeSavings}/year</strong> in savings across the 5-lever optimization pipeline.
        Your biggest lever is <strong>${safeLever}</strong>.
      </p>
      <p style="margin: 0 0 24px;">
        <a href="${safeUrl}" style="display: inline-block; background: #059669; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600;">
          Open Shareable Report
        </a>
      </p>
      <p style="margin: 0; font-size: 12px; color: #64748b;">
        This link contains zero email or company information so you can safely share it with your team.
      </p>
    </div>
  `.trim();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      return {
        sent: false,
        reason: `Resend responded with HTTP ${res.status}.`,
      };
    }

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Resend request failed.",
    };
  }
}
