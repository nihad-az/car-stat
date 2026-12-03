import { DEFAULT_PRESET, isPresetId, type PresetId } from "./presets";
import type { CarRef } from "./types";

export const MIN_SLOTS = 2;
export const MAX_SLOTS = 4;

export type Slot = CarRef | null;

export type CompareParams = {
  slots: Slot[];
  preset: PresetId;
};

const encodeRef = (ref: Slot) =>
  ref ? `${ref.brandId}.${ref.automobileId}.${ref.engineId}` : "";

const decodeRef = (token: string): Slot => {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [brandId, automobileId, engineId] = parts.map(Number);
  return [brandId, automobileId, engineId].every((n) => Number.isInteger(n) && n > 0)
    ? { brandId, automobileId, engineId }
    : null;
};

/** Pads to at least MIN_SLOTS and caps at MAX_SLOTS. */
export const normaliseSlots = (slots: Slot[]): Slot[] => {
  const capped = slots.slice(0, MAX_SLOTS);
  while (capped.length < MIN_SLOTS) capped.push(null);
  return capped;
};

/**
 * `?cars=12.709.2974,114.6432.26079&p=performance`
 * Empty slots are kept as empty tokens so their position survives a reload.
 */
export const parseCompareParams = (params: URLSearchParams): CompareParams => {
  const raw = params.get("cars");
  const slots = raw ? raw.split(",").map(decodeRef) : [];
  const preset = params.get("p");
  return {
    slots: normaliseSlots(slots),
    preset: isPresetId(preset) ? preset : DEFAULT_PRESET,
  };
};

export const buildCompareQuery = ({ slots, preset }: CompareParams): string => {
  const params = new URLSearchParams();
  // Drop trailing empty slots; keep the rest so positions are stable.
  const trimmed = [...slots];
  while (trimmed.length && trimmed[trimmed.length - 1] === null) trimmed.pop();
  if (trimmed.length) params.set("cars", trimmed.map(encodeRef).join(","));
  if (preset !== DEFAULT_PRESET) params.set("p", preset);
  const query = params.toString().replace(/%2C/g, ",");
  return query ? `?${query}` : "";
};

export const compareHref = (refs: CarRef[], preset: PresetId = DEFAULT_PRESET) =>
  `/compare${buildCompareQuery({ slots: refs, preset })}`;
