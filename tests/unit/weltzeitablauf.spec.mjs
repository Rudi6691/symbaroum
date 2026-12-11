/**
 * WELTZEITABLAUF v1 (Rudolfs Bau-Freigabe 12.12.2026, voller Umfang):
 * Wirkungs-DAUERN laufen ueber Weltzeit ab + Maintain-Reminder am
 * Einheits-Takt.
 *
 * Rudolfs Entscheidungen (Auswahlrunde 12.12.):
 *  - PROPORTIONAL: verstrichene Weltzeit-Takte = Ablauf-Punkte (Muster
 *    Korruptions-Abbau, KEIN DOT-Deckel): +8 h bei Dauer 3 Runden =
 *    sofort abgelaufen.
 *  - BEIDE Zaehler: durationRounds (Runden-Uhr) UND turnEndRounds
 *    (A34-Zugende-Uhr, z. B. Elixier-DOTs), je -points.
 *  - Eigene Marke a28ExpiryWorldTimeMark, im Kampf STILL mitgefuehrt:
 *    Kampfrunden haben die Dauern bereits abgebaut, die Weltzeit darf
 *    die Kampfzeit nicht doppelt belasten.
 *  - Kampfpfad unveraendert (tick-then-expiry bleibt Autoritaet im
 *    Kampf, Bestandsschutz).
 *  - Baustein 2: A29-Maintain-Reminder auf worldTimeRoundIndex; bei
 *    Standard-Setting 15 identische Nummerierung zum alten festen
 *    15-Min-Modell, KEINE Migration; Setting 0 = kein Reminder.
 *
 * Muster: statische Anker (Stil sterbend/geistform - hooks.js ist im
 * Harness nicht ladbar); die Takt-Mathe deckt worldtime-takt.spec.mjs ab.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { worldTimeTickPasses } from "../../script/common/travel.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const hooksJs = readSrc("script", "common", "hooks.js");

describe("WeltzeitAblauf v1: Wirkungs-DAUERN ueber Weltzeit + Maintain-Reminder am Einheits-Takt", () => {
  it("Registrierung + Init der Ablauf-Marke a28ExpiryWorldTimeMark (null-sicher, OHNE Sofort-Ablauf)", () => {
    expect(hooksJs).toContain("game.settings.register('symbaroum', 'a28ExpiryWorldTimeMark', {");
    const regIdx = hooksJs.indexOf("game.settings.register('symbaroum', 'a28ExpiryWorldTimeMark', {");
    const reg = hooksJs.slice(regIdx, regIdx + 400);
    expect(reg).toContain("config: false");
    expect(reg).toContain("type: Number");
    /* Init NUR nach Registrierung, null-gated, 0 = noch nie initialisiert
       (Muster a28DotLastWorldTimeMark): */
    expect(hooksJs).toContain("const _expiryInitMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);");
    expect(hooksJs).toContain("if (_expiryInitMark !== null &&");
    expect(hooksJs).toContain("game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', _expiryInitMark);");
  });

  it("A28-Weltzeit-Hook: Ablauf-Marke wird gelesen, im Kampf STILL mitgefuehrt (keine Doppelbelastung)", () => {
    const hookIdx = hooksJs.indexOf("const dotWorldTimePausedNotice = new Set();");
    expect(hookIdx).toBeGreaterThan(-1);
    const hook = hooksJs.slice(hookIdx, hookIdx + 5200); // v1.1: Fenster erweitert (tickPassesFor-Block)
    expect(hook).toContain("const expiryLast = Number(game.settings.get('symbaroum', 'a28ExpiryWorldTimeMark')) || 0;");
    /* Kampf-Zweig: Marke still mitfuehren VOR dem Pausen-Hinweis-Guard: */
    const combatIdx = hook.indexOf("if (game.combat?.active) {");
    expect(combatIdx).toBeGreaterThan(-1);
    const carryIdx = hook.indexOf("if (expiryLast !== mark) game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', mark);");
    expect(carryIdx).toBeGreaterThan(combatIdx);
    expect(carryIdx).toBeLessThan(hook.indexOf("const noticeKey = `paused:${mark}`;"));
  });

  it("A28-Weltzeit-Hook: PROPORTIONALER Ablauf (Punkte = Takt-Differenz), Erstabgleich und Rueckwaerts-Klemme ohne Ablauf", () => {
    const hookIdx = hooksJs.indexOf("const dotWorldTimePausedNotice = new Set();");
    const hook = hooksJs.slice(hookIdx, hookIdx + 5200); // v1.1: Fenster erweitert (tickPassesFor-Block)
    expect(hook).toContain("let expiryPoints = 0;");
    expect(hook).toContain("if (expiryLast <= 0) {");
    expect(hook).toContain("} else if (mark < expiryLast) {");
    expect(hook).toContain("expiryPoints = mark - expiryLast;");
    /* Ablauf je Aktor NUR bei Punkten > 0 und NACH dem Tick-Kern: */
    const tickIdx = hook.indexOf("await a28TickActorDotEffects(actor, token.name");
    expect(tickIdx).toBeGreaterThan(-1);
    const expiryCallIdx = hook.indexOf("if (expiryPoints > 0) await a28WorldTimeExpiry(actor, expiryPoints);");
    expect(expiryCallIdx).toBeGreaterThan(tickIdx);
  });

  it("a28WorldTimeExpiry: BEIDE Zaehler proportional, batched, genau ein Zaehler je Effekt, KEIN duration.value-Rueckschreibweg", () => {
    const fnIdx = hooksJs.indexOf("async function a28WorldTimeExpiry(actor, points) {");
    expect(fnIdx).toBeGreaterThan(-1);
    const fn = hooksJs.slice(fnIdx, fnIdx + 1500);
    /* Rudolfs Entscheidung: durationRounds UND turnEndRounds, je -points: */
    expect(fn).toContain("for (const counter of ['durationRounds', 'turnEndRounds']) {");
    expect(fn).toContain("Math.max(0, Number(fd[counter]) - points)");
    /* genau EIN Zaehler je Effekt (kein Doppelabtrag bei Doppel-Zaehlern): */
    expect(fn).toContain("break; // je Effekt GENAU EIN Zaehler fortschreiben (kein Doppelabtrag)");
    /* batched Muster tick-then-expiry: */
    expect(fn).toContain("updateEmbeddedDocuments('ActiveEffect', effectUpdates)");
    expect(fn).toContain("deleteEmbeddedDocuments('ActiveEffect', expireIds)");
    /* Elixiere v1.4.1-Lernweis: KEIN Rueckschreibweg auf die Core-Dauer: */
    expect(fn).not.toContain("duration.value");
    expect(fn).not.toContain("duration.seconds");
  });

  it("Kampfpfad unveraendert (Bestandsschutz): tick-then-expiry bleibt Autoritaet im Kampf", () => {
    /* A28-Kampfpfad: -1 je Kampfrunde bleibt, wie vor WeltzeitAblauf v1: */
    expect(hooksJs).toContain("const remaining = Math.max(0, Number(fd.durationRounds) - 1);");
    /* A34-Zugende-Pfad: -1 je Zugende bleibt: */
    expect(hooksJs).toContain("Math.max(0, Number(fd.turnEndRounds) - 1)");
    /* der Kampfpfad dekrementiert weiter GENAU EINEN Zaehler ohne die
       Weltzeit-Funktion zu nutzen: */
    const fnIdx = hooksJs.indexOf("async function a28WorldTimeExpiry(actor, points) {");
    const combatHookIdx = hooksJs.indexOf("await a28TickActorDotEffects(actor, combatant.token?.name");
    expect(combatHookIdx).toBeGreaterThan(-1);
    expect(combatHookIdx).toBeLessThan(fnIdx);
  });

  it("A29-Maintain-Reminder am EINHEITS-TAKT (Baustein 2): worldTimeRoundIndex + null-Gate, kein SLICE-Rest, Klemme und Guard-Key bleiben", () => {
    /* Option B (10.12.2026): Anker an die Number(...)-Klammerung der
       Marke angepasst (Code liest Number(get(...) ?? 0)). */
    const hookIdx = hooksJs.indexOf("const last = Number(game.settings.get('symbaroum', 'a29LastWorldtimeReminder') ?? 0);");
    expect(hookIdx).toBeGreaterThan(-1);
    const hook = hooksJs.slice(hookIdx - 1500, hookIdx + 2200);
    expect(hook).toContain("const mark = worldTimeRoundIndex(worldTime);");
    expect(hook).toContain("if (mark === null) return;");
    /* Kampf-Frueh-Return bleibt: */
    expect(hook).toContain("if (game.combat?.active) return;");
    /* Guard-Key je Takt-Nummer + Akteur + Kraft bleibt: */
    expect(hook).toContain("const guardKey = `worldtime:${mark}:${actor.id}:${group.abilityRef}`;");
    /* altes festes Modell flaechig raus: */
    expect(hooksJs).not.toContain("const SLICE = 15 * 60;");
    expect(hooksJs).not.toContain("Number(worldTime ?? 0) / SLICE");
    /* Registration-Kommentar auf Einheits-Takt umgeschrieben: */
    expect(hooksJs).toContain("hint: 'Technical marker for the world-time maintain reminder (unified takt).'");
  });

  it("v2.14-Grenze abgeloest: Dauern-Ablauf dokumentiert, alte kampfgebunden-Formulierung raus", () => {
    const commentIdx = hooksJs.indexOf("WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12.,\n   loest die v2.14-Grenze ab)");
    expect(commentIdx).toBeGreaterThan(-1);
    expect(hooksJs).not.toContain("bleiben kampfgebunden: dieser Pfad ruft NUR den Tick-Kern");
    /* Mitternachts-Verankerung der Ablauf-Logik am Einheits-Takt: */
    expect(hooksJs).toContain("a28WorldTimeExpiry je Aktor nach");
  });
});

