# AI for Science · India Landscape — Design System

A concrete, implementable brand and UI specification. Light mode is the
primary, considered direction. All values are exact and ready to translate
into Tailwind tokens + CSS.

---

## 1. Brand Direction

**Point of view.** This is a *quiet cartographic atlas*, not a dashboard. The
map of India is a printed reference plate; the organisations and investors are
the data drawn on top of it. The interface should feel like a well-set
explanatory graphic from *The Pudding*, *Observable*, or an *FT* / *Reuters*
graphics desk — paper-calm, generously spaced, with a single confident voice
and no decorative noise. Authority comes from typographic restraint and
accurate colour, never from glow.

**Three adjectives:** Editorial · Cartographic · Composed.

**Explicitly avoid:**
- Dark navy default backgrounds (`#0b1020` and relatives). Light is primary.
- Neon / saturated accents — teal `#5eead4`, amber `#f59e0b`, electric purples.
- Glows, `box-shadow` halos, `drop-shadow` on markers, pulsing animation.
- Translucent "glassmorphism" panels, frosted blur, gradient borders.
- Pill chips everywhere; fully-rounded (`rounded-full`) UI furniture.
- Generic system-UI font as the brand voice.
- Heavy 1px+ colored borders that box every element ("the everything-bordered" look).
- Emoji icons, gradient text, hero gradients, "AI sparkle" motifs.

---

## 2. Color Tokens

### 2.1 Core surfaces & text (light — primary)

| Token | Hex | Use |
|---|---|---|
| `bg` | `#FBFAF7` | App background — warm paper white, not pure `#fff` |
| `surface` | `#FFFFFF` | Panels, list, detail card |
| `surface-sunken` | `#F4F2ED` | Inset wells, map frame mat, hover track |
| `border` | `#E7E3DA` | Hairline dividers / panel edges |
| `border-strong` | `#D6D1C4` | Active edges, table rules |
| `text-primary` | `#1A1A18` | Headlines, body, near-black warm ink |
| `text-secondary` | `#56524B` | Supporting copy, labels |
| `text-muted` | `#8A857B` | Metadata, counts, captions |

### 2.2 Accent set (deliberately tiny)

One primary accent plus two functional signals. The accent is an **ink indigo**,
not a tech-blue — it reads as editorial annotation, not SaaS.

| Token | Hex | Use |
|---|---|---|
| `accent` | `#2E4374` | Primary action, selected state, focus ring, links |
| `accent-hover` | `#243358` | Hover/pressed of accent |
| `accent-wash` | `#EAECF4` | Tint behind selected rows / active chip |
| `positive` | `#3F6B52` | Rare success / "live" status (muted forest) |
| `warning` | `#9A6B3F` | Rare caution (muted clay — NOT amber) |

### 2.3 Map-specific colors (light)

| Token | Hex | Use |
|---|---|---|
| `map-water` | `#FBFAF7` | Sea / empty = same as page bg (map dissolves into page) |
| `map-land` | `#F0EDE5` | India landmass fill — a hair darker than page, low contrast |
| `map-land-stroke` | `#DAD5C9` | State / national outline, 0.75px |
| `map-land-hover` | `#E8E4D9` | State fill on hover (barely perceptible) |
| `map-graticule` | `#EFEBE2` | Optional faint lat/long lines, hidden by default |

The basemap is intentionally *near-monochrome and recessive*. All saturation
lives in the markers.

**Markers — shape encodes type, color encodes domain.**

- **Organisation marker:** filled circle, radius 5px. Fill = its domain color
  (§2.4). Stroke = `#FFFFFF` 1.5px (separates from land, no glow). Selected:
  radius 7px + 1.5px `accent` ring drawn *outside* the white stroke.
- **Investor marker:** hollow diamond (rotated square), 11px bbox. Stroke =
  `text-secondary` `#56524B` 1.25px, fill = `surface` `#FFFFFF`. Investors are
  capital, not science — so they are deliberately neutral/uncolored. Selected:
  fill `accent-wash`, stroke `accent`.

