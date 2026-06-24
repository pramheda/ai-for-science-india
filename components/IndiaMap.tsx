"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";
import { DOMAIN_META } from "@/lib/domains";
import type { Domain } from "@/lib/types";

export interface MapPoint {
  id: string;
  kind: "org" | "investor";
  name: string;
  city: string;
  lat: number;
  lng: number;
  color: string;
  domains: Domain[];
  ambition?: number;
  website?: string;
}

interface Props {
  points: MapPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const GEO_URL = "/india-states.json";
const HOME = { coordinates: [82.8, 22.4] as [number, number], zoom: 1 };
const MIN_ZOOM = 1;
const MAX_ZOOM = 16;
// Past this zoom, city clusters fan open automatically so each member is
// individually resolvable / clickable.
const AUTO_BLOOM_ZOOM = 2.4;

function clampZoom(z: number) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

function polar(r: number, ang: number) {
  return [r * Math.cos(ang), r * Math.sin(ang)] as const;
}
function arcPath(r: number, a0: number, a1: number) {
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}
function cityKey(p: MapPoint) {
  return `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`;
}
function spiral(i: number, n: number) {
  if (n === 1) return { dx: 0, dy: 0 };
  const r = 14 + Math.sqrt(i) * 13;
  const a = i * 2.399963;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r };
}
function hostOf(url?: string) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export default function IndiaMap({ points, selectedId, onSelect }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [bloomed, setBloomed] = useState<string | null>(null);
  const [pos, setPos] = useState(HOME);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Markers are drawn inside the zoom transform, so counter-scale them by 1/zoom
  // to keep a constant on-screen size while the spiral spread grows with zoom.
  const k = 1 / pos.zoom;
  const autoBloom = pos.zoom >= AUTO_BLOOM_ZOOM;

  // Wheel + trackpad-pinch zoom. Registered as a non-passive native listener so
  // we can preventDefault (React's onWheel is passive and can't stop the page
  // from scrolling). Pinch gestures arrive as ctrl+wheel and are handled the
  // same way. d3's own wheel handling is disabled via filterZoomEvent below so
  // the two never fight.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0016);
      setPos((p) => ({ ...p, zoom: clampZoom(p.zoom * factor) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const groups = useMemo(() => {
    const m = new Map<string, MapPoint[]>();
    for (const p of points) {
      const key = cityKey(p);
      const arr = m.get(key);
      if (arr) arr.push(p);
      else m.set(key, [p]);
    }
    return m;
  }, [points]);

  const selectedCity = useMemo(() => {
    const sel = points.find((p) => p.id === selectedId);
    return sel ? cityKey(sel) : null;
  }, [points, selectedId]);

  function renderOrg(p: MapPoint, dx: number, dy: number) {
    const isSel = p.id === selectedId;
    const r = isSel ? 13 : 11;
    return (
      <g key={p.id} transform={`translate(${dx}, ${dy}) scale(${k})`}>
        <g
          onMouseEnter={() => setHovered(p.id)}
          onMouseLeave={() => setHovered(null)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(p.id);
          }}
          style={{ cursor: "pointer" }}
        >
          {isSel && <circle r={r + 3} fill="none" stroke="#2E4374" strokeWidth={1.5} />}
          <LogoChip point={p} r={r} ring={p.color} />
          <Label name={p.name} y={r + 11} />
        </g>
      </g>
    );
  }

  function renderInvestor(p: MapPoint, dx: number, dy: number) {
    const isSel = p.id === selectedId;
    return (
      <g key={p.id} transform={`translate(${dx}, ${dy}) scale(${k})`}>
        <g
          onMouseEnter={() => setHovered(p.id)}
          onMouseLeave={() => setHovered(null)}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(p.id);
          }}
          style={{ cursor: "pointer" }}
        >
          <rect
            width={11}
            height={11}
            x={-5.5}
            y={-5.5}
            transform="rotate(45)"
            fill={isSel ? "#EAECF4" : "#FFFFFF"}
            stroke={isSel ? "#2E4374" : "#56524B"}
            strokeWidth={isSel ? 1.75 : 1.25}
          />
          <Label name={p.name} y={-11} muted />
        </g>
      </g>
    );
  }

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{ center: [82.8, 22.4], scale: 1170 }}
        width={800}
        height={760}
        style={{ width: "100%", height: "100%" }}
      >
        <ZoomableGroup
          center={pos.coordinates}
          zoom={pos.zoom}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          filterZoomEvent={(evt: any) => evt.type !== "wheel"}
          onMoveEnd={(p) => setPos({ coordinates: p.coordinates, zoom: p.zoom })}
        >
          <Geographies geography={GEO_URL}>
            {({ geographies }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="#F0EDE5"
                  stroke="#DAD5C9"
                  strokeWidth={0.6 * k}
                  onClick={() => setBloomed(null)}
                  style={{
                    default: { outline: "none" },
                    hover: { fill: "#E8E4D9", outline: "none", transition: "fill 120ms" },
                    pressed: { fill: "#E8E4D9", outline: "none" },
                  }}
                />
              ))
            }
          </Geographies>

          {Array.from(groups.entries()).map(([key, members]) => {
            const isBloom =
              autoBloom || bloomed === key || selectedCity === key;
            const [lat, lng] = key.split(",").map(Number);
            const coords: [number, number] = [lng, lat];

            if (members.length === 1) {
              return (
                <Marker key={key} coordinates={coords}>
                  {members[0].kind === "org"
                    ? renderOrg(members[0], 0, 0)
                    : renderInvestor(members[0], 0, 0)}
                </Marker>
              );
            }

            if (isBloom) {
              return (
                <Marker key={key} coordinates={coords}>
                  {!autoBloom && (
                    <g transform={`scale(${k})`}>
                      <CityLabel city={members[0].city} onClick={() => setBloomed(null)} />
                    </g>
                  )}
                  {members.map((p, i) => {
                    const { dx, dy } = spiral(i, members.length);
                    return p.kind === "org"
                      ? renderOrg(p, dx, dy)
                      : renderInvestor(p, dx, dy);
                  })}
                </Marker>
              );
            }

            return (
              <Marker key={key} coordinates={coords}>
                <g transform={`scale(${k})`}>
                  <ClusterNode
                    members={members}
                    hovered={hovered === key}
                    onEnter={() => setHovered(key)}
                    onLeave={() => setHovered(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setBloomed(key);
                    }}
                  />
                </g>
              </Marker>
            );
          })}
        </ZoomableGroup>
      </ComposableMap>

      {/* Zoom controls */}
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-sm border border-border bg-surface shadow-float">
        <ZoomBtn label="+" onClick={() => setPos((p) => ({ ...p, zoom: clampZoom(p.zoom * 1.6) }))} />
        <div className="h-px bg-border" />
        <ZoomBtn label="−" onClick={() => setPos((p) => ({ ...p, zoom: clampZoom(p.zoom / 1.6) }))} />
      </div>
      {pos.zoom > 1.05 && (
        <button
          onClick={() => setPos(HOME)}
          className="focus-ring absolute right-3 top-[88px] rounded-sm border border-border bg-surface px-2 py-1 text-[11px] text-ink-secondary shadow-float hover:bg-surface-sunken"
        >
          Reset
        </button>
      )}
      <div className="mono pointer-events-none absolute bottom-6 right-6 hidden rounded-sm bg-surface/80 px-1.5 py-0.5 text-[10px] text-ink-muted md:block">
        {pos.zoom.toFixed(1)}× · scroll or pinch to zoom
      </div>
    </div>
  );
}

function ZoomBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="focus-ring flex h-8 w-8 items-center justify-center text-[16px] leading-none text-ink-secondary hover:bg-surface-sunken"
      aria-label={label === "+" ? "Zoom in" : "Zoom out"}
    >
      {label}
    </button>
  );
}

// A circular logo chip: the org's favicon clipped to a ring in its domain
// color, with a serif monogram showing through if the favicon fails to load.
function LogoChip({
  point,
  r,
  ring,
}: {
  point: MapPoint;
  r: number;
  ring: string;
}) {
  const host = hostOf(point.website);
  const cid = `logo-${point.id}`;
  const inner = r - 1.5;
  const mono =
    point.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase() || "?";
  return (
    <g>
      <defs>
        <clipPath id={cid}>
          <circle r={inner} />
        </clipPath>
      </defs>
      <circle r={r} fill="#FFFFFF" stroke={ring} strokeWidth={2} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        style={{
          fontSize: r,
          fontFamily: "var(--font-serif)",
          fontWeight: 600,
          fill: ring,
          pointerEvents: "none",
        }}
      >
        {mono}
      </text>
      {host && (
        <image
          href={`https://www.google.com/s2/favicons?domain=${host}&sz=64`}
          x={-inner}
          y={-inner}
          width={inner * 2}
          height={inner * 2}
          clipPath={`url(#${cid})`}
          preserveAspectRatio="xMidYMid slice"
          style={{ pointerEvents: "none" }}
        />
      )}
    </g>
  );
}

