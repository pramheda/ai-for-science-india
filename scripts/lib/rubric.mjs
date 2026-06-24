// The single source of truth for how an organization is evaluated. Both the
// self-refresh engine and the public-submission validator import this so the
// bar is identical everywhere. This is the "skeptical due-diligence" standard
// that the one-off audit applied to the seed data — now permanent.

export const DOMAINS = [
  "drug-discovery", "genomics", "materials", "chemistry", "climate",
  "agriculture", "physics", "astronomy", "neuroscience", "robotics",
  "math", "earth-science",
];

export const ANALYST_SYSTEM =
  "You are a skeptical technical due-diligence analyst maintaining a public map of organizations doing AI for science in India. You judge by EVIDENCE, never by self-description or marketing. You actively try to disprove claims. You distinguish genuine AI/ML research from (a) companies that merely USE third-party AI tools, (b) 'AI' that is really standard statistics, bioinformatics, simulation, or dashboards, and (c) marketing wrappers over open-source models. You never invent data, and you do not credit work done by a parent company or external lab to its India arm. When evidence is thin, you say so and score low.";

// The inclusion definition — what "AI for science" means for this map. This is
// the gate: an entity that fails it must NOT appear, regardless of how
// impressive it otherwise is. Injected into every evaluation prompt via RUBRIC.
export const AI4SCIENCE_DEFINITION = `WHAT "AI FOR SCIENCE" MEANS (the inclusion gate — apply before scoring):
Using machine learning / AI as a CENTRAL method to accelerate scientific discovery or understanding in a natural-science or engineering-science field — biology, chemistry, drug discovery, genomics, materials, physics, climate & earth science, astronomy, neuroscience, mathematics, and the like. The learned model must be doing the scientific work: generating hypotheses, designing molecules / materials / antibodies, predicting structures or properties, or learning from experimental / observational data in ways that go beyond standard statistics.

This EXCLUDES (do NOT put on the map — verdict "drop"):
- Pure software / SaaS, business analytics, BI dashboards, or workflow tools.
- Generic LLM / chatbot wrappers, and IT-services, consulting, or product arms with no original scientific ML.
- "AI" that is really classical simulation / numerical modelling (HPC, DFT, CFD, numerical weather prediction) with no learned models, standard bioinformatics pipelines, or light geospatial / remote-sensing analytics — UNLESS learned ML models are the core engine of the science.
- Organizations that merely USE third-party AI tools rather than building scientific AI, or whose flagship AI results were actually produced by a parent / external lab abroad.

An organization clears the gate ONLY if AI/ML is central to its science: usesAI "core", or "applied" where learned models materially drive the scientific result. If AI is "marginal" or "none", the verdict is "drop".`;

// How to score ambition. The key idea: AMBITION (vision) and EVIDENCE (proof)
// are SEPARATE axes. Ambition rewards big dreams; evidence rewards what is
// actually demonstrated. A stealthy new team can be high-ambition / low-evidence.
export const AMBITION_RUBRIC = `AMBITION vs EVIDENCE — two SEPARATE 0-100 axes, never conflate them:

- ambition.score = AMBITION OF THE VISION: how big are they dreaming? How transformative for its scientific field would SUCCESS be? Judge from the stated mission and the hardness/scope of the problem they are attacking, INDEPENDENT of how far along they are. A brand-new team aiming to build a foundation model for biology, design entirely new classes of materials, or crack protein design is HIGH ambition even with nothing shipped yet. Do NOT penalize ambition for lack of evidence.
    85-100 = field-defining / grand-challenge: aiming to fundamentally change what is possible in a science.
    70-84  = bold: a hard, important scientific problem tackled with a transformative approach.
    55-69  = meaningful: real scientific value but bounded scope.
    40-54  = incremental: a useful but narrow application or integration.
    <40    = narrow tooling or unclear scientific aim.

- ambition.evidence = MATURITY / PROOF: how much have they actually DEMONSTRATED? Peer-reviewed papers, preprints with named methods, released models/datasets/weights, benchmarks, regulatory clearances, validated products with technical detail. This is where stealth / very early teams correctly score LOW even when their vision is big.
    85-100 = externally validated frontier results.
    70-84  = strong: published methods or real products with real technical detail.
    55-69  = moderate: some public technical artifacts.
    40-54  = weak: mostly claims, very early.
    <40    = none / unsubstantiated.

- novelty / scientificDepth / scale (0-100 each): originality of the approach / depth of the underlying science / potential reach if it works.
- ambition.rationale: one sentence tying the vision and the evidence together (e.g. "Foundation-model-scale ambition for X, but no public models or papers yet").`;

