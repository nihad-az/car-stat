import { modelInfo } from "./names";
import { parseSpecs } from "./parse";
import type { Automobile, Brand, Car, CarRef, Engine } from "./types";

const cache = new Map<string, Promise<unknown>>();

/** Fetches a JSON file from /public/data once and shares the promise. */
const fetchJson = <T>(path: string): Promise<T> => {
  const hit = cache.get(path);
  if (hit) return hit as Promise<T>;
  const request = fetch(path).then((res) => {
    if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
    return res.json() as Promise<T>;
  });
  cache.set(path, request);
  // Let a failed request be retried next time.
  request.catch(() => cache.delete(path));
  return request;
};

const byName = <T extends { name: string }>(a: T, b: T) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

export const loadBrands = (): Promise<Brand[]> =>
  fetchJson<Brand[]>("/data/brands.json").then((list) => [...list].sort(byName));

export const loadModels = (brandId: number): Promise<Automobile[]> =>
  fetchJson<Automobile[]>(`/data/automobiles_brand_${brandId}.json`);

export const loadEngines = (automobileId: number): Promise<Engine[]> =>
  fetchJson<Engine[]>(`/data/engines_automobile_${automobileId}.json`);

/** Builds the UI-ready car record from raw rows. */
export const buildCar = (brand: Brand, automobile: Automobile, engine: Engine): Car => ({
  ref: { brandId: brand.id, automobileId: automobile.id, engineId: engine.id },
  brand,
  automobile,
  engine,
  info: modelInfo(automobile.name, brand.name),
  specs: parseSpecs(engine),
});

/** Loads one car from its IDs (e.g. from a shared URL). Null if it doesn't exist. */
export const resolveCar = async (ref: CarRef): Promise<Car | null> => {
  try {
    const [brands, models, engines] = await Promise.all([
      loadBrands(),
      loadModels(ref.brandId),
      loadEngines(ref.automobileId),
    ]);
    const brand = brands.find((b) => b.id === ref.brandId);
    const automobile = models.find((m) => m.id === ref.automobileId);
    const engine = engines.find((e) => e.id === ref.engineId);
    return brand && automobile && engine ? buildCar(brand, automobile, engine) : null;
  } catch {
    return null;
  }
};
