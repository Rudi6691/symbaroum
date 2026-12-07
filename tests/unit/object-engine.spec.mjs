/**
 * Suite MM-2a Commit 1: Objekt-Engine (Rudolfs Bau-Freigabe 05.12.2026,
 * RAW "Schaden an Gebaeuden", APG, Vault-Abgleich 05.12.).
 *
 * Umsetzung nach den genehmigten Entscheidungen (Option A: Monster-Actor
 * mit Objekt-Kennzeichen, KEIN eigener Actor-Typ):
 *  - (1) isObjectActor: nur Monster MIT system.isObject.
 *  - (2) getObjectBreakpoint: explizites Tabellenfeld, sonst halbe
 *    Zaehigkeit (RAW-Formel).
 *  - (3) objectDamageNextState: Rundensumme je Kampfrunde - Schaden
 *    summiert, Rundenwechsel startet bei 0, Heilung summiert NICHT und
 *    setzt NICHT zurueck (RAW: "den ganzen Schaden in dieser Runde").
 *  - (4) objectBreakpointExceeded: strikt groesser, 0 blockiert nie.
 *  - (5) applyObjectToughnessChange (Buchungspfad, GM-Anwenden-Karte):
 *    Buchung + Rundensumme + Bruchpunkt-Zerstoerung + Bresche 1W4 bei
 *    Zaehigkeit 0, KEIN Tot-Overlay/kein Sterbend (Guard im Hooks-Pfad),
 *    Zaehigkeits-Klemme 0..max.
 *
 * Muster: bind-frame.spec.mjs (Proto-Actor, Mock-Luecken hier schliessen).
 *
 * Paket-2 v1 (Rudolfs Baufreigabe 07.12.): BW1 Gate-Matrix (true/"true"/
 * "flexible" als Objekt, String-Verneinungen nicht), BW3 Runden-SCHLUESSEL
 * statt numerischer Runde ("c4" aktiver Kampf / "w4" Weltzeit-Marke /
 * null = Takt aus, laeuft szenenweit), BW4 Ruinen-Overlay (Recorder fuer
 * toggleStatusEffect in der Proto-Factory: Overlay ab Zaehigkeit 0,
 * Reparatur nimmt es zurueck), BW2 statischer Guard (Objekt-Sektion
 * zwingt critSuccess und Etikett nicht mehr).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import {
  isObjectActor,
  getObjectBreakpoint,
  objectDamageNextState,
  objectBreakpointExceeded,
  applyObjectToughnessChange,
  objectEffectBlocked,
} from "../../script/common/item.js";

/* Mock-Luecken (Muster bind-frame): setup.mjs deckt i18n (ECHTES
   de.json)/Settings/Hooks/MockActor; diese Suite braucht zusaetzlich
   Roll (Bresche 1W4), ChatMessage, game.time/game.combat und
   htmlEscape fuer den Buchungspfad. */
game.symbaroum.config = SYMBAROUM;
game.symbaroum.htmlEscape = game.symbaroum.htmlEscape ?? ((text) => String(text));
game.system = game.system ?? { id: "symbaroum" };
globalThis.game = game;
globalThis.ChatMessage = class MockChatMessage {
  static created = [];
  static getSpeaker() {
    return { alias: "test" };
  }
  static create(data) {
    globalThis.ChatMessage.created.push(data);
    return data;
  }
};
globalThis.Roll = class MockRoll {
  constructor(formula) {
    this.formula = formula;
    globalThis.Roll.lastFormula = formula;
  }
  async evaluate() {
    this.total = 3; // deterministische Bresche 1W4
    return this;
  }
};
globalThis.ui = globalThis.ui ?? { notifications: { info: () => {}, warn: () => {} } };

/* Proto-Objekt-Actor: Flag-Speicher + Update-Rekorder. */
function makeObjectActor({ toughnessMax = 10, toughnessValue = 10, breakpoint = 5 } = {}) {
  const flags = new Map();
  return {
    id: "actor-object-1",
    type: "monster",
    name: "Wachturm (Holz)",
    system: {
      isObject: true,
      breakpoint,
      health: { toughness: { value: toughnessValue, max: toughnessMax, threshold: 0 } },
    },
    updates: [],
    async getFlag(_ns, key) {
      return flags.get(key);
    },
    async setFlag(_ns, key, value) {
      flags.set(key, value);
      return value;
    },
    async update(changes) {
      this.updates.push(changes);
      Object.assign(this.system.health.toughness, changes["system.health.toughness.value"] !== undefined
        ? { value: changes["system.health.toughness.value"] }
        : {});
      return this;
    },
    /* Paket-2 BW4: Recorder statt echtem Foundry-Status - die Overlay-
       Aufrufe (id, active, overlay) landen in statusCalls. */
    statusCalls: [],
    async toggleStatusEffect(id, options = {}) {
      this.statusCalls.push({ id, active: options.active, overlay: options.overlay });
      return this;
    },
    _flags: flags,
  };
}

