"use client";

import { useRef } from "react";
import { cx } from "@/lib/cx";

type Option<T extends string> = { value: T; label: React.ReactNode; title?: string };

type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  /** Lay options out as a 2-column grid on small screens instead of one row. */
  wrapOnMobile?: boolean;
  className?: string;
};

/** Radio group styled as a segmented control; arrow keys move between options. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
  wrapOnMobile = false,
  className,
}: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (from: number, step: number) => {
    const next = (from + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        "rounded-xl border border-line bg-surface-2 p-1",
        wrapOnMobile ? "grid grid-cols-2 gap-1 sm:inline-flex sm:gap-0" : "inline-flex",
        className
      )}
    >
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            title={option.title}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(index, 1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(index, -1);
              }
            }}
            className={cx(
              "rounded-lg font-medium whitespace-nowrap transition",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm",
              checked
                ? "bg-surface text-fg shadow-sm ring-1 ring-line"
                : "text-muted hover:text-fg"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
