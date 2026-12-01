/**
 * GEISTFORM-PAKET v1 (Rudolfs RAW-Freigabe 01.12.2026, Wortlaut "Ja,
 * bauen - aber mit Ergaenzung", Ergaenzung: "Verbands-Ressource wird
 * nur verbraucht, wenn Zaehigkeit geheilt wird"): Unit-Suite fuer
 * Schiene A (Alternativer Schaden + Heil-Erweiterung + taegliche
 * Eigenschafts-Heilung).
 *
 * Getestet werden die vier Umsetzungs-Punkte:
 *  - A1 RAW-Kern Alternativer Schaden: Festpunkte je Merkmalsstufe
 *    (Novize 3 / Adept 4 / Meister 5 = 2 + Stufe), SL-Feld an der
 *    Waffe (alternativeDamageValue, Zahl ODER Wuerfel-Formel) gewinnt,
 *    Ruestung ignoriert, Eigenschaft 0 = Tod (Karte + Totenschaedel),
 *    ohne Merkmal bleibt der Waffenschaden unangetastet.
 *  - A2 Makro: addAlternativeDamage/dealAlternativeDamage delegieren
 *    an EINEN i18n-Dialog (applyAlternativeDamageDialog), Formeln
 *    erlaubt, Tod-Check bei total <= 0.
 *  - A3 Heil-Erweiterung: Heilziel-Auswahl (Zaehigkeit Default plus
 *    je beschaedigter Eigenschaft), healing() bucht temporaryMod
 *    Richtung 0 mit Cap am Schaden; Rudolfs ERGAENZUNG: Verbands-
 *    Verbrauch nur noch bei Zaehigkeits-Heilung.
 *  - A4 Taegliche Eigenschafts-Heilung: +1 je beschaedigter Eigen-
 *    schaft pro Reisetag (Klemme am Schaden), unabhaengig von der
 *    Zaehigkeits-Heilung, auch durch die Albtraum-Probe-Kette
 *    (recordNightmaresSuccess mit attrHeals aus dialog.js).
 *
 * Muster: behavioral gegen die echten Exporte (item.js/travel.js,
 * Proto-Stubs aus tests/helpers/fixtures.mjs) plus statische Anker
 * fuer die nicht ladbaren bzw. template-seitigen Teile (hooks.js
 * Tod-Check, dialog2-Templates, Makro-Dialog, Waffen-Sheets,
 * template.json, i18n-Paritaet - Stil gm-apply-guard/effects-tab).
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
} from "../../script/common/item.js";
import {
	planAttributeNaturalHealing,
	applyAttributeNaturalHealing,
} from "../../script/common/travel.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const itemJs = readSrc("script", "common", "item.js");
const hooksJs = readSrc("script", "common", "hooks.js");
const travelJs = readSrc("script", "common", "travel.js");
const dialogJs = readSrc("script", "common", "dialog.js");
const macroJs = readSrc("script", "common", "macro.js");
const templateJson = readSrc("template.json");
const dialog2 = readSrc("template", "chat", "dialog2.hbs");
const dialog2Modern = readSrc("template", "chat", "dialog2-modern.hbs");
const weaponHbs = readSrc("template", "sheet", "weapon.hbs");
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
function makeAltDamageTrait(level) {
	const trait = makeItem({ type: "trait", system: { reference: "alternativedamage" } });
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
/*  A1: Wirksame Formel (item.js)                */
/* -------------------------------------------- */

