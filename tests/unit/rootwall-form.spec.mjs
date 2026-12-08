/**
 * Suite MM-2a Commit 2 + Commit 3 (13a) (Rudolfs Bau-Freigabe 05.12.2026)
 * + Wurzelwand v2 (Rudolfs Bau-Freigabe 11.12.2026):
 * Wurzelwand-Kern + Gestaltwandel-Form-Items.
 *
 * Wurzelwand (RAW Monsterkodex, Vault-Abgleich 05.12., Web-Zonen-
 * Praezedenz aus MM-Paket 2):
 *  - Feind-Filter der Aeste: Disposition des Eintretenden gegen das
 *    Wesen (neutrale bleiben frei), rein testbar.
 *  - v2-Geometrie (reine Helfer, 11.12.): Wandlaenge 20 m dynamisch
 *    ueber scene.grid.distance (Flammenwand-Novize-Idiom) und
 *    Annaeherungs-Rahmen (U-Form: 2 Streifen beidseits + 2 Kappen an
 *    den Wandenden, 1 Feld breit, Pixelabstand, keine Loch-Logik).
 *  - Kopplung/Buchung laufen ueber Foundry (Ziel-Markierungs-Flow,
 *    GM-Karte, angehaengte Regionen) und sind NICHT Teil dieser
 *    Suite - die Objekt-Seite deckt object-engine.
 *
 * Gestaltwandel-Form-Items (13a, Idee (i) + Form-Bildtausch):
 *  - shapeshiftFormQualitiesForLevel: Adept armored+naturalweapon,
 *    Meister +regeneration+robust, Novize leer.
 *  - hasFormGrantItem: nur Referenz MIT Herkunfts-Flag.
 *  - shapeshiftGrantFormItems: nur NICHT selbst gelernte Qualitaeten,
 *    Stufe I (novice.isActive), Herkunfts-Flag sourceItemUuid, v1.3
 *    Teil E: Icon der Gestaltwandel-Kraft (powerItem.img).
 *  - shapeshiftRemoveFormItems: raeumt ALLE Grant-Items (auch Verwaiste).
 *  - Token-Bildtausch: Original liegt im Token-Flag, Restore hebt es
 *    auf und leert das Flag; ohne Flag kein Restore (Fremd-Token).
 *
 * Muster: natural-weapon.spec.mjs (echtes de.json aus setup.mjs,
 * MockActor gegen die echten Produktmodule).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import {
  shapeshiftFormQualitiesForLevel,
  hasFormGrantItem,
  shapeshiftGrantFormItems,
  shapeshiftRemoveFormItems,
  shapeshiftSwapTokenImage,
  shapeshiftRestoreTokenImage,
} from "../../script/common/item.js";
import { rootwallIsEnemyOf, rootwallWallLengthFields, rootwallApproachShapes } from "../../script/common/rootwall.js";

game.symbaroum.config = SYMBAROUM;
game.system = game.system ?? { id: "symbaroum" };
globalThis.game = game;

/* -------------------------------------------- */
/*  Wurzelwand: Feind-Filter                     */
/* -------------------------------------------- */
describe("MM-2a Wurzelwand: rootwallIsEnemyOf", () => {
  it("greift nur entgegengesetzte Dispositionen an (RAW 'Feinde')", () => {
    expect(rootwallIsEnemyOf(1, -1)).toBe(true);
    expect(rootwallIsEnemyOf(-1, 1)).toBe(true);
  });
  it("laesst Verbündete und Neutrale aus", () => {
    expect(rootwallIsEnemyOf(1, 1)).toBe(false);
    expect(rootwallIsEnemyOf(-1, -1)).toBe(false);
    expect(rootwallIsEnemyOf(0, 1)).toBe(false);
    expect(rootwallIsEnemyOf(1, 0)).toBe(false);
    expect(rootwallIsEnemyOf(0, 0)).toBe(false);
  });
});

/* -------------------------------------------- */
/*  Wurzelwand v2: Wandlaenge (20-m-Idiom)       */
/* -------------------------------------------- */
describe("MM-2a v2 Wurzelwand: rootwallWallLengthFields", () => {
  it("rechnet 20 m RAW dynamisch ueber scene.grid.distance (Flammenwand-Idiom)", () => {
    expect(rootwallWallLengthFields({ grid: { distance: 2 } })).toBe(10);
    expect(rootwallWallLengthFields({ grid: { distance: 1.5 } })).toBe(13);
  });
  it("deckt Randwerte ab (Untergrenze 0.5 m/Feld, fehlendes Grid, Minimum 1 Feld)", () => {
    expect(rootwallWallLengthFields({ grid: { distance: 0.4 } })).toBe(40);
    expect(rootwallWallLengthFields(null)).toBe(10);
    expect(rootwallWallLengthFields({ grid: { distance: 30 } })).toBe(1);
  });
});

