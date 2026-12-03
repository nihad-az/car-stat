"use client";

import { formatValue } from "@/lib/units";
import type { Car } from "@/lib/types";
import { useUnits } from "../providers/Preferences";

/** The three numbers people look at first. */
export function QuickStats({ car }: { car: Car }) {
  const units = useUnits();
  const stats = [
    { label: "Power", value: formatValue("power", car.specs.powerHp, units) },
    { label: "0–100", value: formatValue("time", car.specs.zeroTo100S, units) },
    {
      label: car.specs.powertrain === "electric" ? "Range" : "Economy",
      value:
        car.specs.powertrain === "electric"
          ? formatValue("distance", car.specs.rangeKm, units)
          : formatValue("consumption", car.specs.consumptionL100km, units),
    },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-surface-2/60">
      {stats.map((s) => (
        <div key={s.label} className="px-2 py-2.5 text-center">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">{s.label}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
