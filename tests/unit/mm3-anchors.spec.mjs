/**
 * MM-3-ANKER v1.2 (Rudolfs Bau-Freigabe 12.12.2026): Statische Regression-
 * Anker fuer die v1.1-Fundstellen des Flaechen-&-Auren-Pakets, Muster
 * attr-display.spec.mjs (readFileSync + toContain; mm3.js und player.js
 * sind im Harness nicht ladbar, deshalb Quelltext-Anker).
 *
 * Vier Anker der v1.1-Funde:
 *  - BUG A (Kopplung am unverbundenen Token): Der Wirker der Atem-/
 *    Grabeskaelte-Maschinen wird per UUID aufgeloest (fromUuidSync,
 *    aoe.js-Kanonik) mit game.actors.get-Fallback - NICHT mehr allein
 *    ueber game.actors.get, das bei Kompendiums-NPCs nur den Basis-
 *    Aktor ohne Rider-Daten lieferte.
 *  - BUG B (leere Zonen): Alle Sweeps sammeln Opfer ueber die Fallback-
 *    Kette mit TokenDocument#testInsideRegion (Muster aoe.js
 *    _collectRegionTokens) - region.tokens allein ist unzuverlaessig.
 *  - F5 (statusloser X-Zweig): Der X-Handler in player.js loescht
 *    statuslose Chips direkt als ActiveEffect (SL immer, Immun-Chip
 *    auch Besitzer; Nagend-Chip GM-only via removable-Gate).
 *  - F5 (Button-Daten): Der X-Button in effects.hbs traegt zusaetzlich
 *    data-effect-id, damit statuslose Chips ueberhaupt adressierbar
 *    sind.
 *
 * Drei zusaetzliche v1.3-Anker (Rudolfs Testrunde v1.2):
 *  - P3/P6: kein zusaetzliches dialog.render nach symbDialog mehr
 *    (der Re-Render wischte die onRender-Inline-Styles der Brew-Optik).
 *  - P9: Kegel-Bereitkarte im AoE-Zonenkarten-Muster (mm3ConeCard-Flag,
 *    aoe-zone-btn-Tasten, Stilllegen mit den AoE-Endetexten).
 *  - P10: Kreatur-Tod raeumt zusaetzlich die Grabeskaelte-
 *    Begleiteffekte derselben Szene (mm3GraveColdZoneCleanup).
 *
 * Ein v1.4-Anker (Rudolfs Testrunde v1.3, roter Punkt 6):
 *  - P6: Die Kegel-Bereitkarte nutzt das volle AoE-Kartengeruest
 *    (Container symbaroum chat aoe-card aoe-zone-card wie
 *    aoe-zone-card.hbs, damit Rahmen und Tasten-Farbung der
 *    css-Regeln .symbaroum.aoe-card greifen) samt AoE-Titel im
 *    Format AOE.REGION_NAME „{Kraft} [{Wirker}]" im Karten-Flag.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const mm3Js = readSrc("script", "common", "mm3.js");
const playerJs = readSrc("script", "sheet", "player.js");
const effectsHbs = readSrc("template", "sheet", "modern", "tab", "effects.hbs");

describe("mm3.js: Wirker-Aufloesung und Opfer-Sammlung (v1.1 BUG A/B)", () => {
	it("Wirker wird primaer per fromUuidSync aufgeloest (game.actors.get nur als Fallback)", () => {
		expect(mm3Js).toContain("function mm3ResolveCreatureActor(uuid, legacyId)");
		expect(mm3Js).toContain("doc = fromUuidSync(uuidText);");
		expect(mm3Js).toContain('game.actors?.get(legacyText) ?? null');
		/* UUID-Feld ist an allen Maschinen-Stellen im Spiel (Anfragekarte
		   UND Bereit-Karte tragen data-mm3-creature/state). */
		expect(mm3Js).toContain("creatureActorUuid: creatureActor?.uuid ?? \"\"");
		expect(mm3Js).toContain("creatureActorUuid: String(creatureActor.uuid ?? \"\")");
	});

	it("Opfer-Sammlung faellt auf TokenDocument#testInsideRegion zurueck (Muster _collectRegionTokens)", () => {
		/* S1 Helfer-Basis (11.12.2026): Logik liegt jetzt in helpers.js
		   collectRegionTokens, mm3.js leitet weiter. */
		const helpersJs = readSrc("script", "common", "helpers.js");
		expect(mm3Js).toContain("function mm3CollectRegionTokens(region)");
		expect(mm3Js).toContain("return collectRegionTokens(region);");
		expect(helpersJs).toContain('typeof doc.testInsideRegion === "function"');
		expect(helpersJs).toContain("inside = doc.testInsideRegion(region);");
	});
});