/* -------------------------------------------- */
/*  Wurzelwand v2: Annaeherungs-Rahmen (U-Form)  */
/* -------------------------------------------- */
describe("MM-2a v2 Wurzelwand: rootwallApproachShapes", () => {
  const base = { cx: 1000, cy: 2000, rotation: 0, lengthPx: 1300, thicknessPx: 100, stripPx: 100, gapPx: 2 };
  it("baut vier zentriert verankerte Rechtecke (2 Streifen, 2 Kappen)", () => {
    const shapes = rootwallApproachShapes(base);
    expect(shapes).toHaveLength(4);
    for (const shape of shapes) {
      expect(shape.type).toBe("rectangle");
      expect(shape.anchorX).toBe(0.5);
      expect(shape.anchorY).toBe(0.5);
      expect(shape.rotation).toBe(0);
    }
  });
  it("setzt die U-Form-Abmessungen (Streifen laengs inkl. Ecken, Kappen quer)", () => {
    const [stripA, stripB, capA, capB] = rootwallApproachShapes(base);
    /* Streifen: Laenge + 2 x (Abstand + Streifenbreite), 1 Feld dick. */
    expect(stripA.width).toBe(1504);
    expect(stripA.height).toBe(100);
    expect(stripB.width).toBe(1504);
    expect(stripB.height).toBe(100);
    /* Kappen: 1 Feld breit, Dicke + 2 x (Abstand + Streifenbreite). */
    expect(capA.width).toBe(100);
    expect(capA.height).toBe(304);
    expect(capB.width).toBe(100);
    expect(capB.height).toBe(304);
  });
  it("zentriert die Shapes um die Wand (Rotation 0)", () => {
    const [stripA, stripB, capA, capB] = rootwallApproachShapes(base);
    expect(stripA.x).toBe(1000);
    expect(stripA.y).toBe(1898);
    expect(stripB.y).toBe(2102);
    expect(capA.x).toBe(298);
    expect(capB.x).toBe(1702);
    expect(capA.y).toBe(2000);
    expect(capB.y).toBe(2000);
  });
  it("haelt den Pixelabstand ein: keine Shape-Box schneidet die Wandflaeche", () => {
    const shapes = rootwallApproachShapes(base);
    /* Wandflaeche: x 350..1650, y 1950..2050 - keine Shape darf sie
       ueberlappen (der 2-px-Ring bleibt frei, KEIN Loch noetig). */
    const overlaps = (shape) => {
      const x0 = shape.x - shape.width / 2;
      const x1 = shape.x + shape.width / 2;
      const y0 = shape.y - shape.height / 2;
      const y1 = shape.y + shape.height / 2;
      return x0 < 1650 && x1 > 350 && y0 < 2050 && y1 > 1950;
    };
    for (const shape of shapes) expect(overlaps(shape)).toBe(false);
  });
  it("rotiert die Shape-Zentren mit der Wand (90 Grad und Abstandsinvariante)", () => {
    const rotated = rootwallApproachShapes({ ...base, rotation: 90 });
    expect(rotated[0].rotation).toBe(90);
    /* Bei 90 Grad wandert der untere Streifen (dy = -102) nach rechts:
       x = 1000 + 102, y bleibt 2000 (Foundry: y-Achse nach unten). */
    expect(rotated[0].x).toBeCloseTo(1102, 6);
    expect(rotated[0].y).toBeCloseTo(2000, 6);
    /* Invariante unter beliebiger Rotation: Streifen-Zentren liegen
       102 px, Kappen-Zentren 702 px vom Wandzentrum entfernt. */
    const free = rootwallApproachShapes({ ...base, rotation: 37 });
    for (const [shape, expected] of [
      [free[0], 102],
      [free[1], 102],
      [free[2], 702],
      [free[3], 702],
    ]) {
      expect(Math.hypot(shape.x - 1000, shape.y - 2000)).toBeCloseTo(expected, 6);
    }
  });
});

