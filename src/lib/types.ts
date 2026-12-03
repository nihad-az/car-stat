/** Raw records as they are stored in /public/data. */
export type Brand = {
  id: number;
  name: string;
  logo: string;
  url: string;
};

export type Automobile = {
  id: number;
  brand_id: number;
  name: string;
  photos: string[];
  url: string;
};

/** Spec sheet grouped by section, e.g. specs["Engine Specs"]["Power:"]. */
export type SpecSheet = Record<string, Record<string, string>>;

export type Engine = {
  id: number;
  automobile_id: number;
  name: string;
  specs: SpecSheet;
};

/** IDs that identify one car; this is what we store in the URL. */
export type CarRef = {
  brandId: number;
  automobileId: number;
  engineId: number;
};

export type Powertrain = "combustion" | "hybrid" | "electric";

/**
 * Normalised specs. Every number is stored in one canonical (metric) unit and
 * is `null` when the data set does not have it.
 */
export type ParsedSpecs = {
  powerHp: number | null;
  torqueNm: number | null;
  displacementCc: number | null;
  cylinders: number | null;
  topSpeedKmh: number | null;
  zeroTo100S: number | null;
  consumptionL100km: number | null;
  co2GKm: number | null;
  weightKg: number | null;
  powerToWeightHpT: number | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  wheelbaseMm: number | null;
  groundClearanceMm: number | null;
  cargoL: number | null;
  fuelTankL: number | null;
  rangeKm: number | null;
  batteryKwh: number | null;

  powertrain: Powertrain;
  fuel: string | null;
  cylinderLayout: string | null;
  fuelSystem: string | null;
  drive: string | null;
  gearbox: string | null;
  tires: string | null;
  brakes: string | null;
};

export type ModelInfo = {
  /** Model name without brand, years and scraper noise, e.g. "M3 Sedan". */
  model: string;
  startYear: number | null;
  endYear: number | null;
  /** True when the model is still in production ("2020-Present"). */
  current: boolean;
};

/** Everything the UI needs about one selected car. */
export type Car = {
  ref: CarRef;
  brand: Brand;
  automobile: Automobile;
  engine: Engine;
  info: ModelInfo;
  specs: ParsedSpecs;
};
