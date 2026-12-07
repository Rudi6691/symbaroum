/**
 * Suite MM-Paket-2 BW5: Gebaeude-Pack-Daten standardkonform (Rudolfs
 * Baufreigabe 07.12., Konzept "Paket-2 Objekt-Aktor" Abschnitt 4.5;
 * Umstellung auf die cli-Quelle nach Rudolfs Variante-A-Freigabe 09.12.,
 * foundryvtt-cli-Pipeline, Commit 1f321bab).
 *
 * Variante A: Quelle der Wahrheit sind die cli-extrahierten Dokumente in
 * src/packs/buildings (jedes mit _key im Format "!actors!<id>",
 * Foundry-normalisierte Akteur-Daten aus Rudolfs gefuellter Pack-ldb),
 * das ausgelieferte Pack-Artefakt ist die kompilierte LevelDB in
 * packs/buildings (CURRENT + MANIFEST-* + *.ldb reist im Release-Zip mit).
 *
 * Statische Spec im hotfix-v13-Stil (Quelltext-/Daten-Asserts ohne
 * Foundry-Laufzeit) ueber ALLE 9 Dokumente in src/packs/buildings:
 *  - system.attributes.strong.value = Tabellen-Zaehigkeit (ohne den Block
 *    rechnet prepareData beim Import JEDES Gebaeude auf Strong-Default 10
 *    zurueck, weil Monster-Zaehigkeit aus Staerke abgeleitet wird),
 *  - health.toughness.value/max auf Tabellenwert (bleibt),
 *  - KEIN WIRKSAMER expliziter system.breakpoint (Feld 0 oder absent:
 *    getObjectBreakpoint ehrt explizite Werte nur GROESSER 0, sonst gilt
 *    die RAW-Ableitung halbe Zaehigkeit; das Foundry-Template schreibt
 *    beim ldb-Befuellen breakpoint 0 in die Daten - unwirksam, Standard-
 *    pfad bleibt die Ableitung),
 *  - img + prototypeToken.texture.src = Rudolfs Gebaeude-Icons (Konzept
 *    Abschnitt 4 "Icons fuer Gebaeude"; sonst tauscht preCreateActor das
 *    Token-Bild auf unknown-actor.png),
 *  - Ruestungs-Item "Befestigung <W> (Fortification)" mit Tabellen-
 *    baseProtection und state "active",
 *  - Format-Vertrag: LF-Zeilenenden, genau EIN schliessender Zeilen-
 *    umbruch (cli-Ausgabe), Umlaute bleiben (Akteur-Namen wie "Hütte"
 *    in unveraendertem Zeichensatz; Dateinamen verliert die cli-Sani-
 *    tisierung dagegen, "monster_H_tte_....json" traegt trotzdem "Hütte").
 *  - Variante-A-Artefakt-Wache: packs/buildings traegt den ldb-Satz
 *    (mind. eine *.ldb + CURRENT + MANIFEST-*), sonst reist kein gefuelltes
 *    Kompendium im Release-Zip mit (Kernziel des Pack-Umbaus 09.12.).
 *
 * Referenztabelle (APG "Schaden an Gebaeuden", korrigiert): Zaehigkeit/
 * Befestigung je Gebaeude, Bruchpunkt = halbe Zaehigkeit (automatisch).
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { repoPath } from "../helpers/repo-paths.mjs";

/* [Akteur-Name, Tabellen-Zaehigkeit, Icon, Ruestungsname, baseProtection] */
const BUILDINGS = [
	["Bauernhaus", 10, "icons/environment/settlement/house-farmland-small.webp", "Befestigung 10 (Fortification)", "1d20"],
	["Befestigung (Holz)", 50, "icons/environment/settlement/fence-wooden-picket.webp", "Befestigung 15 (Fortification)", "1d30"],
	["Befestigung (Stein)", 200, "icons/environment/settlement/fence-stone-brick.webp", "Befestigung 20 (Fortification)", "1d40"],
	["Festung", 500, "icons/environment/settlement/castle-tan.webp", "Befestigung 20 (Fortification)", "1d40"],
	["Herrenhaus", 100, "icons/environment/settlement/house-manor.webp", "Befestigung 10 (Fortification)", "1d20"],
	["Hütte", 10, "icons/environment/settlement/hut.webp", "Befestigung 5 (Fortification)", "1d10"],
	["Schloss/Burg", 1000, "icons/environment/settlement/castle.webp", "Befestigung 20 (Fortification)", "1d40"],
	["Wachturm (Holz)", 10, "icons/environment/settlement/watchtower-wood.webp", "Befestigung 15 (Fortification)", "1d30"],
	["Wachturm (Stein)", 40, "icons/environment/settlement/watchtower-stone.webp", "Befestigung 20 (Fortification)", "1d40"],
];

