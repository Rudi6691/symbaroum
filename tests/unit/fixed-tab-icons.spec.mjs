/**
 * FESTE TAB-ICONS (Rudolfs Entscheidung 30.11.2026, Effekte-Tab-Designrunde):
 * Die Rail-Icons des modernen Blatts sind nicht mehr pro Welt konfigurierbar
 * (die Spieler haben sich an die Icons gewoehnt). Diese Spec pinnt die
 * Absicherung der Konvention:
 *  - MODERN_TAB_ICONS (moderneSheetConfig.js) ist die einzige Icon-Quelle,
 *    komplett (6 Reiter inkl. Effekte) und Font-Awesome-solid ("fas fa-").
 *  - Das Wurzel-Template referenziert alle 6 Icons als Literale und KEINE
 *    tabIcons-Kontextvariable mehr.
 *  - Der GM-Design-Dialog (modern-sheet-settings.hbs) hat kein Icon-Feld
 *    mehr, MODERN_SHEET_DEFAULT_DESIGN traegt keinen icons-Schluessel.
 *  - Die 7 DESIGN_ICON*-i18n-Keys sind aus DE UND EN entfernt.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { MODERN_SHEET_DEFAULT_DESIGN, MODERN_TAB_ICONS } from "../../script/common/modernSheetConfig.js";

const deLang = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
const enLang = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
const playerModern = readFileSync(repoPath("template", "sheet", "modern", "player-modern.hbs"), "utf8");
const settingsDialog = readFileSync(repoPath("template", "modern-sheet-settings.hbs"), "utf8");

const TABS = ["combat", "effects", "powers", "gear", "bio", "notes"];

describe("Feste Tab-Icons: Konstante", () => {
	it("MODERN_TAB_ICONS deckt alle 6 Reiter mit nicht-leerem fas-Icon", () => {
		expect(Object.keys(MODERN_TAB_ICONS).sort()).toEqual(TABS.slice().sort());
		for (const tab of TABS) {
			expect(MODERN_TAB_ICONS[tab].startsWith("fas fa-")).toBe(true);
		}
	});

	it("Effekte-Reiter traegt das beschlossene person-rays-Icon", () => {
		expect(MODERN_TAB_ICONS.effects).toBe("fas fa-person-rays");
	});

	it("MODERN_SHEET_DEFAULT_DESIGN hat keinen icons-Schluessel mehr", () => {
		expect(MODERN_SHEET_DEFAULT_DESIGN.icons).toBeUndefined();
	});
});

describe("Feste Tab-Icons: Templates und i18n", () => {
	it("player-modern.hbs nutzt alle 6 Icons als Literale (keine tabIcons-Variable)", () => {
		expect(playerModern.includes("tabIcons")).toBe(false);
		for (const tab of TABS) {
			expect(playerModern.includes(MODERN_TAB_ICONS[tab])).toBe(true);
		}
	});

	it("Design-Dialog hat kein Icon-Feld und keine DESIGN_ICONS-Referenz", () => {
		expect(settingsDialog.includes("icons.")).toBe(false);
		expect(settingsDialog.includes("MODERN.DESIGN_ICONS")).toBe(false);
	});

	it("die 7 DESIGN_ICON*-Keys sind aus de und en entfernt", () => {
		const removedKeys = [
			"MODERN.DESIGN_ICONS",
			"MODERN.DESIGN_ICONS_HINT",
			"MODERN.DESIGN_ICON_COMBAT",
			"MODERN.DESIGN_ICON_POWERS",
			"MODERN.DESIGN_ICON_GEAR",
			"MODERN.DESIGN_ICON_BIO",
			"MODERN.DESIGN_ICON_NOTES",
		];
		for (const key of removedKeys) {
			expect(deLang[key]).toBeUndefined();
			expect(enLang[key]).toBeUndefined();
		}
	});
});
