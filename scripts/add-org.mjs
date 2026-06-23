// User-directed add: research each given website, build an evidence-based
// record, and add it to the map. Scored honestly (verdict "drop" is softened to
// "demote" so a user-requested entry still appears, but the evidence/usesAI are
// reported truthfully — no inflation).
//
//   node --env-file-if-exists=.env scripts/add-org.mjs <url> [<url> ...]
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { makeClient, research, extractJson } from "./lib/llm.mjs";
import { ANALYST_SYSTEM, RUBRIC, ORG_RECORD_SHAPE, CITY_COORDS_HINT } from "./lib/rubric.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const today = new Date().toISOString().slice(0, 10);
const confFromEvidence = { strong: 0.9, moderate: 0.75, weak: 0.55 };
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const urls = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!urls.length) {
  console.error("Usage: node scripts/add-org.mjs <url> [<url> ...]");
  process.exit(1);
}

function buildPrompt(url) {
  return `Build an evidence-based record for a candidate AI-for-science organization for a public map of India.

WEBSITE: ${url}

First identify the organization (name, what it actually does, where it is based, when founded, type). Then use web search to judge it against the inclusion gate and rubric below. Be skeptical: a new startup's own site is NOT sufficient — look for papers, preprints, released models/datasets, named methods, products with technical detail, funding announcements, or team research backgrounds.

${RUBRIC}

Return ONLY a JSON object in a \`\`\`json fence with EXACTLY this shape: ${ORG_RECORD_SHAPE}
Use accurate city lat/lng. ${CITY_COORDS_HINT}
Score strictly and honestly by the evidence you find. Set evaluation.usesAI and evaluation.verdict to whatever the evidence supports (including "drop" if AI is not central or it is not AI-for-science).`;
}

const client = makeClient();
const orgs = JSON.parse(await fs.readFile(path.join(DATA, "orgs.json"), "utf8"));

for (const url of urls) {
  console.log(`\n=== Researching ${url} ===`);
  let parsed = null;
  try {
    const text = await research(client, { system: ANALYST_SYSTEM, prompt: buildPrompt(url), maxTokens: 6000 });
    parsed = extractJson(text);
  } catch (e) {
    console.error(`  ! research failed: ${e.message}`);
  }
  if (!parsed || !parsed.name) {
    console.error(`  ! no parseable record for ${url} — skipped`);
    continue;
  }

  const ev = parsed.evaluation || {};
  const id = slug(parsed.name);
  const record = {
    id,
    name: parsed.name,
    type: parsed.type || "startup",
    domains: parsed.domains?.length ? parsed.domains : ["drug-discovery"],
    city: parsed.city || "",
    state: parsed.state || "",
    lat: parsed.lat,
    lng: parsed.lng,
    founded: parsed.founded ?? null,
    website: parsed.website || url,
    description: parsed.description || "",
    ai4science: parsed.ai4science || "",
    ambition: parsed.ambition,
    funding: {
      stage: parsed.funding?.stage || "unknown",
      investorIds: [],
    },
    evaluation: {
      usesAI: ev.usesAI ?? "applied",
      evidenceQuality: ev.evidenceQuality ?? "weak",
      claimsVsReality: ev.claimsVsReality ?? "",
      evidence: (ev.evidence || []).slice(0, 6),
      // user-directed: keep on the map, but report honest grade (drop → demote)
      verdict: ev.verdict === "drop" ? "demote" : ev.verdict ?? "keep",
      lastEvaluated: today,
    },
    sources: parsed.sources ?? [],
    confidence: parsed.confidence ?? confFromEvidence[ev.evidenceQuality] ?? 0.6,
    lastVerified: today,
  };

  const i = orgs.findIndex((o) => o.id === id);
  if (i !== -1) { orgs[i] = record; console.log(`  ↻ replaced existing ${record.name}`); }
  else { orgs.push(record); console.log(`  + added ${record.name}`); }

  console.log(`  ${record.name} [${record.type}] ${record.city} | amb ${record.ambition?.score} | usesAI ${record.evaluation.usesAI}/${record.evaluation.verdict}`);
  console.log(`  ai4science: ${record.ai4science}`);
  console.log(`  claimsVsReality: ${record.evaluation.claimsVsReality}`);
}

orgs.sort((a, b) => b.ambition.score - a.ambition.score);
await fs.writeFile(path.join(DATA, "orgs.json"), JSON.stringify(orgs, null, 2) + "\n");
await fs.writeFile(path.join(DATA, "meta.json"), JSON.stringify({ generatedAt: new Date().toISOString(), note: "User-directed add via scripts/add-org.mjs" }, null, 2) + "\n");
console.log(`\nNow ${orgs.length} orgs.`);
