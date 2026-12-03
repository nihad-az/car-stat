import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanModelName, extractYears, prettyBrand } from "./names";
import {
  parseConsumption,
  parseCylinders,
  parsePower,
  parseSpecs,
  parseTorque,
  parseWeight,
} from "./parse";
import { presetById } from "./presets";
import { compareCars } from "./scoring";
import { buildCompareQuery, parseCompareParams } from "./share";
import type { Car, Engine } from "./types";
import { formatValue } from "./units";

describe("parsers", () => {
  it("reads hp and falls back to kW", () => {
    assert.equal(parsePower("213.3 Kw @ 6200 Rpm\r\n290 Hp @ 6200 Rpm\r\n286 Bhp @ 6200 Rpm"), 290);
    assert.equal(Math.round(parsePower("100 Kw @ 5000 Rpm")!), 134);
    assert.equal(parsePower("500.1 Kw (680 Hp)"), 680);
    assert.equal(parsePower(undefined), null);
  });

  it("reads Nm and converts lb-ft", () => {
    assert.equal(parseTorque("267 Lb-Ft @ 4700 Rpm\r\n362 Nm @ 4700 Rpm"), 362);
    assert.equal(Math.round(parseTorque("100 Lb-Ft @ 3000 Rpm")!), 136);
  });

  it("reads kg and thousands separators", () => {
    assert.equal(parseWeight("4001 Lbs (1815 Kg)"), 1815);
    assert.equal(parseWeight("4,001 Lbs (1,815 Kg)"), 1815);
  });

  it("treats 0 L/100km (plug-in hybrids) as missing", () => {
    assert.equal(parseConsumption("21 Mpg Us (11.2 L/100Km)"), 11.2);
    assert.equal(parseConsumption("Infinity Mpg Us (0 L/100Km)"), null);
  });

  it("parses cylinder layouts", () => {
    assert.deepEqual(parseCylinders("V6"), { count: 6, layout: "V" });
    assert.deepEqual(parseCylinders("L4"), { count: 4, layout: "Inline" });
    assert.deepEqual(parseCylinders("H6"), { count: 6, layout: "Flat" });
  });

  it("finds weight in 'Weight Specs' (the old code looked in 'Dimensions')", () => {
    const specs = parseSpecs({
      specs: {
        "Engine Specs": { "Power:": "290 Hp @ 6200 Rpm" },
        "Weight Specs": { "Unladen Weight:": "4001 Lbs (1815 Kg)" },
      },
    });
    assert.equal(specs.weightKg, 1815);
    assert.equal(specs.powerToWeightHpT, 160);
  });
});

describe("names", () => {
  it("cleans scraper noise, years and brand", () => {
    assert.equal(cleanModelName("AC  Aceca 1998-2000 Photos, engines &amp; full specs ", "AC"), "Aceca");
    assert.equal(cleanModelName("2025 BMW M3 Sedan Photos, engines &amp; full specs ", "BMW"), "M3 Sedan");
    assert.equal(
      cleanModelName("MERCEDES BENZ C-Class 2021-Present Photos, engines &amp; full specs", "MERCEDES BENZ"),
      "C-Class"
    );
  });

  it("keeps numeric model names like 'Peugeot 2008'", () => {
    const raw = "PEUGEOT 2008 2019-Present Photos, engines &amp; full specs";
    assert.equal(cleanModelName(raw, "PEUGEOT"), "2008");
    assert.deepEqual(extractYears(raw, 2026), { startYear: 2019, endYear: 2026, current: true });
    assert.equal(cleanModelName("2011Toyota Innova Photos, engines &amp; full specs", "TOYOTA"), "Innova");
  });

  it("extracts years including 'Present'", () => {
    assert.deepEqual(extractYears("X 2020-Present Photos", 2026), { startYear: 2020, endYear: 2026, current: true });
    assert.deepEqual(extractYears("X 1998-2000", 2026), { startYear: 1998, endYear: 2000, current: false });
  });

  it("prettifies brand names", () => {
    assert.equal(prettyBrand("ALFA ROMEO"), "Alfa Romeo");
    assert.equal(prettyBrand("BMW"), "BMW");
    assert.equal(prettyBrand("Lucid Motors"), "Lucid Motors");
  });
});