describe("A1: buildAlternativeDamageFormula - SL-Feld gewinnt", () => {
	it("SL-Feld an der Waffe gewinnt ueber die Merkmals-Stufe (Zahl und Wuerfel-Formel)", () => {
		const actor = { items: [makeAltDamageTrait(3)] };
		expect(buildAlternativeDamageFormula(actor, { system: { alternativeDamageValue: "1d6" } })).toBe("1d6");
		expect(buildAlternativeDamageFormula(actor, { system: { alternativeDamageValue: "7" } })).toBe("7");
		/*_whitespace wird getrimmt:*/
		expect(buildAlternativeDamageFormula(actor, { system: { alternativeDamageValue: "  5 " } })).toBe("5");
	});

	it("ohne SL-Feld: RAW-Festpunkte je Merkmalsstufe (Novize 3 / Adept 4 / Meister 5)", () => {
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(1)] }, { system: {} })).toBe("3");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(2)] }, { system: {} })).toBe("4");
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(3)] }, { system: {} })).toBe("5");
	});

	it("weder SL-Feld noch Merkmal -> null (Altbestand: Waffenschaden)", () => {
		expect(buildAlternativeDamageFormula({ items: [] }, { system: {} })).toBe(null);
		expect(buildAlternativeDamageFormula({ items: [makeAltDamageTrait(0)] }, { system: {} })).toBe(null);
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

	it("getItemModifierAlternativedamage wuerfelt NICHT mehr auf (DAM.DICEUPGRADE entfernt)", () => {
		const fnStart = itemJs.indexOf("getItemModifierAlternativedamage(combatMods");
		expect(fnStart).toBeGreaterThan(-1);
		const fnEnd = itemJs.indexOf("getItemModifier", fnStart + 10);
		const body = itemJs.slice(fnStart, fnEnd === -1 ? fnStart + 2500 : fnEnd);
		expect(body).not.toContain("DAM.DICEUPGRADE");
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
/*  A2: Makro-Dialog (macro.js, statisch)        */
/* -------------------------------------------- */

describe("A2: applyAlternativeDamageDialog - EIN i18n-Dialog", () => {
	it("beide Bestandsnamen delegieren an denselben Dialog (Hotbar-Kompatibilitaet)", () => {
		const addIdx = macroJs.indexOf("addAlternativeDamage()");
		expect(addIdx).toBeGreaterThan(-1);
		expect(macroJs.slice(addIdx, addIdx + 80)).toContain("this.applyAlternativeDamageDialog()");
		const dealIdx = macroJs.indexOf("async dealAlternativeDamage()");
		expect(dealIdx).toBeGreaterThan(-1);
		expect(macroJs.slice(dealIdx, dealIdx + 100)).toContain("this.applyAlternativeDamageDialog();");
	});

	it("alle zehn MACRO.ALTDMG-Keys werden referenziert (keine hartkodierten EN-Texte mehr)", () => {
		for (const key of ["TITLE", "TYPE", "AMOUNT", "APPLY", "CANCEL", "NO_TOKEN", "BAD_FORMULA", "BAD_ATTRIBUTE", "RESULT", "DEATH"]) {
			expect(macroJs.includes(`MACRO.ALTDMG_${key}`), `macro.js fehlt: MACRO.ALTDMG_${key}`).toBe(true);
		}
	});

	it("Tod-Check bei Eigenschaft 0: Karte + dead-Zustand", () => {
		const deathIdx = macroJs.indexOf("MACRO.ALTDMG_DEATH");
		expect(deathIdx).toBeGreaterThan(-1);
		expect(macroJs.slice(deathIdx, deathIdx + 400)).toContain('e.id === "dead"');
	});
});

/* -------------------------------------------- */
/*  A1: hooks.js Tod-Check + template.json       */
/* -------------------------------------------- */

describe("A1: hooks.js - Tod bei Eigenschaft 0 (GM-Anwenden-Karte)", () => {
	it("Tod-Check sitzt im attributeChange-Block: nur Schadens-Buchung, Karte + Totenschaedel", () => {
		const blockIdx = hooksJs.indexOf("if (flagData.attributeChange) {");
		expect(blockIdx).toBeGreaterThan(-1);
		const guardIdx = hooksJs.indexOf("flagData.attributeChange < 0", blockIdx);
		expect(guardIdx).toBeGreaterThan(blockIdx);
		const drainedIdx = hooksJs.indexOf("COMBAT.CHAT_ATTRIBUTE_DRAINED", guardIdx);
		expect(drainedIdx).toBeGreaterThan(guardIdx);
		const skullIdx = hooksJs.indexOf("applyDeadOverlay", drainedIdx);
		expect(skullIdx).toBeGreaterThan(drainedIdx);
		/*der Check gehoert in den attributeChange-Block, nicht dahinter:*/
		const nextBlockIdx = hooksJs.indexOf("if (flagData.corruptionChange)", blockIdx);
		expect(nextBlockIdx).toBeGreaterThan(skullIdx);
	});
});

describe("A1: template.json - SL-Feld an allen 10 Waffen-Definitionen", () => {
	it('alternativeDamageValue folgt JEDEM "alternativeDamage": "none" (Default leer)', () => {
		const pairs = [...templateJson.matchAll(/"alternativeDamage": "none",\s*"alternativeDamageValue": ""/g)];
		expect(pairs.length).toBe(10);
		expect((templateJson.match(/"alternativeDamageValue"/g) || []).length).toBe(10);
	});
});

describe("A1: SL-Feld in allen drei Waffen-Sheets (klassisch + modern)", () => {
	it("weapon.hbs, tab-weapon-stats.hbs und item-master.hbs tragen Input + Tooltip-Hinweis", () => {
		for (const [name, src] of [["weapon.hbs", weaponHbs], ["tab-weapon-stats.hbs", tabWeaponStats], ["item-master.hbs", itemMaster]]) {
			expect(src.includes('name="system.alternativeDamageValue"'), `${name}: SL-Feld fehlt`).toBe(true);
			expect(src.includes("WEAPON.ALT_DAMAGE_VALUE_HINT"), `${name}: Tooltip-Hinweis fehlt`).toBe(true);
		}
	});
});

/* -------------------------------------------- */
/*  i18n: neue Keys, Paritaet, Platzhalter       */
/* -------------------------------------------- */

const GEISTFORM_KEYS = [
	"DIALOG.HEAL_TARGET",
	"DIALOG.HEAL_TARGET_TOUGHNESS",
	"DIALOG.HEAL_TARGET_PARAM",
	"COMBAT.CHAT_ALTDAMAGE_NO_ARMOR",
	"COMBAT.CHAT_ATTRIBUTE_DRAINED",
	"WEAPON.ALT_DAMAGE_VALUE",
	"WEAPON.ALT_DAMAGE_VALUE_HINT",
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
	"TRAVEL.CARD_NATURAL_HEALING_ATTR",
];

const placeholders = (template) =>
	new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((match) => match[1]));

describe("i18n: Geistform-Keys (de/en)", () => {
	it("alle 18 neuen Keys existieren in BEIDEN Sprachen", () => {
		expect(GEISTFORM_KEYS.length).toBe(18);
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
});