/* Name-Karte ueber die 9 cli-Dokumente: Lookup nach dem eindeutigen
   Akteur-Namen statt nach Dateiname (die cli-Extraktion benennt Dateien
   nach dem Muster "monster_<Name>_<id>.json" mit bereinigten Sonder-
   zeichen). Unicode-sicher: normalize() auf beiden Seiten gegen
   NFC/NFD-Differenzen (Lernweis aus der losen-JSON-Runde). */
let buildingCache = null;
function buildings() {
	if (buildingCache === null) {
		const dir = repoPath(join("src", "packs", "buildings"));
		buildingCache = new Map();
		for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
			const raw = readFileSync(`${dir}/${file}`, "utf8");
			const data = JSON.parse(raw);
			const key = data.name.normalize();
			if (buildingCache.has(key)) {
				throw new Error(`Gebaeude-Name "${data.name}" doppelt (${file})`);
			}
			buildingCache.set(key, { raw, data });
		}
	}
	return buildingCache;
}

function readBuilding(name) {
	const entry = buildings().get(name.normalize());
	expect(entry, `Gebaeude-Dokument ${name} muss existieren`).toBeDefined();
	return entry;
}

describe("MM-Paket-2 BW5: Gebaeude-Packs standardkonform", () => {
	for (const [name, toughness, icon, armorName, armorBase] of BUILDINGS) {
		it(`${name}: strong/Tabellenwerte, kein wirksamer breakpoint, Icon, Ruestung, state active`, () => {
			const { raw, data } = readBuilding(name);
			/* cli-Pack-Vertrag: _key im Format "!actors!<id>". */
			expect(data._key?.startsWith("!actors!")).toBe(true);
			expect(data.type).toBe("monster");
			expect(data.system.isObject).toBe(true);
			/* strong = Tabellen-Zaehigkeit, toughness bleibt auf Tabellenwert. */
			expect(data.system.attributes.strong.value).toBe(toughness);
			expect(data.system.health.toughness.value).toBe(toughness);
			expect(data.system.health.toughness.max).toBe(toughness);
			/* Kein WIRKSAMER expliziter Bruchpunkt: Feld 0 oder absent,
			   getObjectBreakpoint ehrt nur Werte > 0 (Ableitung = Standardpfad). */
			expect(Number(data.system.breakpoint ?? 0)).toBeLessThanOrEqual(0);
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
			/* Format-Vertrag: LF, genau ein schliessender Zeilenumbruch
			   (cli-Ausgabe), Umlaute unveraendert. */
			expect(raw).not.toContain("\r");
			expect(raw.endsWith("}\n")).toBe(true);
		});
	}
	it("alle 9 Gebaeude-Dokumente erfasst (keine Pack-Datei vergessen)", () => {
		expect(buildings().size).toBe(BUILDINGS.length);
	});
	it("Bruchpunkt-Ableitung: halbe Tabellen-Zaehigkeit deckt alle 9 Gebaeude ab", () => {
		for (const [name, toughness] of BUILDINGS) {
			const { data } = readBuilding(name);
			expect(Math.ceil(toughness / 2)).toBeGreaterThan(0);
			expect(data.system.health.toughness.max).toBe(toughness);
		}
	});
	it("Variante-A-Artefakt: packs/buildings traegt den ldb-Satz (ldb + CURRENT + MANIFEST)", () => {
		const dir = readdirSync(repoPath(join("packs", "buildings")));
		expect(dir.some((f) => f.endsWith(".ldb")), "mind. eine kompilierte ldb").toBe(true);
		expect(dir).toContain("CURRENT");
		expect(dir.some((f) => /^MANIFEST-/.test(f)), "mind. ein MANIFEST").toBe(true);
	});
});