/* -------------------------------------------- */
/*  (1) Objekt-Kennzeichen                       */
/* -------------------------------------------- */
describe("MM-2a Objekt-Engine: isObjectActor", () => {
  it("erkennt Monster mit Objekt-Kennzeichen", () => {
    expect(isObjectActor(makeObjectActor())).toBe(true);
  });
  it("laesst Monster ohne Kennzeichen, Spieler und Leerstellen aus", () => {
    expect(isObjectActor({ type: "monster", system: { isObject: false } })).toBe(false);
    expect(isObjectActor({ type: "monster", system: {} })).toBe(false);
    expect(isObjectActor({ type: "player", system: { isObject: true } })).toBe(false);
    expect(isObjectActor(null)).toBe(false);
  });
  it("Paket-2 BW1: parst defensive Wahrheitswerte (Altdaten-Strings)", () => {
    expect(isObjectActor({ type: "monster", system: { isObject: "true" } })).toBe(true);
    expect(isObjectActor({ type: "monster", system: { isObject: "flexible" } })).toBe(true);
  });
  it("Paket-2 BW1: String-Verneinungen und Leerstellen bleiben Nicht-Objekt", () => {
    expect(isObjectActor({ type: "monster", system: { isObject: "false" } })).toBe(false);
    expect(isObjectActor({ type: "monster", system: { isObject: undefined } })).toBe(false);
    expect(isObjectActor({ type: "monster", system: { isObject: null } })).toBe(false);
    expect(isObjectActor({ type: "monster", system: { isObject: "" } })).toBe(false);
    expect(isObjectActor({ type: "monster", system: { isObject: 0 } })).toBe(false);
  });
});

/* -------------------------------------------- */
/*  (2) Bruchpunkt                               */
/* -------------------------------------------- */
describe("MM-2a Objekt-Engine: getObjectBreakpoint", () => {
  it("liest das explizite Tabellenfeld (RAW-Tabellenwert)", () => {
    expect(getObjectBreakpoint(makeObjectActor({ toughnessMax: 40, breakpoint: 5 }))).toBe(5);
  });
  it("fallt ohne Feld auf die Haelfte der Zaehigkeit zurueck (RAW-Formel)", () => {
    expect(getObjectBreakpoint(makeObjectActor({ toughnessMax: 33, breakpoint: 0 }))).toBe(17);
    expect(getObjectBreakpoint(makeObjectActor({ toughnessMax: 10, breakpoint: 0 }))).toBe(5);
  });
  it("liefert 0 fuer Nicht-Objekte", () => {
    expect(getObjectBreakpoint({ type: "monster", system: { isObject: false } })).toBe(0);
  });
});

/* -------------------------------------------- */
/*  (3) Rundensumme                              */
/* -------------------------------------------- */
describe("MM-2a Objekt-Engine: objectDamageNextState", () => {
  it("summiert Schaden innerhalb desselben Runden-Schluessels", () => {
    let state = { round: "c2", total: 3 };
    state = objectDamageNextState(state, -4, "c2");
    expect(state).toEqual({ round: "c2", total: 7 });
  });
  it("startet bei 0 nach einem Schluesselwechsel (ganzer Schaden DER RUNDE)", () => {
    expect(objectDamageNextState({ round: "c2", total: 9 }, -4, "c3")).toEqual({ round: "c3", total: 4 });
  });
  it("summiert Heilung NICHT und setzt die Summe NICHT zurueck", () => {
    expect(objectDamageNextState({ round: "c1", total: 4 }, 3, "c1")).toEqual({ round: "c1", total: 4 });
    expect(objectDamageNextState({ round: "c1", total: 4 }, 0, "c1")).toEqual({ round: "c1", total: 4 });
  });
  it("behandelt leeren Altzustand und Weltzeit-Schluessel", () => {
    expect(objectDamageNextState(undefined, -5, "w2")).toEqual({ round: "w2", total: 5 });
    expect(objectDamageNextState(null, -5, "w2")).toEqual({ round: "w2", total: 5 });
  });
  it("Paket-2 BW3: Weltzeit-Marke wechselt wie eine Kampfrunde", () => {
    expect(objectDamageNextState({ round: "w3", total: 5 }, -1, "w4")).toEqual({ round: "w4", total: 1 });
  });
  it("Paket-2 BW3: Rueckwaerts (Marke kehrt zurueck) startet neu", () => {
    expect(objectDamageNextState({ round: "w4", total: 6 }, -1, "w3")).toEqual({ round: "w3", total: 1 });
  });
  it("Paket-2 BW3: Takt aus (null-Schluessel) laeuft szenenweit weiter", () => {
    expect(objectDamageNextState({ round: null, total: 4 }, -2, null)).toEqual({ round: null, total: 6 });
    expect(objectDamageNextState(undefined, -2, null)).toEqual({ round: null, total: 2 });
  });
});

