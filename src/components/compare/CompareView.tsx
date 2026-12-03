"use client";

import { useState } from "react";
import { useCompare } from "@/hooks/useCompare";
import { PRESETS, type PresetId } from "@/lib/presets";
import type { CarRef } from "@/lib/types";
import { CheckIcon, LinkIcon, PlusIcon } from "../ui/icons";
import { Segmented } from "../ui/Segmented";
import { CarPicker } from "./CarPicker";
import { CarSlot } from "./CarSlot";
import { SpecTable } from "./SpecTable";
import { Verdict } from "./Verdict";

/** `fresh` = the slot was created just for this picker and goes away on cancel. */
type PickerState = { slot: number; initial: CarRef | null; fresh?: boolean } | null;

export function CompareView() {
  const compare = useCompare();
  const [picker, setPicker] = useState<PickerState>(null);
  const [copied, setCopied] = useState(false);
  const { comparison, ready, slots } = compare;

  /** Comparison results are indexed by ready car; map them back to slots. */
  const resultForSlot = (slot: number) => {
    const i = ready.findIndex((r) => r.slot === slot);
    return i >= 0 && comparison ? { result: comparison.cars[i], isWinner: comparison.winner === i } : null;
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "CarStat comparison", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled the share sheet or clipboard is blocked */
    }
  };

  const addCar = () => {
    const slot = compare.addSlot();
    setPicker({ slot, initial: null, fresh: true });
  };

  const closePicker = () => {
    if (picker?.fresh) compare.removeSlot(picker.slot);
    setPicker(null);
  };

  const filled = slots.filter((s) => s.status !== "empty").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Compare</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Which car comes out on top?</h1>
          <p className="mt-2 max-w-xl text-muted">
            Pick two to four cars. Scores update instantly, and the link in your address bar always
            reproduces this comparison.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={share} disabled={filled === 0} className="btn-secondary">
            {copied ? <CheckIcon size={16} /> : <LinkIcon size={16} />}
            {copied ? "Link copied" : "Share"}
          </button>
          {filled > 0 && (
            <button type="button" onClick={compare.clear} className="btn-ghost">
              Start over
            </button>
          )}
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 sm:flex-row sm:items-center sm:gap-4">
        <span className="px-1 text-sm font-medium">Priority</span>
        <Segmented<PresetId>
          label="Scoring priority"
          value={compare.preset.id}
          onChange={compare.setPreset}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label, title: p.description }))}
          wrapOnMobile
        />
        <p className="px-1 text-xs text-muted sm:flex-1">{compare.preset.description}</p>
      </div>

      <div
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-live="polite"
      >
        {slots.map((state, slot) => {
          const r = resultForSlot(slot);
          return (
            <CarSlot
              key={slot}
              slot={slot}
              state={state}
              result={r?.result}
              isWinner={r?.isWinner ?? false}
              canRemove={compare.canRemove}
              onEdit={() =>
                setPicker({
                  slot,
                  initial: state.status === "ready" ? state.car.ref : null,
                })
              }
              onRemove={() => compare.removeSlot(slot)}
            />
          );
        })}
        {compare.canAdd && (
          <button
            type="button"
            onClick={addCar}
            className="flex min-h-[6rem] items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-medium text-muted transition hover:border-accent hover:text-accent sm:col-span-2 xl:col-span-1 xl:min-h-[22rem] xl:flex-col"
          >
            <PlusIcon size={18} /> Add another car
          </button>
        )}
      </div>

      {comparison ? (
        <div className="mt-10 space-y-6">
          <Verdict comparison={comparison} ready={ready} />
          <SpecTable comparison={comparison} ready={ready} />
          <p className="text-center text-xs text-muted">
            Specs come from public manufacturer listings and may contain errors. Values outside a
            plausible range are ignored. A category a car has no data for counts as a neutral 50.
          </p>
        </div>
      ) : (
        <p className="mt-10 text-center text-sm text-muted">
          {ready.length === 1 ? "Add one more car to see who wins." : "Add two cars to see the verdict."}
        </p>
      )}

      {picker && (
        <CarPicker
          key={`${picker.slot}-${picker.initial?.engineId ?? "new"}`}
          slot={picker.slot}
          initial={picker.initial}
          onClose={closePicker}
          onConfirm={(car) => {
            compare.setCar(picker.slot, car);
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
