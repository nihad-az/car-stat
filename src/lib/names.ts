import type { ModelInfo } from "./types";

const SCRAPER_NOISE = /Photos,\s*engines\s*(?:&amp;|&)\s*full\s*specs/gi;
// Ranges ("2019-Present") are always years. A lone 4-digit number is only
// treated as a year when it leads the name ("2025 BMW M3"), so model names
// such as "Peugeot 2008" survive.
const YEAR_RANGE = /(?<!\d)((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2}|Present)\b/i;
const LEADING_YEAR = /^\s*\d?((?:19|20)\d{2})(?!\d)/;

const decodeEntities = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** "MERCEDES BENZ" → regex that also matches "Mercedes-Benz", "mercedes benz". */
const brandPattern = (brand: string) =>
  new RegExp(
    `^${brand
      .trim()
      .split(/[\s-]+/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\s-]+")}\\b`,
    "i"
  );

/** Pulls the production years out of a raw automobile name. */
export const extractYears = (
  rawName: string,
  currentYear = new Date().getFullYear()
): Pick<ModelInfo, "startYear" | "endYear" | "current"> => {
  const name = (rawName ?? "").replace(SCRAPER_NOISE, "");
  const range = name.match(YEAR_RANGE);
  if (range) {
    const start = Number(range[1]);
    const current = /present/i.test(range[2]);
    const end = current ? currentYear : Number(range[2]);
    return { startYear: Math.min(start, end), endYear: Math.max(start, end), current };
  }
  const lead = name.match(LEADING_YEAR) ?? name.match(/(?<!\d)((?:19|20)\d{2})\s*$/);
  if (lead) {
    const year = Number(lead[1]);
    return { startYear: year, endYear: year, current: false };
  }
  return { startYear: null, endYear: null, current: false };
};

/**
 * "AC  Aceca 1998-2000 Photos, engines &amp; full specs " → "Aceca"
 * "2025 BMW M3 Sedan Photos, engines &amp; full specs " → "M3 Sedan"
 */
export const cleanModelName = (rawName: string, brandName?: string): string => {
  const base = squash(decodeEntities((rawName ?? "").replace(SCRAPER_NOISE, "")));
  let name = squash(base.replace(YEAR_RANGE, "").replace(LEADING_YEAR, ""));
  if (brandName) name = squash(name.replace(brandPattern(brandName), ""));
  return name || base;
};

export const modelInfo = (rawName: string, brandName?: string): ModelInfo => ({
  model: cleanModelName(rawName, brandName),
  ...extractYears(rawName),
});

export const formatYears = ({ startYear, endYear, current }: ModelInfo): string => {
  if (startYear === null) return "";
  if (current) return `${startYear}–present`;
  if (endYear === null || endYear === startYear) return String(startYear);
  return `${startYear}–${endYear}`;
};

const BRAND_OVERRIDES: Record<string, string> = {
  "DS AUTOMOBILES": "DS Automobiles",
  "DR MOTOR": "DR Motor",
  "MCLAREN": "McLaren",
  "RAM Trucks": "RAM Trucks",
  "TATA MOTORS": "Tata Motors",
};

/** "ALFA ROMEO" → "Alfa Romeo"; short acronyms (BMW, KIA) and mixed case stay. */
export const prettyBrand = (name: string): string =>
  BRAND_OVERRIDES[name] ??
  (name === name.toUpperCase() && name.length > 3
    ? name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())
    : name);