/* -------------------------------------------- */
/*  (4) Bruchpunkt-Pruefung                      */
/* -------------------------------------------- */
describe("MM-2a Objekt-Engine: objectBreakpointExceeded", () => {
  it("ist strikt GROESSER (RAW 'ueberschritten')", () => {
    expect(objectBreakpointExceeded(5, 5)).toBe(false);
    expect(objectBreakpointExceeded(6, 5)).toBe(true);
  });
  it("blockiert nie bei Bruchpunkt 0", () => {
    expect(objectBreakpointExceeded(99, 0)).toBe(false);
  });
});

/* -------------------------------------------- */
/*  (5) Buchungspfad                             */
/* -------------------------------------------- */
describe("MM-2a Objekt-Engine: applyObjectToughnessChange", () => {
  it("bucht Schaden, summiert die Runde und meldet Fortschritt still", async () => {
    const actor = makeObjectActor({ toughnessValue: 10 });
    game.combat = { active: true, round: 4 };
    await applyObjectToughnessChange(actor, { name: actor.name }, -3);
    expect(actor.system.health.toughness.value).toBe(7);
    expect(actor._flags.get("objectDamage")).toEqual({ round: "c4", total: 3 });
    expect(actor.updates[0]).toEqual({ "system.health.toughness.value": 7 });
    expect(actor.statusCalls).toEqual([]);
  });
  it("zerstoert das Objekt, wenn die Rundensumme den Bruchpunkt ueberschreitet", async () => {
    globalThis.ChatMessage.created.length = 0;
    const actor = makeObjectActor({ toughnessValue: 10, breakpoint: 5 });
    game.combat = { active: true, round: 1 };
    await applyObjectToughnessChange(actor, { name: actor.name }, -6);
    expect(globalThis.ChatMessage.created.length).toBe(1);
    expect(globalThis.ChatMessage.created[0].content).toContain("wird zerst");
    /* Paket-2 BW2-final/BW4: Zerstoerung senkt die Zaehigkeit auf 0
       und setzt das Ruinen-Overlay. */
    expect(actor.system.health.toughness.value).toBe(0);
    expect(actor.updates[1]).toEqual({ "system.health.toughness.value": 0 });
    expect(actor.statusCalls).toEqual([{ id: "ruins", active: true, overlay: true }]);
  });
  it("meldet die Bresche mit 1W4 bei Zaehigkeit 0 und klemmt bei max (Heilung)", async () => {
    globalThis.ChatMessage.created.length = 0;
    const actor = makeObjectActor({ toughnessValue: 2, toughnessMax: 10, breakpoint: 5 });
    game.combat = { active: false };
    await applyObjectToughnessChange(actor, { name: actor.name }, -3);
    expect(globalThis.ChatMessage.created.length).toBe(1);
    expect(globalThis.ChatMessage.created[0].content).toContain("durchbrochen");
    expect(globalThis.Roll.lastFormula).toBe("1d4");
    expect(actor.system.health.toughness.value).toBe(0);
    /* Paket-2 BW4: Bresche = Ruinen-Overlay. */
    expect(actor.statusCalls).toEqual([{ id: "ruins", active: true, overlay: true }]);
    const healed = makeObjectActor({ toughnessValue: 9, toughnessMax: 10, breakpoint: 5 });
    await applyObjectToughnessChange(healed, { name: healed.name }, 5);
    expect(healed.system.health.toughness.value).toBe(10);
    expect(healed.statusCalls).toEqual([]);
  });
  it("Paket-2 BW4: Reparatur ab Zaehigkeit 0 nimmt das Ruinen-Overlay zurueck", async () => {
    const actor = makeObjectActor({ toughnessValue: 0, toughnessMax: 10, breakpoint: 5 });
    game.combat = { active: false };
    await applyObjectToughnessChange(actor, { name: actor.name }, 5);
    expect(actor.system.health.toughness.value).toBe(5);
    expect(actor.statusCalls).toEqual([{ id: "ruins", active: false, overlay: true }]);
  });
  it("Paket-2 BW4: weiterer Schaden auf bereits gebrochenem Objekt sendet das Overlay nicht erneut", async () => {
    const actor = makeObjectActor({ toughnessValue: 0, toughnessMax: 10, breakpoint: 99 });
    game.combat = { active: false };
    await applyObjectToughnessChange(actor, { name: actor.name }, -3);
    expect(actor.system.health.toughness.value).toBe(0);
    expect(actor.statusCalls).toEqual([]);
  });
  it("Paket-2 BW3: Weltzeit-Marke als Rundenschluessel ausserhalb des Kampfs", async () => {
    game.combat = { active: false };
    game.__testSettings.set("symbaroum.dotWorldTimeRoundMinutes", 15);
    globalThis.game.time = { worldTime: 3600 }; // 15-Minuten-Takt: Marke 4
    const actor = makeObjectActor({ toughnessValue: 10, breakpoint: 99 });
    await applyObjectToughnessChange(actor, { name: actor.name }, -2);
    expect(actor._flags.get("objectDamage")).toEqual({ round: "w4", total: 2 });
    game.__testSettings.delete("symbaroum.dotWorldTimeRoundMinutes");
    delete globalThis.game.time;
  });
  it("Paket-2 BW3: Takt aus = null-Schluessel, Summe laeuft szenenweit", async () => {
    game.combat = { active: false };
    const actor = makeObjectActor({ toughnessValue: 10, breakpoint: 99 });
    await applyObjectToughnessChange(actor, { name: actor.name }, -2);
    await applyObjectToughnessChange(actor, { name: actor.name }, -3);
    expect(actor._flags.get("objectDamage")).toEqual({ round: null, total: 5 });
  });
});

