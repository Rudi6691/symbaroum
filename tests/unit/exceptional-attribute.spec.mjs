/**
 * AUSSERGEWOEHNliche EIGENSCHAFT v1 (Rudolfs Freigabe 02.12.2026):
 * Unit-Suite fuer die Passiv-Engine der bisher rein manuellen Faehigkeit.
 *
 * Umfang (aus der Aussergewoehnliche-Eigenschaft-Analyse + Rudolfs
 * Klarungsrunde 02.12.):
 *  - Eigenschafts-Wahl am Faehigkeits-Item im Novize-Tab (klassisch +
 *    modern, Muster Alternativer Schaden), schema-loses Feld
 *    system.exceptionalAttribute ("none" = Nicht gewaehlt).
 *  - Stufenleiter Novize +1 / Adept +2 / Meister +3 als ECHTER Bonus ueber
 *    den _addBonusData-Kanal in die Bonus-Aggregation (Bonus-Spalte und
 *    Gesamt im Eigenschaften-Dialog gratis; fluechtiges Objekt statt
 *    Schreibzugriff auf item.system.bonus - keine Akkumulation).
 *  - Anzeigetitel-ERSATZ "Aussergewoehnliche {Eigenschaftsname}" bei
 *    gewaehlter Eigenschaft, EINZIGE Genus-Abweichung Scharfsinn maskulin
 *    ("Aussergewoehnlicher Scharfsinn"); Flaechen analog Bestienkunde
 *    (klassische Liste, moderne Kacheln, Kampf-Favoriten), gespeicherter
 *    Item-Name unberuehrt.
 *  - Badge (v1-Fix, Rudolfs Freigabe 02.12.2026, Doc 25.3): Die
 *    Faehigkeit ist vollautomatisch passiv OHNE Wuerfeldialog - KEIN
 *    Eintrag mehr in config.scriptedAbilities (Proben-Badge via
 *    markScripted), stattdessen isIntegrated-Kanal im actor.js-
 *    Engine-Block (Muster Alternativer Schaden, span "automatic1").
 *
 * Muster: behavioral gegen die echten Exporte aus script/common/item.js
 * (Fixtures aus tests/helpers/fixtures.mjs, game-Mock aus setup.mjs mit
 * echtem lang/de.json) plus statische Anker fuer die nicht ladbaren bzw.
 * template-seitigen Teile (actor.js-Verdrahtung, Sheet-Kontext, Templates,
 * i18n-Paritaet - Stil geistform.spec.mjs). Umlaut-Wert-Literale als
 * \u00xx-Escape, um charset-sauber zu bleiben (Muster attr-display.spec).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { makeItem } from "../helpers/fixtures.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import {
	getExceptionalAttributeChoice,
	getExceptionalAttributeBonus,
	getExceptionalAttributeTitle,
} from "../../script/common/item.js";

/* Setup: game.symbaroum.config mocken (Muster natural-weapon.spec.mjs,
   game ist der globale Stub aus setup.mjs). */
game.symbaroum.config = SYMBAROUM;

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const actorJs = readSrc("script", "common", "actor.js");
const configJs = readSrc("script", "common", "config.js");
const itemJs = readSrc("script", "common", "item.js");
const sheetItemJs = readSrc("script", "sheet", "item.js");
const playerSheetJs = readSrc("script", "sheet", "player.js");
const itemMasterHbs = readSrc("template", "sheet", "modern", "item", "master", "item-master.hbs");
const abilityHbs = readSrc("template", "sheet", "ability.hbs");
const playerMainHbs = readSrc("template", "sheet", "tab", "player-main.hbs");
const deJson = readSrc("lang", "de.json");
const enJson = readSrc("lang", "en.json");
const templateJson = readSrc("template.json");

/** Faehigkeits-Fixture mit gewaehlter Eigenschaft und Stufe (1-3). */
function makeExItem(attribute = undefined, level = null, systemExtra = {}) {
	const item = makeItem({
		name: "Au\u00dfergew\u00f6hnliche Eigenschaft",
		type: "ability",
		system: { reference: "exceptionalattribute", ...systemExtra },
	});
	if (attribute !== undefined) item.system.exceptionalAttribute = attribute;
	if (level !== null) item.getLevel = () => ({ level });
	return item;
}

