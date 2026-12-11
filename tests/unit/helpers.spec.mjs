/**
 * S1 HELFER-BASIS (Stufenplan Code-Verschlankung, Rudolfs Freigabe
 * "Leg los" 11.12.2026; Core-Entscheidung "Core fuer beide").
 *
 * Sichert die gemeinsamen Helfer in script/common/helpers.js und die
 * Weiterleitungen der alten Fundstellen (aoe.js, mm3.js, mm4.js):
 *  - escapeHtml: Core foundry.utils.escapeHTML, null/undefined -> "".
 *  - tokenCenter: Core TokenDocument#getCenterPoint (auch ueber ein
 *    Placeable), Rueckfalle mit Rastergroesse fuer Daten ohne Core-
 *    Methode (Raster 50/100, Groesse 1/2/3).
 *  - collectRegionTokens: region.tokens, Rueckfalle testInsideRegion,
 *    danach testPoint; versteckte Token und Token ohne Akteur raus.
 *  - stackedButtonsOnRender: Brew-Menue-Rezept (Footer flex column,
 *    Tasten width 100% !important).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { escapeHtml, tokenCenter, collectRegionTokens, stackedButtonsOnRender, settleFlaggedZoneCards, deleteRequestCard, deleteRequestCardQueryHandler, ownerWhisperIds, isPrimaryClient } from "../../script/common/helpers.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");

describe("helpers.js escapeHtml (Core foundry.utils.escapeHTML)", () => {
	it("nutzt die Core-Funktion", () => {
		const spy = vi.spyOn(foundry.utils, "escapeHTML");
		escapeHtml("a<b");
		expect(spy).toHaveBeenCalledWith("a<b");
		spy.mockRestore();
	});
	it("escaped & < > \" ' und laesst normalen Text stehen", () => {
		expect(escapeHtml(`Tom & "Jerry" <b>'x'</b>`)).toBe("Tom &amp; &quot;Jerry&quot; &lt;b&gt;&#x27;x&#x27;&lt;/b&gt;");
		expect(escapeHtml("Grabkälte")).toBe("Grabkälte");
	});
	it("null und undefined werden zu leerem Text, Zahlen zu Text", () => {
		expect(escapeHtml(null)).toBe("");
		expect(escapeHtml(undefined)).toBe("");
		expect(escapeHtml(12)).toBe("12");
	});
});

describe("helpers.js tokenCenter (Core TokenDocument#getCenterPoint)", () => {
	it("nutzt getCenterPoint des TokenDocuments und gibt nur x/y zurueck", () => {
		const doc = { x: 0, y: 0, width: 1, height: 1, getCenterPoint: vi.fn(() => ({ x: 150, y: 250, elevation: 5 })) };
		expect(tokenCenter(doc, 100)).toEqual({ x: 150, y: 250 });
		expect(doc.getCenterPoint).toHaveBeenCalled();
	});
	it("nutzt bei einem Placeable dessen document.getCenterPoint", () => {
		const placeable = { center: { x: 1, y: 1 }, document: { getCenterPoint: () => ({ x: 300, y: 400 }) } };
		expect(tokenCenter(placeable)).toEqual({ x: 300, y: 400 });
	});
	it.each([
		[100, 1, { x: 250, y: 350 }],
		[100, 2, { x: 300, y: 400 }],
		[100, 3, { x: 350, y: 450 }],
		[50, 1, { x: 225, y: 325 }],
		[50, 2, { x: 250, y: 350 }],
	])("Rueckfalle ohne Core-Methode: Raster %i, Groesse %i", (grid, size, expected) => {
		const doc = { x: 200, y: 300, width: size, height: size };
		expect(tokenCenter(doc, grid)).toEqual(expected);
	});
	it("Rueckfalle liest die Rastergroesse aus der Szene des Tokens", () => {
		const doc = { x: 0, y: 0, width: 2, height: 2, parent: { grid: { size: 50 } } };
		expect(tokenCenter(doc)).toEqual({ x: 50, y: 50 });
	});
	it("Felder-Radien bleiben unberuehrt: Abstand zweier 1x1-Nachbarn = 1 Feld", () => {
		const a = tokenCenter({ x: 0, y: 0, width: 1, height: 1 }, 100);
		const b = tokenCenter({ x: 100, y: 0, width: 1, height: 1 }, 100);
		expect(b.x - a.x).toBe(100);
	});
});

describe("helpers.js collectRegionTokens", () => {
	beforeEach(() => {
		globalThis.canvas = globalThis.canvas ?? {};
		canvas.tokens = { placeables: [] };
	});
	it("nimmt region.tokens und filtert versteckte und akteurlose Token", () => {
		const visible = { id: "a", actor: {} };
		const hidden = { id: "b", actor: {}, hidden: true };
		const noActor = { id: "c" };
		expect(collectRegionTokens({ tokens: new Set([visible, hidden, noActor]) })).toEqual([visible]);
	});
	it("faellt bei leerer Menge auf TokenDocument#testInsideRegion zurueck", () => {
		const region = { tokens: [] };
		const inDoc = { id: "in", actor: {}, testInsideRegion: (r) => r === region };
		const outDoc = { id: "out", actor: {}, testInsideRegion: () => false };
		canvas.tokens.placeables = [{ document: inDoc }, { document: outDoc }];
		expect(collectRegionTokens(region)).toEqual([inDoc]);
	});
	it("nutzt testPoint als letzte Rueckfalle", () => {
		const region = { tokens: [], testPoint: (p) => p.x === 50 };
		const doc = { id: "p", actor: {}, x: 0, y: 0 };
		canvas.tokens.placeables = [{ document: doc, center: { x: 50, y: 50 } }];
		expect(collectRegionTokens(region)).toEqual([doc]);
	});
});

describe("helpers.js stackedButtonsOnRender (Brew-Menue-Rezept)", () => {
	it("stellt die Tasten untereinander in voller Breite", () => {
		const root = document.createElement("div");
		root.innerHTML = "<footer><button>A</button><button>B</button></footer>";
		stackedButtonsOnRender(root);
		const footer = root.querySelector("footer");
		expect(footer.style.display).toBe("flex");
		expect(footer.style.flexDirection).toBe("column");
		for (const b of root.querySelectorAll("button")) {
			expect(b.style.getPropertyValue("width")).toBe("100%");
			expect(b.style.getPropertyPriority("width")).toBe("important");
			expect(b.style.getPropertyPriority("align-self")).toBe("important");
		}
	});
	it("tut ohne Footer-Tasten nichts", () => {
		expect(() => stackedButtonsOnRender(document.createElement("div"))).not.toThrow();
		expect(() => stackedButtonsOnRender(null)).not.toThrow();
	});
});

describe("Weiterleitungen der alten Fundstellen", () => {
	const aoeJs = readSrc("script", "common", "aoe.js");
	const mm3Js = readSrc("script", "common", "mm3.js");
	const mm4Js = readSrc("script", "common", "mm4.js");
	it("aoe.js leitet _escapeHtml und _collectRegionTokens weiter", () => {
		expect(aoeJs).toContain("import { escapeHtml, collectRegionTokens, ownerWhisperIds } from './helpers.js';");
		expect(aoeJs).toMatch(/function _escapeHtml\(text\) \{\r?\n\treturn escapeHtml\(text\);/);
		expect(aoeJs).toMatch(/function _collectRegionTokens\(region\) \{\r?\n\treturn collectRegionTokens\(region\);/);
	});
	it("mm3.js leitet Escape, Token-Zentrum, Opfer-Sammlung und Karten-Stilllegen weiter", () => {
		expect(mm3Js).toContain('import { escapeHtml, tokenCenter, collectRegionTokens, settleFlaggedZoneCards, ownerWhisperIds } from "./helpers.js";');
		expect(mm3Js).toContain('return settleFlaggedZoneCards("mm3ConeCard", regionId, sceneId, endText);');
		expect(mm3Js).toContain("return escapeHtml(text);");
		expect(mm3Js).toContain("return tokenCenter(tokenDoc, gridSize);");
		expect(mm3Js).toContain("return collectRegionTokens(region);");
	});
	it("mm4.js leitet das Token-Zentrum weiter (jetzt mit Rastergroesse)", () => {
		expect(mm4Js).toContain('import { tokenCenter, deleteRequestCard } from "./helpers.js";');
		expect(mm4Js).toContain("return tokenCenter(tokenDoc);");
	});
});

/* MM-5 v1 (11.12.2026): gemeinsames Stilllegen der Zonen-Bereitkarten
   (MM-3-Kegel mm3ConeCard, Mental-Zone mentalZoneCard). */