/* -------------------------------------------- */
/*  13a: Form-Qualitaeten je Stufe               */
/* -------------------------------------------- */
describe("MM-2a 13a: shapeshiftFormQualitiesForLevel", () => {
  it("Novize ohne Form-Qualitaeten, Adept mit zweien, Meister mit vieren", () => {
    expect(shapeshiftFormQualitiesForLevel(1)).toEqual([]);
    expect(shapeshiftFormQualitiesForLevel(2)).toEqual(["armored", "naturalweapon"]);
    expect(shapeshiftFormQualitiesForLevel(3)).toEqual(["armored", "naturalweapon", "regeneration", "robust"]);
  });
});

/* -------------------------------------------- */
/*  13a: Herkunfts-Nachweis                      */
/* -------------------------------------------- */
describe("MM-2a 13a: hasFormGrantItem", () => {
  it("erkennt nur Items MIT formGrant-Flag an der Referenz", () => {
    const items = [
      { id: "a", system: { reference: "armored" }, flags: { symbaroum: { formGrant: { sourceItemUuid: "p1" } } } },
      { id: "b", system: { reference: "naturalweapon" }, flags: {} },
      { id: "c", system: { reference: "robust" }, flags: { symbaroum: {} } },
    ];
    expect(hasFormGrantItem(items, "armored")).toBe(true);
    expect(hasFormGrantItem(items, "naturalweapon")).toBe(false);
    expect(hasFormGrantItem(items, "robust")).toBe(false);
    expect(hasFormGrantItem(items, "regeneration")).toBe(false);
  });
  it("akzeptiert Actor-Objekte mit items-Collection", () => {
    const actor = {
      items: [{ id: "a", system: { reference: "armored" }, flags: { symbaroum: { formGrant: {} } } }],
    };
    expect(hasFormGrantItem(actor, "armored")).toBe(true);
  });
});

/* -------------------------------------------- */
/*  13a: Auto-Anlage / Auto-Entfernung           */
/* -------------------------------------------- */
function traitItem(id, reference, level = 1, withGrant = false) {
  return {
    id,
    type: "trait",
    system: {
      reference,
      novice: { isActive: level >= 1 },
      adept: { isActive: level >= 2 },
      master: { isActive: level >= 3 },
    },
    flags: withGrant ? { symbaroum: { formGrant: { sourceItemUuid: "power-1" } } } : {},
    getLevel() {
      return {
        level:
          this.system.novice.isActive && this.system.adept.isActive && this.system.master.isActive
            ? 3
            : this.system.novice.isActive && this.system.adept.isActive
              ? 2
              : this.system.novice.isActive
                ? 1
                : 0,
      };
    },
  };
}

describe("MM-2a 13a: shapeshiftGrantFormItems", () => {
  it("legt nur NICHT selbst gelernte Qualitaeten als Stufe-I-Trait an", async () => {
    const actor = new Actor({ id: "mystic-1", items: [traitItem("own-1", "armored", 2)] });
    const powerItem = { uuid: "power-1", name: "Gestaltwandel" };
    const granted = await shapeshiftGrantFormItems(actor, powerItem, 3);
    expect(granted).toEqual(["naturalweapon", "regeneration", "robust"]);
    expect(actor.created.length).toBe(3);
    for (const created of actor.created) {
      expect(created.type).toBe("trait");
      expect(created.flags.symbaroum.formGrant.sourceItemUuid).toBe("power-1");
      expect(created.flags.symbaroum.formGrant.powerLevel).toBe(3);
      expect(created.system.novice.isActive).toBe(true);
      expect(created.system.adept.isActive).toBe(false);
    }
  });
  it("legt ab Adept nur Gepanzert/Natuerliche Waffe an (keine Meister-Qualitaeten)", async () => {
    const actor = new Actor({ id: "mystic-2", items: [] });
    const granted = await shapeshiftGrantFormItems(actor, { uuid: "power-2" }, 2);
    expect(granted).toEqual(["armored", "naturalweapon"]);
  });
  it("MM-2a v1.2 Punkt 6b: KEINE bonusProtection-Vorbelegung mehr, alle vier Referenzen bleiben unberuehrt (Stufenautomat Stufe I wirkt allein)", async () => {
    const actor = new Actor({ id: "mystic-13a", items: [] });
    const granted = await shapeshiftGrantFormItems(actor, { uuid: "power-13a" }, 3);
    expect(granted).toEqual(["armored", "naturalweapon", "regeneration", "robust"]);
    const byReference = {};
    for (const created of actor.created) byReference[created.system.reference] = created;
    expect(byReference.robust.system.bonusProtection).toBeUndefined();
    expect(byReference.armored.system.bonusProtection).toBeUndefined();
    expect(byReference.naturalweapon.system.bonusProtection).toBeUndefined();
    expect(byReference.regeneration.system.bonusProtection).toBeUndefined();
  });
  it("MM-2a v1.3 Teil E: Form-Grants uebernehmen das Icon der Gestaltwandel-Kraft", async () => {
    const captured = [];
    const actor = {
      items: [],
      async createEmbeddedDocuments(_type, dataArray) {
        captured.push(...dataArray);
        return dataArray;
      },
    };
    const granted = await shapeshiftGrantFormItems(
      actor,
      { uuid: "power-e1", name: "Gestaltwandel", img: "icons/magic/shapeshift.webp" },
      3,
    );
    expect(granted).toEqual(["armored", "naturalweapon", "regeneration", "robust"]);
    expect(captured.length).toBe(4);
    for (const data of captured) {
      expect(data.img).toBe("icons/magic/shapeshift.webp");
    }
  });
  it("ohne createEmbeddedDocuments (leckere Leere) bleibt still", async () => {
    const granted = await shapeshiftGrantFormItems({}, { uuid: "p" }, 3);
    expect(granted).toEqual([]);
  });
});

