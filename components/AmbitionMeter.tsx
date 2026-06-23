"use client";

// AMBITION = vision / dream size. Sequential indigo ramp (BRANDING.md §2.5) —
// light = modest, deep = field-defining.
export function ambitionColor(score: number): string {
  if (score >= 81) return "#2E4374";
  if (score >= 61) return "#5A6D9E";
  if (score >= 41) return "#8B99C0";
  if (score >= 21) return "#B8C1D8";
  return "#DDE2EC";
}

// EVIDENCE = how much is actually demonstrated. A distinct green "proof" ramp so
// it reads as a different axis from ambition.
export function evidenceColor(score: number): string {
  if (score >= 81) return "#3F6B52";
  if (score >= 61) return "#5F8A6E";
  if (score >= 41) return "#90AC97";
  if (score >= 21) return "#BBCBBC";
  return "#DFE7E0";
}

// How big is the dream?
export function ambitionLabel(score: number): string {
  if (score >= 85) return "Field-defining vision";
  if (score >= 70) return "Bold goal";
  if (score >= 55) return "Meaningful goal";
  if (score >= 40) return "Incremental";
  return "Narrow aim";
}

// How much have they proven?
export function evidenceLabel(score: number): string {
  if (score >= 85) return "Externally validated";
  if (score >= 70) return "Strong evidence";
  if (score >= 55) return "Some evidence";
  if (score >= 40) return "Early / mostly claims";
  return "Unproven";
}

export function AmbitionBar({ score }: { score: number }) {
  return (
    <div className="relative h-1.5 w-full rounded-sm bg-surface-sunken">
      <div
        className="absolute left-0 top-0 h-1.5 rounded-sm transition-[width] duration-[220ms] ease-out"
        style={{ width: `${score}%`, background: ambitionColor(score) }}
      />
    </div>
  );
}

function Meter({
  label,
  value,
  color,
  caption,
}: {
  label: string;
  value: number;
  color: string;
  caption: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="section-label">{label}</span>
        <span className="mono text-[12px] text-ink-secondary">{value} / 100</span>
      </div>
      <div className="relative h-1.5 w-full rounded-sm bg-surface-sunken">
        {[25, 50, 75].map((t) => (
          <span
            key={t}
            className="absolute top-0 h-1.5 w-px bg-border"
            style={{ left: `${t}%` }}
          />
        ))}
        <div
          className="absolute left-0 top-0 h-1.5 rounded-sm transition-[width] duration-[220ms] ease-out"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
      <div className="text-[13px] text-ink-secondary">{caption}</div>
    </div>
  );
}

function Dimension({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-[13px] text-ink-secondary">{label}</span>
      <div className="h-1.5 flex-1 rounded-sm bg-surface-sunken">
        <div
          className="h-1.5 rounded-sm bg-accent/70"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="mono w-7 shrink-0 text-right text-[12px] text-ink-muted">
        {value}
      </span>
    </div>
  );
}

export function AmbitionDetail({
  ambition,
}: {
  ambition: {
    score: number;
    evidence: number;
    novelty: number;
    scientificDepth: number;
    scale: number;
    rationale: string;
  };
}) {
  return (
    <div className="space-y-4">
      <Meter
        label="Ambition"
        value={ambition.score}
        color={ambitionColor(ambition.score)}
        caption={ambitionLabel(ambition.score)}
      />
      <Meter
        label="Evidence"
        value={ambition.evidence ?? 0}
        color={evidenceColor(ambition.evidence ?? 0)}
        caption={evidenceLabel(ambition.evidence ?? 0)}
      />

      <div className="space-y-2 border-t border-border pt-3">
        <Dimension label="Novelty" value={ambition.novelty} />
        <Dimension label="Scientific depth" value={ambition.scientificDepth} />
        <Dimension label="Scale" value={ambition.scale} />
      </div>

      {ambition.rationale && (
        <p className="border-l-2 border-border-strong pl-3 text-[13px] leading-relaxed text-ink-secondary">
          {ambition.rationale}
        </p>
      )}
    </div>
  );
}