describe("helpers.js settleFlaggedZoneCards", () => {
	const makeMessage = (flagKey, card) => ({
		flags: { symbaroum: { [flagKey]: card } },
		update: vi.fn(async () => {}),
	});
	it("legt nur die Karten mit passendem Flag, Region und Szene still", async () => {
		const hit = makeMessage("mentalZoneCard", { regionId: "r1", sceneId: "s1", name: "Fesseln [Sirene]" });
		const otherRegion = makeMessage("mentalZoneCard", { regionId: "r2", sceneId: "s1", name: "x" });
		const otherFlag = makeMessage("mm3ConeCard", { regionId: "r1", sceneId: "s1", name: "y" });
		game.messages = [hit, otherRegion, otherFlag];
		await settleFlaggedZoneCards("mentalZoneCard", "r1", "s1", "Zone beendet");
		expect(hit.update).toHaveBeenCalledTimes(1);
		const content = hit.update.mock.calls[0][0].content;
		expect(content).toContain("Fesseln [Sirene]");
		expect(content).toContain("Zone beendet");
		expect(content).not.toContain("button");
		expect(otherRegion.update).not.toHaveBeenCalled();
		expect(otherFlag.update).not.toHaveBeenCalled();
	});
	it("ein Fehler beim Update bricht die Schleife nicht ab", async () => {
		const failing = makeMessage("mentalZoneCard", { regionId: "r1", sceneId: "s1", name: "a" });
		failing.update = vi.fn(async () => {
			throw new Error("kein Recht");
		});
		const second = makeMessage("mentalZoneCard", { regionId: "r1", sceneId: "s1", name: "b" });
		game.messages = [failing, second];
		game.symbaroum.log = vi.fn();
		await settleFlaggedZoneCards("mentalZoneCard", "r1", "s1", "Ende");
		expect(second.update).toHaveBeenCalledTimes(1);
		expect(game.symbaroum.log).toHaveBeenCalled();
	});
});

