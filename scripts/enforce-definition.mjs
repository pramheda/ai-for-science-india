#!/usr/bin/env node
// One-off: enforce the strict "AI for science" inclusion gate on the EXISTING
// map. (The weekly engine enforces it going forward.)
//
//  1. DROP every org whose evaluation.usesAI is "marginal" or "none" — AI is
//     not central, so by definition it does not belong on the map.
//  2. RE-VET every "applied" org with fresh web search under the new definition,
//     and DROP any that come back as gate-failing (usesAI marginal/none or
//     verdict "drop"); otherwise keep the refreshed, honestly-scored record.
//  3. Leave "core" orgs in place (already unambiguous).
//  4. Clean investor portfolio cross-links to any dropped org.
//
//   node --env-file-if-exists=.env scripts/enforce-definition.mjs [--dry-run] [--concurrency N]
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makeClient, research, extractJson } from "./lib/llm.mjs";
import { ANALYST_SYSTEM, RUBRIC, ORG_RECORD_SHAPE } from "./lib/rubric.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const CONC = (() => {
  const i = args.indexOf("--concurrency");
  return i !== -1 && args[i + 1] ? Math.max(1, Number(args[i + 1])) : 3;
})();

const today = new Date().toISOString().slice(0, 10);
const confFromEvidence = { strong: 0.9, moderate: 0.75, weak: 0.55 };
const GATE_FAIL = new Set(["marginal", "none"]);

const read = async (f) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));
const write = async (f, v) => {
  if (DRY) return console.log(`[dry-run] would write ${f}`);
  await fs.writeFile(path.join(DATA, f), JSON.stringify(v, null, 2) + "\n");
};

function normalize(updated, id) {
  const ev = updated.evaluation || {};
  return {
    ...updated,
    id,
    confidence: updated.confidence ?? confFromEvidence[ev.evidenceQuality] ?? 0.6,
    evaluation: {
      usesAI: ev.usesAI ?? "applied",
      evidenceQuality: ev.evidenceQuality ?? "weak",
      claimsVsReality: ev.claimsVsReality ?? "",
      evidence: (ev.evidence || []).slice(0, 6),
      verdict: ev.verdict ?? "keep",
      lastEvaluated: today,
    },
    lastVerified: today,
  };
}

async function revet(client, org) {
  const prompt = `Re-evaluate this organization currently on the map, applying the inclusion gate and rubric strictly. Investigate freshly with web search — do not anchor on the existing scores. The key question: is MACHINE LEARNING / AI genuinely CENTRAL to the science this organization does, or is its "AI" really simulation, bioinformatics, analytics, integration, or a parent/external lab's work?

CURRENT RECORD:
${JSON.stringify({ ...org, evaluation: undefined }, null, 2)}

${RUBRIC}

Return ONLY a JSON object in a \`\`\`json fence with this shape (id unchanged): ${ORG_RECORD_SHAPE}
Keep the same id ("${org.id}"). If AI/ML is not central (usesAI "marginal" or "none"), or you cannot corroborate genuine AI-for-science work, set evaluation.verdict to "drop".`;
  const text = await research(client, { system: ANALYST_SYSTEM, prompt, maxTokens: 6000 });
  const parsed = extractJson(text);
  if (!parsed || !parsed.name) return null;
  return normalize(parsed, org.id);
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    })
  );
  return out;
}

async function main() {
  const client = makeClient();
  const orgs = await read("orgs.json");
  const investors = await read("investors.json");
  console.log(`Loaded ${orgs.length} orgs, ${investors.length} investors.`);

  const dropped = new Map(); // id -> reason
  const keep = [];

  // 1. Drop marginal/none outright.
  const applied = [];
  for (const o of orgs) {
    const u = o.evaluation?.usesAI;
    if (GATE_FAIL.has(u)) {
      dropped.set(o.id, `gate: usesAI=${u}`);
      console.log(`  ✗ DROP (marginal) ${o.name}`);
    } else if (u === "applied") {
      applied.push(o);
    } else {
      keep.push(o); // "core" (or anything already strong)
    }
  }

  // 2. Re-vet the "applied" set under the new definition.
  console.log(`\nRe-vetting ${applied.length} "applied" orgs (concurrency ${CONC})…`);
  const results = await pool(applied, CONC, async (org) => {
    try {
      const updated = await revet(client, org);
      return { org, updated };
    } catch (e) {
      return { org, error: e.message };
    }
  });

  for (const { org, updated, error } of results) {
    if (error || !updated) {
      keep.push(org); // never drop on a flaky failure
      console.log(`  · KEEP (re-vet failed: ${error ?? "no parse"}) ${org.name}`);
      continue;
    }
    const u = updated.evaluation.usesAI;
    const gateFail = GATE_FAIL.has(u) || updated.evaluation.verdict === "drop";
    if (gateFail) {
      dropped.set(org.id, `re-vet: usesAI=${u}, verdict=${updated.evaluation.verdict}`);
      console.log(`  ✗ DROP ${org.name} — ${u}/${updated.evaluation.verdict} — ${updated.evaluation.claimsVsReality}`);
    } else {
      keep.push(updated);
      console.log(`  ✓ KEEP ${org.name}  usesAI ${org.evaluation.usesAI}→${u}  ambition ${org.ambition.score}→${updated.ambition.score}`);
    }
  }

  // 3. Clean investor portfolio cross-links to dropped orgs.
  let unlinked = 0;
  for (const inv of investors) {
    if (!inv.portfolioIds) continue;
    const before = inv.portfolioIds.length;
    inv.portfolioIds = inv.portfolioIds.filter((id) => !dropped.has(id));
    unlinked += before - inv.portfolioIds.length;
  }

  // Preserve original ordering by ambition for stability.
  keep.sort((a, b) => b.ambition.score - a.ambition.score);

  await write("orgs.json", keep);
  await write("investors.json", investors);
  await write("meta.json", {
    generatedAt: new Date().toISOString(),
    note: "Inclusion gate enforced by scripts/enforce-definition.mjs",
  });

  console.log(
    `\nDone. Kept ${keep.length}, dropped ${dropped.size}, unlinked ${unlinked} portfolio refs.`
  );
  console.log("Dropped:");
  for (const [id, reason] of dropped) console.log(`  - ${id} (${reason})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
