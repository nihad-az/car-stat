import type { MetricKey } from "./metrics";

export type PresetId = "balanced" | "performance" | "economy" | "practical";

export type Preset = {
  id: PresetId;
  label: string;
  description: string;
  /** Relative importance of each metric; missing = 0 (ignored). */
  weights: Partial<Record<MetricKey, number>>;
};

export const PRESETS: readonly Preset[] = [
  {
    id: "balanced",
    label: "Balanced",
    description: "An all-round view: performance, running costs, space and age.",
    weights: {
      power: 3,
      torque: 2,
      acceleration: 3,
      topSpeed: 1,
      powerToWeight: 2,
      consumption: 3,
      co2: 1,
      weight: 1,
      cargo: 2,
      groundClearance: 1,
      modelYear: 2,
    },
  },
  {
    id: "performance",
    label: "Performance",
    description: "Acceleration, power and power-to-weight matter most.",
    weights: {
      power: 5,
      torque: 3,
      acceleration: 5,
      topSpeed: 3,
      powerToWeight: 4,
      weight: 2,
      consumption: 0.5,
      modelYear: 1,
    },
  },
  {
    id: "economy",
    label: "Economy",
    description: "Low consumption and emissions first.",
    weights: {
      consumption: 5,
      co2: 4,
      weight: 2,
      modelYear: 2,
      power: 1,
      acceleration: 1,
      cargo: 1,
    },
  },
  {
    id: "practical",
    label: "Practicality",
    description: "Cargo space, clearance and everyday usability.",
    weights: {
      cargo: 5,
      groundClearance: 3,
      consumption: 3,
      modelYear: 3,
      torque: 1,
      power: 1,
      acceleration: 1,
    },
  },
];

export const DEFAULT_PRESET: PresetId = "balanced";

export const isPresetId = (value: unknown): value is PresetId =>
  PRESETS.some((p) => p.id === value);

export const presetById = (id: PresetId): Preset =>
  PRESETS.find((p) => p.id === id) ?? PRESETS[0];
