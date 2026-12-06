/*
 * MM-2a v1.2-Hotfix statischer Riegel (Rudolfs Freigabe 06.12.2026):
 * H1 combat.hbs Template-Scope-Fix (@root fuer hasDmgMod/damageRollMod,
 *    Upstream-Zeile war in #each toter Code), H2 CSS Dark-Theme-Kontrast
 *    fuer die freigegebene Zeile, H3 item.js Kreuz-bewusster
 *    Robust-Waffen-Filter (Punkt 6a), H4 item.js keine robustPreselect-
 *    Vorbelegung mehr (Punkt 6b). Statisch im Stil von
 *    form-quality-fixes.spec.mjs; die behaviorale Abdeckung von 6b lebt
 *    in rootwall-form.spec.mjs (gedrehter 13a-Test).
 */
import { describe, it, expect } from "vitest";
import { repoPath } from "../helpers/repo-paths.mjs";
import { readFileSync } from "node:fs";

const readSrc = (rel) => readFileSync(repoPath(rel), "utf8");

describe("MM-2a v1.2 H1: combat.hbs Schadensmodifikator-Zeile ist @root-scoped", () => {
  const src = readSrc("template/chat/combat.hbs");
  it("referenziert @root.hasDmgMod und @root.damageRollMod", () => {
    expect(src).toContain("{{#if @root.hasDmgMod}}");
    expect(src).toContain("{{@root.damageRollMod}}");
  });
  it("enthaelt keine unpraefixierten Varianten mehr (toter-Code-Rueckfall)", () => {
    expect(src).not.toContain("{{#if hasDmgMod}}");
    expect(src).not.toContain("{{damageRollMod}}");
  });
});

describe("MM-2a v1.2 H2: Dark-Theme-Kontrast der Schadensmodifikator-Zeile", () => {
  it("erzwingt color black fuer nackte p in combat- und ability-Karten", () => {
    const css = readSrc("css/symbaroum.css");
    expect(css).toContain(".symbaroum.chat.combat p,");
    expect(css).toContain(".symbaroum.chat.ability p {");
  });
});

describe("MM-2a v1.2 H3: Robust-Waffen-Filter ist kreuz-bewusst (Punkt 6a)", () => {
  const src = readSrc("script/common/item.js");
  it("liest isMelee aus der CROSS_WEAPON_TRAITS-Kanonik mit Roh-Feld-Fallback", () => {
    expect(src).toContain("CROSS_WEAPON_TRAITS[weapons[i].system.reference]");
    expect(src).toContain("crossCfg.isMelee");
  });
  it("behandelt alternativeDamage null-safe am Raw-Item", () => {
    expect(src).toContain('weapons[i].system.alternativeDamage ?? "none"');
  });
});

describe("MM-2a v1.2 H4: keine robustPreselect-Vorbelegung mehr (Punkt 6b)", () => {
  it("item.js enthaelt kein robustPreselect", () => {
    const src = readSrc("script/common/item.js");
    expect(src).not.toContain("robustPreselect");
  });
});
