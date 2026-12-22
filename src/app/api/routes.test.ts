import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as parseWorkloadPost } from "@/app/api/parse-workload/route";
import { POST as saveReportPost } from "@/app/api/reports/route";
import { getPublicReportBySlug } from "@/lib/db";
import { sendReportLinkEmail } from "@/lib/email";
import { DEFAULT_STARTUP_WORKLOADS } from "@/lib/schema";

const ORIGINAL_ENV = { ...process.env };
let ipCounter = 1;

function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${ipCounter}`;
}

function makeJsonRequest(
  url: string,
  body: unknown,
  headers?: Record<string, string>,
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": nextIp(),
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API route handlers", () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.DATABASE_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.RESEND_API_KEY;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GEMINI_API_KEY;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.restoreAllMocks();
  });

  it("POST /api/parse-workload falls back cleanly when ENABLE_AI_INTAKE is false", async () => {
    process.env.ENABLE_AI_INTAKE = "false";
    const res = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 100k chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(res.status).toBe(503);
    const json = (await res.json()) as { fallback?: boolean };
    expect(json.fallback).toBe(true);
  });

  it("POST /api/parse-workload returns 503 when enabled without provider keys", async () => {
    process.env.ENABLE_AI_INTAKE = "true";
    const res = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 100k chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(res.status).toBe(503);
    const json = (await res.json()) as { fallback?: boolean };
    expect(json.fallback).toBe(true);
  });

  it("POST /api/parse-workload rejects invalid JSON and text exceeding 2000 chars", async () => {
    process.env.ENABLE_AI_INTAKE = "true";
    process.env.OPENAI_API_KEY = "sk-test-placeholder";

    const badJson = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", "{not-json"),
    );
    expect(badJson.status).toBe(400);

    const tooLong = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "a".repeat(2001),
      }),
    );
    expect(tooLong.status).toBe(400);
  });

  it("POST /api/parse-workload returns 502 on upstream error and 504 on timeout", async () => {
    process.env.ENABLE_AI_INTAKE = "true";
    process.env.OPENAI_API_KEY = "sk-test-placeholder";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("server error", { status: 500 })),
    );
    const upstreamErr = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 100k chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(upstreamErr.status).toBe(502);

    const abortErr = new Error("aborted");
    abortErr.name = "AbortError";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortErr));
    const timeoutErr = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 100k chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(timeoutErr.status).toBe(504);
  });

  it("POST /api/parse-workload validates LLM output and returns 422 on malformed LLM JSON", async () => {
    process.env.ENABLE_AI_INTAKE = "true";
    process.env.OPENAI_API_KEY = "sk-test-placeholder";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "{broken json" } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );
    const malformed = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 100k chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(malformed.status).toBe(422);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    workloads: DEFAULT_STARTUP_WORKLOADS.slice(0, 1),
                    inferredFields: [
                      {
                        workloadIndex: 0,
                        field: "cacheHitRate",
                        reason: "Assumed steady daytime traffic.",
                      },
                    ],
                    assumptions: ["Steady traffic."],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );
    const valid = await parseWorkloadPost(
      makeJsonRequest("http://localhost:3000/api/parse-workload", {
        text: "We run 180k support chats a month on Claude Sonnet 5.6.",
      }),
    );
    expect(valid.status).toBe(200);
    const json = (await valid.json()) as {
      ok: boolean;
      workloads: unknown[];
      inferredFields: unknown[];
    };
    expect(json.ok).toBe(true);
    expect(json.workloads).toHaveLength(1);
    expect(json.inferredFields).toHaveLength(1);
  });

  it("POST /api/reports strips PII from public report reads and rejects non-HTTP origins", async () => {
    const res = await saveReportPost(
      makeJsonRequest(
        "http://localhost:3000/api/reports",
        {
          workloads: DEFAULT_STARTUP_WORKLOADS,
          lead: {
            email: "cto@secret-startup.com",
            company: "Secret Startup Inc",
            role: "CTO",
            spendBand: "5000_to_50000",
          },
        },
        { origin: "javascript:alert(1)" },
      ),
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      ok: boolean;
      slug: string;
      shareUrl: string;
      emailSkipped: boolean;
    };
    expect(json.ok).toBe(true);
    expect(json.emailSkipped).toBe(true);
    expect(json.shareUrl.startsWith("http://localhost:3000/r/")).toBe(true);

    const publicReport = await getPublicReportBySlug(json.slug);
    expect(publicReport).not.toBeNull();
    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain("cto@secret-startup.com");
    expect(serialized).not.toContain("Secret Startup Inc");
    expect(serialized).not.toContain("5000_to_50000");
  });

  it("sendReportLinkEmail escapes HTML entities and rejects non-HTTP report URLs", async () => {
    process.env.RESEND_API_KEY = "re_test_placeholder";
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendReportLinkEmail({
      to: "user@example.com",
      reportUrl: 'javascript:alert("xss")',
      annualSavingsFormatted: "$10,000<script>",
      topLeverLabel: 'Downgrade "<b>now</b>"',
    });

    expect(result.sent).toBe(true);
    const callBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      html: string;
    };
    expect(callBody.html).not.toContain("<script>");
    expect(callBody.html).not.toContain("javascript:");
    expect(callBody.html).toContain("&lt;script&gt;");
    expect(callBody.html).toContain('href="#"');
  });
});