/* -------------------------------------------- */
/*  (6) Paket-2 BW2: Krits/Patzer gegen Objekte */
/* -------------------------------------------- */
describe("MM-Paket-2 BW2: Objekt-Angriffe zwingen Krits/Etikett nicht mehr", () => {
  const itemSource = readFileSync(repoPath("script/common/item.js"), "utf8");
  it("Objekt-Sektion unterdrueckt critSuccess nicht mehr (Krit-Bonusschaden laeuft normal)", () => {
    expect(itemSource).not.toContain("rollDataElement.critSuccess = false");
  });
  it("Etikett-Schluessel laeuft ohne Objekt-Zwang ueber getRollResultLevelKey", () => {
    expect(itemSource).not.toContain('targetIsObject ? "CHAT.SUCCEED"');
    expect(itemSource).toContain("const faLevelKey = getRollResultLevelKey(rollDataElement, functionStuff.resistRoll);");
  });
});

/* -------------------------------------------- */
/*  (7) Objekt-Schutz Teil 2: Heil-Gate-Matrix   */
/* -------------------------------------------- */
describe("Objekt-Schutz Teil 2: objectEffectBlocked Heil-Gate-Matrix (Sonderfall Heilung)", () => {
  it("blockt alle Objekt-Formen (true und Altdaten-Strings)", () => {
    expect(objectEffectBlocked(makeObjectActor(), { heal: true })).toBe(true);
    expect(objectEffectBlocked({ type: "monster", system: { isObject: "true" } }, { heal: true })).toBe(true);
    expect(objectEffectBlocked({ type: "monster", system: { isObject: "flexible" } }, { heal: true })).toBe(true);
    expect(objectEffectBlocked({ type: "monster", system: { isObject: true } }, { heal: true })).toBe(true);
  });
  it("laesst Nicht-Objekte heilbar (Spieler, Monster ohne Kennzeichen, Leerstellen)", () => {
    expect(objectEffectBlocked({ type: "player", system: { isObject: true } }, { heal: true })).toBe(false);
    expect(objectEffectBlocked({ type: "monster", system: { isObject: false } }, { heal: true })).toBe(false);
    expect(objectEffectBlocked({ type: "monster", system: {} }, { heal: true })).toBe(false);
    expect(objectEffectBlocked({ type: "monster", system: { isObject: "false" } }, { heal: true })).toBe(false);
    expect(objectEffectBlocked(null, { heal: true })).toBe(false);
    expect(objectEffectBlocked(undefined, { heal: true })).toBe(false);
  });
  it("verdraeht das Gate zentral: healing(), Heilige Aura, Elixier, A35-Engine", () => {
    const itemSource = readFileSync(repoPath("script/common/item.js"), "utf8");
    expect(itemSource).toContain("export function objectEffectBlocked(actor, payload) {");
    expect(itemSource).toContain("if (objectEffectBlocked(targetToken?.actor, { heal: true })) {");
    expect(itemSource).toContain("if (objectEffectBlocked(nextToken.actor, { heal: true })) {");
    expect(readFileSync(repoPath("script/common/elixirs.js"), "utf8")).toContain(
      "const healBlocked = objectEffectBlocked(targetActor, { heal: true });"
    );
    expect(readFileSync(repoPath("script/common/hooks.js"), "utf8")).toContain(
      "if (dot.resource === 'heal' && objectEffectBlocked(actor, { heal: true })) continue;"
    );
  });
  it("zeigt die Hinweiszeile und haelt die blockierte Heilung aus der GM-Anwenden-Karte heraus", () => {
    const itemSource = readFileSync(repoPath("script/common/item.js"), "utf8");
    expect(itemSource).toContain('damageText: game.i18n.localize("OBJECT.HEALING_BLOCKED"),');
    expect(itemSource).toContain("flagData: null,");
    expect(itemSource).toContain("if (healResult.flagData) flagDataArray.push(healResult.flagData);");
    expect(itemSource).not.toContain("      flagDataArray.push(healResult.flagData);");
  });
});

