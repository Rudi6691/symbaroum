/**
 * GEISTFORM-PAKET v1 + v1.1 (Rudolfs RAW-Freigabe 01.12.2026; v1.1-
 * FINALDESIGN R5 vom 01.12. spaet): Unit-Suite fuer Schiene A.
 *
 * v1.1-Kern (Rudolfs R5-Entscheidungen, merkmals-zentriert):
 *  - A1: Die Waffen-Felder fuer Alternativen Schaden sind STILLGELEGT
 *    (alle 3 Waffen-Sheets ausgeblendet, actor.js DTO ohne
 *    doAlternativeDamage). Das MERKMAL ist die alleinige Quelle:
 *    Eigenschafts-Wahl im Novize-Dropdown (system.alternativeDamage-
 *    Attribute, schema-los), Titel-Suffix "(Eigenschaft)" am Item,
 *    Dialog-Block "Alternativer Schaden" bei JEDEM Angriff vorange-
 *    hakt mit Bonus-Eingabefeld (Zahl oder Wuerfel-Formel; leer =
 *    RAW-Festpunkte 3/4/5). Ruestung ignoriert, Eigenschaft 0 = Tod.
 *  - 5a Option A: Spielercharaktere bekommen bei Eigenschaft 0 NUR
 *    die Tod-Karte (kein Overlay, keine Bedingung "Tot"), NPCs/
 *    Monster sterben sofort (hooks.js + macro.js GM-Gate).
 *  - A2 Makro: dealAlternativeDamage ist ENTFERNT, addAlternative-
 *    Damage als GM-Utility-Sidebar-Makro (stoned.svg) veroeffent-
 *    licht.
 *  - mm1/mm2/Gestaltwandel-Skip: Effekt-Pakete an natuerlichen Waffen
 *    verschwinden bei aktivem Merkmal (hasActiveAlternativeDamage).
 *
 * v1-Kern bleibt: A3 Heil-Erweiterung (Heilziel-Auswahl, Verbands-
 * Ergaenzung), A4 taegliche Eigenschafts-Heilung inkl. Albtraum-
 * Kette.
 *
 * Muster: behavioral gegen die echten Exporte (item.js/travel.js,
 * Proto-Stubs aus tests/helpers/fixtures.mjs) plus statische Anker
 * fuer die nicht ladbaren bzw. template-seitigen Teile (hooks.js,
 * dialog.js Submit, Templates, Makro, i18n-Paritaet - Stil
 * gm-apply-guard/effects-tab).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { makeItem, makeActor } from "../helpers/fixtures.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import {
	getAlternativeDamageFixedPoints,
	buildAlternativeDamageFormula,
	getDamagedAttributes,
	buildHealTargetChoices,
	hasActiveAlternativeDamage,
} from "../../script/common/item.js";
import {
	planAttributeNaturalHealing,
	applyAttributeNaturalHealing,
} from "../../script/common/travel.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const itemJs = readSrc("script", "common", "item.js");
const actorJs = readSrc("script", "common", "actor.js");
const hooksJs = readSrc("script", "common", "hooks.js");
const travelJs = readSrc("script", "common", "travel.js");
const dialogJs = readSrc("script", "common", "dialog.js");
const macroJs = readSrc("script", "common", "macro.js");
const playerSheetJs = readSrc("script", "sheet", "player.js");
const sheetItemJs = readSrc("script", "sheet", "item.js");
const templateJson = readSrc("template.json");
const dialog2 = readSrc("template", "chat", "dialog2.hbs");
const dialog2Modern = readSrc("template", "chat", "dialog2-modern.hbs");
const dialogHbs = readSrc("template", "chat", "dialog.hbs");
const dialogModernHbs = readSrc("template", "chat", "dialog-modern.hbs");
const weaponHbs = readSrc("template", "sheet", "weapon.hbs");
const traitHbs = readSrc("template", "sheet", "trait.hbs");
const playerMainHbs = readSrc("template", "sheet", "tab", "player-main.hbs");
const tabWeaponStats = readSrc("template", "sheet", "modern", "item", "master", "tab-weapon-stats.hbs");
const itemMaster = readSrc("template", "sheet", "modern", "item", "master", "item-master.hbs");
const de = JSON.parse(readSrc("lang", "de.json"));
const en = JSON.parse(readSrc("lang", "en.json"));

/* Mock-Luecken (Muster natural-weapon-Suite): setup.mjs deckt i18n/
   settings/Hooks; item.js im Sandbox-Graph braucht die combatMods-
   Konfiguration, den system-Kontext und die Foundry-Utils. */
