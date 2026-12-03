import type { Engine, ParsedSpecs, Powertrain, SpecSheet } from "./types";

const HP_PER_KW = 1.34102;
const NM_PER_LBFT = 1.35582;
const KG_PER_LB = 0.453592;
const MPG_US_TO_L100KM = 235.215;

const NUMBER = String.raw`(\d[\d,]*(?:\.\d+)?)`;

const toNumber = (raw: string): number => Number(raw.replace(/,/g, ""));

/**
 * Finds the number written directly before `unit` (a regex fragment).
 * "4001 Lbs (1815 Kg)" + "Kg\\b" → 1815. Returns null for missing, zero or
 * non-numeric values so callers never have to guard against NaN.
 */
export const numberBefore = (
  text: string | undefined | null,
  unit: string
): number | null => {
  if (!text) return null;
  const match = text.match(new RegExp(`${NUMBER}\\s*${unit}`, "i"));
  if (!match) return null;
  const value = toNumber(match[1]);
  return Number.isFinite(value) && value > 0 ? value : null;
};

/** First value that is not null. */
export const firstOf = <T>(...values: (T | null | undefined)[]): T | null =>
  values.find((v): v is T => v !== null && v !== undefined) ?? null;

const scale = (value: number | null, factor: number): number | null =>
  value === null ? null : value * factor;

/**
 * The scraped data set contains typos (a 17,331,661 kg car, a 2,343 km/h
 * Mustang). Anything outside a plausible range is treated as missing so a
 * single bad row cannot decide a comparison.
 */
const within =
  (min: number, max: number) =>
  (value: number | null): number | null =>
    value !== null && value >= min && value <= max ? value : null;

export const PLAUSIBLE = {
  powerHp: within(20, 2500),
  torqueNm: within(30, 3500),
  zeroTo100S: within(1.5, 40),
  topSpeedKmh: within(60, 500),
  consumptionL100km: within(0.3, 40),
  co2GKm: within(5, 700),
  weightKg: within(400, 5000),
  powerToWeightHpT: within(10, 2000),
  lengthMm: within(2000, 7500),
  widthMm: within(1200, 2800),
  heightMm: within(900, 3000),
  wheelbaseMm: within(1500, 5000),
  groundClearanceMm: within(50, 500),
  cargoL: within(20, 5000),
  fuelTankL: within(10, 250),
  displacementCc: within(300, 9500),
  rangeKm: within(10, 1500),
  batteryKwh: within(1, 250),
} as const;

const round = (value: number | null, digits = 1): number | null => {
  if (value === null) return null;
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};

// ---------------------------------------------------------------------------
// Field parsers. Each one takes the raw text from the data set and returns a
// number in the canonical unit (hp, Nm, km/h, L/100km, kg, mm, L, g/km).
// ---------------------------------------------------------------------------

/** "213.3 Kw @ 6200 Rpm\r\n290 Hp @ 6200 Rpm\r\n286 Bhp @ 6200 Rpm" → 290 */
export const parsePower = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Hp\\b"), scale(numberBefore(text, "Kw\\b"), HP_PER_KW));

/** "267 Lb-Ft @ 4700 Rpm\r\n362 Nm @ 4700 Rpm" → 362 */
export const parseTorque = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Nm\\b"), scale(numberBefore(text, "Lb-Ft"), NM_PER_LBFT));

/** "4001 Lbs (1815 Kg)" → 1815 */
export const parseWeight = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Kg\\b"), scale(numberBefore(text, "Lbs?\\b"), KG_PER_LB));

/** "21 Mpg Us (11.2 L/100Km)" → 11.2 */
export const parseConsumption = (text?: string | null): number | null => {
  const l100 = numberBefore(text, "L\\/100\\s*Km");
  if (l100 !== null) return l100;
  const mpg = numberBefore(text, "Mpg");
  return mpg === null ? null : MPG_US_TO_L100KM / mpg;
};

/** "155 Mph (250 Km/H)" → 250 */
export const parseSpeed = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Km\\/H"), scale(numberBefore(text, "Mph"), 1.60934));

/** "196.2 In (4983 Mm)" → 4983 */
export const parseLength = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Mm\\b"), scale(numberBefore(text, "In\\b"), 25.4));

/** "15 Cuft (425 L)" or "19.5 Gallons (73.8 L)" → litres */
export const parseLitres = (text?: string | null): number | null =>
  numberBefore(text, "L\\b(?!\\/)");

/** "5.6 S" → 5.6 */
export const parseSeconds = (text?: string | null): number | null =>
  numberBefore(text, "S\\b");

/** "180 G/Km" → 180 */
export const parseCo2 = (text?: string | null): number | null =>
  numberBefore(text, "G\\/Km");

/** "3500 Cm3" → 3500 */
export const parseDisplacement = (text?: string | null): number | null =>
  numberBefore(text, "Cm3");

/** "310 Miles (499 Km)" → 499 */
export const parseRange = (text?: string | null): number | null =>
  firstOf(numberBefore(text, "Km\\b"), scale(numberBefore(text, "Miles"), 1.60934));

const LAYOUTS: Record<string, string> = {
  L: "Inline",
  I: "Inline",
  V: "V",
  VR: "VR",
  W: "W",
  H: "Flat",
  B: "Flat",
};