/* MM-5 v1.1 (Rudolfs Testrunde MM-5 v1, 8.2 "zu 6"): Spieler duerfen die
   SL-Anfragekarte nicht loeschen - die aktive SL loescht per Query. */
describe("helpers.js deleteRequestCard", () => {
	const card = (content, canDelete = false) => ({
		id: "m1",
		content,
		canUserModify: vi.fn(() => canDelete),
		delete: vi.fn(async () => {}),
	});
	beforeEach(() => {
		game.user.isGM = false;
	});
	it("mit Loeschrecht direkt loeschen, ohne Query", async () => {
		const message = card('<div class="mental-shake-request"></div>', true);
		const query = vi.fn();
		game.users = { activeGM: { query } };
		expect(await deleteRequestCard(message)).toBe(true);
		expect(message.delete).toHaveBeenCalled();
		expect(query).not.toHaveBeenCalled();
	});
	it("ohne Recht fragt der Spieler die aktive SL", async () => {
		const message = card('<div class="mental-shake-request"></div>');
		const query = vi.fn(async () => true);
		game.users = { activeGM: { query } };
		expect(await deleteRequestCard(message)).toBe(true);
		expect(message.delete).not.toHaveBeenCalled();
		expect(query).toHaveBeenCalledWith("symbaroum.deleteRequestCard", { messageId: "m1" }, { timeout: 10000 });
	});
	it("die SL loescht per Query nur Anfragekarten", async () => {
		const request = card('<div class="mm4-resist-request"></div>');
		const other = card('<div class="symbaroum chat ability"></div>');
		game.messages = { get: (id) => (id === "req" ? request : id === "other" ? other : undefined) };
		expect(await deleteRequestCardQueryHandler({ messageId: "req" })).toBe(true);
		expect(request.delete).toHaveBeenCalled();
		expect(await deleteRequestCardQueryHandler({ messageId: "other" })).toBe(false);
		expect(other.delete).not.toHaveBeenCalled();
		expect(await deleteRequestCardQueryHandler({ messageId: "weg" })).toBe(false);
	});
});

