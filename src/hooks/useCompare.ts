"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveCar } from "@/lib/data";
import { presetById, type PresetId } from "@/lib/presets";
import { compareCars } from "@/lib/scoring";
import {
  buildCompareQuery,
  MAX_SLOTS,
  MIN_SLOTS,
  normaliseSlots,
  parseCompareParams,
  type CompareParams,
  type Slot,
} from "@/lib/share";
import type { Car, CarRef } from "@/lib/types";

export type SlotState =
  | { status: "empty" }
  | { status: "loading"; ref: CarRef }
  | { status: "missing"; ref: CarRef }
  | { status: "ready"; car: Car };

const refKey = (ref: CarRef) => `${ref.brandId}.${ref.automobileId}.${ref.engineId}`;

/**
 * Comparison state. The URL is the source of truth for which cars and which
 * preset are selected, so every comparison can be bookmarked and shared.
 */
export function useCompare() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.toString();

  const [params, setParams] = useState<CompareParams>(() =>
    parseCompareParams(new URLSearchParams(urlQuery))
  );
  const [cars, setCars] = useState<Record<string, Car | "missing">>({});
  const written = useRef(buildCompareQuery(params));

  // Pick up external navigation (a link to /compare?cars=… while already here).
  useEffect(() => {
    const next = parseCompareParams(new URLSearchParams(urlQuery));
    const incoming = buildCompareQuery(next);
    if (incoming !== written.current) {
      written.current = incoming;
      setParams(next);
    }
  }, [urlQuery]);

  // Mirror state into the URL without a server round-trip.
  const commit = useCallback((next: CompareParams) => {
    setParams(next);
    const query = buildCompareQuery(next);
    written.current = query;
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
  }, []);

  // Load any car that came from the URL.
  useEffect(() => {
    for (const ref of params.slots) {
      if (!ref) continue;
      const key = refKey(ref);
      if (key in cars) continue;
      resolveCar(ref).then((car) =>
        setCars((prev) => (key in prev ? prev : { ...prev, [key]: car ?? "missing" }))
      );
    }
  }, [params.slots, cars]);

  const slots: SlotState[] = params.slots.map((ref) => {
    if (!ref) return { status: "empty" };
    const hit = cars[refKey(ref)];
    if (hit === undefined) return { status: "loading", ref };
    if (hit === "missing") return { status: "missing", ref };
    return { status: "ready", car: hit };
  });

  const ready = slots.flatMap((s, slot) => (s.status === "ready" ? [{ slot, car: s.car }] : []));
  const preset = presetById(params.preset);

  const comparison = useMemo(
    () => (ready.length >= 2 ? compareCars(ready.map((r) => r.car), preset) : null),
    // `ready` is rebuilt each render; its identity is captured by these keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready.map((r) => `${r.slot}:${refKey(r.car.ref)}`).join("|"), preset]
  );

  const updateSlots = (fn: (slots: Slot[]) => Slot[]) =>
    commit({ ...params, slots: normaliseSlots(fn([...params.slots])) });

  return {
    slots,
    preset,
    /** Ready cars with their slot index; aligned with `comparison` results. */
    ready,
    comparison,
    canAdd: params.slots.length < MAX_SLOTS,
    canRemove: params.slots.length > MIN_SLOTS,

    setCar: (index: number, car: Car) => {
      setCars((prev) => ({ ...prev, [refKey(car.ref)]: car }));
      updateSlots((s) => {
        s[index] = car.ref;
        return s;
      });
    },
    removeSlot: (index: number) =>
      updateSlots((s) => {
        if (s.length > MIN_SLOTS) s.splice(index, 1);
        else s[index] = null;
        return s;
      }),
    addSlot: () => {
      if (params.slots.length >= MAX_SLOTS) return params.slots.length - 1;
      updateSlots((s) => [...s, null]);
      return params.slots.length;
    },
    setPreset: (id: PresetId) => commit({ ...params, preset: id }),
    clear: () => commit({ slots: normaliseSlots([]), preset: params.preset }),
  };
}