describe("Effekte-Tab: statuslose Chips per X loeschbar (v1.1/F5)", () => {
	it("player.js loescht statuslose Chips direkt als ActiveEffect (SL immer, Immun auch Besitzer)", () => {
		expect(playerJs).toContain("const effectId = removeBtn?.dataset?.effectId;");
		expect(playerJs).toContain("if (!statusId) {");
		expect(playerJs).toContain("const statuslessEffect = this.actor.effects?.get(effectId) ?? null;");
		expect(playerJs).toContain("statuslessFlagData?.gravelycoldImmune && this.actor.isOwner");
	});

	it("effects.hbs traegt data-effect-id am X-Button", () => {
		expect(effectsHbs).toContain('data-effect-remove="{{statusId}}"');
		expect(effectsHbs).toContain('data-effect-id="{{id}}"');
	});
});

describe("mm3.js: v1.3-Anker (Brew-Optik, Kegel-Karte, Tod-Raeumung)", () => {
	it("kein zusaetzliches render nach symbDialog mehr (Re-Render hob die Brew-Optik auf)", () => {
		/* symbDialog rendert selbst (renderPromise-verdrahtet); ein
		   dialog?.render?.(true) danach wischt die onRender-Inline-
		   Styles (Tasten nebeneinander statt uebereinander). */
		expect(mm3Js).not.toContain("dialog?.render?.(true)");
	});

	it("Kegel-Bereitkarte im AoE-Zonenkarten-Muster mit Stilllege-Flag", () => {
		expect(mm3Js).toContain("function mm3SettleConeCards(regionId, sceneId, endText)");
		expect(mm3Js).toContain("flags: { symbaroum: { mm3ConeCard:");
		expect(mm3Js).toContain('class="aoe-zone-btn mm3-cone-trigger"');
		expect(mm3Js).toContain('class="aoe-zone-btn aoe-zone-end mm3-cone-cancel"');
		expect(mm3Js).toContain('game.i18n.localize("AOE.BUTTON_TRIGGER")');
		expect(mm3Js).toContain('game.i18n.localize("AOE.BUTTON_ABORT")');
		expect(mm3Js).toContain('game.i18n.localize("AOE.END_MESSAGE")');
		expect(mm3Js).toContain('game.i18n.localize("AOE.ABORT_MESSAGE")');
	});

	it("Kreatur-Tod raeumt Grabeskaelte-Begleiteffekte derselben Szene", () => {
		expect(mm3Js).toContain("const hadGraveCold = stale.some(");
		expect(mm3Js).toContain("MM-3: Tod raeumt Grabeskaelte-Begleiteffekte");
		expect(mm3Js).toContain("await mm3GraveColdZoneCleanup(scene);");
	});

	it("Bereitkarte im AoE-Kartengeruest mit Rahmen und AoE-Titel (v1.4/6)", () => {
		expect(mm3Js).toContain('class="symbaroum chat aoe-card aoe-zone-card"');
		expect(mm3Js).toContain('game.i18n.format("AOE.REGION_NAME"');
		expect(mm3Js).toContain('name: String(cardName)');
	});
});
