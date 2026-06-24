"use client";

import type { Org, Investor } from "@/lib/types";
import {
  DOMAIN_META,
  ORG_TYPE_META,
  INVESTOR_TYPE_META,
  USES_AI_META,
  primaryColor,
} from "@/lib/domains";
import { ambitionColor } from "./AmbitionMeter";
import { AmbitionDetail } from "./AmbitionMeter";

interface Props {
  selected: { kind: "org"; data: Org } | { kind: "investor"; data: Investor };
  orgsById: Map<string, Org>;
  investorsById: Map<string, Investor>;
  onClose: () => void;
  onSelect: (id: string) => void;
  onReport: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-2.5">
      <div className="section-label w-24 shrink-0 pt-0.5">{label}</div>
      <div className="flex-1 text-[14px] text-ink">{children}</div>
    </div>
  );
}

function DomainDot({ d }: { d: keyof typeof DOMAIN_META }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-[8px] w-[8px] rounded-full"
        style={{ background: DOMAIN_META[d].color }}
      />
      <span>{DOMAIN_META[d].label}</span>
    </span>
  );
}

export default function DetailPanel({
  selected,
  orgsById,
  investorsById,
  onClose,
  onSelect,
  onReport,
}: Props) {
  const d = selected.data;
  const domains = selected.kind === "org" ? selected.data.domains : selected.data.focus;
  const typeLabel =
    selected.kind === "org"
      ? ORG_TYPE_META[selected.data.type].label
      : INVESTOR_TYPE_META[selected.data.type].label;

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex items-start justify-between gap-3 px-6 pt-6">
        <div className="min-w-0">
          <h2 className="font-serif text-[22px] font-semibold leading-tight text-ink">
            {d.name}
          </h2>
          <div className="mt-1.5 text-[13px] text-ink-muted">
            {d.city}
            {d.state ? `, ${d.state}` : ""} · {typeLabel}
            {selected.kind === "org" && selected.data.founded
              ? ` · est. ${selected.data.founded}`
              : ""}
          </div>
          {d.website && (
            <a
              href={d.website}
              target="_blank"
              rel="noreferrer"
              className="focus-ring mt-2 inline-flex max-w-full items-center gap-1 rounded-sm text-[13px] font-medium text-accent hover:underline"
            >
              <span className="truncate">
                {d.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </span>
              <span aria-hidden className="shrink-0 text-[11px]">
                ↗
              </span>
            </a>
          )}
        </div>
        <button
          onClick={onClose}
          className="focus-ring -mr-1 rounded-sm p-1 text-ink-muted hover:bg-surface-sunken"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      <div className="scroll-thin mt-5 flex-1 overflow-y-auto px-6 pb-6">
        {d.ai4science && (
          <div className="mb-4 border-l-2 border-accent/40 pl-3">
            <div className="section-label mb-1.5">Why it&apos;s AI for science</div>
            <p className="text-[15px] leading-relaxed text-ink">{d.ai4science}</p>
          </div>
        )}
        {d.description && d.description !== d.ai4science && (
          <p className="text-[13px] leading-relaxed text-ink-muted">
            {d.description}
          </p>
        )}

        {selected.kind === "org" && (
          <div className="mt-6 border-t border-border pt-5">
            <AmbitionDetail ambition={selected.data.ambition} />
          </div>
        )}

        {selected.kind === "org" && selected.data.evaluation && (
          <Evaluation ev={selected.data.evaluation} />
        )}

        <div className="mt-5 border-t border-border pt-1">
          <Field label="Domains">
            <div className="flex flex-col gap-1.5">
              {domains.map((dm) => (
                <DomainDot key={dm} d={dm} />
              ))}
            </div>
          </Field>

          {selected.kind === "org" && (
            <Field label="Funding">
              <div className="space-y-2">
                <div className="mono text-[12px] text-ink-secondary">
                  {selected.data.funding.stage}
                </div>
                {selected.data.funding.investorIds.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {selected.data.funding.investorIds.map((iid) => {
                      const inv = investorsById.get(iid);
                      return (
                        <button
                          key={iid}
                          onClick={() => inv && onSelect(iid)}
                          className="text-[13px] text-accent hover:underline"
                        >
                          {inv?.name ?? iid}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Field>
          )}

          {selected.kind === "investor" && (
            <Field label={`AI-for-science portfolio · ${selected.data.portfolioIds.length}`}>
              {selected.data.portfolioIds.length === 0 ? (
                <p className="text-[13px] text-ink-muted">
                  No AI-for-science portfolio company is documented for this
                  funder yet. Know one? Use “Report an error”.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {selected.data.portfolioIds.map((oid) => {
                    const org = orgsById.get(oid);
                    if (!org) return null;
                    return (
                      <button
                        key={oid}
                        onClick={() => onSelect(oid)}
                        className="focus-ring -mx-2 rounded-sm px-2 py-1.5 text-left hover:bg-surface-sunken"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-[8px] w-[8px] shrink-0 rounded-full"
                            style={{ background: primaryColor(org.domains) }}
                          />
                          <span className="flex-1 truncate text-[14px] font-medium text-accent">
                            {org.name}
                          </span>
                          <span
                            className="mono shrink-0 text-[11px]"
                            style={{ color: ambitionColor(org.ambition.score) }}
                          >
                            {org.ambition.score}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] uppercase tracking-label text-ink-muted">
                          {org.domains.map((d) => DOMAIN_META[d].label).join(" · ")}
                        </div>
                        <p className="mt-1 line-clamp-3 text-[12px] leading-snug text-ink-secondary">
                          {org.ai4science ?? org.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </Field>
          )}

          {(() => {
            const extra = (d.sources ?? []).filter(
              (s) => s.replace(/\/$/, "") !== (d.website ?? "").replace(/\/$/, "")
            );
            return extra.length > 0 ? (
              <Field label="Sources">
                <ul className="space-y-1">
                  {extra.map((s) => (
                    <li key={s} className="truncate">
                      <a
                        href={s}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[13px] text-ink-secondary hover:text-accent hover:underline"
                      >
                        {s.replace(/^https?:\/\//, "")}
                      </a>
                    </li>
                  ))}
                </ul>
              </Field>
            ) : null;
          })()}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="mono text-[11px] text-ink-muted">
            confidence {Math.round((d.confidence ?? 0) * 100)}%
            {d.lastVerified ? ` · ${d.lastVerified.slice(0, 10)}` : ""}
          </span>
          <button
            onClick={onReport}
            className="focus-ring rounded-sm border border-border-strong px-2.5 py-1 text-[12px] text-ink-secondary hover:bg-surface-sunken"
          >
            Report an error
          </button>
        </div>
      </div>
    </div>
  );
}

function Evaluation({ ev }: { ev: NonNullable<Org["evaluation"]> }) {
  const meta = USES_AI_META[ev.usesAI];
  const tone =
    ev.usesAI === "core"
      ? "border-positive/40 text-positive"
      : ev.usesAI === "none"
      ? "border-warning/50 text-warning"
      : "border-border-strong text-ink-secondary";
  return (
    <div className="mt-6 border-t border-border pt-5">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="section-label">Evidence check</span>
        <span
          className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-label ${tone}`}
        >
          {meta.label}
        </span>
        <span className="mono text-[10px] uppercase text-ink-muted">
          {ev.evidenceQuality} evidence
        </span>
      </div>
      <p className="text-[14px] leading-relaxed text-ink-secondary">
        {ev.claimsVsReality}
      </p>
      {ev.evidence.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {ev.evidence.map((e, i) => (
            <li
              key={i}
              className="flex gap-2 text-[12px] leading-snug text-ink-muted"
            >
              <span className="select-none text-ink-muted">—</span>
              <span>{e}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
