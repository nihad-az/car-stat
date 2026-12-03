export type UnitSystem = "metric" | "imperial";

/** Physical quantities we display. Values are always stored in the metric unit. */
export type Quantity =
  | "power"
  | "torque"
  | "speed"
  | "time"
  | "consumption"
  | "emissions"
  | "mass"
  | "powerToWeight"
  | "length"
  | "cargo"
  | "fuelTank"
  | "distance"
  | "energy"
  | "displacement"
  | "year"
  | "count";

type UnitDef = {
  unit: string;
  digits: number;
  /** Converts from the canonical metric value. */
  from?: (metric: number) => number;
};

const same = (unit: string, digits = 0): UnitDef => ({ unit, digits });

const UNITS: Record<Quantity, Record<UnitSystem, UnitDef>> = {
  power: { metric: same("hp"), imperial: same("hp") },
  torque: {
    metric: same("Nm"),
    imperial: { unit: "lb-ft", digits: 0, from: (v) => v / 1.35582 },
  },
  speed: {
    metric: same("km/h"),
    imperial: { unit: "mph", digits: 0, from: (v) => v / 1.60934 },
  },
  time: { metric: same("s", 1), imperial: same("s", 1) },
  consumption: {
    metric: same("L/100km", 1),
    imperial: { unit: "mpg", digits: 1, from: (v) => 235.215 / v },
  },
  emissions: { metric: same("g/km"), imperial: same("g/km") },
  mass: {
    metric: same("kg"),
    imperial: { unit: "lb", digits: 0, from: (v) => v / 0.453592 },
  },
  powerToWeight: {
    metric: same("hp/t"),
    imperial: { unit: "lb/hp", digits: 1, from: (v) => 2204.62 / v },
  },
  length: {
    metric: same("mm"),
    imperial: { unit: "in", digits: 1, from: (v) => v / 25.4 },
  },
  cargo: {
    metric: same("L"),
    imperial: { unit: "cu ft", digits: 1, from: (v) => v / 28.3168 },
  },
  fuelTank: {
    metric: same("L", 1),
    imperial: { unit: "gal", digits: 1, from: (v) => v / 3.78541 },
  },
  distance: {
    metric: same("km"),
    imperial: { unit: "mi", digits: 0, from: (v) => v / 1.60934 },
  },
  energy: { metric: same("kWh", 1), imperial: same("kWh", 1) },
  displacement: { metric: same("cc"), imperial: same("cc") },
  year: { metric: same(""), imperial: same("") },
  count: { metric: same(""), imperial: same("") },
};

export const unitFor = (quantity: Quantity, system: UnitSystem): string =>
  UNITS[quantity][system].unit;

export const convert = (quantity: Quantity, metricValue: number, system: UnitSystem): number => {
  const def = UNITS[quantity][system];
  return def.from ? def.from(metricValue) : metricValue;
};

const formatters = new Map<number, Intl.NumberFormat>();
const numberFormat = (digits: number) => {
  let f = formatters.get(digits);
  if (!f) {
    f = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: digits === 0,
    });
    formatters.set(digits, f);
  }
  return f;
};

/** Formats a canonical metric value for display, e.g. (speed, 250, imperial) → "155 mph". */
export const formatValue = (
  quantity: Quantity,
  metricValue: number | null,
  system: UnitSystem,
  { withUnit = true }: { withUnit?: boolean } = {}
): string => {
  if (metricValue === null || !Number.isFinite(metricValue)) return "—";
  const def = UNITS[quantity][system];
  if (quantity === "year") return String(Math.round(metricValue));
  if (quantity === "displacement") return `${(metricValue / 1000).toFixed(1)} L`;
  const text = numberFormat(def.digits).format(convert(quantity, metricValue, system));
  return withUnit && def.unit ? `${text} ${def.unit}` : text;
};