const fakeCar = (id: number, specs: Engine["specs"], year: number): Car => {
  const engine = { id, automobile_id: id, name: `E${id}`, specs };
  return {
    ref: { brandId: 1, automobileId: id, engineId: id },
    brand: { id: 1, name: "TEST", logo: "", url: "" },
    automobile: { id, brand_id: 1, name: `Car ${year}`, photos: [], url: "" },
    engine,
    info: { model: `Car ${id}`, startYear: year, endYear: year, current: false },
    specs: parseSpecs(engine),
  };
};

describe("scoring", () => {
  const fast = fakeCar(1, {
    "Engine Specs": { "Power:": "400 Hp @ 6000 Rpm", "Torque:": "500 Nm @ 3000 Rpm" },
    "Performance Specs": { "Acceleration 0-62 Mph (0-100 Kph):": "4.0 S" },
    "Fuel Economy (Nedc)": { "Combined:": "20 Mpg Us (11.8 L/100Km)" },
  }, 2020);
  const frugal = fakeCar(2, {
    "Engine Specs": { "Power:": "150 Hp @ 6000 Rpm", "Torque:": "250 Nm @ 3000 Rpm" },
    "Performance Specs": { "Acceleration 0-62 Mph (0-100 Kph):": "8.5 S" },
    "Fuel Economy (Nedc)": { "Combined:": "50 Mpg Us (4.7 L/100Km)" },
  }, 2020);

  it("is proportional rather than winner-takes-all", () => {
    const nearlyAsFast = fakeCar(3, {
      "Engine Specs": { "Power:": "395 Hp @ 6000 Rpm" },
    }, 2020);
    const result = compareCars([fast, nearlyAsFast], presetById("performance"));
    const power = result.metrics.find((m) => m.key === "power")!;
    assert.equal(power.scores[0], 100);
    assert.ok(power.scores[1]! > 98, `expected ~99, got ${power.scores[1]}`);
  });

  it("lets the preset decide the winner", () => {
    assert.equal(compareCars([fast, frugal], presetById("performance")).winner, 0);
    assert.equal(compareCars([fast, frugal], presetById("economy")).winner, 1);
  });

  it("ranks identical cars as a tie", () => {
    const result = compareCars([fast, fakeCar(9, fast.engine.specs, 2020)], presetById("balanced"));
    assert.equal(result.winner, null);
    assert.deepEqual(result.cars.map((c) => c.rank), [1, 1]);
  });

  it("doesn't reward missing data", () => {
    // Same car, but one copy lacks its (excellent) acceleration figure.
    const blank = { ...fast.engine.specs, "Performance Specs": {} };
    const result = compareCars([fast, fakeCar(8, blank, 2020), frugal], presetById("balanced"));
    assert.ok(result.cars[0].score! > result.cars[1].score!);
    assert.ok(result.cars[1].coverage < 1);
  });

  it("ignores metrics that fewer than two cars have", () => {
    const result = compareCars([fast, frugal], presetById("balanced"));
    assert.ok(result.metrics.find((m) => m.key === "cargo")!.scores.every((s) => s === null));
  });
});

describe("share", () => {
  it("round-trips slots and preset", () => {
    const query = buildCompareQuery({
      slots: [{ brandId: 1, automobileId: 2, engineId: 3 }, null, { brandId: 4, automobileId: 5, engineId: 6 }],
      preset: "economy",
    });
    assert.equal(query, "?cars=1.2.3,,4.5.6&p=economy");
    const back = parseCompareParams(new URLSearchParams(query));
    assert.equal(back.preset, "economy");
    assert.deepEqual(back.slots[0], { brandId: 1, automobileId: 2, engineId: 3 });
    assert.equal(back.slots[1], null);
  });

  it("rejects junk and pads to two slots", () => {
    const back = parseCompareParams(new URLSearchParams("cars=abc&p=nope"));
    assert.deepEqual(back.slots, [null, null]);
    assert.equal(back.preset, "balanced");
  });
});

describe("units", () => {
  it("formats metric and imperial", () => {
    assert.equal(formatValue("speed", 250, "metric"), "250 km/h");
    assert.equal(formatValue("speed", 250, "imperial"), "155 mph");
    assert.equal(formatValue("consumption", 11.2, "imperial"), "21.0 mpg");
    assert.equal(formatValue("mass", 1815, "metric"), "1,815 kg");
    assert.equal(formatValue("power", null, "metric"), "—");
  });
});
