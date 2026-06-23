#!/usr/bin/env node
// Autonomous submission validator — the "this is wrong / add this" pipeline.
//
// For each PENDING submission it: cross-checks the user's claim against the
// live web, and either (a) applies a verified correction / adds a verified new
// record, or (b) marks it rejected / needs-review. The user is never trusted
// blindly — every change is fact-checked first.
//
// Run:  node scripts/validate-submissions.mjs
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makeClient, research, extractJson } from "./lib/llm.mjs";
import {
  ANALYST_SYSTEM,
  RUBRIC,
  ORG_RECORD_SHAPE,
  INVESTOR_RECORD_SHAPE,
} from "./lib/rubric.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const DRY = process.argv.includes("--dry-run");

// Confidence needed to auto-apply without human review.
const APPLY_THRESHOLD = 0.7;

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA, file), "utf8"));
  } catch {
    return fallback;
  }
}
async function writeJson(file, value) {
  if (DRY) return console.log(`[dry-run] would write ${file}`);
  await fs.writeFile(path.join(DATA, file), JSON.stringify(value, null, 2) + "\n");
}

const today = new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Same skeptical, evidence-first standard the refresh engine and audit use.
const SYSTEM = ANALYST_SYSTEM;

async function validateCorrection(client, sub, record, kind) {
  const prompt = `A user submitted a CORRECTION to this ${kind} record:

CURRENT RECORD:
${JSON.stringify(record, null, 2)}

USER'S NOTE:
"${sub.note}"
${sub.payload && Object.keys(sub.payload).length ? `USER PAYLOAD: ${JSON.stringify(sub.payload)}` : ""}

Use web search to verify whether the user is correct. Then return ONLY a JSON object in a \`\`\`json fence:
{
  "verdict": "accept" | "reject" | "needs-review",
  "corrected": <the FULL corrected record with the same schema as CURRENT RECORD, id unchanged> or null if no change,
  "reasoning": "1-3 sentences explaining your decision and what you verified",
  "sources": [urls you used],
  "confidence": 0.0-1.0
}
Use "accept" only if a source supports the change. Use "reject" if the user is wrong. Use "needs-review" if you cannot verify either way.`;
  const text = await research(client, { system: SYSTEM, prompt, maxTokens: 4000, maxSearches: 5 });
  return extractJson(text);
}

async function validateNew(client, sub, kind) {
  const shape = kind === "org" ? ORG_RECORD_SHAPE : INVESTOR_RECORD_SHAPE;
  const prompt = `A user proposes adding a new ${kind} to the India AI-for-Science map:

NAME: ${sub.payload?.name || "(see note)"}
WEBSITE: ${sub.payload?.website || "(unknown)"}
NOTE: "${sub.note}"

Use web search to confirm this entity is real, India-based, and genuinely does (or funds) AI for science.${
    kind === "org" ? `\n\n${RUBRIC}\n\nOnly accept if it clears the bar with real evidence.` : ""
  }

If confirmed, build a complete record shaped exactly like:
${shape}

Return ONLY a JSON object in a \`\`\`json fence:
{
  "verdict": "accept" | "reject" | "needs-review",
  "corrected": <the full record above> or null,
  "reasoning": "what you verified and why",
  "sources": [urls],
  "confidence": 0.0-1.0
}
Reject if you cannot confirm it exists, it is not India-based, it is not AI-for-science, or (for orgs) the AI is marketing rather than real.`;
  const text = await research(client, { system: SYSTEM, prompt, maxTokens: 5000, maxSearches: 5 });
  return extractJson(text);
}

async function main() {
  const client = makeClient();
  const submissions = await readJson("submissions.json", []);
  const orgs = await readJson("orgs.json", []);
  const investors = await readJson("investors.json", []);

  const pending = submissions.filter((s) => s.status === "pending");
  if (pending.length === 0) {
    console.log("No pending submissions.");
    return;
  }
  console.log(`Validating ${pending.length} pending submission(s)…`);

  let applied = 0;
  for (const sub of pending) {
    try {
      let result;
      let appliedHere = false;

      if (sub.kind === "correction") {
        const inOrg = orgs.find((o) => o.id === sub.targetId);
        const inInv = investors.find((i) => i.id === sub.targetId);
        const record = inOrg || inInv;
        if (!record) {
          sub.status = "rejected";
          sub.validation = {
            verdict: "reject",
            corrected: null,
            reasoning: "Target record no longer exists.",
            sources: [],
            confidence: 1,
          };
          sub.reviewedAt = now();
          continue;
        }
        const kind = inOrg ? "organization" : "investor";
        result = await validateCorrection(client, sub, record, kind);
        if (
          result &&
          result.verdict === "accept" &&
          result.corrected &&
          (result.confidence ?? 0) >= APPLY_THRESHOLD
        ) {
          const target = inOrg ? orgs : investors;
          const idx = target.findIndex((x) => x.id === sub.targetId);
          target[idx] = {
            ...target[idx],
            ...result.corrected,
            id: sub.targetId,
            lastVerified: today,
          };
          appliedHere = true;
        }
      } else {
        const kind = sub.kind === "new-org" ? "org" : "investor";
        result = await validateNew(client, sub, kind);
        if (
          result &&
          result.verdict === "accept" &&
          result.corrected &&
          (result.confidence ?? 0) >= APPLY_THRESHOLD
        ) {
          const rec = {
            id: slugify(result.corrected.name),
            ...result.corrected,
            lastVerified: today,
          };
          if (kind === "org" && rec.evaluation) {
            rec.evaluation = { ...rec.evaluation, lastEvaluated: today };
          }
          const target = kind === "org" ? orgs : investors;
          if (!target.some((x) => x.id === rec.id)) {
            target.push(rec);
            appliedHere = true;
          }
        }
      }

      if (!result) {
        sub.status = "needs-review";
        sub.validation = {
          verdict: "needs-review",
          corrected: null,
          reasoning: "Validator returned no parseable result.",
          sources: [],
          confidence: 0,
        };
      } else {
        sub.validation = {
          verdict: result.verdict,
          corrected: result.corrected ?? null,
          reasoning: result.reasoning ?? "",
          sources: result.sources ?? [],
          confidence: result.confidence ?? 0,
        };
        sub.status = appliedHere
          ? "applied"
          : result.verdict === "reject"
          ? "rejected"
          : "needs-review";
      }
      sub.reviewedAt = now();
      if (appliedHere) applied++;
      console.log(`  ${sub.status.padEnd(12)} ${sub.kind} — ${sub.note.slice(0, 60)}`);
    } catch (e) {
      console.warn(`  ! ${sub.id}: ${e.message}`);
    }
  }

  await writeJson("submissions.json", submissions);
  if (applied > 0) {
    await writeJson("orgs.json", orgs);
    await writeJson("investors.json", investors);
    await writeJson("meta.json", {
      generatedAt: now(),
      note: "Updated automatically by scripts/validate-submissions.mjs",
    });
  }
  console.log(`Done. Applied ${applied} change(s).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
