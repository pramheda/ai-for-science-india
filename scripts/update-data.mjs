#!/usr/bin/env node
// Autonomous, evidence-first refresh engine for the AI-for-Science-in-India map.
//
//  DISCOVER — find orgs/investors not yet on the map, but ONLY add ones that
//             clear the same skeptical evidence bar the audit used.
//  REEVALUATE — re-run the full evaluation on the least-recently-checked orgs,
//             updating ambition + the evidence block, and DROPPING any that no
//             longer clear the bar (verdict "drop" with confidence).
//
// No human in the loop. Run:
//   node scripts/update-data.mjs [--discover N] [--reeval N] [--dry-run]
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makeClient, research, extractJson } from "./lib/llm.mjs";
import {
  ANALYST_SYSTEM,
  RUBRIC,
  ORG_RECORD_SHAPE,
  INVESTOR_RECORD_SHAPE,
  CITY_COORDS_HINT,
} from "./lib/rubric.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const args = process.argv.slice(2);
const argNum = (f, d) => {
  const i = args.indexOf(f);
  return i !== -1 && args[i + 1] ? Number(args[i + 1]) : d;
};
const DISCOVER_N = argNum("--discover", 5);
const REEVAL_N = argNum("--reeval", 6);
const DRY = args.includes("--dry-run");
// Only auto-drop an existing org on re-eval if the verdict is "drop" AND the
// engine is confident — guards against a flaky single search killing a record.
const DROP_CONFIDENCE = 0.7;

const read = async (f, fb) => {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));
  } catch {
    return fb;
  }
};
const write = async (f, v) => {
  if (DRY) return console.log(`[dry-run] would write ${f}`);
  await fs.writeFile(path.join(DATA, f), JSON.stringify(v, null, 2) + "\n");
};

const today = new Date().toISOString().slice(0, 10);
const slug = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const confFromEvidence = { strong: 0.9, moderate: 0.75, weak: 0.55 };