describe("Aussergewoehnliche Eigenschaft: config-Anker", () => {
	it("scriptedAbilities enthaelt exceptionalattribute NICHT (Proben-Badge weg, v1-Fix)", () => {
		expect(SYMBAROUM.scriptedAbilities).not.toContain("exceptionalattribute");
	});

	it("config.js fuehrt exceptionalattribute nicht mehr in scriptedAbilities (Quell-Anker)", () => {
		expect(configJs).not.toMatch(/"exceptionalattribute"/);
	});

	it("actor.js setzt isIntegrated im Engine-Block (Vollautomatik-Badge, Muster Alternativer Schaden)", () => {
		expect(actorJs).toMatch(/exaBonus[\s\S]{0,400}?item\.system\.isIntegrated = true/);
	});

	it("actor.js koppelt isIntegrated an die Engine-Lieferung (Wahl + erlernte Stufe, kein Badge ohne Bonus)", () => {
		expect(actorJs).toMatch(/if \(exaBonus\) \{\s*item\.system\.isIntegrated = true/);
	});

	it("ATTRIBUTE_SELECTION deckt genau die 8 Eigenschaften aus SYMBAROUM.attributes", () => {
		expect(Object.keys(SYMBAROUM.ATTRIBUTE_SELECTION).sort()).toEqual([...SYMBAROUM.attributes].sort());
	});
});

describe("Aussergewoehnliche Eigenschaft: Eigenschafts-Wahl (getExceptionalAttributeChoice)", () => {
	it('liefert die gewaehlte Eigenschaft ("accurate")', () => {
		expect(getExceptionalAttributeChoice(makeExItem("accurate"))).toBe("accurate");
	});

	it('trimmt Whitespace um die Wahl', () => {
		expect(getExceptionalAttributeChoice(makeExItem("  resolute "))).toBe("resolute");
	});

	it('liefert null bei "none", leer und ungesetztem Feld', () => {
		expect(getExceptionalAttributeChoice(makeExItem("none"))).toBeNull();
		expect(getExceptionalAttributeChoice(makeExItem(""))).toBeNull();
		expect(getExceptionalAttributeChoice(makeExItem())).toBeNull();
	});

	it("liefert null bei unbekannter Eigenschaft (kein ATTRIBUTE_SELECTION-Eintrag)", () => {
		expect(getExceptionalAttributeChoice(makeExItem("quatsch"))).toBeNull();
	});
});

describe("Aussergewoehnliche Eigenschaft: Stufenleiter (getExceptionalAttributeBonus)", () => {
	it("Novize liefert +1 auf die gewaehlte Eigenschaft", () => {
		expect(getExceptionalAttributeBonus(makeExItem("accurate", 1))).toEqual({ attribute: "accurate", value: 1 });
	});

	it("Adept liefert +2", () => {
		expect(getExceptionalAttributeBonus(makeExItem("cunning", 2))).toEqual({ attribute: "cunning", value: 2 });
	});

	it("Meister liefert +3", () => {
		expect(getExceptionalAttributeBonus(makeExItem("strong", 3))).toEqual({ attribute: "strong", value: 3 });
	});

	it("Stufe 0 (nicht erlernt) liefert keinen Bonus", () => {
		expect(getExceptionalAttributeBonus(makeExItem("accurate", 0))).toBeNull();
	});

	it("ohne getLevel (Stufe-Stub fehlt) liefert die Leiter 0 => null", () => {
		expect(getExceptionalAttributeBonus(makeExItem("accurate"))).toBeNull();
	});

	it("ohne Eigenschafts-Wahl liefert keinen Bonus - hoechste Stufe", () => {
		expect(getExceptionalAttributeBonus(makeExItem(undefined, 3))).toBeNull();
	});
});

describe("Aussergewoehnliche Eigenschaft: Anzeigetitel (getExceptionalAttributeTitle)", () => {
	it('ersetzt den Titel mit "Aussergewoehnliche {Eigenschaftsname}" (Praezision)', () => {
		expect(getExceptionalAttributeTitle(makeExItem("accurate", 1))).toBe(
			"Au\u00dfergew\u00f6hnliche Pr\u00e4zision"
		);
	});

	it("Genus-Sonderfall Scharfsinn: Aussergewoehnlicher Scharfsinn", () => {
		expect(getExceptionalAttributeTitle(makeExItem("cunning", 2))).toBe(
			"Au\u00dfergew\u00f6hnlicher Scharfsinn"
		);
	});

	it("zweites feminines Beispiel: Aussergewoehnliche Staerke", () => {
		expect(getExceptionalAttributeTitle(makeExItem("strong", 3))).toBe(
			"Au\u00dfergew\u00f6hnliche St\u00e4rke"
		);
	});

	it("ohne Wahl bleibt der Titel-Ersatz aus (null)", () => {
		expect(getExceptionalAttributeTitle(makeExItem(undefined, 3))).toBeNull();
	});

	it("Titel ist WAHL-getrieben, nicht Stufen-getrieben (Stufe 0, Wahl gesetzt)", () => {
		expect(getExceptionalAttributeTitle(makeExItem("vigilant", 0))).toBe(
			"Au\u00dfergew\u00f6hnliche Aufmerksamkeit"
		);
	});
});

describe("Aussergewoehnliche Eigenschaft: statische Verdrahtung", () => {
	it("actor.js speist den Bonus ueber _addBonusData in die Aggregation", () => {
		expect(actorJs.includes("getExceptionalAttributeBonus(item)")).toBe(true);
		expect(actorJs.includes("this._addBonusData(system.bonus, item, { [exaBonus.attribute]: exaBonus.value }, exaBonus.attribute)")).toBe(true);
	});

	it("actor.js importiert getExceptionalAttributeBonus aus item.js", () => {
		expect(actorJs.includes("getExceptionalAttributeBonus } from \"./item.js\"")).toBe(true);
	});

	it("sheet/item.js baut Kontext-Flag und Auswahl-Liste (Muster Alternativer Schaden)", () => {
		expect(sheetItemJs.includes('context.isExceptionalattribute = this.item.system.reference === "exceptionalattribute"')).toBe(true);
		expect(sheetItemJs.includes("context.exattribute_selection")).toBe(true);
	});

	it("item-master.hbs: Novizen-Dropdown system.exceptionalAttribute (modern)", () => {
		expect(itemMasterHbs.includes('name="system.exceptionalAttribute"')).toBe(true);
		expect(itemMasterHbs.includes("exattribute_selection")).toBe(true);
	});

	it("ability.hbs: Novizen-Dropdown system.exceptionalAttribute (klassisch)", () => {
		expect(abilityHbs.includes('name="system.exceptionalAttribute"')).toBe(true);
		expect(abilityHbs.includes("exattribute_selection")).toBe(true);
	});

	it("player.js: Titel-Map + Ersatz in entry.name (moderne Kacheln, Kampf-Favoriten erben)", () => {
		expect(playerSheetJs.includes("const exAttributeTitle = {};")).toBe(true);
		expect(playerSheetJs.includes("getExceptionalAttributeTitle(item)")).toBe(true);
		expect(playerSheetJs.includes("(context.exAttributeTitle?.[item.id] ?? item.name)")).toBe(true);
	});

	it("player-main.hbs: Titel-Ersatz vor den Suffix-Lookups (klassische Liste)", () => {
		expect(playerMainHbs.includes("{{ifThen (lookup @root.exAttributeTitle item.id) (lookup @root.exAttributeTitle item.id) item.name}}")).toBe(true);
	});

	it("i18n: alle 4 neuen Keys in de UND en (Paritaet)", () => {
		for (const key of [
			"ABILITY.EXATTRIBUTE_ATTRIBUTE",
			"ABILITY.EXATTRIBUTE_NONE",
			"ABILITY.EXATTRIBUTE_TITLE",
			"ABILITY.EXATTRIBUTE_TITLE_CUNNING",
		]) {
			expect(deJson.includes(`"${key}"`), `de.json fehlt: ${key}`).toBe(true);
			expect(enJson.includes(`"${key}"`), `en.json fehlt: ${key}`).toBe(true);
		}
	});

	it("template.json: Ability-Template enthaelt das bonus-Template (Kanal-Voraussetzung)", () => {
		const model = JSON.parse(templateJson);
		expect(model.Item.ability.templates).toContain("bonus");
		const bonusKeys = Object.keys(model.Item.templates.bonus.bonus);
		for (const attr of SYMBAROUM.attributes) {
			expect(bonusKeys, `bonus-Template fehlt: ${attr}`).toContain(attr);
		}
	});

	it("item.js: Titel-Sonderfall Scharfsinn und Format-Key verdrahtet", () => {
		expect(itemJs.includes('chosen === "cunning"')).toBe(true);
		expect(itemJs.includes("ABILITY.EXATTRIBUTE_TITLE_CUNNING")).toBe(true);
		expect(itemJs.includes('game.i18n.format("ABILITY.EXATTRIBUTE_TITLE", { attribute: label })')).toBe(true);
	});
});