/**
 * WELTZEITABLAUF v1.1 (Rudolfs Freigabe 11.12.2026, Testpunkt 4a):
 * Ein DOT tickt bei einem Weltzeit-Sprung so oft, wie Runden vergangen
 * sind, hoechstens so oft, wie er noch Laufzeit hat. Rudolfs Antworten:
 * F1a DOTs ohne Laufzeit weiter genau 1 Tick; F2a EINE Sammelkarte je
 * Aktor; F3a Zaehigkeit 0 beendet die weiteren Durchlaeufe.
 */
describe("WeltzeitAblauf v1.1: N Ticks je vergangener Weltzeit-Runde", () => {
  it("worldTimeTickPasses: min(Runden, Restlaufzeit), ohne Laufzeit 1, immer mindestens 1", () => {
    /* Dauer 3, +8 h bei Setting 15 = 32 Runden -> genau 3 Ticks: */
    expect(worldTimeTickPasses(3, 32)).toBe(3);
    /* Dauer 5, 2 Runden -> 2 Ticks (Rest laeuft ueber den Ablauf weiter): */
    expect(worldTimeTickPasses(5, 2)).toBe(2);
    /* F1a: ohne Laufzeit genau 1 Tick, egal wie gross der Sprung: */
    expect(worldTimeTickPasses(null, 32)).toBe(1);
    expect(worldTimeTickPasses(undefined, 32)).toBe(1);
    /* Erstabgleich/Klemme/erster Schub nach Kampfende (Punkte 0): 1 Tick wie bisher: */
    expect(worldTimeTickPasses(3, 0)).toBe(1);
    expect(worldTimeTickPasses(3, -4)).toBe(1);
    /* Randfall Zaehler 0 oder kaputt: 1 Tick wie bisher, nie 0 oder NaN: */
    expect(worldTimeTickPasses(0, 5)).toBe(1);
    expect(worldTimeTickPasses("abc", 5)).toBe(1);
    /* String-Zaehler aus flagData: */
    expect(worldTimeTickPasses("4", 10)).toBe(4);
  });

  it("Weltzeit-Hook: Durchlaeufe aus den ABLAUF-Punkten (nicht aus der DOT-Marke), Zaehler wie der Ablauf", () => {
    const hookIdx = hooksJs.indexOf("const dotWorldTimePausedNotice = new Set();");
    const hook = hooksJs.slice(hookIdx, hookIdx + 6000);
    expect(hook).toContain("return worldTimeTickPasses(fd.durationRounds ?? fd.turnEndRounds, expiryPoints);");
    /* Funktion steht VOR dem Aktor-Durchlauf, Ablauf-Punkte sind dann berechnet: */
    const passesIdx = hook.indexOf("const tickPassesFor = (e) => {");
    expect(passesIdx).toBeGreaterThan(hook.indexOf("expiryPoints = mark - expiryLast;"));
    expect(hook).toContain("await a28TickActorDotEffects(actor, token.name ?? actor.token?.name ?? actor.name ?? '', tickPassesFor);");
    /* Import aus dem Takt-Modul: */
    expect(hooksJs).toContain("import { worldTimeTickPasses } from './travel.js';");
  });

  it("Tick-Kern: Durchlaeufe mit laufender Zaehigkeit, EINE Karte (F2a), Stopp bei Zaehigkeit 0 (F3a), Kampfpfad 1 Durchlauf", () => {
    const fnIdx = hooksJs.indexOf("async function a28TickActorDotEffects(actor, victimName, passesFor = null) {");
    expect(fnIdx).toBeGreaterThan(-1);
    const fn = hooksJs.slice(fnIdx, hooksJs.indexOf("/* A28 Kampfpfad: Zugbeginn", fnIdx));
    /* ohne passesFor genau EIN Durchlauf (Kampfpfad): */
    expect(fn).toContain("const passCount = (e) => (typeof passesFor === 'function' ? passesFor(e) : 1);");
    expect(fn).toContain("for (let pass = 1; pass <= maxPasses; pass++) {");
    /* F3a: */
    expect(fn).toContain("if (pass > 1 && runningToughness <= 0) break;");
    /* Heil-Sperre gegen die LAUFENDE Zaehigkeit je Durchlauf: */
    expect(fn).toContain("const suppressHeal = runningToughness <= 0 || (runningToughness >= toughMax && !hasToughnessDamageSource);");
    /* Restlaufzeit-Anzeige zaehlt die Durchlaeufe mit: */
    expect(fn).toContain("const remaining = Number(displayRounds) - pass;");
    /* Kopfzeile nur bei mehreren Durchlaeufen: */
    expect(fn).toContain("if (maxPasses > 1) lines.push(game.i18n.format('COMBAT.DOT_WORLDTIME_PASS', { count: pass }));");
    /* EIN batched Update mit dem Ergebnis der Durchlaeufe, EINE Karte: */
    expect(fn).toContain("updateData['system.health.toughness.value'] = runningToughness;");
    expect(fn.split("await ChatMessage.create(chatData);").length - 1).toBe(1);
    /* Kampfpfad ruft den Kern weiter OHNE passesFor: */
    expect(hooksJs).toContain("const dotEffects = await a28TickActorDotEffects(actor, combatant.token?.name ?? actor.token?.name ?? actor.name);");
  });
});
