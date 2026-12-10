/**
 * WELTZEIT-TAKT v1 (Rudolfs Freigabe 12.12.2026): EINHEITS-TAKT fuer
 * ALLE Weltzeit-Runden-Verbraucher.
 *
 * Rudolfs Entscheidungen (Gespraech 10.-12.12.):
 *  - Korruptions-Abbau liest künftig das Setting dotWorldTimeRoundMinutes
 *    statt der festen 900 s (der "Weltzeit-Tick" existierte schon, war
 *    aber nur an die Kraft-Symbol-DOTs gekoppelt).
 *  - EIN gemeinsamer Takt: Raster startet um MITTERNACHT (kalender-
 *    konform via dayStartOf), Schrittweite = Setting-Intervall; das erste
 *    Intervall nach Aktivierung/Setting-Wechsel kann kuerzer ausfallen
 *    (Rudolf: verschmerzbar), bei Nicht-Teilern von 24 h ist der letzte
 *    Tages-Slot entsprechend kuerzer.
 *  - Bewusste Folge der Einheitstack-Entscheidung: Setting 0 (Takt aus)
 *    = KEIN Korruptions-Abbau ueber Weltzeit; corruptionDecayEnabled
 *    (An/Aus) bleibt davon unberuehrt.
 *  - Migration: LEGACY-Anker travelLastCorruptionTime wird EINMALIG in
 *    setupTravelRuntime auf die neue Takt-Nummer ueberfuehrt.
 *  - Kampfpause des Abbaus bleibt OHNE Nachholung, DOT-Deckel (max 1
 *    Tick je Effekt je Zeit-Aenderung) bleibt, Nagend bleibt mit seinem
 *    amount x unit-Intervall aussen vor.
 *
 * Muster: funktionale Pruefung des Helfers gegen den echten travel.js-
 * Export (Muster object-engine.spec) + statische Anker (Stil sterbend).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { worldTimeRoundIndex } from "../../script/common/travel.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const travelJs = readSrc("script", "common", "travel.js");
const hooksJs = readSrc("script", "common", "hooks.js");
const itemJs = readSrc("script", "common", "item.js");

/* Funktionale Pruefung: Setting steuert der Settings-Mock (setup.mjs,
   game.__testSettings); Kalender fehlt im Mock -> secondsPerDay-Fallback
   86400 (bewusst so, identisch zur Foundry-Laufzeit ohne Kalender). */
const setTakt = (minutes) => game.__testSettings.set("symbaroum.dotWorldTimeRoundMinutes", minutes);