game.symbaroum.config = SYMBAROUM;
game.symbaroum.htmlEscape = game.symbaroum.htmlEscape ?? ((text) => String(text));
game.symbaroum.error = game.symbaroum.error ?? (() => {});
game.system = game.system ?? { id: "symbaroum" };
foundry.utils.deepClone = foundry.utils.deepClone ?? ((data) => JSON.parse(JSON.stringify(data)));
String.prototype.capitalize =
	String.prototype.capitalize ??
	function () {
		return this.charAt(0).toUpperCase() + this.slice(1);
	};

/* -------------------------------------------- */
/*  Fixtures                                     */
/* -------------------------------------------- */

const ATTRIBUTES = ({ strongMod = 0, resoluteMod = 0, quickMod = 0, vigilantMod = 0 } = {}) => ({
	strong: { label: "ATTRIBUTE.STRONG", temporaryMod: strongMod },
	resolute: { label: "ATTRIBUTE.RESOLUTE", temporaryMod: resoluteMod },
	quick: { label: "ATTRIBUTE.QUICK", temporaryMod: quickMod },
	vigilant: { label: "ATTRIBUTE.VIGILANT", temporaryMod: vigilantMod },
});

/** Merkmals-Stub "Alternativer Schaden" mit einstellbarer Stufe. */
function makeAltDamageTrait(level, attribute = "resolute") {
	const trait = makeItem({ type: "trait", system: { reference: "alternativedamage", alternativeDamageAttribute: attribute } });
	trait.getLevel = () => ({ level });
	return trait;
}

/* -------------------------------------------- */
/*  A1: Festpunkte je Stufe (item.js)            */
/* -------------------------------------------- */

describe("A1: getAlternativeDamageFixedPoints - RAW-Leiter 3/4/5", () => {
	it("Novize/Adept/Meister -> 3/4/5 (RAW: 2 + Stufe)", () => {
		expect(getAlternativeDamageFixedPoints(1)).toBe(3);
		expect(getAlternativeDamageFixedPoints(2)).toBe(4);
		expect(getAlternativeDamageFixedPoints(3)).toBe(5);
	});

	it("Stufe 0 / ohne Merkmal -> null (Waffenschaden bleibt)", () => {
		expect(getAlternativeDamageFixedPoints(0)).toBe(null);
		expect(getAlternativeDamageFixedPoints(null)).toBe(null);
		expect(getAlternativeDamageFixedPoints(undefined)).toBe(null);
	});

	it("klemmt ueberzogene Werte auf die RAW-Leiter (Deckel Meister 5)", () => {
		expect(getAlternativeDamageFixedPoints(4)).toBe(5);
		expect(getAlternativeDamageFixedPoints(99)).toBe(5);
	});
});

/* -------------------------------------------- */
/*  A1: Wirksame Formel (item.js, v1.1)          */
/* -------------------------------------------- */

describe("A1: buildAlternativeDamageFormula - RAW-Festpunkte plus Dialog-Bonus", () => {
	it("Bonus aus dem Dialog-Block addiert sich (Zahl und Wuerfel-Formel)", () => {
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(1)] }, "1d4")).toBe("3+1d4");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(2)] }, "2")).toBe("4+2");
		/*_Whitespace wird getrimmt:*/
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(3)] }, "  1d6 ")).toBe("5+1d6");
	});

	it("leerer Bonus -> nur RAW-Festpunkte je Merkmalsstufe (Novize 3 / Adept 4 / Meister 5)", () => {
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(1)] }, "")).toBe("3");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(2)] }, "")).toBe("4");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(3)] }, null)).toBe("5");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(1)] }, undefined)).toBe("3");
	});

	it("ohne gelerntes Merkmal -> null (Altbestand: Waffenschaden bleibt)", () => {
		expect(buildAlternativeDamageFormula({ items: [] }, "3")).toBe(null);
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(0)] }, "3")).toBe(null);
	});
});

/* -------------------------------------------- */
/*  A1: hasActiveAlternativeDamage (item.js)      */
/* -------------------------------------------- */

describe("A1: hasActiveAlternativeDamage - Merkmals-Gate (v1.1)", () => {
	it("wahr bei Stufe >= 1 und gewaehlter Eigenschaft", () => {
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(1)] })).toBe(true);
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(3, "strong")] })).toBe(true);
	});

	it("falsch bei Stufe 0, ohne Merkmal oder ohne Eigenschafts-Wahl", () => {
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(0)] })).toBe(false);
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(1, "none")] })).toBe(false);
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(1, "")] })).toBe(false);
		expect(hasActiveAlternativeDamage({ items: [makeAltDamageTrait(1, "  ")] })).toBe(false);
		expect(hasActiveAlternativeDamage({ items: [] })).toBe(false);
		expect(hasActiveAlternativeDamage(null)).toBe(false);
		expect(hasActiveAlternativeDamage(undefined)).toBe(false);
	});
});

