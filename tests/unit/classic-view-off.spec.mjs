/**
 * STILLLEGUNG DER KLASSISCHEN ANSICHT, STUFE 1 (Rudolfs Entscheidung
 * 30.11.2026): Die modernisierte Ansicht ist die EINZIGE Blattansicht -
 * Erzwungen ohne Loeschen (Stufe 1): der klassische Template-Zweig bleibt
 * als toter Pfad liegen, Welt-Setting 'modernSheetEnabled' und der
 * Ansichts-Toggle sind entfallen, das User-Flag 'modernSheetStyle' wird
 * nicht mehr gelesen. Diese Spec pinnt die Absicherung:
 *  - getModernSheetUserStyle() liefert konstant 'modern',
 *    isModernDialogActive() konstant true (Wuerfel-/Item-Dialoge einheitlich).
 *  - MODERN_SHEET_DEFAULT_DESIGN kennt weder defaultStyle noch icons.
 *  - Der klassische Zweig bleibt im Wurzel-Template (player.hbs) erhalten
 *    (Stufe 1 = Umgehen, nicht Tilgen - Rueckweg jederzeit).
 *  - player.js kennt keine toggleModern-Aktion und liest das Setting nicht
 *    mehr; hooks.js registriert es nicht mehr.
 *  - Die 6 entfallenen i18n-Keys sind aus de UND en entfernt; die
 *    Farbwelt-Button-Beschriftung (TOGGLE_MODERN_THEME) bleibt.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { MODERN_SHEET_DEFAULT_DESIGN, getModernSheetUserStyle, isModernDialogActive } from "../../script/common/modernSheetConfig.js";

const deLang = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
const enLang = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
const playerJs = readFileSync(repoPath("script", "sheet", "player.js"), "utf8");
const hooksJs = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");
const itemJs = readFileSync(repoPath("script", "sheet", "item.js"), "utf8");
const playerHbs = readFileSync(repoPath("template", "sheet", "player.hbs"), "utf8");
const settingsDialog = readFileSync(repoPath("template", "modern-sheet-settings.hbs"), "utf8");

describe("Klassische Ansicht stillgelegt (Stufe 1): Ansichts-Funktionen", () => {
	it("getModernSheetUserStyle() liefert konstant 'modern'", () => {
		expect(getModernSheetUserStyle()).toBe("modern");
	});

	it("isModernDialogActive() liefert konstant true (Dialoge einheitlich modern)", () => {
		expect(isModernDialogActive()).toBe(true);
	});

	it("MODERN_SHEET_DEFAULT_DESIGN hat weder defaultStyle noch icons", () => {
		expect(MODERN_SHEET_DEFAULT_DESIGN.defaultStyle).toBeUndefined();
		expect(MODERN_SHEET_DEFAULT_DESIGN.icons).toBeUndefined();
	});
});

describe("Klassische Ansicht stillgelegt (Stufe 1): Umschalter und Setting entfallen", () => {
	it("player.js: keine toggleModern-Aktion, kein modernSheetEnabled-Leser", () => {
		expect(playerJs.includes("action: 'toggleModern'")).toBe(false);
		expect(playerJs.includes("_toggleModernView")).toBe(false);
		expect(playerJs.includes("game.settings.get('symbaroum', 'modernSheetEnabled')")).toBe(false);
		/* Farbwelt-Button und sein Handler bleiben (Design-Frage, keine Ansicht). */
		expect(playerJs.includes("toggleModernTheme")).toBe(true);
	});

	it("item.js: kein modernSheetEnabled-Leser, renderModern konstant vorbereitet", () => {
		expect(itemJs.includes("modernSheetEnabled")).toBe(false);
		expect(itemJs.includes("context.renderModern = true;")).toBe(true);
	});

	it("hooks.js: keine Setting-Registrierung mehr, Design-Dialog-Registrierung bleibt", () => {
		expect(hooksJs.includes("game.settings.register('symbaroum', 'modernSheetEnabled'")).toBe(false);
		expect(hooksJs.includes("game.settings.registerMenu('symbaroum', 'modernSheetDesignMenu'")).toBe(true);
	});

	it("Design-Dialog: kein defaultStyle-Formularfeld mehr", () => {
		expect(settingsDialog.includes('name="defaultStyle"')).toBe(false);
	});
});

describe("Klassische Ansicht stillgelegt (Stufe 1): Klassik-Zweig bleibt toter Pfad", () => {
	it("player.hbs behaelt den renderModern-Schalter UND den klassischen Zweig", () => {
		expect(playerHbs.includes("{{#if renderModern}}")).toBe(true);
		expect(playerHbs.includes("{{else}}")).toBe(true);
	});
});

describe("Klassische Ansicht stillgelegt (Stufe 1): i18n", () => {
	it("die 6 entfallenen Keys sind aus de und en entfernt, Farbwelt-Key bleibt", () => {
		const removedKeys = [
			"BUTTON.TOGGLE_MODERN",
			"MODERN.DESIGN_DEFAULT_STYLE",
			"MODERN.DESIGN_STYLE_CLASSIC",
			"MODERN.DESIGN_STYLE_MODERN",
			"SYMBAROUM.SETTING_MODERNSHEET_ENABLED",
			"SYMBAROUM.SETTING_MODERNSHEET_ENABLED_HINT",
		];
		for (const key of removedKeys) {
			expect(deLang[key]).toBeUndefined();
			expect(enLang[key]).toBeUndefined();
		}
		expect(deLang["BUTTON.TOGGLE_MODERN_THEME"]).toBeDefined();
		expect(enLang["BUTTON.TOGGLE_MODERN_THEME"]).toBeDefined();
	});
});
