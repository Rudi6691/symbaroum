/*
 * MM-2a v1.3-Hotfix statischer Riegel (Rudolfs Freigabe 06.12.2026):
 * A dialog.js IGN_ARMOR-Anhang im Normalisierungs-Muster (Komma-Fix),
 * B Zerstoernd-Vereinheitlichung (Konsumer wreckingActive: Waffen-
 *    qualitaet ODER Zerstoerer-Meister mit natuerlichem Angriff; gegen
 *    normale Ziele ignoreArm, gegen Objekte objectWrecking; Label-Paket
 *    fuer Waffen mit der Qualitaet Zerstoernd),
 * C Rueckbau der Schadensmodifikator-Zeile (item.js/combat.hbs frei von
 *    damageRollMod/hasDmgMod; Panzerbrechend-Etikett gegen Objekte im
 *    subText-Kanal roll.js),
 * D Gebaeude-Befestigungen (Ruestungs-Items) im state active,
 * E Form-Grants uebernehmen das Icon der Gestaltwandel-Kraft.
 * Statisch im Stil von hotfix-v12.spec.mjs; die behaviorale Abdeckung
 * von E lebt in rootwall-form.spec.mjs (Grant-Test mit powerItem.img).
 */
import { describe, it, expect } from "vitest";
import { repoPath } from "../helpers/repo-paths.mjs";
import { readFileSync, readdirSync } from "node:fs";

const readSrc = (rel) => readFileSync(repoPath(rel), "utf8");

describe("MM-2a v1.3 A: IGN_ARMOR-Anhang im Normalisierungs-Muster (Komma-Fix)", () => {
  const src = readSrc("script/common/dialog.js");
  it("haengt das Etikett hinter der ign-arm-Checkbox ueber die ternary-Normalisierung an", () => {
    const line = src.split("\n").find((entry) => entry.includes("CHAT_DMG_PARAMS_IGN_ARMOR"));
    expect(line).toBeDefined();
    expect(line).toContain("if(ignoreArm && !isObjectActor(ecData.targetData?.actor))");
    expect(line).toContain("ecData.autoParams = (ecData.autoParams ?");
    expect(line).toMatch(/replace\(\/\[,\\s\]\+\$\//);
  });
  it("referenziert das Etikett in dialog.js genau einmal (kein zweiter Anhang)", () => {
    expect(src.split("CHAT_DMG_PARAMS_IGN_ARMOR").length - 1).toBe(1);
  });
});

describe("MM-2a v1.3 B: Zerstoernd-Vereinheitlichung (Ruestung UND Befestigung ignorieren)", () => {
  const src = readSrc("script/common/item.js");
  it("vereinheitlicht den Konsumer und ignoriert gegen normale Ziele die Ruestung", () => {
    expect(src).toContain(
      "const wreckingActive = wreckingQuality === true || wreckerMasterNatural;",
    );
    expect(src).toContain(
      'getActorAbilityLevel(functionStuff.actor, "wrecker") >= 3 && isNaturalAttack(functionStuff.weapon)',
    );
    expect(src).toContain(
      "functionStuff.weapon?.system?.qualities?.wrecking ?? functionStuff.weapon?.qualities?.wrecking ?? false",
    );
    expect(src).toContain("functionStuff.objectWrecking = wreckingActive;");
    expect(src).toContain("} else if (wreckingActive) {");
    expect(src).toContain("functionStuff.ignoreArm = true;");
  });
  it("verguenstigt Waffen mit der Qualitaet Zerstoerend um das Label-Paket", () => {
    expect(src).toContain("if (this.system.qualities.wrecking) {");
    expect(src).toContain('pack.mm2TraitRef = "wreckerquality";');
  });
});

describe("MM-2a v1.3 C: Rueckbau der Schadensmodifikator-Zeile", () => {
  it("item.js und combat.hbs enthalten keine Plumbings mehr (damageRollMod/hasDmgMod)", () => {
    expect(readSrc("script/common/item.js")).not.toContain("damageRollMod");
    expect(readSrc("script/common/item.js")).not.toContain("hasDmgMod");
    expect(readSrc("template/chat/combat.hbs")).not.toContain("damageRollMod");
    expect(readSrc("template/chat/combat.hbs")).not.toContain("hasDmgMod");
  });
  it("traegt das Panzerbrechend-gegen-Objekte-Etikett im subText-Kanal (roll.js autoParams)", () => {
    const roll = readSrc("script/common/roll.js");
    expect(roll).toContain("CHAT_DMG_PARAMS_OBJECT_NO_PIERCE");
    expect(roll).toContain("functionStuff.autoParams = (functionStuff.autoParams ?");
  });
});

describe("MM-2a v1.3 D: Befestigungen der Gebaeude-Packs sind nach Import aktiv", () => {
  it("alle 9 Gebaeude-JSONs: parsebar, Ruestungs-Item in state active", () => {
    const dir = repoPath("packs/buildings");
    const files = readdirSync(dir).filter((entry) => entry.endsWith(".json"));
    expect(files.length).toBe(9);
    for (const file of files) {
      const doc = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
      const armors = doc.items.filter((entry) => entry.type === "armor");
      expect(armors.length).toBeGreaterThanOrEqual(1);
      for (const armor of armors) {
        expect(armor.system.state).toBe("active");
      }
    }
  });
});

describe("MM-2a v1.3 E: Form-Grants zeigen das Icon der Gestaltwandel-Kraft", () => {
  it("uebernimmt powerItem.img im Grant-Bau (shapeshiftGrantFormItems)", () => {
    expect(readSrc("script/common/item.js")).toContain("img: powerItem?.img,");
  });
});