describe("WeltzeitTakt v1: worldTimeRoundIndex (Einheits-Takt, Rudolfs Freigabe 12.12.)", () => {
  it("Takt 15: Index 4 bei Weltzeit 3600, Index 0 an Mitternacht (Identitaet zum alten Modell bei Teilern)", () => {
    setTakt(15);
    expect(worldTimeRoundIndex(0)).toBe(0);
    expect(worldTimeRoundIndex(3600)).toBe(4);
    expect(worldTimeRoundIndex(3599)).toBe(3);
    game.__testSettings.delete("symbaroum.dotWorldTimeRoundMinutes");
  });

  it("Tagesgrenze: Weltzeit 90000 (Mitternacht + 1 h) -> Index 100 (96 Slots je Tag, Tagindex zaehlt mit)", () => {
    setTakt(15);
    expect(worldTimeRoundIndex(86400)).toBe(96);
    expect(worldTimeRoundIndex(90000)).toBe(100);
    game.__testSettings.delete("symbaroum.dotWorldTimeRoundMinutes");
  });

  it("Nicht-Teiler 7 Minuten: 23:59 -> 205, Mitternacht -> 206 (letzter Tages-Slot kuerzer, Index bleibt monoton)", () => {
    setTakt(7);
    expect(worldTimeRoundIndex(86340)).toBe(205);
    expect(worldTimeRoundIndex(86400)).toBe(206);
    game.__testSettings.delete("symbaroum.dotWorldTimeRoundMinutes");
  });

  it("Setting 0 -> null (Takt aus; bewusste Folge: dann auch KEIN Korruptions-Abbau ueber Weltzeit)", () => {
    setTakt(0);
    expect(worldTimeRoundIndex(3600)).toBeNull();
    game.__testSettings.delete("symbaroum.dotWorldTimeRoundMinutes");
    /* ungesetztes Setting (Mock liefert undefined) ebenso aus: */
    expect(game.__testSettings.get("symbaroum.dotWorldTimeRoundMinutes")).toBeUndefined();
    expect(worldTimeRoundIndex(3600)).toBeNull();
  });

  it("Helfer-Verankerung in travel.js: Mitternachts-Raster dayStartOf, Math.ceil-Slots, null-Gate", () => {
    expect(travelJs).toContain("export function worldTimeRoundIndex(worldTime)");
    const helperIdx = travelJs.indexOf("export function worldTimeRoundIndex");
    const body = travelJs.slice(helperIdx, helperIdx + 900);
    expect(body).toContain("dayStartOf(t)");
    expect(body).toContain("Math.ceil(spd / interval)");
    expect(body).toContain("if (minutes <= 0) return null;");
  });

  it("Korruptions-Abbau am Einheits-Takt: corruptionDecayMark, keine 900-s-Reste, Kampfpause und Rueckwaerts-Klemme, Erstabgleich", () => {
    const decayIdx = travelJs.indexOf("async function handleCorruptionDecay");
    expect(decayIdx).toBeGreaterThan(-1);
    const head = travelJs.slice(decayIdx, travelJs.indexOf("for (const actor", decayIdx));
    expect(head).toContain("worldTimeRoundIndex(worldTime)");
    expect(head).toContain("corruptionDecayMark");
    expect(head).toContain("if (index === null) return;");
    expect(head).toContain("const points = index - lastMark;");
    /* LEGACY-Modell (Zeitstempel + 900-s-Division) endgueltig raus: */
    expect(head).not.toContain("travelLastCorruptionTime");
    expect(head).not.toContain("elapsed");
    expect(head).not.toContain("* 900");
    /* Kampfpause ohne Nachholung: Marke wird still mitgefuehrt: */
    expect(head).toContain("if (index !== lastMark) game.settings.set('symbaroum', 'corruptionDecayMark', index);");
    /* Erstabgleich (0 = nie initialisiert) und Rueckwaerts-Klemme: */
    expect(head).toContain("if (lastMark <= 0) {");
    expect(head).toContain("if (index < lastMark) {");
  });

  it("Migration: setupTravelRuntime fuehrt den LEGACY-Anker travelLastCorruptionTime EINMALIG auf die Takt-Nummer ueber", () => {
    const setupIdx = travelJs.indexOf("export async function setupTravelRuntime");
    expect(setupIdx).toBeGreaterThan(-1);
    const migrationIdx = travelJs.indexOf("EINHEITS-TAKT-Migration", setupIdx);
    expect(migrationIdx).toBeGreaterThan(-1);
    const block = travelJs.slice(migrationIdx, travelJs.indexOf("Tageswechsel-Engine", migrationIdx));
    expect(block).toContain("travelLastCorruptionTime");
    expect(block).toContain("worldTimeRoundIndex(legacyAnchor) ?? 0");
    /* nur migrieren, wenn corruptionDecayMark noch uninitialisiert: */
    expect(block).toContain("legacyAnchor > 0 && currentMark <= 0");
  });

  it("hooks.js: alle vier Weltzeit-Hooks und BEIDE Init-Bloecke am worldTimeRoundIndex, keine Rest-Marke floor(Weltzeit/(Minuten*60))", () => {
    expect(hooksJs).toContain("worldTimeRoundIndex } from './travel.js'");
    /* genau VIER Weltzeit-Hooks am Einheits-Takt (Sterbend, A28-DOT,
       A29-Maintain-Reminder seit WeltzeitAblauf v1 Baustein 2, MM2);
       Option B (10.12.2026): Zaehlung von 3 auf 4 nachgezogen. Das
       Verhalten der Hooks prueft weltzeit-hooks.spec.mjs. */
    const hookMark = "const mark = worldTimeRoundIndex(worldTime);";
    expect(hooksJs.split(hookMark).length - 1).toBe(4);
    expect(hooksJs.split("if (mark === null) return;").length - 1).toBe(4);
    /* A29-Hook explizit (Guard-Key-Zeile steht nur dort): */
    const a29Idx = hooksJs.indexOf("const last = Number(game.settings.get('symbaroum', 'a29LastWorldtimeReminder') ?? 0);");
    expect(a29Idx).toBeGreaterThan(-1);
    expect(hooksJs.slice(a29Idx - 700, a29Idx)).toContain(hookMark);
    /* Sterbend- Weltzeit-Hook explizit (Kampf-Gewinn-Frueh-Return davor): */
    const sterbendIdx = hooksJs.indexOf("Hooks.on('updateWorldTime'", hooksJs.indexOf("const sterbendWorldTimeRequestSeen = new Set();"));
    const sterbend = hooksJs.slice(sterbendIdx, sterbendIdx + 800);
    expect(sterbend).toContain(hookMark);
    /* A28-DOT-Hook: Marke mit null-Gate vor dem Marken-Setting: */
    const a28Idx = hooksJs.indexOf("a28DotLastWorldTimeMark')) || 0;", hooksJs.indexOf("dotWorldTimePausedNotice"));
    expect(a28Idx).toBeGreaterThan(-1);
    const a28 = hooksJs.slice(a28Idx - 700, a28Idx + 100);
    expect(a28).toContain(hookMark);
    expect(a28).toContain("if (mark === null) return;");
    /* MM2-Weltzeit-Hook: Marke mit null-Gate vor dem MM2-Marken-Setting
       (die Zeile "const last = ... mm2TurnWorldTimeMark ..." steht NUR im Hook): */
    const mm2Idx = hooksJs.indexOf("const last = Number(game.settings.get('symbaroum', 'mm2TurnWorldTimeMark')) || 0;");
    expect(mm2Idx).toBeGreaterThan(-1);
    const mm2 = hooksJs.slice(mm2Idx - 700, mm2Idx + 100);
    expect(mm2).toContain(hookMark);
    /* Init-Bloecke nach der Registrierung (OHNE Sofort-Tick, null-sicher): */
    expect(hooksJs).toContain("const _initMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);");
    expect(hooksJs).toContain("const _mm2InitMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);");
    expect(hooksJs).toContain("if (_initMark !== null &&");
    expect(hooksJs).toContain("if (_mm2InitMark !== null &&");
    /* altes Markmodell flächig raus: */
    expect(hooksJs).not.toContain("Math.floor(Number(worldTime ?? 0) / (minutes * 60))");
    expect(hooksJs).not.toContain("Math.floor(Number(game.time?.worldTime ?? 0) / (_initMinutes * 60))");
  });

  it("item.js: Troll-/Sturmpfeil-Rundenschluessel und Netzschuetzen-Magazin am Einheits-Takt, keine Rest-Marke floor(game.time.worldTime/(minutes*60))", () => {
    expect(itemJs).toContain('worldTimeRoundIndex } from "./travel.js";');
    const trollIdx = itemJs.indexOf("function trollRerollRoundKey() {");
    const troll = itemJs.slice(trollIdx, trollIdx + 300);
    expect(troll).toContain('worldTimeRoundIndex(game.time?.worldTime ?? 0)');
    expect(troll).toContain('mark === null ? null : "w" + mark');
    const stormIdx = itemJs.indexOf("function stormArrowRoundKey() {");
    const storm = itemJs.slice(stormIdx, stormIdx + 300);
    expect(storm).toContain('mark === null ? null : "w" + mark');
    /* Netzschuetzen (B1.1): wtMark aus dem Einheits-Takt, Takt-aus-Rueckfall bleibt: */
    const webIdx = itemJs.indexOf("Ohne Kampf: Weltzeit-Fenster");
    const web = itemJs.slice(webIdx, webIdx + 500);
    expect(web).toContain("worldTimeRoundIndex(game.time?.worldTime ?? 0)");
    expect(web).toContain("if (wtMark !== null) {");
    /* altes Markmodell flächig raus: */
    expect(itemJs).not.toContain("Math.floor(game.time.worldTime / (minutes * 60))");
    expect(itemJs).not.toContain("Math.floor(Number(game.time?.worldTime ?? 0) / (wtMinutes * 60))");
  });
});
