# CarStat

Compare two to four cars side by side. Pick a priority (Balanced, Performance, Economy or Practicality) to get a weighted 0–100 score for each car, a radar profile and a full spec table. Every comparison has a shareable URL.

Data: 124 brands, 7,207 models, 30,066 engine variants (`public/data`).

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # logic tests (parsers, scoring, URL encoding)
npm run typecheck
```

## How it is organised

```
src/
  lib/                 pure, framework-free TypeScript (no classes)
    types.ts           data + domain types
    parse.ts           raw spec text → typed numbers in one unit, with sanity ranges
    names.ts           model name / year cleaning
    units.ts           metric ↔ imperial conversion and formatting
    metrics.ts         declarative list of scored metrics and spec-table rows
    presets.ts         priority presets (metric weights)
    scoring.ts         compareCars(cars, preset) → scores, ranks, leaders
    share.ts           URL ⇄ comparison state
    data.ts            cached fetches of /public/data
  hooks/
    useAsync.ts        race-safe async loading
    useCarPicker.ts    brand → model → engine cascade
    useCompare.ts      comparison state, synced to the URL
  components/
    providers/         theme + unit preferences (persisted)
    ui/                Combobox, Segmented, icons
    compare/           CompareView, CarSlot, CarPicker, Verdict, RadarChart, SpecTable
    layout/, home/
  app/                 Next.js routes: / and /compare
```

## Scoring

For each metric, the best car gets 100. The others score by how far they fall behind, measured as a ratio, so 300 vs 600 hp costs the same as 100 vs 200 hp. Each metric has a point where the score hits 0. The overall score is the weighted average under the selected preset. A metric counts only when at least two cars have a value for it. A car without data in a counted metric gets a neutral 50, and its card shows a "Limited data" badge.

To add a metric, add an entry to `METRICS` in `src/lib/metrics.ts` and give it a weight in `presets.ts`.

## URLs

`/compare?cars=12.709.2974,114.6432.26079&p=performance`
Each car is `brandId.automobileId.engineId`. The old `/single-comparison` and `/bulk-comparison` routes redirect to `/compare`.

## Contact

Nihad Ibrahimli · [hello@nihad.az](mailto:hello@nihad.az) · [GitHub](https://github.com/nihad-az) · [nihad.az](https://nihad.az)
