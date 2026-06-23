"use client";

import { useState } from "react";
import type { Domain, OrgType } from "@/lib/types";
import { DOMAIN_META, ORG_TYPE_META } from "@/lib/domains";
import { ambitionColor } from "./AmbitionMeter";

export interface Filters {
  query: string;
  showOrgs: boolean;
  showInvestors: boolean;
  startupsOnly: boolean;
  domains: Domain[];
  orgTypes: OrgType[];
  minAmbition: number;
  sort: "ambition" | "name";
}

export interface ListItem {
  id: string;
  kind: "org" | "investor";
  name: string;
  meta: string;
  domains: Domain[];
  ambition?: number;
}

interface Props {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
  items: ListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function Sidebar({
  filters,
  onChange,
  items,
  selectedId,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);

  function toggle<T>(arr: T[], v: T): T[] {
    return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
  }

  const activeCount =
    (filters.showOrgs ? 0 : 1) +
    (filters.showInvestors ? 0 : 1) +
    filters.orgTypes.length +
    filters.domains.length +
    (filters.minAmbition > 0 ? 1 : 0);

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Search + startup quick-filter — always visible */}
      <div className="space-y-2.5 border-b border-border p-3">
        <input
          value={filters.query}
          onChange={(e) => onChange({ query: e.target.value })}
          placeholder="Search organizations, investors, cities…"
          className="focus-ring w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-ink-muted"
        />
        <button
          onClick={() => onChange({ startupsOnly: !filters.startupsOnly })}
          aria-pressed={filters.startupsOnly}
          className={`focus-ring flex w-full items-center justify-between rounded-sm border px-3 py-2 text-[13px] font-medium transition-colors duration-[120ms] ${
            filters.startupsOnly
              ? "border-accent bg-accent-wash text-accent"
              : "border-border bg-surface text-ink-secondary hover:bg-surface-sunken"
          }`}
        >
          <span>Startups only</span>
          <span
            className={`relative h-[18px] w-[30px] rounded-full transition-colors duration-[120ms] ${
              filters.startupsOnly ? "bg-accent" : "bg-border-strong"
            }`}
          >
            <span
              className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all duration-[120ms] ${
                filters.startupsOnly ? "left-[14px]" : "left-[2px]"
              }`}
            />
          </span>
        </button>
      </div>

      {/* Collapsible filters */}
      <div className="border-b border-border">
        <button
          onClick={() => setOpen((v) => !v)}
          className="focus-ring flex w-full items-center justify-between px-4 py-2.5 text-left"
        >
          <span className="flex items-center gap-2">
            <span className="section-label">Filters</span>
            {activeCount > 0 && (
              <span className="mono rounded-full bg-accent-wash px-1.5 text-[10px] text-accent">
                {activeCount}
              </span>
            )}
          </span>
          <span
            className={`text-ink-muted transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          >
            ▾
          </span>
        </button>

        {open && (
          <div className="space-y-5 px-4 pb-4">
            {/* Layer toggles */}
            <div className="flex gap-1.5">
              <LayerTag
                on={filters.showOrgs}
                onClick={() => onChange({ showOrgs: !filters.showOrgs })}
                label="Organizations"
              />
              <LayerTag
                on={filters.showInvestors}
                onClick={() => onChange({ showInvestors: !filters.showInvestors })}
                label="Investors"
              />
            </div>

            {/* Org type */}
            <div>
              <div className="mb-2 section-label">Type</div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(ORG_TYPE_META) as OrgType[]).map((t) => {
                  const on = filters.orgTypes.includes(t);
                  return (
                    <button
                      key={t}
                      onClick={() => onChange({ orgTypes: toggle(filters.orgTypes, t) })}
                      className={`focus-ring h-[26px] rounded-sm border px-2.5 text-[11px] font-medium transition-colors duration-[120ms] ${
                        on
                          ? "border-accent bg-accent-wash text-accent"
                          : "border-border bg-surface text-ink-secondary hover:bg-surface-sunken"
                      }`}
                    >
                      {ORG_TYPE_META[t].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Min ambition */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="section-label">Min ambition</span>
                <span className="mono text-[12px] text-ink-secondary">
                  {filters.minAmbition}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={filters.minAmbition}
                onChange={(e) => onChange({ minAmbition: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            {filters.domains.length > 0 && (
              <button
                onClick={() => onChange({ domains: [] })}
                className="text-[11px] text-accent hover:underline"
              >
                Clear domain filter ({filters.domains.length})
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results header */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <span className="mono text-[12px] text-ink-muted">
          {items.length} results
        </span>
        <div className="flex gap-3 text-[12px]">
          {(["ambition", "name"] as const).map((s) => (
            <button
              key={s}
              onClick={() => onChange({ sort: s })}
              className={`transition-colors duration-[120ms] ${
                filters.sort === s
                  ? "text-ink"
                  : "text-ink-muted hover:text-ink-secondary"
              }`}
            >
              {s === "ambition" ? "Ambition" : "A–Z"}
            </button>
          ))}
        </div>
      </div>

      {/* Results — takes all remaining height */}
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto border-t border-border">
        {items.map((it) => {
          const sel = selectedId === it.id;
          return (
            <button
              key={it.id}
              onClick={() => onSelect(it.id)}
              className={`focus-ring block w-full border-b border-border px-4 py-3 text-left transition-colors duration-[120ms] ${
                sel
                  ? "border-l-2 border-l-accent bg-accent-wash pl-[14px]"
                  : "hover:bg-surface-sunken"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  {it.kind === "investor" ? (
                    <span
                      className="inline-block h-[8px] w-[8px] shrink-0 border"
                      style={{ borderColor: "#56524B", transform: "rotate(45deg)" }}
                    />
                  ) : (
                    <span
                      className="inline-block h-[8px] w-[8px] shrink-0 rounded-full"
                      style={{ background: DOMAIN_META[it.domains[0]]?.color ?? "#8A857B" }}
                    />
                  )}
                  <span className="truncate text-[14px] font-medium text-ink">
                    {it.name}
                  </span>
                </span>
                {it.ambition != null && (
                  <span
                    className="mono shrink-0 text-[12px]"
                    style={{ color: ambitionColor(it.ambition) }}
                  >
                    {it.ambition}
                  </span>
                )}
              </div>
              <div className="mt-1 truncate pl-4 text-[12px] text-ink-muted">
                {it.meta}
              </div>
            </button>
          );
        })}
        {items.length === 0 && (
          <div className="p-8 text-center text-[13px] text-ink-muted">
            No matches. Try clearing filters.
          </div>
        )}
      </div>
    </div>
  );
}

function LayerTag({
  on,
  onClick,
  label,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`focus-ring flex h-7 flex-1 items-center justify-center gap-1.5 rounded-sm border text-[12px] font-medium transition-colors duration-[120ms] ${
        on
          ? "border-border-strong bg-surface-sunken text-ink"
          : "border-border bg-surface text-ink-muted"
      }`}
    >
      {label}
    </button>
  );
}
