"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { Org, Investor } from "@/lib/types";
import {
  primaryColor,
  DOMAIN_META,
  ORG_TYPE_META,
  INVESTOR_TYPE_META,
  ALL_DOMAINS,
} from "@/lib/domains";
import Sidebar, { type Filters, type ListItem } from "./Sidebar";
import DetailPanel from "./DetailPanel";
import ReportModal from "./ReportModal";
import type { MapPoint } from "./IndiaMap";

const IndiaMap = dynamic(() => import("./IndiaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-[13px] text-ink-muted">
      Loading map…
    </div>
  ),
});

interface Props {
  orgs: Org[];
  investors: Investor[];
  generatedAt: string;
}

const DEFAULT_FILTERS: Filters = {
  query: "",
  showOrgs: true,
  showInvestors: true,
  startupsOnly: false,
  domains: [],
  orgTypes: [],
  minAmbition: 0,
  sort: "ambition",
};

export default function Explorer({ orgs, investors, generatedAt }: Props) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reportFor, setReportFor] = useState<
    { id: string; name: string; kind: "org" | "investor" } | null | "new"
  >(null);
  // Mobile-only: which pane is showing (desktop shows both side-by-side).
  const [mobileView, setMobileView] = useState<"map" | "list">("map");

  const orgsById = useMemo(() => new Map(orgs.map((o) => [o.id, o])), [orgs]);
  const investorsById = useMemo(
    () => new Map(investors.map((i) => [i.id, i])),
    [investors]
  );

  const patch = (p: Partial<Filters>) => setFilters((f) => ({ ...f, ...p }));
  const q = filters.query.trim().toLowerCase();

  const visibleOrgs = useMemo(() => {
    if (!filters.showOrgs) return [];
    return orgs.filter((o) => {
      if (filters.startupsOnly && o.type !== "startup") return false;
      if (o.ambition.score < filters.minAmbition) return false;
      if (filters.orgTypes.length && !filters.orgTypes.includes(o.type)) return false;
      if (filters.domains.length && !o.domains.some((d) => filters.domains.includes(d)))
        return false;
      if (q && !`${o.name} ${o.city} ${o.state} ${o.description}`.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [orgs, filters, q]);

  const visibleInvestors = useMemo(() => {
    if (!filters.showInvestors) return [];
    if (filters.startupsOnly) return []; // investors are not startups
    return investors.filter((i) => {
      if (filters.minAmbition > 0) return false; // ambition gate is org-only
      if (filters.orgTypes.length) return false; // org-type filter is org-only
      if (filters.domains.length && !i.focus.some((d) => filters.domains.includes(d)))
        return false;
      if (q && !`${i.name} ${i.city} ${i.state}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [investors, filters, q]);

  const items: ListItem[] = useMemo(() => {
    const o: ListItem[] = visibleOrgs.map((x) => ({
      id: x.id,
      kind: "org",
      name: x.name,
      meta: `${x.city} · ${DOMAIN_META[x.domains[0]]?.label ?? "—"} · ${ORG_TYPE_META[x.type].label}`,
      domains: x.domains,
      ambition: x.ambition.score,
    }));
    const inv: ListItem[] = visibleInvestors.map((x) => ({
      id: x.id,
      kind: "investor",
      name: x.name,
      meta: `${x.city} · Investor · ${INVESTOR_TYPE_META[x.type].label}`,
      domains: x.focus,
    }));
    return [...o, ...inv].sort((a, b) =>
      filters.sort === "name"
        ? a.name.localeCompare(b.name)
        : (b.ambition ?? -1) - (a.ambition ?? -1)
    );
  }, [visibleOrgs, visibleInvestors, filters.sort]);

  const points: MapPoint[] = useMemo(() => {
    const o: MapPoint[] = visibleOrgs.map((x) => ({
      id: x.id,
      kind: "org",
      name: x.name,
      city: x.city,
      lat: x.lat,
      lng: x.lng,
      color: primaryColor(x.domains),
      domains: x.domains,
      ambition: x.ambition.score,
      website: x.website,
    }));
    const inv: MapPoint[] = visibleInvestors.map((x) => ({
      id: x.id,
      kind: "investor",
      name: x.name,
      city: x.city,
      lat: x.lat,
      lng: x.lng,
      color: "#56524B",
      domains: x.focus,
      website: x.website,
    }));
    return [...o, ...inv];
  }, [visibleOrgs, visibleInvestors]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    const o = orgsById.get(selectedId);
    if (o) return { kind: "org" as const, data: o };
    const i = investorsById.get(selectedId);
    if (i) return { kind: "investor" as const, data: i };
    return null;
  }, [selectedId, orgsById, investorsById]);

  const updated = generatedAt
    ? new Date(generatedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  // On mobile, picking an item from the list should reveal the map context too,
  // but the detail sheet covers the screen anyway, so just select.
  const select = (id: string) => setSelectedId(id);

  return (
    <div className="flex h-[100dvh] flex-col bg-bg">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <h1 className="font-serif text-[19px] font-semibold leading-none text-ink sm:text-[26px]">
            AI for Science <span className="text-ink-muted">·</span> India
          </h1>
          <p className="mt-1.5 text-[12px] text-ink-secondary sm:text-[13px]">
            Living landscape
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span className="mono hidden text-[11px] text-ink-muted sm:block">
            updated {updated}
          </span>
          <button
            onClick={() => setReportFor("new")}
            className="focus-ring h-9 rounded-sm bg-accent px-3 text-[13px] font-medium text-white transition-colors duration-[120ms] hover:bg-accent-hover sm:px-4"
          >
            Add <span className="hidden sm:inline">/ report</span>
          </button>
        </div>
      </header>

      {/* Mobile Map / List switch */}
      <div className="flex shrink-0 gap-1 border-b border-border p-2 md:hidden">
        <Seg label="Map" active={mobileView === "map"} onClick={() => setMobileView("map")} />
        <Seg
          label={`List · ${items.length}`}
          active={mobileView === "list"}
          onClick={() => setMobileView("list")}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <aside
          className={`${
            mobileView === "list" ? "flex" : "hidden"
          } min-h-0 w-full shrink-0 flex-col border-r border-border md:flex md:w-[280px]`}
        >
          <Sidebar
            filters={filters}
            onChange={patch}
            items={items}
            selectedId={selectedId}
            onSelect={select}
          />
        </aside>

        <main
          className={`${
            mobileView === "map" ? "block" : "hidden"
          } relative min-w-0 flex-1 bg-surface-sunken p-2 sm:p-3 md:block`}
        >
          <div className="h-full w-full overflow-hidden rounded-lg border border-border bg-bg">
            <IndiaMap points={points} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <Legend
            active={filters.domains}
            onToggle={(d) =>
              patch({
                domains: filters.domains.includes(d)
                  ? filters.domains.filter((x) => x !== d)
                  : [...filters.domains, d],
              })
            }
          />
        </main>

        {/* Desktop detail panel */}
        {selected && (
          <aside className="hidden w-[360px] shrink-0 border-l border-border lg:block">
            <DetailPanel
              selected={selected}
              orgsById={orgsById}
              investorsById={investorsById}
              onClose={() => setSelectedId(null)}
              onSelect={setSelectedId}
              onReport={() =>
                setReportFor({
                  id: selected.data.id,
                  name: selected.data.name,
                  kind: selected.kind,
                })
              }
            />
          </aside>
        )}
      </div>

      {/* Mobile / tablet full-screen detail sheet */}
      {selected && (
        <div className="fixed inset-0 z-40 bg-surface lg:hidden">
          <DetailPanel
            selected={selected}
            orgsById={orgsById}
            investorsById={investorsById}
            onClose={() => setSelectedId(null)}
            onSelect={setSelectedId}
            onReport={() =>
              setReportFor({
                id: selected.data.id,
                name: selected.data.name,
                kind: selected.kind,
              })
            }
          />
        </div>
      )}

      {reportFor !== null && (
        <ReportModal
          target={reportFor === "new" ? null : reportFor}
          onClose={() => setReportFor(null)}
        />
      )}
    </div>
  );
}

function Seg({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`focus-ring h-9 flex-1 rounded-sm text-[13px] font-medium transition-colors duration-[120ms] ${
        active
          ? "bg-accent-wash text-accent"
          : "text-ink-secondary hover:bg-surface-sunken"
      }`}
    >
      {label}
    </button>
  );
}

function LegendContent({
  active,
  onToggle,
}: {
  active: (typeof ALL_DOMAINS)[number][];
  onToggle: (d: (typeof ALL_DOMAINS)[number]) => void;
}) {
  const any = active.length > 0;
  return (
    <>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        {ALL_DOMAINS.map((d) => {
          const on = active.includes(d);
          const dim = any && !on;
          return (
            <button
              key={d}
              onClick={() => onToggle(d)}
              className={`focus-ring flex items-center gap-1.5 rounded-sm px-1 py-1 text-[11px] transition-opacity duration-[120ms] hover:bg-surface-sunken ${
                dim ? "opacity-40" : ""
              } ${on ? "text-ink" : "text-ink-secondary"}`}
            >
              <span
                className="inline-block h-[7px] w-[7px] shrink-0 rounded-full"
                style={{ background: DOMAIN_META[d].color }}
              />
              <span className="flex-1 text-left">{DOMAIN_META[d].label}</span>
              <span className="mono text-[9px] text-ink-muted">{DOMAIN_META[d].tag}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex items-center gap-4 border-t border-border pt-2.5 text-[11px] text-ink-secondary">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-[8px] w-[8px] rounded-full bg-ink-muted" />
          Organization
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-[8px] w-[8px] border border-ink-secondary"
            style={{ transform: "rotate(45deg)" }}
          />
          Investor
        </span>
      </div>
    </>
  );
}

function Legend({
  active,
  onToggle,
}: {
  active: (typeof ALL_DOMAINS)[number][];
  onToggle: (d: (typeof ALL_DOMAINS)[number]) => void;
}) {
  const [open, setOpen] = useState(false);
  const any = active.length > 0;

  return (
    <>
      {/* Desktop: always-open legend, bottom-left */}
      <div className="absolute bottom-6 left-6 hidden w-[230px] rounded-md border border-border bg-surface p-3 shadow-float md:block">
        <div className="mb-2 flex items-center justify-between gap-4">
          <span className="section-label">Domains</span>
          {any && (
            <button
              onClick={() => active.forEach(onToggle)}
              className="text-[10px] text-accent hover:underline"
            >
              clear
            </button>
          )}
        </div>
        <LegendContent active={active} onToggle={onToggle} />
      </div>

      {/* Mobile: collapsible legend, anchored bottom */}
      <div className="absolute inset-x-2 bottom-2 md:hidden">
        <div className="overflow-hidden rounded-md border border-border bg-surface shadow-float">
          <button
            onClick={() => setOpen((o) => !o)}
            className="focus-ring flex w-full items-center justify-between px-3 py-2"
          >
            <span className="section-label">
              Domains{any ? ` · ${active.length} on` : ""}
            </span>
            <span className="flex items-center gap-2">
              {any && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    active.forEach(onToggle);
                  }}
                  className="text-[10px] text-accent hover:underline"
                >
                  clear
                </span>
              )}
              <span
                className={`text-ink-muted transition-transform duration-150 ${
                  open ? "rotate-180" : ""
                }`}
              >
                ▾
              </span>
            </span>
          </button>
          {open && (
            <div className="border-t border-border px-3 pb-3 pt-2">
              <LegendContent active={active} onToggle={onToggle} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
