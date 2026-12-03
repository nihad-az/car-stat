"use client";

import { forwardRef, useEffect, useId, useMemo, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "./icons";

export type ComboOption = {
  value: number;
  label: string;
  /** Secondary text on the right (e.g. years, hp). */
  meta?: string;
  /** Extra words to match when searching. */
  keywords?: string;
};

type Props = {
  label: string;
  options: ComboOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  hint?: string;
};

const MAX_VISIBLE = 300;

const tokenize = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Every typed word must start a word in the label, meta or keywords, so
 * "911 turbo s" finds "911 Turbo S" but not "911 Turbo".
 */
const matches = (option: ComboOption, words: string[]) => {
  const tokens = tokenize(`${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`);
  return words.every((w) => tokens.some((t) => t.startsWith(w)));
};

/**
 * Searchable select following the WAI-ARIA combobox pattern: the text box
 * filters the list, arrow keys move, Enter picks, Escape closes.
 */
export const Combobox = forwardRef<HTMLInputElement, Props>(function Combobox(
  { label, options, value, onChange, placeholder, disabled = false, loading = false, hint },
  ref
) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const words = tokenize(query);
    return words.length ? options.filter((o) => matches(o, words)) : options;
  }, [options, query]);
  const visible = filtered.slice(0, MAX_VISIBLE);

  // Keep the highlighted option in view while navigating with the keyboard.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const openList = () => {
    if (disabled || loading) return;
    const index = selected ? Math.max(0, filtered.indexOf(selected)) : 0;
    setActive(index);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const pick = (option: ComboOption) => {
    onChange(option.value);
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) return openList();
        setActive((i) => Math.min(i + 1, visible.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActive(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActive(visible.length - 1);
        }
        break;
      case "Enter":
        if (open && visible[active]) {
          e.preventDefault();
          pick(visible[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          e.stopPropagation(); // don't close a surrounding dialog
          close();
        }
        break;
      case "Tab":
        close();
        break;
    }
  };

  const shownText = open ? query : selected?.label ?? "";
  const activeId = open && visible[active] ? `${id}-opt-${visible[active].value}` : undefined;

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        <span>{label}</span>
        {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      </label>

      <div
        className={cx(
          "group relative flex items-center rounded-xl border bg-surface transition",
          "focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15",
          disabled ? "cursor-not-allowed opacity-50" : "border-line hover:border-accent/60"
        )}
      >
        <SearchIcon size={16} className="pointer-events-none absolute left-3 text-muted" />
        <input
          ref={ref}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={shownText}
          placeholder={loading ? "Loading…" : selected?.label ?? placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={openList}
          onClick={openList}
          onBlur={close}
          onKeyDown={onKeyDown}
          className="h-11 w-full min-w-0 rounded-xl bg-transparent pl-9 pr-16 text-[15px] outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <div className="absolute right-2 flex items-center gap-0.5">
          {loading && (
            <span className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          )}
          {selected && !loading && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Clear ${label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onChange(null)}
              className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
            >
              <XIcon size={14} />
            </button>
          )}
          <ChevronDownIcon
            size={16}
            className={cx("text-muted transition-transform", open && "rotate-180")}
          />
        </div>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          // Keep focus in the input while clicking options.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-auto overscroll-contain rounded-xl border border-line bg-surface p-1 shadow-xl shadow-black/10 animate-pop"
        >
          {visible.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">No matches for “{query}”</li>
          ) : (
            visible.map((option, index) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  id={`${id}-opt-${option.value}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onMouseMove={() => setActive(index)}
                  onClick={() => pick(option)}
                  className={cx(
                    "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm",
                    index === active && "bg-surface-2",
                    isSelected && "font-semibold text-accent"
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.meta && (
                    <span className="shrink-0 text-xs tabular-nums text-muted">{option.meta}</span>
                  )}
                  <CheckIcon size={14} className={cx("shrink-0", !isSelected && "invisible")} />
                </li>
              );
            })
          )}
          {filtered.length > MAX_VISIBLE && (
            <li className="px-3 py-2 text-center text-xs text-muted">
              Showing {MAX_VISIBLE} of {filtered.length}. Keep typing to narrow down.
            </li>
          )}
        </ul>
      )}
    </div>
  );
});
