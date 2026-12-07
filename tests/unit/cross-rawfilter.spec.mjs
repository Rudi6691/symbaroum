/*
 * Paket-2 QA-Runde (Rudolfs Freigabe 06.12.2026) Bauwerk 1:
 * Cross-Waffen-Bruecke fuer Berserker und Eisenfaust (Raw-Filter-Audit).
 *
 * Rudolfs RAW-Entscheidung 06.12.: Berserker und Eisenfaust wirken auch
 * auf natuerliche Waffen ("im Nahkampf" pauschal, ohne Waffen-Bindung);
 * Hexenhammer, Wiedergaenger-Schlag und Stangenwaffenmeister wirken
 * bewusst NICHT auf natuerliche Waffen (Material-/Qualitaets-Bindung),
 * deren Roh-Filter-Skips bleiben unberuehrt (siehe letzter Block).
 *
 * Statisch im Stil von hotfix-v13.spec.mjs; die Kanonik-Lookups laufen
 * identisch zum Robust-6a-Muster (behaviorale Abdeckung des Musters in
 * natural-weapon.spec.mjs und rootwall-form.spec.mjs).
 */
import { describe, it, expect } from "vitest";
import { repoPath } from "../helpers/repo-paths.mjs";
import { readFileSync } from "node:fs";

const readSrc = (rel) => readFileSync(repoPath(rel), "utf8");

const fnBlock = (src, startMarker, endMarker) =>
  src.split(startMarker)[1].split(endMarker)[0];

describe("Paket-2 Bauwerk 1: Berserker cross-aware (RAW: wirkt auf natuerliche Waffen)", () => {
  const block = fnBlock(
    readSrc("script/common/item.js"),
    "getItemModifierBerserker(",
    "getItemModifierBlessedshield(",
  );
  it("holt isMelee aus der CROSS_WEAPON_TRAITS-Kanonik statt vom Roh-Item", () => {
    expect(block).toContain(
      "const berserkerCrossCfg = game.symbaroum.config.CROSS_WEAPON_TRAITS[weapons[i].system.reference] ?? null;",
    );
    expect(block).toContain(
      "const berserkerIsMelee = berserkerCrossCfg !== null ? berserkerCrossCfg.isMelee : weapons[i].system.isMelee;",
    );
  });
  it("behandelt fehlendes alternativeDamage am Cross-Merkmal als none", () => {
    expect(block).toContain('const berserkerAltDamage = weapons[i].system.alternativeDamage ?? "none";');
    expect(block).toContain('if (berserkerAltDamage !== "none" || !berserkerIsMelee) {');
  });
  it("enthaelt keinen nackten Roh-Filter mehr", () => {
    expect(block).not.toContain(
      'if (weapons[i].system.alternativeDamage !== "none" || !weapons[i].system.isMelee) {',
    );
  });
});

describe("Paket-2 Bauwerk 1: Eisenfaust cross-aware (RAW: wirkt auf natuerliche Waffen)", () => {
  const block = fnBlock(
    readSrc("script/common/item.js"),
    "getItemModifierIronfist(",
    "getItemModifierKnifeplay(",
  );
  it("holt isMelee aus der CROSS_WEAPON_TRAITS-Kanonik statt vom Roh-Item", () => {
    expect(block).toContain(
      "const ironfistCrossCfg = game.symbaroum.config.CROSS_WEAPON_TRAITS[weapons[i].system.reference] ?? null;",
    );
    expect(block).toContain(
      "const ironfistIsMelee = ironfistCrossCfg !== null ? ironfistCrossCfg.isMelee : weapons[i].system.isMelee;",
    );
  });
  it("behandelt fehlendes alternativeDamage am Cross-Merkmal als none", () => {
    expect(block).toContain('const ironfistAltDamage = weapons[i].system.alternativeDamage ?? "none";');
    expect(block).toContain('if (ironfistAltDamage !== "none" || !ironfistIsMelee) {');
  });
  it("enthaelt keinen nackten Roh-Filter mehr", () => {
    expect(block).not.toContain(
      'if (weapons[i].system.alternativeDamage !== "none" || !weapons[i].system.isMelee) {',
    );
  });
});

describe("Paket-2 Bauwerk 1: Witchhammer-Bleibt-Assert (Rudolfs RAW-Entscheidung: keine Wirkung auf natuerliche Waffen)", () => {
  it("behaelt den Roh-Filter bewusst bei (Material-Bindung an die gesegnete Nahkampfwaffe)", () => {
    const block = fnBlock(
      readSrc("script/common/item.js"),
      "getItemModifierWitchhammer(",
      "getItemModifierWizardry(",
    );
    expect(block).toContain(
      'if (weapons[i].system.alternativeDamage !== "none" || !weapons[i].system.isMelee) {',
    );
  });
});
