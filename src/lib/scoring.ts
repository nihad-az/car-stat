import { METRICS, type MetricDef, type MetricKey } from "./metrics";
import type { Preset } from "./presets";
import type { Car } from "./types";

export type MetricResult = {
  key: MetricKey;
  def: MetricDef;
  weight: number;
  /** Raw metric values, aligned with the input cars. */
  values: (number | null)[];
  /** 0–100 per car, null when the car has no value for this metric. */
  scores: (number | null)[];
  /** Indices of the car(s) holding the best value. */
  leaders: number[];
};

export type CarResult = {
  index: number;
  /** Weighted 0–100 score; null when no scored metric had data for this car. */
  score: number | null;
  /** 1-based rank; tied cars share a rank. */
  rank: number;
  /** Share (0–1) of the preset's active weight this car had data for. */
  coverage: number;
  /** Metrics this car leads, heaviest weight first. */
  strengths: MetricKey[];
};

export type Comparison = {
  metrics: MetricResult[];
  cars: CarResult[];
  /** Car indices, best first. */
  order: number[];
  /** Index of the single winner, or null for a tie / not enough data. */
  winner: number | null;
};

/** Scores within this many points count as a tie. */
export const TIE_MARGIN = 0.5;

/** Score used for a category a car has no data for (when others do). */
export const MISSING_SCORE = 50;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0–100: how close `value` is to `best` for this metric. */
export const closeness = (def: MetricDef, value: number, best: number): number => {
  const gap =
    def.gap.kind === "absolute"
      ? Math.abs(best - value)
      : Math.abs(Math.log(value / best));
  return 100 * (1 - clamp01(gap / def.gap.zeroAt));
};

export const scoreMetric = (def: MetricDef, cars: readonly Car[], weight: number): MetricResult => {
  const values = cars.map(def.value);
  const present = values.filter((v): v is number => v !== null && v > 0);
  const comparable = present.length >= 2;
  const best = comparable
    ? def.better === "higher"
      ? Math.max(...present)
      : Math.min(...present)
    : null;

  const scores = values.map((v) =>
    best === null || v === null || v <= 0 ? null : closeness(def, v, best)
  );
  const leaders =
    best === null || present.every((v) => v === best)
      ? []
      : values.flatMap((v, i) => (v === best ? [i] : []));

  return { key: def.key, def, weight, values, scores, leaders };
};

/**
 * Compares any number of cars. Each metric gives every car 0–100 points based
 * on how far it is from the best car in that metric; the overall score is the
 * weighted average over the metrics the car has data for.
 */
export const compareCars = (cars: readonly Car[], preset: Preset): Comparison => {
  const metrics = METRICS.map((def) => scoreMetric(def, cars, preset.weights[def.key] ?? 0));
  const active = metrics.filter((m) => m.weight > 0 && m.scores.some((s) => s !== null));
  const activeWeight = active.reduce((sum, m) => sum + m.weight, 0);

  const partial = cars.map((_, index) => {
    const own = active.filter((m) => m.scores[index] !== null);
    const weight = own.reduce((sum, m) => sum + m.weight, 0);
    // A missing value counts as neutral, so gaps in the data neither help nor sink a car.
    const score =
      weight > 0
        ? active.reduce((sum, m) => sum + m.weight * (m.scores[index] ?? MISSING_SCORE), 0) /
          activeWeight
        : null;
    const strengths = active
      .filter((m) => m.leaders.includes(index))
      .sort((a, b) => b.weight - a.weight)
      .map((m) => m.key);
    return { index, score, coverage: activeWeight ? weight / activeWeight : 0, strengths };
  });

  const order = [...partial]
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .map((c) => c.index);

  const ranked: CarResult[] = partial.map((car) => {
    const better = partial.filter(
      (other) =>
        other.score !== null &&
        (car.score === null || other.score - car.score > TIE_MARGIN)
    ).length;
    return { ...car, rank: better + 1 };
  });

  const top = ranked.filter((c) => c.rank === 1 && c.score !== null);
  return {
    metrics,
    cars: ranked,
    order,
    winner: top.length === 1 && cars.length > 1 ? top[0].index : null,
  };
};