/* -------------------------------------------- */
/*  A1: Angriffspfad (statisch, item.js)         */
/* -------------------------------------------- */

describe("A1: attackResult - Ruestung ignoriert, kein Wuerfel-Upgrade mehr", () => {
	it("Alternativ-Schaden-Angriff bucht die eigene Formel und haengt den Ruestung-Hinweis an", () => {
		const rollIdx = itemJs.indexOf("const altDamageRoll = functionStuff.isAlternativeDamage ? await alternativeDamageRoll(functionStuff) : null;");
		expect(rollIdx).toBeGreaterThan(-1);
		const finalIdx = itemJs.indexOf("altDamageRoll", rollIdx + 1);
		expect(finalIdx).toBeGreaterThan(rollIdx);
		const noArmorIdx = itemJs.indexOf('COMBAT.CHAT_ALTDAMAGE_NO_ARMOR', finalIdx);
		expect(noArmorIdx).toBeGreaterThan(finalIdx);
	});

	it("alternativeDamageRoll liest den Bonus aus dem Dialog (functionStuff.alternativeDamageBonus)", () => {
		expect(itemJs).toContain("buildAlternativeDamageFormula(functionStuff.actor, functionStuff.alternativeDamageBonus)");
	});

	it("getItemModifierAlternativedamage baut das Merkmals-Paket (v1.1, kein Waffen-SL-Feld)", () => {
		const fnStart = itemJs.indexOf("getItemModifierAlternativedamage(combatMods");
		expect(fnStart).toBeGreaterThan(-1);
		const fnEnd = itemJs.indexOf("getItemModifier", fnStart + 10);
		const body = itemJs.slice(fnStart, fnEnd === -1 ? fnStart + 3200 : fnEnd);
		/*_Trait-Gate: ohne Eigenschafts-Wahl kein Paket:*/
		expect(body).toContain('altAttr === "none"');
		/*_Paket-Marker je Waffe:*/
		expect(body).toContain('pack.mm1TraitRef = "alternativedamage"');
		expect(body).toContain("pack.altDmgAttribute = altAttr");
		expect(body).toContain("pack.mm1AltDmgBonus = true");
		expect(body).toContain("pack.preselect = true");
		/*_Mitglied mit Alternativ-Schaden-Typ am EIGENEN Paket:*/
		expect(body).toContain("TYPE_ALTERNATIVE_DAMAGE");
		expect(body).toContain("combatMods.weapons[weapons[i].id].package.push(pack)");
		/*_kein heimliches Default-Member mehr (Stilllegung v1-Block):*/
		expect(body).not.toContain("package[0].member.push");
		/*_kein Wuerfel-Upgrade des Waffenschadens:*/
		expect(body).not.toContain("DAM.DICEUPGRADE");
	});
});

/* -------------------------------------------- */
/*  A1: Stilllegung der Waffen-Felder (statisch) */
/* -------------------------------------------- */

describe("A1: Waffen-Felder stillgelegt (v1.1, Rudolfs R5-Entscheidung)", () => {
	it("actor.js: Waffen-DTO ohne doAlternativeDamage und ohne Waffen-Feld-Lektuere", () => {
		expect(actorJs).not.toContain("doAlternativeDamage");
		expect(actorJs).not.toContain("item.system.alternativeDamage");
		/*_defaultWeapon-Initialisierung (Zaehigkeitspfad) bleibt unberuehrt:*/
		expect(actorJs).toContain('alternativeDamageAttribute: "none"');
	});

	it("dialog.js: kein Waffen-Zweig mehr, Alternativ-Schaden kommt aus dem mm1-Tick", () => {
		expect(dialogJs).not.toContain("weapon.doAlternativeDamage");
		const tickIdx = dialogJs.indexOf('if (pack.mm1TraitRef === "alternativedamage") {');
		expect(tickIdx).toBeGreaterThan(-1);
		const block = dialogJs.slice(tickIdx, tickIdx + 900);
		expect(block).toContain("ecData.isAlternativeDamage = true");
		expect(block).toContain("ecData.alternativeDamageAttribute = pack.altDmgAttribute");
		expect(block).toContain("ecData.isMystical = true");
		expect(block).toContain("ecData.ignoreArm = true");
		expect(block).toContain('querySelector(`#altdmgbonus-${did}`)');
		expect(block).toContain("ecData.alternativeDamageBonus = bonusInput?.value?.trim()");
	});

	it("item.js: mm1/mm2/Gestaltwandel-Skip pruefen das MERKMAL statt der Waffe (7 Stellen)", () => {
		expect((itemJs.match(/hasActiveAlternativeDamage\(this\.actor\)\) continue;/g) || []).length).toBe(7);
		expect(itemJs).not.toContain('weapons[i].system.alternativeDamage !== "none") continue;');
	});

	it("template.json: kein alternativesDamageValue mehr (Feld stillgelegt, schema-los am Merkmal)", () => {
		expect(templateJson.includes("alternativeDamageValue")).toBe(false);
	});
});

