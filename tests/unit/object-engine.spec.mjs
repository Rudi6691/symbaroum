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
  it("summiert Schaden innerhalb derselben Runde", () => {
    let state = { round: 2, total: 3 };
    state = objectDamageNextState(state, -4, 2);
    expect(state).toEqual({ round: 2, total: 7 });
  });
  it("startet bei 0 nach einem Rundenwechsel (ganzer Schaden DER RUNDE)", () => {
    expect(objectDamageNextState({ round: 2, total: 9 }, -4, 3)).toEqual({ round: 3, total: 4 });
  });
  it("summiert Heilung NICHT und setzt die Summe NICHT zurueck", () => {
    expect(objectDamageNextState({ round: 1, total: 4 }, 3, 1)).toEqual({ round: 1, total: 4 });
    expect(objectDamageNextState({ round: 1, total: 4 }, 0, 1)).toEqual({ round: 1, total: 4 });
  });
  it("behandelt leeren Altzustand und ohne-Kampf-Runde 0", () => {
    expect(objectDamageNextState(undefined, -5, 0)).toEqual({ round: 0, total: 5 });
    expect(objectDamageNextState(null, -5, 0)).toEqual({ round: 0, total: 5 });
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
    expect(actor._flags.get("objectDamage")).toEqual({ round: 4, total: 3 });
    expect(actor.updates[0]).toEqual({ "system.health.toughness.value": 7 });
  });
  it("zerstoert das Objekt, wenn die Rundensumme den Bruchpunkt ueberschreitet", async () => {
    globalThis.ChatMessage.created.length = 0;
    const actor = makeObjectActor({ toughnessValue: 10, breakpoint: 5 });
    game.combat = { active: true, round: 1 };
    await applyObjectToughnessChange(actor, { name: actor.name }, -6);
    expect(globalThis.ChatMessage.created.length).toBe(1);
    expect(globalThis.ChatMessage.created[0].content).toContain("wird zerst");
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
    const healed = makeObjectActor({ toughnessValue: 9, toughnessMax: 10, breakpoint: 5 });
    await applyObjectToughnessChange(healed, { name: healed.name }, 5);
    expect(healed.system.health.toughness.value).toBe(10);
  });
});