/** "V6" → { count: 6, layout: "V" }, "L4" → { count: 4, layout: "Inline" } */
export const parseCylinders = (
  text?: string | null
): { count: number | null; layout: string | null } => {
  if (!text) return { count: null, layout: null };
  const match = text.trim().match(/^(inline|vr|[a-z])?\s*(\d{1,2})$/i);
  if (!match) return { count: null, layout: null };
  const key = (match[1] ?? "").toUpperCase();
  const layout = key === "INLINE" ? "Inline" : LAYOUTS[key] ?? null;
  return { count: Number(match[2]), layout };
};

export const detectPowertrain = (fuel: string | null | undefined): Powertrain => {
  const f = (fuel ?? "").toLowerCase();
  if (f.includes("hybrid")) return "hybrid";
  if (f.includes("electric")) return "electric";
  return "combustion";
};

const section = (specs: SpecSheet, name: string): Record<string, string> =>
  specs[name] ?? {};

const text = (value: string | undefined): string | null => {
  const trimmed = value?.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed : null;
};

/** Turns an engine's raw spec sheet into normalised, typed values. */
export const parseSpecs = (engine: Pick<Engine, "specs">): ParsedSpecs => {
  const specs = engine.specs ?? {};
  const eng = section(specs, "Engine Specs");
  const perf = section(specs, "Performance Specs");
  const trans = section(specs, "Transmission Specs");
  const dims = section(specs, "Dimensions");
  const weight = section(specs, "Weight Specs");
  const nedc = section(specs, "Fuel Economy (Nedc)");
  const wltp = section(specs, "Fuel Economy (Wltp)");
  const battery = section(specs, "Power System Specs");
  const brakes = section(specs, "Brakes Specs");

  // Hybrids and EVs list the combined system output separately.
  const powerHp = PLAUSIBLE.powerHp(
    firstOf(
      parsePower(eng["Total Maximum Power:"]),
      parsePower(eng["Power:"]),
      parsePower(eng["Electrical Motor Power:"])
    )
  );
  const torqueNm = PLAUSIBLE.torqueNm(
    firstOf(
      parseTorque(eng["Total Maximum Torque:"]),
      parseTorque(eng["Torque:"]),
      parseTorque(eng["Electrical Motor Torque:"])
    )
  );

  const city = parseConsumption(nedc["City:"]);
  const highway = parseConsumption(nedc["Highway:"]);
  const consumption = PLAUSIBLE.consumptionL100km(firstOf(
    parseConsumption(wltp["Combined:"]),
    parseConsumption(nedc["Combined:"]),
    city !== null && highway !== null ? (city + highway) / 2 : null,
    city,
    highway
  ));

  // The old code read weight from "Dimensions", where it never exists.
  const weightKg = PLAUSIBLE.weightKg(
    parseWeight(weight["Unladen Weight:"] ?? dims["Unladen Weight:"])
  );
  const cylinders = parseCylinders(eng["Cylinders:"]);
  const fuel = text(eng["Fuel:"]);

  const brakeText = [brakes["Front:"], brakes["Rear:"]].map(text);

  return {
    powerHp: round(powerHp, 0),
    torqueNm: round(torqueNm, 0),
    displacementCc: PLAUSIBLE.displacementCc(parseDisplacement(eng["Displacement:"])),
    cylinders: cylinders.count,
    topSpeedKmh: round(PLAUSIBLE.topSpeedKmh(parseSpeed(perf["Top Speed:"])), 0),
    zeroTo100S: PLAUSIBLE.zeroTo100S(parseSeconds(perf["Acceleration 0-62 Mph (0-100 Kph):"])),
    consumptionL100km: round(consumption, 1),
    co2GKm: PLAUSIBLE.co2GKm(
      firstOf(parseCo2(wltp["Co2 Emissions (Combined):"]), parseCo2(nedc["Co2 Emissions:"]))
    ),
    weightKg: round(weightKg, 0),
    powerToWeightHpT: PLAUSIBLE.powerToWeightHpT(
      powerHp !== null && weightKg !== null ? round((powerHp / weightKg) * 1000, 0) : null
    ),
    lengthMm: PLAUSIBLE.lengthMm(parseLength(dims["Length:"])),
    widthMm: PLAUSIBLE.widthMm(parseLength(dims["Width:"])),
    heightMm: PLAUSIBLE.heightMm(parseLength(dims["Height:"])),
    wheelbaseMm: PLAUSIBLE.wheelbaseMm(parseLength(dims["Wheelbase:"])),
    groundClearanceMm: PLAUSIBLE.groundClearanceMm(parseLength(dims["Ground Clearance:"])),
    cargoL: PLAUSIBLE.cargoL(parseLitres(dims["Cargo Volume:"])),
    fuelTankL: PLAUSIBLE.fuelTankL(parseLitres(eng["Fuel Capacity:"])),
    rangeKm: PLAUSIBLE.rangeKm(parseRange(battery["Range:"])),
    batteryKwh: PLAUSIBLE.batteryKwh(numberBefore(battery["Nominal Capacity:"], "Kwh")),

    powertrain: detectPowertrain(fuel),
    fuel,
    cylinderLayout: cylinders.layout,
    fuelSystem: text(eng["Fuel System:"]),
    drive: text(trans["Drive Type:"]),
    gearbox: text(trans["Gearbox:"]),
    tires: text(section(specs, "Tires Specs")["Tire Size:"]),
    brakes: brakeText[0] && brakeText[1] ? `${brakeText[0]} / ${brakeText[1]}` : brakeText[0] ?? brakeText[1],
  };
};
