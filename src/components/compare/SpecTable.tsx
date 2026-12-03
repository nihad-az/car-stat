"use client";

import { cx } from "@/lib/cx";
import { SPEC_SECTIONS, type SpecRow } from "@/lib/metrics";
import { prettyBrand } from "@/lib/names";
import type { Comparison } from "@/lib/scoring";
import type { Car } from "@/lib/types";
import { formatValue, type UnitSystem } from "@/lib/units";
import { useUnits } from "../providers/Preferences";
import { carColor } from "./colors";

type Props = {
  comparison: Comparison;
  ready: { slot: number; car: Car }[];
};

/** Indices of the best values in a numeric row (empty if there's no contest). */
const leadersOf = (row: SpecRow, values: (number | null)[]): number[] => {
  if (row.kind !== "number" || !row.better) return [];
  const present = values.filter((v): v is number => v !== null);
  if (present.length < 2) return [];
  const best = row.better === "higher" ? Math.max(...present) : Math.min(...present);
  if (present.every((v) => v === best)) return [];
  return values.flatMap((v, i) => (v === best ? [i] : []));
};

const cellText = (row: SpecRow, car: Car, units: UnitSystem): string => {
  if (row.kind === "text") return row.value(car) ?? "—";
  return formatValue(row.quantity, row.value(car), units);
};

export function SpecTable({ comparison, ready }: Props) {
  const units = useUnits();
  const cars = ready.map((r) => r.car);
  const metricResults = new Map(comparison.metrics.map((m) => [m.key, m]));

  return (
    <section aria-labelledby="specs-title" className="card overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <p className="eyebrow">Side by side</p>
          <h2 id="specs-title" className="mt-1 text-xl font-bold tracking-tight">
            Full specifications
          </h2>
        </div>
        <p className="text-xs text-muted">
          <span className="best-chip">Best</span> marks the leading value. Bars show each car&apos;s
          category score.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 z-10 w-44 bg-surface px-5 py-3 text-left font-medium text-muted sm:px-6">
                <span className="sr-only">Specification</span>
              </th>
              {ready.map(({ slot, car }) => (
                <th key={slot} scope="col" className="px-4 py-3 text-left align-bottom font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: carColor(slot) }} />
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-muted">{prettyBrand(car.brand.name)}</span>
                      <span className="line-clamp-2">{car.info.model}</span>
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          {SPEC_SECTIONS.map((section) => {
            const rows = section.rows.filter((row) =>
              cars.some((car) => (row.kind === "text" ? row.value(car) : row.value(car)) !== null)
            );
            if (rows.length === 0) return null;
            return (
              <tbody key={section.title}>
                <tr>
                  <th
                    colSpan={ready.length + 1}
                    scope="colgroup"
                    className="bg-surface-2/70 px-5 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted sm:px-6"
                  >
                    {section.title}
                  </th>
                </tr>
                {rows.map((row) => {
                  const values = row.kind === "number" ? cars.map(row.value) : [];
                  const leaders = leadersOf(row, values);
                  const metric = row.kind === "number" && row.metric ? metricResults.get(row.metric) : undefined;
                  return (
                    <tr key={row.label} className="border-b border-line/70 last:border-0 hover:bg-surface-2/40">
                      <th scope="row" className="sticky left-0 z-10 bg-surface px-5 py-2.5 text-left font-medium sm:px-6">
                        {row.label}
                        {metric && metric.weight > 0 && (
                          <span className="ml-1.5 text-[11px] font-normal text-muted" title="Weight in the current priority">
                            ×{metric.weight}
                          </span>
                        )}
                      </th>
                      {cars.map((car, i) => {
                        const lead = leaders.includes(i);
                        const score = metric?.scores[i];
                        return (
                          <td key={ready[i].slot} className="px-4 py-2.5 align-top">
                            <span className={cx("tabular-nums", lead && "font-semibold")}>
                              {cellText(row, car, units)}
                            </span>
                            {lead && <span className="best-chip ml-1.5">Best</span>}
                            {metric && metric.weight > 0 && score != null && (
                              <span className="mt-1.5 block h-1 w-full max-w-28 overflow-hidden rounded-full bg-surface-2">
                                <span
                                  className="block h-full rounded-full"
                                  style={{ width: `${score}%`, background: carColor(ready[i].slot) }}
                                />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}