function normalizeOrg(o) {
  const ev = o.evaluation || {};
  return {
    id: slug(o.name),
    ...o,
    confidence: o.confidence ?? confFromEvidence[ev.evidenceQuality] ?? 0.6,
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

async function discover(client, orgs, investors) {
  const known = [...orgs, ...investors].map((e) => e.name).join("; ");
  const prompt = `You are scouting the Indian "AI for science" landscape to find entities that are NOT already on this map:

${known}

GOAL: surface up to ${DISCOVER_N} NEW organizations or investors — and lean hard toward STARTUPS, which are the most likely to be missing. Hunt across all of these channels, not just well-known names:
  • Early-stage and seed startups using ML/AI as the scientific engine (drug discovery, protein/antibody design, genomics, materials & chemistry discovery, climate/weather, ag-science, computational physics, neuroscience, math).
  • Recently funded rounds (pre-seed → Series A) announced in the last ~18 months — search funding news (Entrackr, Inc42, YourStory, ET Tech, VCCircle) for "AI", "drug discovery", "protein", "materials", "genomics", "foundation model" + India.
  • Spinouts from IISc, the IITs, IISERs, CSIR labs, NCBS, inStem, TIFR — academic teams that have incorporated.
  • Stealth / newly incorporated teams, accelerator and incubator cohorts (e.g. YC, Antler, Speciale Invest, IndiaAI, C-CAMP, BIRAC BIG, Venture Center, SINE-IITB, CCMB), and hiring pages that reveal a research direction.
  • For investors: funds, govt programs, and philanthropies that have actually written cheques into Indian scientific-AI startups.

For each candidate, search by name to confirm it is REAL, India-based, and genuinely scientific AI — then apply the rubric.

${RUBRIC}

CRITICAL: only include an organization if it CLEARS THE BAR (verdict "keep", or a defensible "demote" with an honest lower score) backed by real evidence — a startup's own marketing is NOT enough. A thin landing page with no papers, models, datasets, products, or named methods does not qualify. Better to return fewer, well-evidenced startups than to pad the list. If you cannot corroborate genuine AI-for-science work, leave it out.

${CITY_COORDS_HINT}

Return ONLY a JSON object in a \`\`\`json fence:
{
  "orgs": [ ${ORG_RECORD_SHAPE} ],
  "investors": [ ${INVESTOR_RECORD_SHAPE} ]
}
If nothing new clears the bar, return {"orgs": [], "investors": []}.`;

  const text = await research(client, {
    system: ANALYST_SYSTEM,
    prompt,
    maxTokens: 9000,
    maxSearches: 8,
  });
  const parsed = extractJson(text);
  if (!parsed) {
    console.warn("discover: unparseable output");
    return { newOrgs: [], newInvestors: [] };
  }

  const names = new Set([...orgs, ...investors].map((e) => e.name.toLowerCase()));
  const orgIds = new Set(orgs.map((o) => o.id));
  const invIds = new Set(investors.map((i) => i.id));

  const newOrgs = (parsed.orgs || [])
    .filter((o) => o?.name && (o.confidence ?? 0) >= 0.6)
    .filter((o) => o.evaluation?.verdict !== "drop" && o.evaluation?.usesAI !== "none")
    .filter((o) => !names.has(o.name.toLowerCase()))
    .map(normalizeOrg)
    .filter((o) => !orgIds.has(o.id));

  const newInvestors = (parsed.investors || [])
    .filter((i) => i?.name && (i.confidence ?? 0) >= 0.6)
    .filter((i) => !names.has(i.name.toLowerCase()))
    .map((i) => ({ id: slug(i.name), ...i, lastVerified: today }))
    .filter((i) => !invIds.has(i.id));

  return { newOrgs, newInvestors };
}

async function reevaluate(client, org) {
  const prompt = `Re-evaluate this organization currently on the map. Investigate freshly with web search and apply the rubric strictly — do not anchor on the existing scores.

CURRENT RECORD:
${JSON.stringify({ ...org, evaluation: undefined }, null, 2)}

${RUBRIC}

Return ONLY a JSON object in a \`\`\`json fence with this shape (id unchanged): ${ORG_RECORD_SHAPE}
Keep the same id ("${org.id}"). If the org no longer clears the bar (no genuine AI-for-science, or uncorroborable), set evaluation.verdict to "drop".`;
  const text = await research(client, {
    system: ANALYST_SYSTEM,
    prompt,
    maxTokens: 5000,
    maxSearches: 6,
  });
  const parsed = extractJson(text);
  if (!parsed || !parsed.name) return null;
  return { ...normalizeOrg(parsed), id: org.id };
}

async function main() {
  const client = makeClient();
  const orgs = await read("orgs.json", []);
  const investors = await read("investors.json", []);
  console.log(`Loaded ${orgs.length} orgs, ${investors.length} investors.`);

  if (DISCOVER_N > 0) {
    console.log(`\nDiscovering up to ${DISCOVER_N} new entities (evidence bar enforced)…`);
    const { newOrgs, newInvestors } = await discover(client, orgs, investors);
    orgs.push(...newOrgs);
    investors.push(...newInvestors);
    console.log(`  + ${newOrgs.length} orgs: ${newOrgs.map((o) => `${o.name}(${o.ambition?.score})`).join(", ") || "—"}`);
    console.log(`  + ${newInvestors.length} investors: ${newInvestors.map((i) => i.name).join(", ") || "—"}`);
  }

  const droppedIds = new Set();
  if (REEVAL_N > 0) {
    const stale = [...orgs]
      .sort((a, b) => (a.lastVerified || "0").localeCompare(b.lastVerified || "0"))
      .slice(0, REEVAL_N);
    console.log(`\nRe-evaluating ${stale.length} orgs…`);
    for (const org of stale) {
      try {
        const updated = await reevaluate(client, org);
        if (!updated) {
          console.log(`  · ${org.name} (no parseable update)`);
          continue;
        }
        if (updated.evaluation.verdict === "drop" && updated.confidence >= DROP_CONFIDENCE) {
          droppedIds.add(org.id);
          console.log(`  ✗ DROP ${org.name} — ${updated.evaluation.claimsVsReality}`);
        } else {
          const idx = orgs.findIndex((o) => o.id === org.id);
          orgs[idx] = updated;
          console.log(`  ✓ ${org.name}  ambition ${org.ambition.score}→${updated.ambition.score}`);
        }
      } catch (e) {
        console.warn(`  ! ${org.name}: ${e.message}`);
      }
    }
  }

  const finalOrgs = orgs.filter((o) => !droppedIds.has(o.id));
  // Clean cross-links to any dropped orgs.
  for (const inv of investors)
    if (inv.portfolioIds) inv.portfolioIds = inv.portfolioIds.filter((id) => !droppedIds.has(id));

  await write("orgs.json", finalOrgs);
  await write("investors.json", investors);
  await write("meta.json", {
    generatedAt: new Date().toISOString(),
    note: "Updated automatically by scripts/update-data.mjs",
  });
  console.log(`\nDone. ${finalOrgs.length} orgs, ${investors.length} investors. Dropped ${droppedIds.size}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
