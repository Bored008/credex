import { NextResponse } from "next/server";
import { MODEL_IDS } from "@/data/models";
import { ParseWorkloadRequestSchema } from "@/lib/schema";
import {
  buildIntakeSystemPrompt,
  validateIntakeOutput,
} from "@/lib/intake-validator";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  reserveDailyLlmBudget,
  settleDailyLlmBudget,
} from "@/lib/spend-cap";

const LLM_TIMEOUT_MS = 8_000;
const MAX_OUTPUT_TOKENS = 800;

interface ProviderCallResult {
  rawText: string;
  estimatedCostUsd: number;
}

function getConfiguredProvider(): "openai" | "anthropic" | "gemini" | null {
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  return null;
}

async function callIntakeProvider(
  provider: "openai" | "anthropic" | "gemini",
  systemPrompt: string,
  userText: string,
  signal: AbortSignal,
): Promise<ProviderCallResult> {
  if (provider === "openai") {
    const model = process.env.OPENAI_INTAKE_MODEL?.trim() || "gpt-6-luna";
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userText },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI intake error (${res.status})`);
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return {
      rawText: json.choices?.[0]?.message?.content ?? "",
      estimatedCostUsd: 0.001,
    };
  }

  if (provider === "anthropic") {
    const model = process.env.ANTHROPIC_INTAKE_MODEL?.trim() || "claude-haiku-5.5";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY!.trim(),
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0,
        system: systemPrompt,
        messages: [{ role: "user", content: userText }],
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic intake error (${res.status})`);
    }
    const json = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    return {
      rawText: json.content?.[0]?.text ?? "",
      estimatedCostUsd: 0.001,
    };
  }

  // Gemini REST API
  const model = process.env.GEMINI_INTAKE_MODEL?.trim() || "gemini-3.1-flash-lite";
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userText }] }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gemini intake error (${res.status})`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return {
    rawText: json.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
    estimatedCostUsd: 0.0015,
  };
}

export async function POST(request: Request) {
  if (process.env.ENABLE_AI_INTAKE !== "true") {
    return NextResponse.json(
      {
        fallback: true,
        error:
          "AI plain-English intake is disabled on this deployment. Edit the workload lines manually below.",
      },
      { status: 503 },
    );
  }

  const provider = getConfiguredProvider();
  if (!provider) {
    return NextResponse.json(
      {
        fallback: true,
        error:
          "No AI intake provider key is configured on the server. Use the manual workload form below.",
      },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit({
    key: `parse-workload:${ip}`,
    limit: 10,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        fallback: true,
        error: "Rate limit reached (10 intake requests/hour). Edit workloads manually below.",
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsedReq = ParseWorkloadRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      {
        error: parsedReq.error.issues[0]?.message || "Invalid intake text.",
      },
      { status: 400 },
    );
  }

  const reservation = await reserveDailyLlmBudget();
  if (!reservation.allowed) {
    return NextResponse.json(
      {
        fallback: true,
        error: "Daily AI intake budget cap reached. Please use the manual form below.",
      },
      { status: 429 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const systemPrompt = buildIntakeSystemPrompt(MODEL_IDS);
    const { rawText, estimatedCostUsd } = await callIntakeProvider(
      provider,
      systemPrompt,
      parsedReq.data.text,
      controller.signal,
    );
    await settleDailyLlmBudget(reservation, estimatedCostUsd);

    const validated = validateIntakeOutput(rawText);
    if (!validated.ok) {
      return NextResponse.json(
        {
          fallback: true,
          error: validated.error,
          details: validated.details,
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      ok: true,
      provider,
      ...validated.data,
    });
  } catch (err) {
    await settleDailyLlmBudget(reservation, 0);
    const timedOut = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        fallback: true,
        error: timedOut
          ? "AI intake timed out after 8 seconds. Please use the manual form below."
          : "AI intake is temporarily unavailable. Please use the manual form below.",
      },
      { status: timedOut ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
