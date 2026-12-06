/**
 * MM-2a Paket 1 v1.1 "Gestaltwandel" - Fix-Absicherung (Rudolfs
 * Freigabe 05.12.2026, GILT GENAU EINMAL - VERBRAUCHT).
 *
 * Faellt die statischen Absicherungen der UI-/Datenbasis-Fixes, die
 * keine behavioralen Spec-Heimat haben (die Verhaltens-Fixes 13a/13b
 * und NatKrieger/Korruptionsangriff leben in rootwall-form.spec.mjs,
 * armor-cross.spec.mjs bzw. natural-weapon.spec.mjs):
 *
 *  - PUNKT 11 (Kachel-Ausblendung): player.js blendet die virtuelle
 *    Form-Kachel einer Referenz aus, sobald ein ECHTES Form-Grant-Item
 *    (flags.symbaroum.formGrant) sie vertritt; Kachel bleibt fuer selbst
 *    gelernte Merkmale ohne Form-Item.
 *  - PUNKT 6 (Datenbasis Qualitaeten): Waffen-/Ruestungs-Qualitaets-
 *    Checkboxen ohne value-Attribut (Foundry V14 speichert dann echte
 *    Booleans; Praezedenz Zonen-Runde v1.3.1) in ALLEN drei Templates:
 *    weapon.hbs, armor.hbs, modernes tab-qualities.hbs.
 *  - GM-Aufraeum-Makro: qualitiesNormalize() (String->Boolean,
 *    "flexible"/"true" -> true, "false" -> false) als Utility-Eintrag
 *    mit Macro.create-Once-Guard im "Symbaroum System Macros"-Muster.
 *  - FILEPICKER: Form-Token-Bild im Zonen-Tab mit Kern-<file-picker>
 *    (type image, for = Input-Id) statt nacktem Textfeld; das Formular-
 *    Feld name="system.formTokenImage" bleibt erhalten.
 *  - i18n: QUALITIES_NORMALIZE-Keys in de UND en (Pflege-Sprachen-
 *    Paritaet ist eigener Suite-Test, hier Key-Existenz).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");

describe("MM-2a v1.1 Punkt 11: Kachel-Ausblendung bei Form-Grant-Item (player.js)", () => {
	const playerJs = readSrc("script", "sheet", "player.js");

	it("formTiles werden gegen hasFormGrantItem gefiltert (echtes Item vertritt die Qualitaet)", () => {
		expect(playerJs).toContain("hasFormGrantItem");
		expect(playerJs).toContain(".filter((quality) => !hasFormGrantItem(this.actor, quality.reference))");
	});

	it("virtuelle Kachel bleibt im Spiel: shapeshiftFormQualities erzeugt weiter die Kachel-Liste", () => {
		expect(playerJs).toContain("shapeshiftFormQualities(this.actor)");
	});
});

describe("MM-2a v1.1 Punkt 6: Qualitaets-Checkboxen ohne value-Attribut (echte Booleans)", () => {
	const templates = [
		["weapon.hbs", "sheet", "weapon.hbs"],
		["armor.hbs", "sheet", "armor.hbs"],
		["tab-qualities.hbs", "sheet", "modern", "item", "master", "tab-qualities.hbs"],
	];

	it("keine Qualitaets-Checkbox trägt mehr value=\"flexible\"", () => {
		for (const [label, ...parts] of templates) {
			const src = readSrc("template", ...parts);
			expect(src.includes('type="checkbox" value="flexible"'), label).toBe(false);
			/* Die Checkbox-Inputs selbst bleiben erhalten (nur das value-Attribut faellt). */
			expect(src.includes('name="system.qualities.{{quality}}"'), label).toBe(true);
		}
	});

	it("Bestandsschutz: andere value-Checkboxen (isArtifact/stackable) sind unberuehrt", () => {
		const weaponHbs = readSrc("template", "sheet", "weapon.hbs");
		expect(weaponHbs.includes('name="system.isArtifact"')).toBe(true);
	});
});

describe("MM-2a v1.1 Punkt 6: GM-Aufraeum-Makro qualitiesNormalize (macro.js)", () => {
	const macroJs = readSrc("script", "common", "macro.js");

	it("Utility-Eintrag im setupGMUtilityMacros-Muster (Macro.create once, nie ueberschreiben)", () => {
		expect(macroJs).toContain('command: "game.symbaroum.macros.qualitiesNormalize();"');
		expect(macroJs).toContain("MACRO.QUALITIES_NORMALIZE_NAME");
	});

	it("Konvertierung nur fuer String-Artefakte: flexible/true -> true, false -> false, Booleans unberuehrt", () => {
		expect(macroJs).toContain('value === "flexible" || value === "true"');
		expect(macroJs).toContain('value === "false"');
		expect(macroJs).toContain("typeof value !== \"string\"");
	});

	it("erfasst Welt-Items UND Inventar-Items aller Welt-Akteure (Muster priceBaseMigration)", () => {
		expect(macroJs).toContain("async qualitiesNormalize()");
		expect(macroJs).toContain("game.actors");
	});
});

describe("MM-2a v1.1: FilePicker fuer das Form-Token-Bild (tab-zone.hbs)", () => {
	const tabZoneHbs = readSrc("template", "sheet", "modern", "item", "master", "tab-zone.hbs");

	it("Kern-<file-picker> verknuepft auf das Eingabefeld (for = Input-Id)", () => {
		expect(tabZoneHbs).toContain('<file-picker type="image" for="{{id}}-system.formTokenImage"></file-picker>');
	});

	it("Formular-Feld bleibt erhalten: name=system.formTokenImage, Text-Eingabe moeglich", () => {
		expect(tabZoneHbs).toContain('name="system.formTokenImage"');
		expect(tabZoneHbs).toContain('id="{{id}}-system.formTokenImage"');
	});
});

describe("MM-2a v1.1: i18n-Keys fuer das Qualitaets-Makro (de+en)", () => {
	const de = JSON.parse(readSrc("lang", "de.json"));
	const en = JSON.parse(readSrc("lang", "en.json"));

	it("alle QUALITIES_NORMALIZE-Keys existieren in beiden Pflege-Sprachen", () => {
		const keys = [
			"MACRO.QUALITIES_NORMALIZE_NAME",
			"MACRO.QUALITIES_NORMALIZE_HEADER",
			"MACRO.QUALITIES_NORMALIZE_NONE",
			"MACRO.QUALITIES_NORMALIZE_FIELDS",
			"MACRO.QUALITIES_NORMALIZE_ACCEPT",
			"MACRO.QUALITIES_NORMALIZE_DONE",
		];
		for (const key of keys) {
			expect(de[key]).toBeDefined();
			expect(en[key]).toBeDefined();
		}
	});
});
