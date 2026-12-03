"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import type { UnitSystem } from "@/lib/units";
import { usePreferences } from "../providers/Preferences";
import { GaugeIcon, MoonIcon, SunIcon } from "../ui/icons";
import { Segmented } from "../ui/Segmented";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/compare", label: "Compare" },
];

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme, units, setUnits } = usePreferences();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/80 backdrop-blur-lg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-brand text-white">
            <GaugeIcon size={18} />
          </span>
          <span>
            Car<span className="text-accent">Stat</span>
          </span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  active ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
                  item.href === "/" && "hidden sm:block"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Segmented<UnitSystem>
            label="Units"
            size="sm"
            value={units}
            onChange={setUnits}
            options={[
              {
                value: "metric",
                label: (
                  <>
                    <span className="sm:hidden">km</span>
                    <span className="hidden sm:inline">Metric</span>
                  </>
                ),
                title: "Metric: km/h, L/100km, kg",
              },
              {
                value: "imperial",
                label: (
                  <>
                    <span className="sm:hidden">mi</span>
                    <span className="hidden sm:inline">Imperial</span>
                  </>
                ),
                title: "Imperial: mph, mpg, lb",
              },
            ]}
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:text-fg"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
    </header>
  );
}
