// One-off: merge the rigorous audit (audit-1/2/3.json) into orgs.json.
// Drops failing orgs, re-scores ambition, rewrites thin descriptions, attaches
// an `evaluation` provenance block, and cleans dangling cross-links.
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = async (f) => JSON.parse(await fs.readFile(path.join(DATA, f), "utf8"));
const write = (f, v) => fs.writeFile(path.join(DATA, f), JSON.stringify(v, null, 2) + "\n");

const today = new Date().toISOString().slice(0, 10);
const confFromEvidence = { strong: 0.9, moderate: 0.75, weak: 0.55 };

const orgs = await read("orgs.json");
const investors = await read("investors.json");
const audit = [
  ...(await read("audit-1.json")),
  ...(await read("audit-2.json")),
  ...(await read("audit-3.json")),
];
const byId = new Map(audit.map((a) => [a.id, a]));

const dropped = [];
const kept = [];

const nextOrgs = [];
for (const org of orgs) {
  const a = byId.get(org.id);
  if (!a) {
    nextOrgs.push(org); // un-audited: leave as-is
    continue;
  }
  if (a.verdict === "drop" || a.usesAI === "none") {
    dropped.push({ id: org.id, name: org.name, score: a.recommendedAmbition?.score, why: a.claimsVsReality });
    continue;
  }
  // Fix demonstrably wrong domain tags flagged by the audit.
  let domains = org.domains;
  if (org.id === "wadhwani-ai" || org.id === "artpark-iisc") {
    domains = domains.filter((d) => d !== "neuroscience");
  }

  const merged = {
    ...org,
    domains,
    description: a.correctedDescription || org.description,
    ambition: {
      score: a.recommendedAmbition.score,
      novelty: a.recommendedAmbition.novelty,
      scientificDepth: a.recommendedAmbition.scientificDepth,
      scale: a.recommendedAmbition.scale,
      rationale: a.recommendedAmbition.rationale,
    },
    confidence: confFromEvidence[a.evidenceQuality] ?? org.confidence,
    sources: Array.from(new Set([...(a.sources || []), ...(org.sources || [])])).slice(0, 8),
    lastVerified: today,
    evaluation: {
      usesAI: a.usesAI,
      evidenceQuality: a.evidenceQuality,
      claimsVsReality: a.claimsVsReality,
      evidence: (a.evidence || []).slice(0, 6),
      verdict: a.verdict,
      lastEvaluated: today,
    },
  };
  kept.push({ id: org.id, name: org.name, from: org.ambition.score, to: merged.ambition.score });
  nextOrgs.push(merged);
}

const droppedIds = new Set(dropped.map((d) => d.id));

// Clean cross-links pointing at dropped orgs.
for (const inv of investors) {
  if (inv.portfolioIds) inv.portfolioIds = inv.portfolioIds.filter((id) => !droppedIds.has(id));
}
for (const org of nextOrgs) {
  if (org.funding?.investorIds) {
    org.funding.investorIds = org.funding.investorIds.filter((id) =>
      investors.some((i) => i.id === id)
    );
  }
}

await write("orgs.json", nextOrgs);
await write("investors.json", investors);
await write("meta.json", {
  generatedAt: new Date().toISOString(),
  note: "Re-evaluated against evidence by the audit pass (scripts/apply-audit.mjs)",
});

console.log(`Orgs: ${orgs.length} -> ${nextOrgs.length}`);
console.log(`\nDROPPED (${dropped.length}):`);
dropped.forEach((d) => console.log(`  - ${d.name} (${d.score})`));
console.log(`\nBiggest downgrades:`);
kept
  .map((k) => ({ ...k, delta: k.to - k.from }))
  .sort((a, b) => a.delta - b.delta)
  .slice(0, 8)
  .forEach((k) => console.log(`  ${k.from} -> ${k.to}  ${k.name}`));
const top = nextOrgs.slice().sort((a, b) => b.ambition.score - a.ambition.score).slice(0, 6);
console.log(`\nTop ambition now:`);
top.forEach((o) => console.log(`  ${o.ambition.score}  ${o.name}`));