/* -------------------------------------------- */
/*  A1: Sheets + Dialog-Templates (statisch)     */
/* -------------------------------------------- */

describe("A1: Waffen-Sheets ohne die beiden stillgelegten Felder", () => {
	it("weapon.hbs, tab-weapon-stats.hbs und item-master.hbs tragen KEIN Dropdown und KEIN SL-Feld", () => {
		for (const [name, src] of [["weapon.hbs", weaponHbs], ["tab-weapon-stats.hbs", tabWeaponStats], ["item-master.hbs", itemMaster]]) {
			expect(src.includes('name="system.alternativeDamage"'), `${name}: Dropdown still fehlt`).toBe(false);
			expect(src.includes('name="system.alternativeDamageValue"'), `${name}: SL-Feld still fehlt`).toBe(false);
			expect(src.includes("WEAPON.ALT_DAMAGE_VALUE"), `${name}: i18n-Key-Referenz still fehlt`).toBe(false);
		}
	});
});

describe("A1: Novize-Dropdown am Merkmal (klassisch + modern)", () => {
	it("trait.hbs rendert das Eigenschafts-Dropdown nur am Merkmal Alternativer Schaden", () => {
		expect(traitHbs).toContain("{{#if isAlternativedamage}}");
		expect(traitHbs).toContain('name="system.alternativeDamageAttribute"');
		expect(traitHbs).toContain("altdmg_attribute_selection");
		expect(traitHbs).toContain("TRAIT.ALTDAMAGE_ATTRIBUTE");
	});

	it("item-master.hbs rendert das Dropdown im Novize-Block (Muster Bestienkunde)", () => {
		const noviceIdx = itemMaster.indexOf('{{#ife this.id "novice"}}');
		expect(noviceIdx).toBeGreaterThan(-1);
		const block = itemMaster.slice(noviceIdx, noviceIdx + 900);
		expect(block).toContain("{{#if @root.isAlternativedamage}}");
		expect(block).toContain('name="system.alternativeDamageAttribute"');
		expect(block).toContain("@root.altdmg_attribute_selection");
	});

	it("sheet/item.js liefert isAlternativedamage und die vorlokalisierte Auswahl-Liste", () => {
		expect(sheetItemJs).toContain('context.isAlternativedamage = this.item.system.reference === "alternativedamage"');
		expect(sheetItemJs).toContain("TRAIT.ALTDAMAGE_ATTRIBUTE_NONE");
		expect(sheetItemJs).toContain("ATTRIBUTE_SELECTION");
	});
});

describe("A1: Titel-Suffix am Aktor-Blatt (Muster Bestienkunde)", () => {
	it("player.js baut altDamageTitleSuffix aus der Eigenschafts-Wahl", () => {
		expect(playerSheetJs).toContain("const altDamageTitleSuffix = {}");
		expect(playerSheetJs).toContain("context.altDamageTitleSuffix = altDamageTitleSuffix");
		/*_klassische Liste UND moderne Kacheln (powers-Eintrag):*/
		expect(playerSheetJs).toContain("context.altDamageTitleSuffix?.[item.id]");
		expect(playerSheetJs).toContain("game.symbaroum.config.ATTRIBUTE_SELECTION[attr]");
	});

	it("player-main.hbs haengt den Suffix an den Item-Button an", () => {
		expect(playerMainHbs).toContain("{{lookup @root.altDamageTitleSuffix item.id}}");
	});
});

