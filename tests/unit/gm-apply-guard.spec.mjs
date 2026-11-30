/**
 * Suite: Effekte-Tab v1.5.1 - Verbrauchs-Guard fuer GM-Anwenden-Karten
 * (Fix 1, hooks.js) + akkumulierende Ruecknahme von Attribut-
 * verschiebungen (Fix 2, actor.js-Helfer + Revert-Haken).
 *
 * Befund (Rudolfs Hymnen-Testrunde): Das Saenger-Symbol einer Hymne
 * trug den Scharfsinn-Eintrag ZWEIMAL in attributeChanges und
 * real +2 im temporaryMod - die GM-Anwenden-Karte lief komplett
 * async und liess sich im Loesch-Fenster erneut ausfuehren; beim
 * Beenden der Hymne wurde nur -1 zurueckgebucht, weil der Revert-
 * Haken zwei Eintraege auf demselben Attribut gegeneinander
 * ueberschrieb (Rest +1 blieb dauerhaft liegen).
 *
 * Teststrategie wie Effekte-Tab-Suite: Der Pure-Helfer
 * sumAttributeChangeEntries (actor.js) wird behavioral getestet,
 * hooks.js ist im Sandbox-Import-Graph nicht ladbar (Sheet-/Tour-
 * Importe) und wird deshalb ueber statische Anker verifiziert
 * (Muster der Freigabe-Flow-Tests in effects-tab.spec.mjs).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { sumAttributeChangeEntries } from "../../script/common/actor.js";

const hooksJs = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");
const actorJs = readFileSync(repoPath("script", "common", "actor.js"), "utf8");

/* Reale flagData-Formen: Hymnen-Payload aus hymnResult (item.js)
   erzeugt attributeChanges als { name, value }-Liste mit value 1 je
   Attribut; die Doppel-Anwendung haengt dieselbe Liste noch einmal
   an (attrSymbol-Merge in addCondition). */
const singleApplication = [{ name: "cunning", value: 1 }];
const doubledApplication = [
	{ name: "cunning", value: 1 },
	{ name: "cunning", value: 1 },
];
const multiAttributeAdept = [
	{ name: "strong", value: 1 },
	{ name: "quick", value: 1 },
	{ name: "accurate", value: 1 },
];

describe("v1.5.1 Fix 2: sumAttributeChangeEntries (actor.js)", () => {
	it("summiert zwei Eintraege auf demselben Attribut (Hymnen-Doppel-Anwendung)", () => {
		const sums = sumAttributeChangeEntries(doubledApplication);
		expect(sums.get("cunning")).toBe(2);
		expect(sums.size).toBe(1);
	});

	it("summiert den Einzel-Fall unveraendert (kein Verhaltenwechsel fuer normale Symbole)", () => {
		const sums = sumAttributeChangeEntries(singleApplication);
		expect(sums.get("cunning")).toBe(1);
	});

	it("haelt verschiedene Attribute getrennt (Adept-Mehrfach-Liste)", () => {
		const sums = sumAttributeChangeEntries(multiAttributeAdept);
		expect(sums.get("strong")).toBe(1);
		expect(sums.get("quick")).toBe(1);
		expect(sums.get("accurate")).toBe(1);
		expect(sums.size).toBe(3);
	});

	it("behandelt Elixier-Stapelung wie Hymnen: zwei identische Eintraege summieren sich", () => {
		const twoDoses = [
			{ name: "resolute", value: 1 },
			{ name: "resolute", value: 1 },
		];
		expect(sumAttributeChangeEntries(twoDoses).get("resolute")).toBe(2);
	});

	it("bewertet fehlende value-Felder als 0 und summiert weiter", () => {
		const sums = sumAttributeChangeEntries([{ name: "cunning" }, { name: "cunning", value: 1 }]);
		expect(sums.get("cunning")).toBe(1);
	});

	it("ueberspringt ungueltige Eintraege (null, ohne name) still", () => {
		const sums = sumAttributeChangeEntries([null, { value: 3 }, { name: "cunning", value: 1 }]);
		expect(sums.size).toBe(1);
		expect(sums.get("cunning")).toBe(1);
	});

	it("liefert fuer nicht-Array-Eingaben eine leere Map (Guard bleibt still)", () => {
		expect(sumAttributeChangeEntries(undefined).size).toBe(0);
		expect(sumAttributeChangeEntries(null).size).toBe(0);
		expect(sumAttributeChangeEntries([]).size).toBe(0);
	});

	it("akzeptiert auch negative Werte (Malus-Symbole)", () => {
		const sums = sumAttributeChangeEntries([
			{ name: "discreet", value: -1 },
			{ name: "discreet", value: -1 },
		]);
		expect(sums.get("discreet")).toBe(-2);
	});
});