/* ------------------------------------------------------------------ */
/*  (8) Ziel-Typ-Engine (Paket "Target type engine"):                  */
/*  objectEffectBlocked-Matrix: Heilung immer blockiert, Condition     */
/*  nur mit Whitelist-Eintrag (config.js v1 = ruins + dead),           */
/*  Nicht-Objekte nie blockiert, payload-lose Aufrufe still.           */
/* ------------------------------------------------------------------ */
describe("Ziel-Typ-Engine: objectEffectBlocked Condition-Matrix", () => {
  it("Heilung bleibt immer blockiert (Sonderfall des Objekt-Schutz-2-Heil-Gates)", () => {
    expect(objectEffectBlocked(makeObjectActor(), true)).toBe(true);
    expect(objectEffectBlocked(makeObjectActor(), { heal: true })).toBe(true);
  });
  it("whitelisted Conditions wirken auf Objekte (ruins, dead)", () => {
    expect(objectEffectBlocked(makeObjectActor(), "ruins")).toBe(false);
    expect(objectEffectBlocked(makeObjectActor(), "dead")).toBe(false);
    expect(objectEffectBlocked(makeObjectActor(), { id: "ruins" })).toBe(false);
    expect(objectEffectBlocked(makeObjectActor(), { id: "dead", overlay: true })).toBe(false);
  });
  it("nicht-whitelisted Kreaturen-Mechaniken bleiben blockiert", () => {
    for (const effectId of ["bind", "paralysis", "fear", "curse", "combathymn", "holyaura", "bendwill", "dazed"]) {
      expect(objectEffectBlocked(makeObjectActor(), effectId), `id: ${effectId}`).toBe(true);
      expect(objectEffectBlocked(makeObjectActor(), { id: effectId }), `obj-id: ${effectId}`).toBe(true);
    }
  });
  it("Nicht-Objekte werden nie blockiert, egal welcher Payload", () => {
    const creature = { type: "monster", system: { isObject: false } };
    expect(objectEffectBlocked(creature, { heal: true })).toBe(false);
    expect(objectEffectBlocked(creature, "bind")).toBe(false);
    expect(objectEffectBlocked(null, "bind")).toBe(false);
    expect(objectEffectBlocked(undefined, { heal: true })).toBe(false);
  });
  it("ohne erkennbare Effect-Id bleibt die Engine still", () => {
    expect(objectEffectBlocked(makeObjectActor(), null)).toBe(false);
    expect(objectEffectBlocked(makeObjectActor(), undefined)).toBe(false);
    expect(objectEffectBlocked(makeObjectActor(), {})).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/*  (9) Ziel-Typ-Engine v1.1 (Rudolfs Freigabe 08.12.): statische       */
/*      Anker des Sammel-Fixes 3a + 3b + 3c -                          */
/*      3a: Kraft-Schaden (simpleDamageRoll) zieht die Befestigung     */
/*          eines Objekt-Ziels IMMER ab (keine Zerstoerend-Ausnahme,   */
/*          Rudolfs Entscheidung), "Ruestung ignorieren" ist am Objekt */
/*          ein No-Op mit Etikett (Muster damageRollWithDiceParams);   */
/*      3b: Setup-Ursachen-Fix - Erdfessel UND Schlingranken tragen    */
/*          die Schadensformel nur noch im Meister-Zweig (Novize/      */
/*          Adept sind reine Condition-Kraefte, der Preflight (a)     */
/*          erkennt Objekt-Ziele jetzt, Stufen-Schadens-Scan 08.12.:  */
/*          das Blindfleck-Muster gab es ausschliesslich bei diesen   */
/*          beiden Kraft-Setups);                                     */
/*      3c: Ergebnis-Karten-Gate - bei blockiertem Ziel-Effekt zeigt  */
/*          BEIDEN Probe-Ausgaengen die Skip-Zeile statt dem Kraft-    */
/*          Text, der eine Wirkung am Objekt behauptet.                */
/*      Die mm2-Anker (7a Devour-Fruehcheck, 7b Netz-Loop-Gate)        */
/*      liegen im v1.1-Block von hotfix-v13.spec.mjs.                  */
/* ------------------------------------------------------------------ */
describe("Ziel-Typ-Engine v1.1: Kraft-Schaden, Setup-Ursachen-Fix, Ergebnis-Karte (3a/3b/3c)", () => {
  const itemSource = readFileSync(repoPath("script/common/item.js"), "utf8");
  const rollSource = readFileSync(repoPath("script/common/roll.js"), "utf8");
  it("3a: simpleDamageRoll hat einen Objekt-Zweig nach Waffen-Vorbild (Befestigung IMMER, kein ignoreArm-Durchbruch)", () => {
    const fn = rollSource.slice(rollSource.indexOf("export async function simpleDamageRoll"));
    expect(fn).toContain("if(functionStuff.targetIsObject){");
    expect(fn).toContain('newRollDmgString += " - " + functionStuff.targetData.actor.system.combat.protectionNpc.toString();');
    expect(fn).toContain("else if(!functionStuff.ignoreArm){");
  });
  it("3a: No-Op-Etikett fuer Ruestung-ignorieren im subText-Kanal (Kanal wie im Waffen-Pfad, jetzt 2 Verbraucher)", () => {
    expect(rollSource.split("CHAT_DMG_PARAMS_OBJECT_NO_PIERCE").length - 1).toBe(2);
  });
  it("3a: der Kraft-Ergebnis-Pfad setzt targetIsObject vor dem Schadenswurf", () => {
    const fn = itemSource.slice(itemSource.indexOf("export async function standardPowerResult"));
    const gatePos = fn.indexOf("functionStuff.targetIsObject = isObjectActor(functionStuff.targetData?.actor);");
    const damagePos = fn.indexOf("let damage = await simpleDamageRoll(functionStuff, damageDice);");
    expect(gatePos).toBeGreaterThan(-1);
    expect(damagePos).toBeGreaterThan(gatePos);
  });
  it("3b: Erdfessel UND Schlingranken tragen die Schadensformel nur im Meister-Zweig", () => {
    expect(
      itemSource.split('if (base.powerLvl.level === 3) {\n      base.damageDice = "1d6";').length - 1
    ).toBe(2);
    expect(itemSource).not.toContain('base.hasDamage = base.powerLvl.level === 3;\n    base.damageDice = "1d6";');
  });
  it("3c: Ergebnis-Karten-Gate ersetzt den Kraft-Text bei BEIDEN Probe-Ausgaengen durch die Skip-Zeile", () => {
    const fn = itemSource.slice(itemSource.indexOf("export async function standardPowerResult"));
    expect(fn).toContain("const resultEffectGateEntry = functionStuff.addTargetEffect?.[0] ?? functionStuff.activelyMaintainedTargetEffect?.[0] ?? null;");
    expect(fn).toContain(
      'const resultEffectObjectBlocked =\n    resultEffectGateEntry != null && objectEffectBlocked(functionStuff.targetData?.actor, resultEffectGateEntry.id);'
    );
    expect(fn).toContain('let resultText = resultEffectObjectBlocked\n    ? game.i18n.format(game.i18n.localize("OBJECT.EFFECT_SKIP_LINE"), namesForText)\n    : game.i18n.format(trueActorSucceeded ? functionStuff.resultTextSuccess : functionStuff.resultTextFail, namesForText);');
  });
});
