// Shared data model for the AI-for-Science-in-India landscape.
// These types are the contract between the research/validation engines
// (scripts/*.mjs), the data files (data/*.json), and the UI.

export type Domain =
  | "drug-discovery"
  | "genomics"
  | "materials"
  | "chemistry"
  | "climate"
  | "agriculture"
  | "physics"
  | "astronomy"
  | "neuroscience"
  | "robotics"
  | "math"
  | "earth-science";

export type OrgType =
  | "company"
  | "startup"
  | "academic"
  | "govt-lab"
  | "nonprofit";

export type InvestorType =
  | "vc"
  | "government"
  | "philanthropy"
  | "corporate"
  | "accelerator"
  | "angel-network";

export type FundingStage =
  | "pre-seed"
  | "seed"
  | "series-a"
  | "series-b+"
  | "grant-funded"
  | "public"
  | "unknown";

export interface Ambition {
  // VISION: how big is the dream? How transformative for its scientific field
  // would success be? Judged from the stated goal and the hardness/scope of the
  // problem — INDEPENDENT of how far along they are.
  score: number; // 0-100
  // MATURITY / PROOF: how much have they actually demonstrated (papers, models,
  // benchmarks, validated products)? Where stealthy/early teams correctly score low.
  evidence: number; // 0-100
  novelty: number; // 0-100 — originality of the approach
  scientificDepth: number; // 0-100 — depth of the underlying science
  scale: number; // 0-100 — potential reach if it works
  rationale: string;
}

export interface Org {
  id: string;
  name: string;
  type: OrgType;
  domains: Domain[];
  city: string;
  state: string;
  lat: number;
  lng: number;
  founded: number | null;
  website: string;
  description: string;
  // One/two plain sentences: the specific AI/ML work and the scientific
  // problem it addresses — the "why is this AI-for-science" explainer.
  ai4science?: string;
  ambition: Ambition;
  funding: {
    stage: FundingStage;
    investorIds: string[];
  };
  sources: string[];
  confidence: number; // 0-1, how confident the engine is in this record
  lastVerified?: string; // ISO date, set by the update engine
  // Attached by the evidence audit / evaluation engine. Records *why* the
  // ambition score is what it is and how genuine the AI work is.
  evaluation?: {
    usesAI: "core" | "applied" | "marginal" | "none";
    evidenceQuality: "strong" | "moderate" | "weak";
    claimsVsReality: string;
    evidence: string[];
    verdict: "keep" | "demote" | "drop";
    lastEvaluated: string;
  };
}

export interface Investor {
  id: string;
  name: string;
  type: InvestorType;
  city: string;
  state: string;
  lat: number;
  lng: number;
  focus: Domain[];
  description: string;
  // One sentence: the AI-for-science funding thesis — what scientific AI work
  // they back in India.
  ai4science?: string;
  website: string;
  portfolioIds: string[];
  sources: string[];
  confidence: number;
  lastVerified?: string;
}

export type SubmissionKind = "correction" | "new-org" | "new-investor";
export type SubmissionStatus =
  | "pending"
  | "validated"
  | "applied"
  | "rejected";

export interface Submission {
  id: string;
  kind: SubmissionKind;
  targetId: string | null; // for corrections: the org/investor id
  payload: Record<string, unknown>; // free-form user input
  note: string; // what the user says is wrong / what to add
  email?: string;
  status: SubmissionStatus;
  validation?: {
    verdict: "accept" | "reject" | "needs-review";
    corrected: Record<string, unknown> | null;
    reasoning: string;
    sources: string[];
    confidence: number;
  };
  createdAt: string;
  reviewedAt?: string;
}

export interface Landscape {
  orgs: Org[];
  investors: Investor[];
  generatedAt: string;
}
