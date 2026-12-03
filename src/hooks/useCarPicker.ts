"use client";

import { useEffect, useMemo, useState } from "react";
import { buildCar, loadBrands, loadEngines, loadModels } from "@/lib/data";
import type { Car, CarRef } from "@/lib/types";
import { useAsync } from "./useAsync";

type Selection = { brandId: number | null; automobileId: number | null; engineId: number | null };

const EMPTY: Selection = { brandId: null, automobileId: null, engineId: null };

/** Cascading brand → model → engine selection. */
export function useCarPicker(initial: CarRef | null) {
  const [selection, setSelection] = useState<Selection>(initial ?? EMPTY);
  const { brandId, automobileId, engineId } = selection;

  const brands = useAsync("brands", loadBrands);
  const models = useAsync(brandId ? `models:${brandId}` : null, () => loadModels(brandId!));
  const engines = useAsync(automobileId ? `engines:${automobileId}` : null, () =>
    loadEngines(automobileId!)
  );

  // A model with a single engine needs no third click.
  useEffect(() => {
    if (engines.status === "success" && engines.data.length === 1 && engineId === null) {
      setSelection((s) => ({ ...s, engineId: engines.data[0].id }));
    }
  }, [engines, engineId]);

  const car: Car | null = useMemo(() => {
    const brand = brands.data?.find((b) => b.id === brandId);
    const automobile = models.data?.find((m) => m.id === automobileId);
    const engine = engines.data?.find((e) => e.id === engineId);
    return brand && automobile && engine ? buildCar(brand, automobile, engine) : null;
  }, [brands.data, models.data, engines.data, brandId, automobileId, engineId]);

  return {
    selection,
    brands,
    models,
    engines,
    car,
    selectBrand: (id: number | null) =>
      setSelection({ brandId: id, automobileId: null, engineId: null }),
    selectModel: (id: number | null) =>
      setSelection((s) => ({ ...s, automobileId: id, engineId: null })),
    selectEngine: (id: number | null) => setSelection((s) => ({ ...s, engineId: id })),
    reset: (ref: CarRef | null) => setSelection(ref ?? EMPTY),
  };
}