describe("A1: Dialog-Block in beiden Angriffsdialog-Familien", () => {
	it("dialog.hbs rendert das Bonus-Feld nur beim Alternativer-Schaden-Paket", () => {
		const bonusIdx = dialogHbs.indexOf("{{#if package.mm1AltDmgBonus}}");
		expect(bonusIdx).toBeGreaterThan(-1);
		const block = dialogHbs.slice(bonusIdx, bonusIdx + 500);
		expect(block).toContain('id="altdmgbonus-{{../did}}"');
		expect(block).toContain("DIALOG.ALTDAMAGE_BONUS");
	});

	it("dialog-modern.hbs rendert das Bonus-Feld ebenfalls (Paritaet der Dialoge)", () => {
		const bonusIdx = dialogModernHbs.indexOf("{{#if package.mm1AltDmgBonus}}");
		expect(bonusIdx).toBeGreaterThan(-1);
		/*_Fenster 800 statt 600: seit v1.3 sitzt die Bonus-Zeile im
		  m-ability-frame (fieldset + legend) und ist laenger weggerueckt:*/
		const block = dialogModernHbs.slice(bonusIdx, bonusIdx + 800);
		expect(block).toContain('id="altdmgbonus-{{../did}}"');
		expect(block).toContain("DIALOG.ALTDAMAGE_BONUS");
	});
});

/* -------------------------------------------- */
/*  A3: Heilziel-Daten (item.js, behavioral)     */
/* -------------------------------------------- */

describe("A3: getDamagedAttributes - beschaedigte Eigenschaften", () => {
	it("liefert nur Eigenschaften mit temporaryMod < 0, in Objekt-Reihenfolge", () => {
		const actor = { system: { attributes: ATTRIBUTES({ strongMod: -2, resoluteMod: 0, quickMod: -1, vigilantMod: 3 }) } };
		expect(getDamagedAttributes(actor)).toEqual(["strong", "quick"]);
	});

	it("ohne Alternativen Schaden -> leere Liste", () => {
		expect(getDamagedAttributes({ system: { attributes: ATTRIBUTES() } })).toEqual([]);
	});
});

describe("A3: buildHealTargetChoices - Dialog-Daten der Heilziel-Auswahl", () => {
	it("Zaehigkeit-Eintrag zuerst (selected), dann je beschaedigter Eigenschaft eine Zeile mit Label", () => {
		const actor = { system: { attributes: ATTRIBUTES({ strongMod: -2, resoluteMod: -1 }) } };
		const localizeLabel = (key) => `L:${key}`;
		expect(buildHealTargetChoices(actor, localizeLabel)).toEqual([
			{ value: "toughness", label: "L:DIALOG.HEAL_TARGET_TOUGHNESS", selected: true },
			{ value: "strong", label: "L:ATTRIBUTE.STRONG" },
			{ value: "resolute", label: "L:ATTRIBUTE.RESOLUTE" },
		]);
	});

	it("kein Eigenschafts-Schaden -> null (Wuerfeldialog bleibt unangetastet)", () => {
		expect(buildHealTargetChoices({ system: { attributes: ATTRIBUTES() } }, (key) => key)).toBe(null);
	});
});

/* -------------------------------------------- */
/*  A3: healing-Zweig + Verbands-Gate (statisch) */
/* -------------------------------------------- */

describe("A3: healing() + Verbands-Gate (item.js, statisch)", () => {
	it("healing() traegt den 4. Parameter healAttributeName (Eigenschafts-Zweig)", () => {
		expect(itemJs).toContain("async function healing(healFormula, targetToken, attackFromPC, healAttributeName = null)");
	});

	it("alle drei healing-Calls im standardPowerResult-Block reichen healTargetAttribute durch", () => {
		expect(itemJs).toContain("functionStuff.healFormulaSucceed + healingBonus, functionStuff.healedToken, functionStuff.attackFromPC, functionStuff.healTargetAttribute");
		expect(itemJs).toContain("functionStuff.healFormulaFailed + healingBonus, functionStuff.healedToken, functionStuff.attackFromPC, functionStuff.healTargetAttribute");
		expect(itemJs).toContain('healing("1" + healingBonus, functionStuff.healedToken, functionStuff.attackFromPC, functionStuff.healTargetAttribute)');
	});

	it("Rudolfs ERGAENZUNG: Verbands-Verbrauch nur ohne Eigenschafts-Heilung (Gate vor consumeBandage)", () => {
		const gateIdx = itemJs.indexOf("!functionStuff.medicusExam && !functionStuff.healTargetAttribute && isResourceConsumptionEnabled()");
		expect(gateIdx).toBeGreaterThan(-1);
		const consumeIdx = itemJs.indexOf("consumeBandage(functionStuff.actor)", gateIdx);
		expect(consumeIdx).toBeGreaterThan(gateIdx);
	});

	it("ModifierDialog baut healTargets nur bei Heilformel und liest #healtarget im Submit", () => {
		expect(itemJs).toContain("buildHealTargetChoices(healTargetActor");
		expect(itemJs).toContain("healTargets: healTargets,");
		expect(itemJs).toContain('html[0].querySelector("#healtarget")');
		expect(itemJs).toContain("DIALOG.HEAL_TARGET_PARAM");
	});
});

