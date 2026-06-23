// Provider-agnostic research helper for the autonomous engines.
//
// Default backend is "codex": a local ChatGPT/Codex OAuth proxy (the same one
// used by /codingprojects/ii) that forwards to chatgpt.com's Codex backend
// using a ChatGPT subscription — $0 marginal cost, no ANTHROPIC_API_KEY needed.
// It speaks the OpenAI Responses API and supports the web_search_preview tool,
// so the model can verify claims against the live web inside one call.
//
// Env:
//   CHATGPT_PROXY_URL     (default http://127.0.0.1:3200)
//   CHATGPT_PROXY_SECRET  (required for codex — the proxy's PROXY_SECRET)
//   CHATGPT_PROXY_MODEL   (default gpt-5.5)
//   CHATGPT_PROXY_SLOT    (optional multi-user token slot → X-Token-Slot)
//   AI4SCI_PROVIDER       ("codex" default | "anthropic" to use the old path)
//
// extractJson is shared verbatim from anthropic.mjs.
import {
  makeClient as makeAnthropicClient,
  research as anthropicResearch,
  extractJson,
} from "./anthropic.mjs";

export { extractJson };

const PROVIDER = process.env.AI4SCI_PROVIDER || "codex";
const PROXY_URL = (process.env.CHATGPT_PROXY_URL || "http://127.0.0.1:3200").replace(/\/+$/, "");
const PROXY_SECRET = process.env.CHATGPT_PROXY_SECRET || "";
const PROXY_MODEL = process.env.CHATGPT_PROXY_MODEL || "gpt-5.5";
const PROXY_SLOT = process.env.CHATGPT_PROXY_SLOT || "";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function makeClient() {
  if (PROVIDER === "anthropic") {
    return { provider: "anthropic", client: makeAnthropicClient() };
  }
  if (!PROXY_SECRET) {
    throw new Error(
      "CHATGPT_PROXY_SECRET is not set. Add the ChatGPT/Codex proxy secret to .env " +
        "(or set AI4SCI_PROVIDER=anthropic with an ANTHROPIC_API_KEY)."
    );
  }
  return {
    provider: "codex",
    url: PROXY_URL,
    secret: PROXY_SECRET,
    model: PROXY_MODEL,
    slot: PROXY_SLOT,
  };
}

// Run one research turn with web search enabled. Returns the concatenated text
// of the model's final message. Signature matches the old anthropic helper so
// the engines don't care which backend is active.
export async function research(client, opts) {
  if (client?.provider === "anthropic") {
    return anthropicResearch(client.client, opts);
  }
  return researchCodex(client, opts);
}

async function researchCodex(client, { system, prompt, maxTokens = 8000 }) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${client.secret}`,
  };
  if (client.slot) headers["X-Token-Slot"] = client.slot;

  // Responses API. System guidance is prepended to the user turn so it is
  // honored regardless of how the Codex backend treats the `instructions`
  // channel. web_search_preview lets the model search; we do NOT force
  // tool_choice (the Codex backend returns empty output when it is required).
  const body = {
    model: client.model,
    input: [
      { role: "user", content: [system, prompt].filter(Boolean).join("\n\n") },
    ],
    tools: [{ type: "web_search_preview" }],
    // Reasoning models spend output budget on hidden reasoning, so keep headroom.
    max_output_tokens: Math.max(maxTokens, 8000),
  };

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 300_000);
    try {
      const res = await fetch(`${client.url}/responses`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        const txt = await res.text();
        lastErr = new Error(`proxy HTTP ${res.status}: ${txt.slice(0, 200)}`);
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < 3) {
          await sleep(2000 * attempt);
          continue;
        }
        throw lastErr;
      }
      const data = await res.json();
      const text = (data.output || [])
        .filter((o) => o.type === "message")
        .flatMap((o) =>
          (o.content || [])
            .filter((c) => c.type === "output_text" && c.text)
            .map((c) => c.text)
        )
        .join("\n")
        .trim();
      if (text) return text;
      lastErr = new Error("empty output from proxy");
      if (attempt < 3) await sleep(1500 * attempt);
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      if (attempt < 3) await sleep(2000 * attempt);
    }
  }
  throw lastErr || new Error("proxy call failed");
}
