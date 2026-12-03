import type { Car, ParsedSpecs } from "./types";
import type { Quantity } from "./units";

export type MetricKey =
  | "power"
  | "torque"
  | "acceleration"
  | "topSpeed"
  | "powerToWeight"
  | "consumption"
  | "co2"
  | "weight"
  | "cargo"
  | "groundClearance"
  | "modelYear";

export type MetricGroup = "Performance" | "Efficiency" | "Practicality" | "Age";

export type Better = "higher" | "lower";

/**
 * How far a value may fall behind the best one before it scores 0.
 * - ratio: compares |ln(value / best)|, so being half as good costs the same
 *   whether the gap is 100 → 50 hp or 600 → 300 hp.
 * - absolute: plain difference, used for model year.
 */
export type Gap = { kind: "ratio" | "absolute"; zeroAt: number };

export type MetricDef = {
  key: MetricKey;
  label: string;
  short: string;
  group: MetricGroup;
  quantity: Quantity;
  better: Better;
  gap: Gap;
  value: (car: Car) => number | null;
};

const spec =
  (field: keyof ParsedSpecs) =>
  (car: Car): number | null => {
    const v = car.specs[field];
    return typeof v === "number" ? v : null;
  };

/** The metrics that take part in scoring. Order = display order. */
export const METRICS: readonly MetricDef[] = [
  {
    key: "power",
    label: "Power",
    short: "Power",
    group: "Performance",
    quantity: "power",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("powerHp"),
  },
  {
    key: "torque",
    label: "Torque",
    short: "Torque",
    group: "Performance",
    quantity: "torque",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("torqueNm"),
  },
  {
    key: "acceleration",
    label: "0–100 km/h",
    short: "0–100",
    group: "Performance",
    quantity: "time",
    better: "lower",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("zeroTo100S"),
  },
  {
    key: "topSpeed",
    label: "Top speed",
    short: "Top speed",
    group: "Performance",
    quantity: "speed",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(2) },
    value: spec("topSpeedKmh"),
  },
  {
    key: "powerToWeight",
    label: "Power-to-weight",
    short: "Power/weight",
    group: "Performance",
    quantity: "powerToWeight",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("powerToWeightHpT"),
  },
  {
    key: "consumption",
    label: "Fuel consumption",
    short: "Economy",
    group: "Efficiency",
    quantity: "consumption",
    better: "lower",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("consumptionL100km"),
  },
  {
    key: "co2",
    label: "CO₂ emissions",
    short: "CO₂",
    group: "Efficiency",
    quantity: "emissions",
    better: "lower",
    gap: { kind: "ratio", zeroAt: Math.log(3) },
    value: spec("co2GKm"),
  },
  {
    key: "weight",
    label: "Curb weight",
    short: "Lightness",
    group: "Efficiency",
    quantity: "mass",
    better: "lower",
    gap: { kind: "ratio", zeroAt: Math.log(2) },
    value: spec("weightKg"),
  },
  {
    key: "cargo",
    label: "Cargo volume",
    short: "Cargo",
    group: "Practicality",
    quantity: "cargo",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(4) },
    value: spec("cargoL"),
  },
  {
    key: "groundClearance",
    label: "Ground clearance",
    short: "Clearance",
    group: "Practicality",
    quantity: "length",
    better: "higher",
    gap: { kind: "ratio", zeroAt: Math.log(2.5) },
    value: spec("groundClearanceMm"),
  },
  {
    key: "modelYear",
    label: "Model year",
    short: "Newness",
    group: "Age",
    quantity: "year",
    better: "higher",
    gap: { kind: "absolute", zeroAt: 25 },
    value: (car) => car.info.endYear,
  },
];

export const metricByKey = (key: MetricKey): MetricDef => {
  const m = METRICS.find((d) => d.key === key);
  if (!m) throw new Error(`Unknown metric ${key}`);
  return m;
};

// ---------------------------------------------------------------------------
// Rows for the full spec table (scored metrics plus reference-only data).
// ---------------------------------------------------------------------------

export type SpecRow =
  | {
      kind: "number";
      label: string;
      quantity: Quantity;
      /** Highlight the best value when set. */
      better?: Better;
      metric?: MetricKey;
      value: (car: Car) => number | null;
    }
  | { kind: "text"; label: string; value: (car: Car) => string | null };

export type SpecSection = { title: string; rows: SpecRow[] };

const fromMetric = (key: MetricKey): SpecRow => {
  const m = metricByKey(key);
  return {
    kind: "number",
    label: m.label,
    quantity: m.quantity,
    better: m.better,
    metric: m.key,
    value: m.value,
  };
};

const num = (
  label: string,
  quantity: Quantity,
  field: keyof ParsedSpecs,
  better?: Better
): SpecRow => ({ kind: "number", label, quantity, better, value: spec(field) });

const txt = (label: string, get: (car: Car) => string | null): SpecRow => ({
  kind: "text",
  label,
  value: get,
});

export const SPEC_SECTIONS: readonly SpecSection[] = [
  {
    title: "Performance",
    rows: [
      fromMetric("power"),
      fromMetric("torque"),
      fromMetric("acceleration"),
      fromMetric("topSpeed"),
      fromMetric("powerToWeight"),
    ],
  },
  {
    title: "Engine & drivetrain",
    rows: [
      txt("Fuel", (c) => c.specs.fuel),
      num("Displacement", "displacement", "displacementCc"),
      txt("Cylinders", (c) =>
        c.specs.cylinders
          ? [c.specs.cylinderLayout, c.specs.cylinders].filter(Boolean).join(" ")
          : null
      ),
      txt("Fuel system", (c) => c.specs.fuelSystem),
      txt("Gearbox", (c) => c.specs.gearbox),
      txt("Drive", (c) => c.specs.drive),
      num("Battery", "energy", "batteryKwh", "higher"),
      num("Electric range", "distance", "rangeKm", "higher"),
    ],
  },
  {
    title: "Efficiency",
    rows: [
      fromMetric("consumption"),
      fromMetric("co2"),
      num("Fuel tank", "fuelTank", "fuelTankL"),
    ],
  },
  {
    title: "Dimensions & practicality",
    rows: [
      fromMetric("weight"),
      fromMetric("cargo"),
      fromMetric("groundClearance"),
      num("Length", "length", "lengthMm"),
      num("Width", "length", "widthMm"),
      num("Height", "length", "heightMm"),
      num("Wheelbase", "length", "wheelbaseMm", "higher"),
    ],
  },
  {
    title: "Chassis",
    rows: [txt("Tires", (c) => c.specs.tires), txt("Brakes (front / rear)", (c) => c.specs.brakes)],
  },
];
