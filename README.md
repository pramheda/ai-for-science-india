# AI for Science · India

A living map of the organizations and investors building **AI for science** across India — using machine learning as a central method to accelerate a scientific field (drug discovery, genomics, materials, climate, astronomy, and more).

It is **self-maintaining**: the data periodically re-researches itself, and a public "report / add" button feeds submissions that are **fact-checked by an LLM against live web sources** before anything goes live.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

The site reads `data/orgs.json` and `data/investors.json` on every request — no build step to see data changes.

## What's on the map

An organization only appears if **AI/ML is central to its science** (not analytics, dashboards, simulation, or merely *using* third-party AI). Each one is scored on two independent axes:

- **Ambition** — how big is the vision? Judged from the goal, independent of progress.
- **Evidence** — how much have they actually demonstrated (papers, models, benchmarks, products)?

So a bold, early-stage team reads as *high ambition / low evidence* rather than just "small". See `lib/types.ts` for the full data model.

## The autonomous engines

The same strict rubric (`scripts/lib/rubric.mjs`) powers all updates:

```bash
npm run update-data -- --discover 6 --reeval 8   # find new orgs/investors, re-vet existing ones
npm run validate-submissions                     # fact-check public "report / add" submissions
```

`scripts/weekly-refresh.sh` runs both on a weekly cron (`scripts/install-cron.sh` installs it).

### Inference backend

The engines need an LLM with web search. By default the maintainer runs them through a **personal ChatGPT subscription** via a small local proxy — that proxy is **not part of this repo**, and you don't need it: the site itself runs entirely on the committed data.

To run the engines yourself, copy `.env.example` to `.env` and either:
- point `CHATGPT_PROXY_URL` at your own proxy, **or**
- set `AI4SCI_PROVIDER=anthropic` and an `ANTHROPIC_API_KEY`.

## Contributing

- **Spot something wrong or missing?** Use the **Report / add** button on the site — submissions are fact-checked before they're applied.
- **PRs welcome** for the UI and engines. To suggest data changes directly, edit `data/*.json` (one record per `lib/types.ts`) and open a PR; keep claims backed by `sources`.

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind CSS · react-simple-maps (self-contained India TopoJSON, no map tiles or API keys).

## License

MIT — see [LICENSE](LICENSE).
