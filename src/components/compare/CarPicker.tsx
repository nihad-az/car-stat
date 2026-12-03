"use client";

import { useEffect, useMemo, useRef } from "react";
import { useCarPicker } from "@/hooks/useCarPicker";
import { formatYears, modelInfo, prettyBrand } from "@/lib/names";
import { parsePower } from "@/lib/parse";
import type { Car, CarRef } from "@/lib/types";
import { Combobox, type ComboOption } from "../ui/Combobox";
import { XIcon } from "../ui/icons";
import { CarPhoto } from "./CarPhoto";
import { carColor } from "./colors";
import { QuickStats } from "./QuickStats";

type Props = {
  slot: number;
  initial: CarRef | null;
  onClose: () => void;
  onConfirm: (car: Car) => void;
};

/** Modal for choosing brand → model → engine. Mount it only while open. */
export function CarPicker({ slot, initial, onClose, onConfirm }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const brandRef = useRef<HTMLInputElement>(null);
  const modelRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<HTMLInputElement>(null);
  const picker = useCarPicker(initial);
  const { brandId, automobileId } = picker.selection;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    if (!initial) brandRef.current?.focus();
    return () => dialog.close();
    // Open once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const brandOptions: ComboOption[] = useMemo(
    () =>
      (picker.brands.data ?? []).map((b) => ({
        value: b.id,
        label: prettyBrand(b.name),
        keywords: b.name,
      })),
    [picker.brands.data]
  );

  const brandName = picker.brands.data?.find((b) => b.id === brandId)?.name;

  const modelOptions: ComboOption[] = useMemo(
    () =>
      (picker.models.data ?? [])
        .map((m) => {
          const info = modelInfo(m.name, brandName);
          return { value: m.id, label: info.model, meta: formatYears(info), year: info.startYear ?? 0 };
        })
        .sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }) || b.year - a.year),
    [picker.models.data, brandName]
  );

  const engineOptions: ComboOption[] = useMemo(
    () =>
      (picker.engines.data ?? []).map((e) => {
        const hp = parsePower(e.specs?.["Engine Specs"]?.["Power:"] ?? e.specs?.["Engine Specs"]?.["Total Maximum Power:"]);
        return {
          value: e.id,
          label: e.name.trim(),
          meta: hp ? `${Math.round(hp)} hp` : undefined,
        };
      }),
    [picker.engines.data]
  );

  // Move focus along the cascade as each step is completed.
  const previous = useRef({ brandId, automobileId });
  useEffect(() => {
    const prev = previous.current;
    previous.current = { brandId, automobileId };
    if (brandId && brandId !== prev.brandId) requestAnimationFrame(() => modelRef.current?.focus());
  }, [brandId, automobileId]);
  useEffect(() => {
    if (automobileId && picker.engines.status === "success" && picker.engines.data.length > 1) {
      requestAnimationFrame(() => engineRef.current?.focus());
    }
  }, [automobileId, picker.engines.status, picker.engines.data]);

  const car = picker.car;
  const editing = initial !== null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="picker-title"
      className="m-auto w-[min(100%-1.5rem,34rem)] overflow-visible rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:animate-pop"
    >
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <span
          className="grid size-7 place-items-center rounded-full text-sm font-bold text-white"
          style={{ background: carColor(slot) }}
        >
          {slot + 1}
        </span>
        <h2 id="picker-title" className="flex-1 text-lg font-semibold">
          {editing ? `Change car ${slot + 1}` : `Choose car ${slot + 1}`}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg"
        >
          <XIcon />
        </button>
      </div>

      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          if (car) onConfirm(car);
        }}
        className="space-y-4 px-5 py-5"
      >
        <Combobox
          ref={brandRef}
          label="Brand"
          hint={picker.brands.data ? `${picker.brands.data.length} brands` : undefined}
          options={brandOptions}
          value={brandId}
          onChange={picker.selectBrand}
          loading={picker.brands.status === "loading"}
          placeholder="Search brands, e.g. Porsche"
        />
        <Combobox
          ref={modelRef}
          label="Model"
          hint={brandId && picker.models.data ? `${picker.models.data.length} models` : undefined}
          options={modelOptions}
          value={automobileId}
          onChange={picker.selectModel}
          disabled={!brandId}
          loading={picker.models.status === "loading"}
          placeholder={brandId ? "Search models or years, e.g. 911 2021" : "Pick a brand first"}
        />
        <Combobox
          ref={engineRef}
          label="Engine"
          hint={automobileId && picker.engines.data ? `${picker.engines.data.length} versions` : undefined}
          options={engineOptions}
          value={picker.selection.engineId}
          onChange={picker.selectEngine}
          disabled={!automobileId}
          loading={picker.engines.status === "loading"}
          placeholder={automobileId ? "Search engines" : "Pick a model first"}
        />

        {(picker.models.status === "error" || picker.engines.status === "error") && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
            Couldn&apos;t load that list. Check your connection and try again.
          </p>
        )}

        {car && (
          <div className="flex gap-4 rounded-xl border border-line p-3 animate-fade">
            <CarPhoto
              photos={car.automobile.photos}
              alt={`${prettyBrand(car.brand.name)} ${car.info.model}`}
              className="aspect-[4/3] w-28 shrink-0 rounded-lg"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="truncate font-semibold">
                  {prettyBrand(car.brand.name)} {car.info.model}
                </p>
                <p className="truncate text-xs text-muted">
                  {[formatYears(car.info), car.engine.name].filter(Boolean).join(" · ")}
                </p>
              </div>
              <QuickStats car={car} />
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={!car} className="btn-primary">
            {editing ? "Update car" : "Add to comparison"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
