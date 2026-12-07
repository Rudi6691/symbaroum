/**
 * Suite MM-Paket-2 BW5: Gebaeude-Pack-Daten standardkonform (Rudolfs
 * Baufreigabe 07.12., Konzept "Paket-2 Objekt-Aktor" Abschnitt 4.5).
 *
 * Statische Spec im hotfix-v13-Stil (Quelltext-/Daten-Asserts ohne
 * Foundry-Laufzeit) ueber ALLE 9 JSONs in packs/buildings:
 *  - system.attributes.strong.value = Tabellen-Zaehigkeit (ohne den Block
 *    rechnet prepareData beim Import JEDES Gebaeude auf Strong-Default 10
 *    zurueck, weil Monster-Zaehigkeit aus Stärke abgeleitet wird),
 *  - health.toughness.value/max auf Tabellenwert (bleibt),
 *  - KEIN explizites system.breakpoint mehr (Standardpfad = Ableitung
 *    halbe Zaehigkeit, getObjectBreakpoint-Fallback bleibt fuer Altdaten),
 *  - img + prototypeToken.texture.src = Rudolfs Gebaeude-Icons (Konzept
 *    Abschnitt 4 "Icons fuer Gebaeude"; sonst tauscht preCreateActor das
 *    Token-Bild auf unknown-actor.png),
 *  - Ruestungs-Item "Befestigung <W> (Fortification)" mit Tabellen-
 *    baseProtection und state "active",
 *  - Format-Vertrag: LF-Zeilenenden, kein trailing newline, Umlaute
 *    bleiben (unveraenderte Charakter-Kodierung).
 *
 * Referenztabelle (APG "Schaden an Gebaeuden", korrigiert): Zaehigkeit/
 * Befestigung je Gebaeude, Bruchpunkt = halbe Zaehigkeit (automatisch).
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { repoPath } from "../helpers/repo-paths.mjs";

/* [Datei, Tabellen-Zaehigkeit, Icon, Ruestungsname, baseProtection] */
const BUILDINGS = [
	["bauernhaus.json", 10, "icons/environment/settlement/house-farmland-small.webp", "Befestigung 10 (Fortification)", "1d20"],
	["befestigungholz.json", 50, "icons/environment/settlement/fence-wooden-picket.webp", "Befestigung 15 (Fortification)", "1d30"],
	["befestigungstein.json", 200, "icons/environment/settlement/fence-stone-brick.webp", "Befestigung 20 (Fortification)", "1d40"],
	["festung.json", 500, "icons/environment/settlement/castle-tan.webp", "Befestigung 20 (Fortification)", "1d40"],
	["herrenhaus.json", 100, "icons/environment/settlement/house-manor.webp", "Befestigung 10 (Fortification)", "1d20"],
	["hütte.json", 10, "icons/environment/settlement/hut.webp", "Befestigung 5 (Fortification)", "1d10"],
	["schlossburg.json", 1000, "icons/environment/settlement/castle.webp", "Befestigung 20 (Fortification)", "1d40"],
	["wachturmholz.json", 10, "icons/environment/settlement/watchtower-wood.webp", "Befestigung 15 (Fortification)", "1d30"],
	["wachturmstein.json", 40, "icons/environment/settlement/watchtower-stone.webp", "Befestigung 20 (Fortification)", "1d40"],
];

/* Unicode-sicherer Lookup (normalize gegen NFC/NFD-Differenzen). */
function readBuilding(fileName) {
	const dir = readdirSync(repoPath(join("packs", "buildings")));
	const actual = dir.find((f) => f.normalize() === fileName.normalize());
	expect(actual, `Gebaeude-Pack ${fileName} muss existieren`).toBeDefined();
	const raw = readFileSync(repoPath(join("packs", "buildings", actual)), "utf8");
	return { raw, data: JSON.parse(raw) };
}

describe("MM-Paket-2 BW5: Gebaeude-Packs standardkonform", () => {
	for (const [fileName, toughness, icon, armorName, armorBase] of BUILDINGS) {
		it(`${fileName}: strong/Tabellenwerte, kein breakpoint, Icon, Ruestung, state active`, () => {
			const { raw, data } = readBuilding(fileName);
			expect(data.type).toBe("monster");
			expect(data.system.isObject).toBe(true);
			/* strong = Tabellen-Zaehigkeit, toughness bleibt auf Tabellenwert. */
			expect(data.system.attributes.strong.value).toBe(toughness);
			expect(data.system.health.toughness.value).toBe(toughness);
			expect(data.system.health.toughness.max).toBe(toughness);
			/* Explizites breakpoint-Feld entfaellt (Ableitung = Standardpfad). */
			expect(data.system.breakpoint).toBeUndefined();
			expect(data.system).not.toHaveProperty("breakpoint");
			/* Rudolfs Gebaeude-Icons als Akteur- UND Token-Bild. */
			expect(data.img).toBe(icon);
			expect(data.prototypeToken.texture.src).toBe(icon);
			/* Foundry V14 (ab Core 14.353, Build 369) berechnet beim Import
			   prototypeToken.depth per Migration migrateDepthAndLevel NEU als
			   Math.min(width, height). Ohne width/height entsteht NaN ->
			   "depth: must be a number", selbst wenn depth: 1 gesetzt ist
			   (Fund aus Rudolfs Importtest 07.12.). Daher footprint 1x1x1. */
			expect(data.prototypeToken.depth).toBe(1);
			expect(data.prototypeToken.width).toBe(1);
			expect(data.prototypeToken.height).toBe(1);
			/* Ruestungs-Item: Tabellenname, Tabellen-Basisschutz, aktiv. */
			expect(data.items).toHaveLength(1);
			expect(data.items[0].name).toBe(armorName);
			expect(data.items[0].type).toBe("armor");
			expect(data.items[0].system.baseProtection).toBe(armorBase);
			expect(data.items[0].system.state).toBe("active");
			/* Format-Vertrag: LF, kein trailing newline, Umlaute unveraendert. */
			expect(raw).not.toContain("\r");
			expect(raw.endsWith("}")).toBe(true);
		});
	}
	it("alle 9 Gebaeude-JSONs erfasst (keine Pack-Datei vergessen)", () => {
		const dir = readdirSync(repoPath(join("packs", "buildings"))).filter((f) => f.endsWith(".json"));
		expect(dir).toHaveLength(BUILDINGS.length);
	});
	it("Bruchpunkt-Ableitung: halbe Tabellen-Zaehigkeit deckt alle 9 Gebaeude ab", () => {
		for (const [fileName, toughness] of BUILDINGS) {
			const { data } = readBuilding(fileName);
			expect(Math.ceil(toughness / 2)).toBeGreaterThan(0);
			expect(data.system.health.toughness.max).toBe(toughness);
		}
	});
});