This gives an instant read: *colored dots = orgs by field; outlined diamonds =
money.* No legend lookup needed for the type distinction.

### 2.4 Domain categorical scale (12, muted & harmonious)

A hand-tuned, **desaturated** categorical palette (think a risograph / atlas
ink set). Mid-lightness, similar chroma, spaced around the hue wheel so
adjacent categories never clash. None are neon; all sit comfortably on warm
paper. Ordered to keep neighbours distinguishable in a legend.

| Domain | Hex | Swatch note |
|---|---|---|
| drug-discovery | `#6E5A9E` | muted violet |
| genomics | `#9A5A8E` | dusty magenta |
| materials | `#A8654A` | terracotta |
| chemistry | `#B98A3E` | ochre |
| climate | `#5C8A5A` | sage green |
| agriculture | `#7A9A4E` | olive |
| physics | `#3F7E86` | slate teal (muted, not neon) |
| astronomy | `#46618F` | indigo blue |
| neuroscience | `#8A5566` | mauve rose |
| robotics | `#5E6B73` | gunmetal grey |
| math | `#7E7250` | drab gold / khaki |
| earth-science | `#4E7C6B` | pine |

Rules:
- Use these for marker fills, the domain legend, and small category dots in the
  detail panel. Never as large background fills.
- Greyscale fallback for color-blind safety: shape (org vs investor) already
  carries type; for domain, pair the dot with a 2-letter mono tag in the legend
  (`DD`, `GN`, `MT`, …) so color is never the sole channel.

### 2.5 Ambition score sequential ramp (0–100)

A single-hue, light→deep ramp built from the `accent` indigo family. Sequential,
perceptually increasing, used for the ambition meter fill and any choropleth-style
treatment. Stops:

| Level | Range | Hex |
|---|---|---|
| 1 | 0–20 | `#DDE2EC` |
| 2 | 21–40 | `#B8C1D8` |
| 3 | 41–60 | `#8B99C0` |
| 4 | 61–80 | `#5A6D9E` |
| 5 | 81–100 | `#2E4374` |

Track (unfilled) = `surface-sunken` `#F4F2ED`.

---

## 3. Typography

Two families, both fast Google-fonts (or system equivalents). A **serif for
display/headlines** signals editorial intent and is the single strongest break
from the current generic-sans slop; a clean grotesque for UI; a mono for
data/coordinates.

- **Display / headings:** **Source Serif 4** (Google). Fallback:
  `"Source Serif 4", Georgia, "Times New Roman", serif`.
- **UI / body:** **Inter** (Google), but used with intent (tighter tracking on
  labels, generous line-height on body). Fallback:
  `Inter, system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Mono / data:** **IBM Plex Mono** (Google). Fallback:
  `"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace`.

> If a single-family constraint is needed, drop the serif and use Inter Display
> at weight 600 for H1/H2 — but the serif is the recommended, opinionated choice.

### Type scale

| Token | Font | Size | Weight | Line-height | Letter-spacing | Notes |
|---|---|---|---|---|---|---|
| `h1` | Source Serif 4 | 32px / 2rem | 600 | 1.15 | -0.01em | Page title only |
| `h2` | Source Serif 4 | 22px / 1.375rem | 600 | 1.2 | -0.005em | Detail panel org name |
| `h3` | Inter | 16px / 1rem | 600 | 1.3 | 0 | Sub-section heads |
| `section-label` | Inter | 11px / 0.6875rem | 600 | 1.1 | 0.08em (UPPERCASE) | Rail group titles, legend title |
| `body` | Inter | 15px / 0.9375rem | 400 | 1.55 | 0 | Descriptions |
| `body-strong` | Inter | 15px / 0.9375rem | 500 | 1.55 | 0 | Emphasis in body |
| `small` | Inter | 13px / 0.8125rem | 400 | 1.45 | 0 | List meta, captions |
| `micro` | Inter | 11px / 0.6875rem | 500 | 1.3 | 0.01em | Counts, chip labels |
| `mono` | IBM Plex Mono | 12px / 0.75rem | 400 | 1.4 | 0 | Scores, coords, ambition number, tags |

