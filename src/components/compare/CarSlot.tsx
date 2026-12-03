"use client";

import type { SlotState } from "@/hooks/useCompare";
import { cx } from "@/lib/cx";
import { formatYears, prettyBrand } from "@/lib/names";
import type { CarResult } from "@/lib/scoring";
import { AlertIcon, PencilIcon, PlusIcon, TrashIcon, TrophyIcon, XIcon } from "../ui/icons";
import { CarPhoto } from "./CarPhoto";
import { carColor } from "./colors";
import { QuickStats } from "./QuickStats";

type Props = {
  slot: number;
  state: SlotState;
  result?: CarResult;
  isWinner: boolean;
  canRemove: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

export function CarSlot({ slot, state, result, isWinner, canRemove, onEdit, onRemove }: Props) {
  if (state.status === "empty") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={onEdit}
          className="group flex h-full min-h-[22rem] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface/50 p-6 text-muted transition hover:border-accent hover:bg-accent/5 hover:text-accent"
        >
          <span
            className="grid size-12 place-items-center rounded-full text-white shadow-lg transition group-hover:scale-110"
            style={{ background: carColor(slot) }}
          >
            <PlusIcon size={22} />
          </span>
          <span className="font-semibold">Add car {slot + 1}</span>
          <span className="text-xs">Search by brand, model and engine</span>
        </button>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove slot ${slot + 1}`}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <XIcon size={16} />
          </button>
        )}
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="min-h-[22rem] animate-pulse overflow-hidden rounded-2xl border border-line bg-surface" aria-busy="true">
        <div className="aspect-[16/10] bg-surface-2" />
        <div className="space-y-3 p-4">
          <div className="h-4 w-2/3 rounded bg-surface-2" />
          <div className="h-3 w-1/2 rounded bg-surface-2" />
          <div className="h-14 rounded-xl bg-surface-2" />
        </div>
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="flex min-h-[22rem] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-6 text-center">
        <AlertIcon className="text-amber-500" size={28} />
        <p className="font-medium">This car couldn&apos;t be found</p>
        <p className="text-sm text-muted">The shared link may point to a car that is no longer in the data set.</p>
        <div className="flex gap-2">
          <button type="button" onClick={onEdit} className="btn-primary">
            Choose another
          </button>
          <button type="button" onClick={onRemove} className="btn-secondary">
            Remove
          </button>
        </div>
      </div>
    );
  }

  const { car } = state;
  const brand = prettyBrand(car.brand.name);
  const years = formatYears(car.info);

  return (
    <article
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-surface shadow-sm transition animate-fade",
        isWinner ? "border-transparent ring-2" : "border-line"
      )}
      style={isWinner ? ({ "--tw-ring-color": carColor(slot) } as React.CSSProperties) : undefined}
      aria-label={`Car ${slot + 1}: ${brand} ${car.info.model}`}
    >
      <div className="h-1.5" style={{ background: carColor(slot) }} />
      <div className="relative">
        <CarPhoto
          photos={car.automobile.photos}
          alt={`${brand} ${car.info.model}`}
          className="group aspect-[16/10]"
          browsable
        />
        <span
          className="absolute left-3 top-3 grid size-7 place-items-center rounded-full text-xs font-bold text-white shadow"
          style={{ background: carColor(slot) }}
        >
          {slot + 1}
        </span>
        {result?.score != null && (
          <span
            className={cx(
              "absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow backdrop-blur",
              isWinner ? "bg-amber-400 text-amber-950" : "bg-black/55 text-white"
            )}
          >
            {isWinner && <TrophyIcon size={13} />}#{result.rank} · {Math.round(result.score)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={car.brand.logo}
            alt=""
            referrerPolicy="no-referrer"
            className="mt-0.5 size-9 shrink-0 rounded-md bg-white object-contain p-0.5 ring-1 ring-line"
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{brand}</p>
            <h3 className="truncate text-base font-semibold leading-tight" title={car.info.model}>
              {car.info.model}
            </h3>
            <p className="truncate text-xs text-muted" title={car.engine.name}>
              {[years, car.engine.name].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        <QuickStats car={car} />

        <div className="mt-auto flex gap-2 pt-1">
          <button type="button" onClick={onEdit} className="btn-secondary flex-1 !py-1.5 text-sm">
            <PencilIcon size={15} /> Change
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={canRemove ? `Remove car ${slot + 1}` : `Clear car ${slot + 1}`}
            title={canRemove ? "Remove" : "Clear"}
            className="btn-secondary !px-2.5 !py-1.5 hover:!text-red-500"
          >
            <TrashIcon size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