describe("v1.5.1 Fix 2: Revert-Haken (hooks.js, statische Anker)", () => {
	it("importiert den Helfer aus actor.js", () => {
		expect(hooksJs).toContain("import { SymbaroumActor, sumAttributeChangeEntries } from './actor.js';");
	});

	it("summiert im deleteActiveEffect-Revert je Attribut statt je Eintrag zu ueberschreiben", () => {
		expect(hooksJs).toContain("for (const [name, total] of sumAttributeChangeEntries(fd.attributeChanges))");
		/* Das alte Form (Abzug je Schleifen-Iteration mit Number(change.value))
		   darf im Haken nicht mehr vorkommen */
		const hookStart = hooksJs.indexOf("Hooks.on('deleteActiveEffect', async (effect) => {");
		const hookEnd = hookStart >= 0 ? hooksJs.indexOf("});", hookStart) : -1;
		expect(hookStart).toBeGreaterThan(-1);
		const hookBody = hooksJs.slice(hookStart, hookEnd > 0 ? hookEnd : undefined);
		expect(hookBody).toContain("attr.temporaryMod - total");
		expect(hookBody).not.toContain("Number(change.value ?? 0)");
	});

	it("dokumentiert den Helfer in actor.js (Wartungs-Kontext fuer spaetere Runden)", () => {
		expect(actorJs).toContain("export function sumAttributeChangeEntries(entries)");
	});
});

describe("v1.5.1 Fix 1: Verbrauchs-Guard fuer GM-Anwenden-Karten (hooks.js, statische Anker)", () => {
	it("deklariert den lokalen in-flight-Marker", () => {
		expect(hooksJs).toContain("const gmApplyInFlight = new Set();");
	});

	it("liest das Verbrauchs-Flag beim Rendern und deaktiviert den Button verbrauchter Karten", () => {
		const renderRead = hooksJs.indexOf("const gmApplyConsumed = await chatItem.getFlag(game.system.id, 'gmApplyConsumed');");
		const applyButton = hooksJs.indexOf("querySelectorAll('#applyEffect')");
		expect(renderRead).toBeGreaterThan(-1);
		expect(renderRead).toBeLessThan(applyButton);
		expect(hooksJs).toContain("s.setAttribute('disabled', ''");
	});

	it("koppelt den Klick-Handler synchron ab, bevor die Aktionen laufen (Doppelklick-Fenster)", () => {
		const inFlightGate = hooksJs.indexOf("gmApplyInFlight.has(chatItem.id)");
		const actions = hooksJs.indexOf("console.log('Applying effects')");
		expect(inFlightGate).toBeGreaterThan(-1);
		expect(inFlightGate).toBeLessThan(actions);
	});

	it("folgt dem decided-Muster der Freigabe-Karte: Flag frisch holen, setzen, dann ausfuehren", () => {
		const freshRead = hooksJs.indexOf("getFlag(game.system.id, 'gmApplyConsumed')");
		const setFlag = hooksJs.indexOf("setFlag(game.system.id, 'gmApplyConsumed', true)");
		const actions = hooksJs.indexOf("console.log('Applying effects')");
		expect(freshRead).toBeGreaterThan(-1);
		expect(setFlag).toBeGreaterThan(-1);
		expect(freshRead).toBeLessThan(actions);
		expect(setFlag).toBeLessThan(actions);
	});

	it("raeumt den in-flight-Marker am Ende des Klicks wieder ab", () => {
		expect(hooksJs).toContain("gmApplyInFlight.delete(chatItem.id);");
	});

	it("laesst die Widerstands-Karte (resistRoll) unberuehrt: kein Guard in ihrem Zweig", () => {
		const resistStart = hooksJs.indexOf("chatItem.getFlag(game.system.id, 'resistRoll')");
		const resistEnd = resistStart >= 0 ? hooksJs.indexOf("trollReroll", resistStart) : -1;
		expect(resistStart).toBeGreaterThan(-1);
		const resistBody = hooksJs.slice(resistStart, resistEnd > 0 ? resistEnd : undefined);
		expect(resistBody).not.toContain("gmApplyConsumed");
		expect(resistBody).not.toContain("gmApplyInFlight");
	});
});
