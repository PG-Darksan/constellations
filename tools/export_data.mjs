#!/usr/bin/env node
/**
 * Export structured astronomy & constellation data from astronomy.js and data.js
 * into tools/sky_data.json for deterministic Python HD video generation.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const sandbox = { window: {}, console, Math, Date, Number, String, Array, Object, Boolean, Infinity, NaN, isNaN, isFinite };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

vm.runInContext(fs.readFileSync(path.join(rootDir, "astronomy.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(rootDir, "data.js"), "utf8"), sandbox);

const ASTRO = sandbox.window.ASTRO;
const SKY_DATA = sandbox.window.SKY_DATA;

// Extract planet metadata by running getPlanets at a fixed reference epoch
const refDate = new Date("2026-12-15T12:00:00Z"); // 21:00 JST
const planets = ASTRO.getPlanets(refDate, 35.6762, 139.6503).map((p) => ({
  id: p.id,
  nameJa: p.nameJa,
  nameEn: p.nameEn,
  symbol: p.symbol,
  color: p.color,
  mag: p.mag,
  tip: p.tip
}));

const brightStars = SKY_DATA.ALL_NAMED_STARS
  .filter((s) => s.mag <= 1.50)
  .sort((a, b) => a.mag - b.mag)
  .map((s, idx) => ({ ...s, rank: idx + 1 }));

const payload = {
  specColors: SKY_DATA.SPEC_COLORS,
  constellations: SKY_DATA.CONSTELLATIONS,
  fieldStars: SKY_DATA.FIELD_STARS,
  asterisms: SKY_DATA.ASTERISMS,
  deepSkyObjects: SKY_DATA.DEEP_SKY_OBJECTS,
  monthlyCalendar: SKY_DATA.MONTHLY_CALENDAR,
  quizQuestions: SKY_DATA.QUIZ_QUESTIONS,
  starById: SKY_DATA.STAR_BY_ID,
  brightStars,
  planets,
  galacticPoints: ASTRO.GALACTIC_POINTS,
  eclipticPoints: ASTRO.ECLIPTIC_POINTS,
  japanLocations: ASTRO.JAPAN_LOCATIONS
};

const outPath = path.join(__dirname, "sky_data.json");
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
console.log(
  `Exported sky_data.json: ${payload.constellations.length} constellations, ` +
  `${payload.asterisms.length} asterisms, ${payload.monthlyCalendar.length} months, ` +
  `${payload.deepSkyObjects.length} DSOs, ${payload.brightStars.length} bright stars, ` +
  `${payload.planets.length} planets, ${payload.quizQuestions.length} quizzes.`
);