describe("helpers.js ownerWhisperIds (MM-5 v1.2, Zonenkarten SL + Besitzer)", () => {
	const user = (id, isGM = false) => ({ id, isGM });
	beforeEach(() => {
		game.users = [user("gm1", true), user("gm2", true), user("p1"), user("p2")];
		game.user = { id: "gm1", isGM: true };
	});
	it("alle SL plus Besitzer des Akteurs, keine Fremden", () => {
		const actor = { testUserPermission: (u, level) => level === "OWNER" && u.id === "p1" };
		expect(ownerWhisperIds(actor).sort()).toEqual(["gm1", "gm2", "p1"]);
	});
	it("ohne Akteur: SL und Ersteller", () => {
		game.user = { id: "p2", isGM: false };
		expect(ownerWhisperIds(null).sort()).toEqual(["gm1", "gm2", "p2"]);
	});
	it("keine doppelten Ids", () => {
		const actor = { testUserPermission: () => true };
		const ids = ownerWhisperIds(actor);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe("MM-5 v1.2 Anker: Empfaenger von Freigabe- und Zonenkarten", () => {
	it("Freigabekarte Chip-Loeschen geht an SL und Antragsteller, Spieler sieht Warte-Hinweis", () => {
		const player = readSrc("script", "sheet", "player.js");
		expect(player).toMatch(/whisper: \[\.\.\.new Set\(\[\.\.\.ChatMessage\.getWhisperRecipients\('GM'\)\.map\(\(u\) => u\.id\), game\.user\.id\]\)\]/);
		const hooks = readSrc("script", "common", "hooks.js");
		expect(hooks).toContain("MODERN.EFFECTS_REMOVE_WAITING");
	});
	it("alle Zonenkarten fluestern per ownerWhisperIds", () => {
		expect(readSrc("script", "common", "aoe.js")).toMatch(/whisper: ownerWhisperIds\(_casterTokenOfZone/);
		expect(readSrc("script", "common", "aoe.js")).toMatch(/const whisper = \[\.\.\.\(message\.whisper \?\? \[\]\)\]/);
		expect(readSrc("script", "common", "mm3.js")).toContain("whisper: ownerWhisperIds(creatureActor)");
		expect(readSrc("script", "common", "traitMental.js")).toContain("whisper: ownerWhisperIds(creature)");
		expect(readSrc("script", "common", "rootwall.js")).toContain("whisper: ownerWhisperIds(caster)");
	});
});

describe("helpers.js isPrimaryClient (Befund Hymnenende, nur EIN Client schreibt)", () => {
	const user = (id, isGM = false, active = true) => ({ id, isGM, active });
	const actor = { testUserPermission: (u, level) => level === "OWNER" && ["pA", "pB"].includes(u.id) };
	it("mit aktiver SL: nur die aktive SL", () => {
		const gm = user("gm", true);
		game.users = Object.assign([gm, user("pA"), user("pB")], { activeGM: gm });
		game.user = gm;
		expect(isPrimaryClient(actor)).toBe(true);
		game.user = user("pA");
		expect(isPrimaryClient(actor)).toBe(false);
		game.user = user("pX");
		expect(isPrimaryClient(actor)).toBe(false);
	});
	it("ohne SL: erster aktiver Besitzer nach Id, sonst niemand", () => {
		game.users = Object.assign([user("pB"), user("pA"), user("pX")], { activeGM: null });
		game.user = user("pA");
		expect(isPrimaryClient(actor)).toBe(true);
		game.user = user("pB");
		expect(isPrimaryClient(actor)).toBe(false);
		game.user = user("pX");
		expect(isPrimaryClient(actor)).toBe(false);
	});
	it("Anker: die vier Folge-Haken in hooks.js sind bewacht", () => {
		const hooks = readSrc("script", "common", "hooks.js");
		expect(hooks.match(/if \(!isPrimaryClient\(actor\)\) return;/g)).toHaveLength(4);
	});
});