describe("MM-2a 13a: shapeshiftRemoveFormItems", () => {
  it("raeumt ALLE Grant-Items (auch Verwaiste) und keine fremden", async () => {
    const actor = new Actor({
      id: "mystic-3",
      items: [
        traitItem("g1", "armored", 1, true),
        traitItem("g2", "robust", 1, true),
        traitItem("own", "regeneration", 2),
      ],
    });
    const removed = await shapeshiftRemoveFormItems(actor);
    expect(removed).toBe(2);
    expect(actor.deleted).toEqual(["g1", "g2"]);
  });
  it("ohne Grant-Items kein Aufruf", async () => {
    const actor = new Actor({ id: "mystic-4", items: [traitItem("own", "armored", 1)] });
    expect(await shapeshiftRemoveFormItems(actor)).toBe(0);
    expect(actor.deleted).toEqual([]);
  });
});

/* -------------------------------------------- */
/*  13a: Token-Bildtausch                        */
/* -------------------------------------------- */
function makeTokenDoc(id, src) {
  const flags = new Map();
  return {
    id,
    texture: { src },
    updates: [],
    async getFlag(_ns, key) {
      return flags.get(key);
    },
    async setFlag(_ns, key, value) {
      flags.set(key, value);
      return value;
    },
    async unsetFlag(_ns, key) {
      flags.delete(key);
    },
    async update(changes) {
      this.updates.push(changes);
      if (changes["texture.src"] !== undefined) this.texture.src = changes["texture.src"];
      return this;
    },
  };
}

describe("MM-2a 13a: Form-Token-Bildtausch", () => {
  it("tauscht das Bild und legt das Original ins Token-Flag", async () => {
    const doc = makeTokenDoc("tok-1", "original.webp");
    const actor = { getActiveTokens: () => [{ document: doc }] };
    const swapped = await shapeshiftSwapTokenImage(actor, { system: { formTokenImage: "beast.webp" } });
    expect(swapped).toBe(1);
    expect(doc.texture.src).toBe("beast.webp");
    expect(await doc.getFlag("symbaroum", "shapeshiftImg")).toBe("original.webp");
  });
  it("ohne gepflegtes Bild kein Tausch", async () => {
    const doc = makeTokenDoc("tok-2", "original.webp");
    const actor = { getActiveTokens: () => [{ document: doc }] };
    expect(await shapeshiftSwapTokenImage(actor, { system: { formTokenImage: "" } })).toBe(0);
    expect(doc.texture.src).toBe("original.webp");
  });
  it("stellt das Original wieder her und leert das Flag (Restore)", async () => {
    const doc = makeTokenDoc("tok-3", "beast.webp");
    await doc.setFlag("symbaroum", "shapeshiftImg", "original.webp");
    const actor = { getActiveTokens: () => [{ document: doc }] };
    const restored = await shapeshiftRestoreTokenImage(actor);
    expect(restored).toBe(1);
    expect(doc.texture.src).toBe("original.webp");
    expect(await doc.getFlag("symbaroum", "shapeshiftImg")).toBeUndefined();
  });
  it("ohne Flag kein Restore (Fremd-Token unberuehrt)", async () => {
    const doc = makeTokenDoc("tok-4", "beast.webp");
    const actor = { getActiveTokens: () => [{ document: doc }] };
    expect(await shapeshiftRestoreTokenImage(actor)).toBe(0);
    expect(doc.texture.src).toBe("beast.webp");
  });
});