Numerals: enable `font-variant-numeric: tabular-nums` on all data (counts,
scores, list metrics) so columns align.

---

## 4. Spacing & Layout

### Spacing scale (4px base)

`2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64` px. Use Tailwind's matching
`0.5 1 2 3 4 5 6 8 10 12 16`. Default rhythm inside panels is **16px**; between
groups, **24–32px**. Be generous: whitespace is the brand.

### Layout grid (desktop)

```
┌─────────────┬───────────────────────────┬──────────────────┐
│ Filter rail │            Map            │  Detail panel    │
│   280px     │           fluid           │     360px        │
└─────────────┴───────────────────────────┴──────────────────┘
```
- Outer page padding: 24px; header sits above all three columns.
- Column gutters: 1px `border` hairlines (not gaps + shadows). The three
  regions read as one sheet divided by rules, like a newspaper.
- Rail and detail panel scroll independently; map is sticky/centered.
- Max content width unbounded (it's a tool), but cap the header text block at
  720px for readability.

### Border radius (small / sharp)

| Token | Value | Use |
|---|---|---|
| `radius-sm` | 3px | chips, inputs, list rows, buttons |
| `radius-md` | 6px | cards, detail panel, modal |
| `radius-lg` | 8px | map frame only |
| (full) | — | **banned** except the investor diamond/org dot which are geometric, not UI |

### Border weights & colors
- Default rule: **1px `border` `#E7E3DA`**. Dividers are hairlines, full-bleed
  where possible.
- Inputs/active: 1px `border-strong` `#D6D1C4`; focus adds the ring (§7).
- No double-bordering: a row inside a bordered panel uses only a bottom hairline.

### Shadow philosophy — near-none
- Panels: **no shadow**, separated by hairline borders only.
- The single permitted shadow is for genuinely floating layers (modal, map
  tooltip): `0 1px 2px rgba(26,26,24,0.06), 0 4px 12px rgba(26,26,24,0.08)`,
  soft and low-contrast. No colored shadows, ever.

---

## 5. Component Specs

### 5.1 Filter "chips" (reframed as toggle tags)
Kill the rounded neon pill. A filter is a compact rectangular toggle.
- Shape: `radius-sm` (3px), height 26px, padding 0 10px.
- Default (off): bg `surface`, 1px `border`, text `text-secondary` `micro`.
  Domain filters show a 7px domain-color dot on the left.
- On/selected: bg `accent-wash` `#EAECF4`, 1px `accent` `#2E4374`, text
  `accent`. The domain dot stays its true color.
- Hover: bg `surface-sunken`. No scale transform, no glow.
- Layout: wrap in the rail with 6px gaps; group under a `section-label`.

### 5.2 Result list rows
A quiet table, not cards.
- Each row: full-width, vertical padding 12px, horizontal 16px, separated by a
  single bottom 1px `border` hairline (no per-row box).
- Left: 8px domain dot (org) or small outlined diamond (investor), vertically
  centered.
- Title: `body-strong` `text-primary`. Subtitle line: `small` `text-muted` —
  city · domain · type, separated by middots `·`.
- Right edge: ambition number in `mono`, `text-secondary`, tabular.
- Hover: bg `surface-sunken`; cursor pointer. Selected: bg `accent-wash` + a
  2px `accent` left border (inset, replaces the normal left padding-edge).
- No avatars, no logos-in-circles, no shadows.

### 5.3 Detail panel
- Header block: org name `h2` (serif), then a `small` `text-muted` line:
  `City · Domain · Org type`. 24px bottom margin.
- Metadata rendered as a **definition list**, not chips: label in
  `section-label` `text-muted` on the left (or stacked above on narrow), value
  in `body`. Rows separated by 16px space, optionally hairline-divided.
- Domain shown as a labeled dot (color + name), single instance — not a chip
  cloud.
- Links: `accent`, underline on hover only (`text-decoration` thin), no button
  styling unless it's the primary CTA.
- The ambition meter (§5.4) sits in its own labeled block near the top.
- Panel padding 24px; background `surface`; left edge 1px `border`.

### 5.4 Ambition meter
A precise horizontal bar — calm, labeled, no glow or gradient sparkle.
- Label row: `section-label` "AMBITION" left; the score `mono` 12px right,
  e.g. `78 / 100`, tabular.
- Track: full width, height **6px**, `radius-sm`, bg `surface-sunken` `#F4F2ED`.
- Fill: width = score%, color = the ramp stop (§2.5) for that score band (so an
  81+ org reads deep indigo, a 15 org reads pale). `radius-sm`.
- Optional: 4 faint 1px tick marks at 25/50/75 in `border` for reference.
- No number-count animation on load beyond a 200ms width ease (§7).

### 5.5 Buttons
- **Primary:** bg `accent` `#2E4374`, text `#FFFFFF`, `radius-sm`, height 34px,
  padding 0 14px, `micro`/`body-strong` weight 500. Hover: `accent-hover`. No
  shadow. Focus ring per §7.
- **Secondary:** bg `surface`, 1px `border-strong`, text `text-primary`. Hover:
  bg `surface-sunken`.
- **Ghost / tertiary:** text-only `accent`, underline on hover. Used for "clear
  filters", "reset map".
- Icon buttons: 28px square, `radius-sm`, ghost by default.

### 5.6 Legend
- Lives bottom-left over the map, on a `surface` card, 1px `border`, `radius-md`,
  padding 12px, the one permitted soft shadow (§4) since it floats.
- Title `section-label` "DOMAINS".
- Two columns of entries: `[7px color dot] [name in micro] [2-letter mono tag]`.
- A divider, then a "TYPE" key: a filled dot = Organisation, an outlined diamond
  = Investor.
- Collapsible to a single "Legend" affordance on small screens.

---

## 6. Map Aesthetic

Goal: India reads as a clean, quiet basemap; markers are the unmistakable focal
layer.

- **Frame:** map sits in a `surface` area with `radius-lg` (8px) and a 1px
  `border`; a ~12px `surface-sunken` mat between the frame and the geography
  gives it a "plate" feeling. No gridlines visible by default.
- **Projection:** geo-appropriate (Mercator/India-centered or a conic); fit
  India to the frame with comfortable padding so the country isn't crammed.
- **Land:** fill `map-land` `#F0EDE5`, stroke `map-land-stroke` `#DAD5C9` at
  0.75px. State boundaries (if shown) at 0.5px `map-land-stroke` to keep them
  subordinate. Sea = page bg, so the country floats on paper.
- **Hover on a state:** fill shifts to `map-land-hover` `#E8E4D9` only — no
  outline thickening, no glow. 120ms ease.
- **Markers** are the only saturated thing on screen (§2.3). They sit above land
  with the white 1.5px separator stroke so they never muddy against the fill.

### Co-located city clusters (elegant)
Cities like Bengaluru/Delhi/Mumbai will stack many orgs. Handle it as a
*cluster bubble*, not a messy pile:
- Render a single neutral cluster node at the city centroid: a circle filled
  `surface`, 1px `border-strong`, with the **count** centered in `mono` 11px
  `text-primary`. Size scales gently with count (16→28px), not dramatically.
- Around the ring, place up to ~6 thin domain-colored arc segments (a tiny
  donut) showing the domain mix — quiet, not a pie-chart explosion. If >6
  domains present, show top 5 + a grey "other" arc.
- Hover: cluster lifts to the soft tooltip listing `City — N organisations`.
- Click / zoom-in: the cluster "blooms" — members fan out to their true
  positions (or a small spiral if truly coincident) over 240ms; the cluster
  node fades to a faint city label in `mono` `text-muted`.
- Selected member always renders above the cluster with the `accent` ring.

### Map tooltip
- `surface` card, 1px `border`, `radius-sm`, padding 8px 10px, the soft shadow,
  max-width 220px. Title `body-strong`, then `small` `text-muted` meta. No arrow
  tail, or a tiny 6px one matching the border.

---

## 7. Motion

Minimal, functional, fast. Easing default: `cubic-bezier(0.2, 0, 0, 1)`
(standard ease-out). Respect `prefers-reduced-motion` (disable all but opacity).

| Interaction | Property | Duration |
|---|---|---|
| Hover (rows, chips, buttons, states) | background / border color | 120ms |
| Focus ring appear | box-shadow | 100ms |
| Detail panel content swap | opacity 0→1 (+4px Y) | 180ms |
| Ambition meter fill | width | 220ms |
| Map state hover | fill | 120ms |
| Cluster bloom / collapse | transform + opacity | 240ms |
| Tooltip in/out | opacity + 2px Y | 120ms |

**Focus ring (keyboard):** `0 0 0 2px #FBFAF7, 0 0 0 4px #2E4374` (a 2px page-bg
gap then a 2px `accent` ring). Same ring on inputs, buttons, chips, list rows,
markers. **Banned motion:** marker pulse/glow, infinite animations, parallax,
scale-bounce, gradient shimmer, skeleton shimmer (use a static `surface-sunken`
block instead).

---

## 8. Dark variant (optional, tasteful)

A muted "reading lamp" dark, NOT the neon-navy slop. Warm-neutral, low contrast,
same accent family shifted lighter.

| Token | Hex |
|---|---|
| `bg` | `#1B1A17` (warm near-black, not blue) |
| `surface` | `#232220` |
| `surface-sunken` | `#1F1E1B` |
| `border` | `#34322E` |
| `border-strong` | `#45433D` |
| `text-primary` | `#ECE9E2` |
| `text-secondary` | `#B3AFA5` |
| `text-muted` | `#827E74` |
| `accent` | `#9AAAD6` (lightened indigo) |
| `accent-wash` | `#2A2E3C` |
| `map-land` | `#26251F` |
| `map-land-stroke` | `#3A382F` |
| `map-water` | `#1B1A17` |

Domain palette: lift each domain color ~12% in lightness for legibility on the
dark land; keep the same hues. Markers keep the white→`surface` separator stroke
(use `surface` not white in dark). No glow added in dark — restraint holds.

---

## 9. Implementation quick-reference (Tailwind tokens)

```ts
// tailwind.config.ts — theme.extend
colors: {
  bg: "#FBFAF7",
  surface: { DEFAULT: "#FFFFFF", sunken: "#F4F2ED" },
  border: { DEFAULT: "#E7E3DA", strong: "#D6D1C4" },
  ink: { DEFAULT: "#1A1A18", secondary: "#56524B", muted: "#8A857B" },
  accent: { DEFAULT: "#2E4374", hover: "#243358", wash: "#EAECF4" },
  positive: "#3F6B52",
  warning: "#9A6B3F",
  map: { water: "#FBFAF7", land: "#F0EDE5", stroke: "#DAD5C9", hover: "#E8E4D9" },
  domain: {
    "drug-discovery": "#6E5A9E", genomics: "#9A5A8E", materials: "#A8654A",
    chemistry: "#B98A3E", climate: "#5C8A5A", agriculture: "#7A9A4E",
    physics: "#3F7E86", astronomy: "#46618F", neuroscience: "#8A5566",
    robotics: "#5E6B73", math: "#7E7250", "earth-science": "#4E7C6B",
  },
  ambition: ["#DDE2EC","#B8C1D8","#8B99C0","#5A6D9E","#2E4374"],
},
fontFamily: {
  serif: ['"Source Serif 4"', "Georgia", "serif"],
  sans: ["Inter", "system-ui", "sans-serif"],
  mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
},
borderRadius: { sm: "3px", md: "6px", lg: "8px" },
```

Set `body { background:#FBFAF7; color:#1A1A18; }` and load the three fonts via
`next/font/google` (subset latin, `display: swap`). Enable
`font-variant-numeric: tabular-nums` globally on `.mono` and data cells.
