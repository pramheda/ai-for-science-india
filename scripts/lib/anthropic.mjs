// Shared helpers for the autonomous engines.
// Uses the Anthropic Messages API with the server-side web search tool so the
// model can verify facts against the live web inside a single request.
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.AI4SCI_MODEL || "claude-opus-4-8";

// Server-side web search tool. If Anthropic bumps the tool version, override
// with AI4SCI_WEB_SEARCH_TOOL rather than editing code.
export const WEB_SEARCH_TOOL =
  process.env.AI4SCI_WEB_SEARCH_TOOL || "web_search_20260209";

export function makeClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env or the environment."
    );
  }
  return new Anthropic({ apiKey });
}

// Run one research turn with web search enabled. Returns the concatenated
// text of the final assistant message (the model auto-continues after each
// server-side search within this single call).
export async function research(client, { system, prompt, maxTokens = 8000, maxSearches = 6 }) {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    tools: [
      {
        type: WEB_SEARCH_TOOL,
        name: "web_search",
        max_uses: maxSearches,
      },
    ],
    messages: [{ role: "user", content: prompt }],
  });

  const text = (res.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  return text;
}

// Robustly pull the first top-level JSON value (object or array) out of a
// model response that may wrap it in prose or ```json fences.
export function extractJson(text) {
  if (!text) return null;
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1] : text;
  // Find the first { or [ and scan to its matching close.
  const start = candidate.search(/[[{]/);
  if (start === -1) return null;
  const open = candidate[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < candidate.length; i++) {
    const c = candidate[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) {
        const slice = candidate.slice(start, i + 1);
        try {
          return JSON.parse(slice);
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