describe("A3: Heilziel-Select in beiden Wuerfeldialog-Templates", () => {
	it("dialog2.hbs rendert #healtarget nur mit healTargets und vor dem Medicus-Block", () => {
		const healIdx = dialog2.indexOf("{{#if healTargets}}");
		expect(healIdx).toBeGreaterThan(-1);
		expect(dialog2.slice(healIdx, healIdx + 400)).toContain('id="healtarget"');
		const medicusIdx = dialog2.indexOf("{{#if medicus}}", healIdx);
		expect(medicusIdx).toBeGreaterThan(healIdx);
	});

	it("dialog2-modern.hbs rendert #healtarget ebenfalls (Paritaet der Sheets)", () => {
		const healIdx = dialog2Modern.indexOf("{{#if healTargets}}");
		expect(healIdx).toBeGreaterThan(-1);
		expect(dialog2Modern.slice(healIdx, healIdx + 400)).toContain('id="healtarget"');
		const medicusIdx = dialog2Modern.indexOf("{{#if medicus}}", healIdx);
		expect(medicusIdx).toBeGreaterThan(healIdx);
	});
});

/* -------------------------------------------- */
/*  A4: Taegliche Eigenschafts-Heilung (travel)  */
/* -------------------------------------------- */

describe("A4: planAttributeNaturalHealing - +1 je Eigenschaft und Reisetag", () => {
	it("plant je beschaedigter Eigenschaft min(Tage, Schaden)", () => {
		const actor = { system: { attributes: ATTRIBUTES({ strongMod: -3, resoluteMod: -1, quickMod: 0 }) } };
		expect(planAttributeNaturalHealing(actor, 2)).toEqual([
			{ attribute: "strong", amount: 2 },
			{ attribute: "resolute", amount: 1 },
		]);
	});

	it("heilt nie ueber den Schaden hinaus (Klemme Richtung 0)", () => {
		const actor = { system: { attributes: ATTRIBUTES({ strongMod: -2 }) } };
		expect(planAttributeNaturalHealing(actor, 5)).toEqual([{ attribute: "strong", amount: 2 }]);
	});

	it("ohne Tage oder ohne Eigenschafts-Schaden -> leerer Plan", () => {
		expect(planAttributeNaturalHealing({ system: { attributes: ATTRIBUTES({ strongMod: -2 }) } }, 0)).toEqual([]);
		expect(planAttributeNaturalHealing({ system: { attributes: ATTRIBUTES() } }, 3)).toEqual([]);
	});
});

describe("A4: applyAttributeNaturalHealing - Buchung Richtung 0", () => {
	function makeHealActor(mods) {
		const actor = makeActor();
		actor.system = { attributes: ATTRIBUTES(mods) };
		return actor;
	}

	it("bucht temporaryMod Richtung 0, Teilmenge und Klemme am Schaden stimmen", async () => {
		const actor = makeHealActor({ strongMod: -3, resoluteMod: -1 });
		await applyAttributeNaturalHealing(actor, [
			{ attribute: "strong", amount: 2 },
			{ attribute: "resolute", amount: 5 },
		]);
		expect(actor.updates).toEqual([
			{ "system.attributes.strong.temporaryMod": -1 },
			{ "system.attributes.resolute.temporaryMod": 0 },
		]);
	});

	it("ueberspringt Eintraege ohne Menge, ohne Schaden und mit unbekannter Eigenschaft", async () => {
		const actor = makeHealActor({ strongMod: -2, quickMod: 0 });
		await applyAttributeNaturalHealing(actor, [
			{ attribute: "strong", amount: 0 },
			{ attribute: "quick", amount: 3 },
			{ attribute: "unknownattr", amount: 3 },
		]);
		expect(actor.updates).toEqual([]);
	});
});