function Label({ name, y, muted }: { name: string; y: number; muted?: boolean }) {
  return (
    <text
      textAnchor="middle"
      y={y}
      style={{
        fontSize: 10,
        fontWeight: 500,
        fill: muted ? "#56524B" : "#1A1A18",
        paintOrder: "stroke",
        stroke: "#FBFAF7",
        strokeWidth: 3.5,
        strokeLinejoin: "round",
        pointerEvents: "none",
      }}
    >
      {name}
    </text>
  );
}

function CityLabel({ city, onClick }: { city: string; onClick: () => void }) {
  return (
    <text
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      textAnchor="middle"
      y={-2}
      style={{
        fontSize: 9,
        fontFamily: "var(--font-mono)",
        letterSpacing: "0.04em",
        fill: "#8A857B",
        textTransform: "uppercase",
        cursor: "pointer",
        paintOrder: "stroke",
        stroke: "#FBFAF7",
        strokeWidth: 3,
        strokeLinejoin: "round",
      }}
    >
      {city} ✕
    </text>
  );
}

function ClusterNode({
  members,
  hovered,
  onEnter,
  onLeave,
  onClick,
}: {
  members: MapPoint[];
  hovered: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClick: (e: React.MouseEvent) => void;
}) {
  const count = members.length;
  const r = 8 + Math.min(count, 12) * 0.55;

  const counts = new Map<Domain, number>();
  for (const p of members)
    if (p.kind === "org")
      for (const d of p.domains) counts.set(d, (counts.get(d) ?? 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5);
  const otherTotal = sorted.slice(5).reduce((s, [, n]) => s + n, 0);
  const segs = [
    ...top.map(([d, n]) => ({ color: DOMAIN_META[d].color, n })),
    ...(otherTotal ? [{ color: "#C9C3B6", n: otherTotal }] : []),
  ];
  const total = segs.reduce((s, x) => s + x.n, 0) || 1;
  const donutR = r + 3.5;
  let a = -Math.PI / 2;
  const gap = 0.06;

  return (
    <g onMouseEnter={onEnter} onMouseLeave={onLeave} onClick={onClick} style={{ cursor: "pointer" }}>
      {segs.map((s, i) => {
        const span = (s.n / total) * (Math.PI * 2);
        const a0 = a + gap / 2;
        const a1 = a + span - gap / 2;
        a += span;
        return (
          <path
            key={i}
            d={arcPath(donutR, a0, Math.max(a0 + 0.001, a1))}
            fill="none"
            stroke={s.color}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        );
      })}
      <circle r={r} fill="#FFFFFF" stroke={hovered ? "#2E4374" : "#D6D1C4"} strokeWidth={1} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        style={{
          fontSize: 10,
          fontFamily: "var(--font-mono)",
          fontWeight: 500,
          fill: "#1A1A18",
          pointerEvents: "none",
        }}
      >
        {count}
      </text>
      <text
        textAnchor="middle"
        y={-donutR - 5}
        style={{
          fontSize: 9,
          fontFamily: "var(--font-mono)",
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          fill: "#8A857B",
          paintOrder: "stroke",
          stroke: "#FBFAF7",
          strokeWidth: 3,
          strokeLinejoin: "round",
          pointerEvents: "none",
        }}
      >
        {members[0].city}
      </text>
    </g>
  );
}
