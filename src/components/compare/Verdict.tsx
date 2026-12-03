"use client";

import { cx } from "@/lib/cx";
import { metricByKey } from "@/lib/metrics";
import { prettyBrand } from "@/lib/names";
import type { Comparison } from "@/lib/scoring";
import type { Car } from "@/lib/types";
import { TrophyIcon } from "../ui/icons";
import { carColor } from "./colors";
import { RadarChart } from "./RadarChart";

type Props = {
  comparison: Comparison;
  ready: { slot: number; car: Car }[];
};

const LOW_COVERAGE = 0.6;

export function Verdict({ comparison, ready }: Props) {
  const { cars, order, winner, metrics } = comparison;

  // Only axes that matter for this preset and that every car has data for.
  const axes = metrics.filter((m) => m.weight > 0 && m.scores.every((s) => s !== null));
  const series = ready.map((r, i) => ({
    slot: r.slot,
    name: `${prettyBrand(r.car.brand.name)} ${r.car.info.model}`,
    values: axes.map((m) => m.scores[i] as number),
  }));

  const headline =
    winner === null
      ? "Too close to call"
      : `${prettyBrand(ready[winner].car.brand.name)} ${ready[winner].car.info.model} wins`;

  return (
    <section aria-labelledby="verdict-title" className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="card p-5 sm:p-6">
        <p className="eyebrow">Verdict</p>
        <h2 id="verdict-title" className="mt-1 text-2xl font-bold tracking-tight">
          {headline}
        </h2>
        <p className="mt-1 text-sm text-muted">
          Scores are 0–100: each car is measured against the best value in every category, then
          weighted by the selected priority.
        </p>

        <ol className="mt-5 space-y-3">
          {order.map((index) => {
            const result = cars[index];
            const { slot, car } = ready[index];
            const score = result.score;
            return (
              <li key={slot} className="rounded-xl border border-line p-3.5">
                <div className="flex items-center gap-3">
                  <span
                    className={cx(
                      "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold",
                      result.rank === 1 && winner !== null ? "bg-amber-400 text-amber-950" : "bg-surface-2"
                    )}
                    aria-label={`Rank ${result.rank}`}
                  >
                    {result.rank === 1 && winner !== null ? <TrophyIcon size={15} /> : result.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      <span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: carColor(slot) }} />
                      {prettyBrand(car.brand.name)} {car.info.model}
                    </p>
                    <p className="truncate text-xs text-muted">{car.engine.name}</p>
                  </div>
                  <span className="text-2xl font-bold tabular-nums">
                    {score === null ? "—" : Math.round(score)}
                  </span>
                </div>

                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{ width: `${score ?? 0}%`, background: carColor(slot) }}
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  {result.strengths.length > 0 ? (
                    <>
                      <span className="text-muted">Best at</span>
                      {result.strengths.slice(0, 4).map((key) => (
                        <span key={key} className="rounded-full bg-surface-2 px-2 py-0.5 font-medium">
                          {metricByKey(key).short}
                        </span>
                      ))}
                    </>
                  ) : (
                    <span className="text-muted">Doesn&apos;t lead any weighted category</span>
                  )}
                  {result.coverage < LOW_COVERAGE && (
                    <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-400">
                      Limited data ({Math.round(result.coverage * 100)}%)
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="card flex flex-col items-center p-5 sm:p-6">
        <p className="eyebrow self-start">Profile</p>
        {axes.length >= 3 ? (
          <>
            <RadarChart axes={axes.map((m) => m.def.short)} series={series} />
            <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
              {series.map((s) => (
                <li key={s.slot} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: carColor(s.slot) }} />
                  {s.name}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="my-auto py-10 text-center text-sm text-muted">
            Not enough shared data to draw a profile for these cars.
          </p>
        )}
      </div>
    </section>
  );
}
