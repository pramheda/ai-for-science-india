import type { Domain, OrgType, InvestorType } from "./types";

// Muted, atlas-ink categorical palette (see docs/BRANDING.md §2.4).
// `tag` is a 2-letter mono code so color is never the only channel.
export const DOMAIN_META: Record<
  Domain,
  { label: string; color: string; tag: string }
> = {
  "drug-discovery": { label: "Drug Discovery", color: "#6E5A9E", tag: "DD" },
  genomics: { label: "Genomics / Bio", color: "#9A5A8E", tag: "GN" },
  materials: { label: "Materials", color: "#A8654A", tag: "MT" },
  chemistry: { label: "Chemistry", color: "#B98A3E", tag: "CH" },
  climate: { label: "Climate / Weather", color: "#5C8A5A", tag: "CL" },
  agriculture: { label: "Agriculture", color: "#7A9A4E", tag: "AG" },
  physics: { label: "Physics", color: "#3F7E86", tag: "PH" },
  astronomy: { label: "Astronomy", color: "#46618F", tag: "AS" },
  neuroscience: { label: "Neuroscience", color: "#8A5566", tag: "NS" },
  robotics: { label: "Robotics", color: "#5E6B73", tag: "RB" },
  math: { label: "Mathematics", color: "#7E7250", tag: "MA" },
  "earth-science": { label: "Earth Science", color: "#4E7C6B", tag: "ES" },
};

export const ORG_TYPE_META: Record<OrgType, { label: string }> = {
  company: { label: "Company" },
  startup: { label: "Startup" },
  academic: { label: "Academic Lab" },
  "govt-lab": { label: "Govt Lab" },
  nonprofit: { label: "Nonprofit" },
};

export const INVESTOR_TYPE_META: Record<InvestorType, { label: string }> = {
  vc: { label: "VC" },
  government: { label: "Government" },
  philanthropy: { label: "Philanthropy" },
  corporate: { label: "Corporate" },
  accelerator: { label: "Accelerator" },
  "angel-network": { label: "Angel Network" },
};

export const ALL_DOMAINS = Object.keys(DOMAIN_META) as Domain[];

export function domainColor(d: Domain): string {
  return DOMAIN_META[d]?.color ?? "#8A857B";
}

export function primaryColor(domains: Domain[]): string {
  return domains.length ? domainColor(domains[0]) : "#8A857B";
}

// Investors are capital, not science — rendered deliberately neutral.
export const INVESTOR_STROKE = "#56524B";

// How genuine is the org's AI work — used for a small honest badge.
export const USES_AI_META: Record<
  NonNullable<import("./types").Org["evaluation"]>["usesAI"],
  { label: string; note: string }
> = {
  core: { label: "AI is core", note: "AI/ML is the scientific engine" },
  applied: { label: "AI applied", note: "real but supporting AI component" },
  marginal: { label: "AI marginal", note: "light / peripheral AI" },
  none: { label: "No real AI", note: "no genuine AI despite claims" },
};