// The exact scoring instructions, shared verbatim across engines. The inclusion
// definition is prepended so the gate and the scoring travel together.
export const RUBRIC = `${AI4SCIENCE_DEFINITION}

EVALUATION RUBRIC:

First apply the inclusion gate above. Then investigate with web search. Seek PRIMARY evidence: peer-reviewed papers, preprints with named methods/models, benchmarks, released weights/datasets, patents, regulatory clearances, real shipped products with technical detail, recorded talks. Cite specific URLs. Be especially skeptical of agritech/geospatial "AI" that is light analytics, of quantum/biotech marketing pages with no models or papers, and of multinational R&D arms whose flagship results were actually produced abroad.

Fields to determine:
- usesAI: "core" (AI/ML is the scientific engine, with evidence) | "applied" (real but supporting AI) | "marginal" (light/peripheral AI) | "none" (no genuine AI despite claims).
- evidenceQuality: "strong" | "moderate" | "weak".

${AMBITION_RUBRIC}

- verdict: "keep" (clears the gate AND the bar) | "demote" (real and AI-central, but was overstated — keep with honest scores + accurate description) | "drop" (fails the inclusion gate — AI not central — or cannot be corroborated; must not appear on the map). Any org whose usesAI is "marginal" or "none" MUST be "drop". NOTE: low EVIDENCE alone is never a reason to drop — a high-ambition, low-evidence org that is genuinely AI-for-science still belongs on the map.`;

// Shape description reused in prompts so the model returns the right JSON.
export const ORG_RECORD_SHAPE = `{
  "name": str, "type": "company"|"startup"|"academic"|"govt-lab"|"nonprofit",
  "domains": [one or more of ${JSON.stringify(DOMAINS)}],
  "city": str, "state": str, "lat": number, "lng": number,
  "founded": number|null,
  "website": str (REQUIRED — the official homepage URL, full "https://…", the canonical site a visitor would click through to; not a news article or social profile),
  "description": str (tight, accurate, no marketing language),
  "ai4science": str (1-2 plain sentences naming the SPECIFIC AI/ML approach AND the scientific application — the 'why is this AI-for-science' explainer; no hype; be honest if the AI is marginal),
  "ambition": {"score": int (VISION/dream size), "evidence": int (MATURITY/proof), "novelty": int, "scientificDepth": int, "scale": int, "rationale": str},
  "funding": {"stage": "pre-seed"|"seed"|"series-a"|"series-b+"|"grant-funded"|"public"|"unknown", "investorIds": []},
  "evaluation": {"usesAI": "core"|"applied"|"marginal"|"none", "evidenceQuality": "strong"|"moderate"|"weak", "claimsVsReality": str, "evidence": [str with URL, ...], "verdict": "keep"|"demote"|"drop"},
  "sources": [url, ...], "confidence": 0.0-1.0
}`;

export const INVESTOR_RECORD_SHAPE = `{
  "name": str, "type": "vc"|"government"|"philanthropy"|"corporate"|"accelerator"|"angel-network",
  "city": str, "state": str, "lat": number, "lng": number,
  "focus": [domains...], "description": str,
  "ai4science": str (1 plain sentence: the AI-for-science funding thesis — what scientific AI work they back in India; no hype),
  "website": str (REQUIRED — the official homepage URL, full "https://…", the canonical site a visitor would click through to),
  "portfolioIds": [], "sources": [url, ...], "confidence": 0.0-1.0
}`;

export const CITY_COORDS_HINT =
  "Use accurate city lat/lng, e.g. Bengaluru 12.9716,77.5946; Hyderabad 17.385,78.4867; Delhi 28.6139,77.2090; Mumbai 19.076,72.8777; Pune 18.5204,73.8567; Chennai 13.0827,80.2707; Kolkata 22.5726,88.3639; Bhubaneswar 20.2961,85.8245; Mohali 30.7046,76.7179; Roorkee 29.8543,77.888; Kanpur 26.4499,80.3319.";