describe("A4: Albtraum-Kette - attrHeals durchgaengig (statisch)", () => {
	it("recordNightmaresSuccess nimmt die Eigenschafts-Heilung als 4. Parameter", () => {
		expect(travelJs).toContain("export async function recordNightmaresSuccess(actor, healAmount = 0, healDays = 1, attrHeals = [])");
	});

	it("dialog.js reicht die attrHeals aus der Anfrage-Karte in recordNightmaresSuccess", () => {
		const callIdx = dialogJs.indexOf("await recordNightmaresSuccess(");
		expect(callIdx).toBeGreaterThan(-1);
		expect(dialogJs.slice(callIdx, callIdx + 300)).toContain("travelNightmaresAttrHeals");
	});

	it("Socket-Daten und GM-Karte tragen die attrHeals (travelNightmaresAttrHeals + Flag)", () => {
		expect(travelJs).toContain("travelNightmaresAttrHeals");
		expect(travelJs).toContain("travelNightmaresRequest: { actorId: req.actorId, actorName: req.actor.name, heal: req.healed, days: req.days, attrHeals:");
	});
});

/* -------------------------------------------- */
/*  A2: Makro (macro.js, statisch, v1.1)         */
/* -------------------------------------------- */

describe("A2: addAlternativeDamage - einziger Name + GM-Utility (v1.1)", () => {
	it("addAlternativeDamage delegiert an den Dialog, dealAlternativeDamage ist ENTFERNT", () => {
		const addIdx = macroJs.indexOf("addAlternativeDamage()");
		expect(addIdx).toBeGreaterThan(-1);
		expect(macroJs.slice(addIdx, addIdx + 80)).toContain("this.applyAlternativeDamageDialog()");
		expect(macroJs.includes("async dealAlternativeDamage()")).toBe(false);
	});

	it("GM-Utility-Eintrag in der Sidebar (Rudolfs Makro-Antwort 2)", () => {
		expect(macroJs).toContain('name: game.i18n.localize("MACRO.ALTDMG_UTILITY_NAME")');
		expect(macroJs).toContain('command: "game.symbaroum.macros.addAlternativeDamage();"');
		expect(macroJs).toContain('img: "icons/svg/stoned.svg"');
	});

	it("alle elf MACRO.ALTDMG-Keys werden referenziert (keine hartkodierten EN-Texte mehr)", () => {
		for (const key of ["TITLE", "TYPE", "AMOUNT", "APPLY", "CANCEL", "NO_TOKEN", "BAD_FORMULA", "BAD_ATTRIBUTE", "RESULT", "DEATH", "UTILITY_NAME"]) {
			expect(macroJs.includes(`MACRO.ALTDMG_${key}`), `macro.js fehlt: MACRO.ALTDMG_${key}`).toBe(true);
		}
	});

	it("Tod-Check bei Eigenschaft 0: NPC sofort tot, SC sterbend (v1.2 Vault-RAW)", () => {
		const deathIdx = macroJs.indexOf("MACRO.ALTDMG_DEATH");
		expect(deathIdx).toBeGreaterThan(-1);
		const dyingIdx = macroJs.indexOf("MACRO.ALTDMG_DYING");
		expect(dyingIdx).toBeGreaterThan(deathIdx);
		/*_Gate liegt VOR beiden Karten (NPC-Zweig zuerst):*/
		const gateIdx = macroJs.indexOf('actor.type !== "player"');
		expect(gateIdx).toBeGreaterThan(-1);
		expect(gateIdx).toBeLessThan(deathIdx);
		/*_NPC-Zweig: Tod-Karte + Bedingung "Tot"; SC-Zweig: Sterbend-Karte + Condition:*/
		const npcBlock = macroJs.slice(deathIdx, dyingIdx);
		expect(npcBlock).toContain('e.id === "dead"');
		const scBlock = macroJs.slice(dyingIdx, dyingIdx + 400);
		expect(scBlock).toContain('addCondition("dying")');
	});
});

/* -------------------------------------------- */
/*  A1: hooks.js Tod-Check + SC-Gate             */
/* -------------------------------------------- */

describe("A1: hooks.js - Tod bei Eigenschaft 0 (GM-Anwenden-Karte, 5a Option A)", () => {
	it("Tod-Check sitzt im attributeChange-Block: nur Schadens-Buchung, Karte zuerst", () => {
		const blockIdx = hooksJs.indexOf("if (flagData.attributeChange) {");
		expect(blockIdx).toBeGreaterThan(-1);
		const guardIdx = hooksJs.indexOf("flagData.attributeChange < 0", blockIdx);
		expect(guardIdx).toBeGreaterThan(blockIdx);
		const drainedIdx = hooksJs.indexOf("COMBAT.CHAT_ATTRIBUTE_DRAINED", guardIdx);
		expect(drainedIdx).toBeGreaterThan(guardIdx);
		const skullIdx = hooksJs.indexOf("applyDeadOverlay", drainedIdx);
		expect(skullIdx).toBeGreaterThan(drainedIdx);
		/*_der Check gehoert in den attributeChange-Block, nicht dahinter:*/
		const nextBlockIdx = hooksJs.indexOf("if (flagData.corruptionChange)", blockIdx);
		expect(nextBlockIdx).toBeGreaterThan(skullIdx);
	});

	it("SC-Gate: NPC sofort tot (Karte + Overlay), SC nur Sterbend-Condition (v1.2 Vault-RAW)", () => {
		const drainedIdx = hooksJs.indexOf("COMBAT.CHAT_ATTRIBUTE_DRAINED");
		expect(drainedIdx).toBeGreaterThan(-1);
		const skullIdx = hooksJs.indexOf("applyDeadOverlay", drainedIdx);
		expect(skullIdx).toBeGreaterThan(drainedIdx);
		/*_Gate liegt VOR der NPC-Karte (NPC-Zweig zuerst):*/
		const gateIdx = hooksJs.indexOf('if (actor.type !== "player") {');
		expect(gateIdx).toBeGreaterThan(-1);
		expect(gateIdx).toBeLessThan(drainedIdx);
		/*_SC-Zweig: Sterbend-Karte + Condition "Sterbend", KEIN Overlay:*/
		const dyingIdx = hooksJs.indexOf("COMBAT.CHAT_ATTRIBUTE_DYING");
		expect(dyingIdx).toBeGreaterThan(skullIdx);
		const scBlock = hooksJs.slice(dyingIdx, dyingIdx + 400);
		expect(scBlock).toContain('addCondition("dying")');
		expect(scBlock).not.toContain("applyDeadOverlay");
	});
});

/* -------------------------------------------- */
/*  i18n: neue Keys, Paritaet, Platzhalter       */
/* -------------------------------------------- */

const GEISTFORM_KEYS = [
	"DIALOG.HEAL_TARGET",
	"DIALOG.HEAL_TARGET_TOUGHNESS",
	"DIALOG.HEAL_TARGET_PARAM",
	"DIALOG.ALTDAMAGE_BONUS",
	"COMBAT.CHAT_ALTDAMAGE_NO_ARMOR",
	"COMBAT.CHAT_ATTRIBUTE_DRAINED",
	"TRAIT.ALTDAMAGE_ATTRIBUTE",
	"TRAIT.ALTDAMAGE_ATTRIBUTE_NONE",
	"MACRO.ALTDMG_TITLE",
	"MACRO.ALTDMG_TYPE",
	"MACRO.ALTDMG_AMOUNT",
	"MACRO.ALTDMG_APPLY",
	"MACRO.ALTDMG_CANCEL",
	"MACRO.ALTDMG_NO_TOKEN",
	"MACRO.ALTDMG_BAD_FORMULA",
	"MACRO.ALTDMG_BAD_ATTRIBUTE",
	"MACRO.ALTDMG_RESULT",
	"MACRO.ALTDMG_DEATH",
	"MACRO.ALTDMG_UTILITY_NAME",
	"TRAVEL.CARD_NATURAL_HEALING_ATTR",
];

const placeholders = (template) =>
	new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((match) => match[1]));

describe("i18n: Geistform-Keys (de/en)", () => {
	it("alle 20 Geistform-Keys existieren in BEIDEN Sprachen", () => {
		expect(GEISTFORM_KEYS.length).toBe(20);
		for (const key of GEISTFORM_KEYS) {
			expect(de[key], `de.json fehlt: ${key}`).toBeDefined();
			expect(en[key], `en.json fehlt: ${key}`).toBeDefined();
		}
	});

	it("fuehren in beiden Sprachen identische Platzhalter (Format-Bruch-Schutz)", () => {
		for (const key of GEISTFORM_KEYS) {
			expect([...placeholders(de[key])].sort(), `${key}: Platzhalter weichen ab`).toEqual(
				[...placeholders(en[key])].sort()
			);
		}
	});

	it("die stillgelegten Waffen-SL-Feld-Keys sind ENTFERNT (v1.1)", () => {
		expect(de["WEAPON.ALT_DAMAGE_VALUE"]).toBeUndefined();
		expect(en["WEAPON.ALT_DAMAGE_VALUE"]).toBeUndefined();
		expect(de["WEAPON.ALT_DAMAGE_VALUE_HINT"]).toBeUndefined();
		expect(en["WEAPON.ALT_DAMAGE_VALUE_HINT"]).toBeUndefined();
	});

	it("de.json und en.json bleiben paritaetisch (gleiche Key-Menge)", () => {
		expect(Object.keys(de).length).toBe(Object.keys(en).length);
	});
});
