/**
 * Weltzeit-Hooks - VERHALTEN (Option B, Rudolfs Freigabe 10.12.2026).
 * hooks.js ist seit dem Sheet-/ContextMenu-/Tour-Mock in setup.mjs im
 * Harness ladbar; der Hooks-Mock merkt sich die Handler. Diese Spec ruft
 * die vier updateWorldTime-Handler aus hooks.js direkt auf und prueft
 * ihr Marken-Verhalten am EINHEITS-TAKT (worldTimeRoundIndex), statt
 * nur Textstellen zu zaehlen (worldtime-takt/weltzeitablauf behalten
 * ihre Anker fuer die Verdrahtung).
 *
 * Abgedeckt:
 *  - A29-Maintain-Reminder: Marke rueckt vor, gleiche Marke = still,
 *    Rueckwaerts-Klemme, Frueh-Return im Kampf, Takt aus (Setting 0),
 *    nur aktiver GM; Reminder je Takt-Nummer+Akteur+Kraft genau einmal
 *    (Socket an den besitzenden Spieler).
 *  - A28-Weltzeit-DOT/Ablauf: Erstabgleich ohne Sofort-Ablauf,
 *    PROPORTIONALER Ablauf (verstrichene Takte = Ablauf-Punkte), im
 *    Kampf Marke nicht gespeichert, Ablauf-Marke still mitgefuehrt,
 *    Hinweis je Marke hoechstens einmal.
 *  - MM2-Weltzeit-Zugbeginn: Marke nur ausserhalb des Kampfs.
 *  - Sterbend-Weltzeit: eine Todesproben-Karte je sterbendem SC und
 *    Marke, nicht im Kampf.
 *
 * Die Handler werden ueber ihre Marken-Setting-Namen gefunden (nicht
 * ueber die Registrier-Reihenfolge), damit Umsortieren in hooks.js die
 * Spec nicht bricht.
 */
import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { installChat, makeEngineActor } from "../helpers/foundry-runtime.mjs";

const settings = game.__testSettings;
const get = (key) => settings.get(`symbaroum.${key}`);
const set = (key, value) => settings.set(`symbaroum.${key}`, value);

let handlers;
const handlerFor = (marker) => {
	const found = handlers.filter((fn) => fn.toString().includes(marker));
	expect(found, `genau ein updateWorldTime-Handler mit ${marker}`).toHaveLength(1);
	return found[0];
};

/* 15-Minuten-Takt: worldTime 3600 = Marke 4, 7200 = Marke 8. */
const HOUR = 3600;

beforeAll(async () => {
	await import("../../script/common/hooks.js");
	handlers = Hooks.__handlers("updateWorldTime");
});

let chat;
beforeEach(() => {
	settings.clear();
	set("dotWorldTimeRoundMinutes", 15);
	chat = installChat();
	game.system = { id: "symbaroum" };
	game.user.isActiveGM = true;
	game.user.name = "SL";
	game.combat = null;
	game.actors = [];
	game.users = [];
	game.socket = { emit: vi.fn() };
	game.symbaroum.log = vi.fn();
	globalThis.canvas = { tokens: { placeables: [] } };
	ui.notifications.info = vi.fn();
});

it("der hooks.js-Import registriert sechs Weltzeit-Handler (Sterbend, A28, A29, MM2 + AoE-Zonen-Takt aus registerAoeHooks + MM-5-Mental aus registerTraitMentalHooks)", () => {
	expect(handlers).toHaveLength(6);
	expect(handlers.filter((fn) => fn.toString().includes("aoeEnabled()"))).toHaveLength(1);
});

/* ------------------------------------------------------------------ */
/*  A29-Maintain-Reminder                                              */
/* ------------------------------------------------------------------ */

describe("A29-Maintain-Reminder am Einheits-Takt", () => {
	const run = (worldTime) => handlerFor("a29LastWorldtimeReminder")(worldTime);

	it("Marke rueckt mit der Weltzeit vor, gleiche Marke bleibt still", async () => {
		await run(HOUR);
		expect(get("a29LastWorldtimeReminder")).toBe(4);
		const spy = vi.spyOn(game.settings, "set");
		await run(HOUR + 300);
		expect(spy).not.toHaveBeenCalled();
		spy.mockRestore();
	});

	it("Rueckwaerts-Klemme: Weltzeit zurueck = Marke folgt still", async () => {
		set("a29LastWorldtimeReminder", 40);
		await run(HOUR);
		expect(get("a29LastWorldtimeReminder")).toBe(4);
	});

	it("im Kampf, bei Takt aus und fuer Nicht-GM passiert nichts", async () => {
		game.combat = { active: true };
		await run(HOUR);
		expect(get("a29LastWorldtimeReminder")).toBeUndefined();
		game.combat = null;
		set("dotWorldTimeRoundMinutes", 0);
		await run(HOUR);
		expect(get("a29LastWorldtimeReminder")).toBeUndefined();
		set("dotWorldTimeRoundMinutes", 15);
		game.user.isActiveGM = false;
		await run(HOUR);
		expect(get("a29LastWorldtimeReminder")).toBeUndefined();
	});

	it("erinnert den besitzenden Spieler je Takt und Kraft genau einmal", async () => {
		const caster = makeEngineActor({ id: "caster" });
		caster.testUserPermission = () => true;
		const marker = { getFlag: () => ({ maintained: true, caster: "caster", ability: "bendwill" }) };
		const target = makeEngineActor({ id: "target", effects: [marker, marker] });
		canvas.tokens.placeables = [{ actor: caster }, { actor: target }];
		game.users = [{ id: "player", active: true, isGM: false }];
		await run(2 * HOUR);
		expect(game.socket.emit).toHaveBeenCalledTimes(1);
		expect(game.socket.emit).toHaveBeenCalledWith("system.symbaroum", {
			type: "a29MaintainReminder",
			data: { userId: "player", actorId: "caster", abilityRef: "bendwill", targetCount: 2 },
		});
		/* Rueckwaerts und wieder vor auf DIESELBE Marke: Guard haelt */
		await run(HOUR);
		await run(2 * HOUR);
		expect(game.socket.emit).toHaveBeenCalledTimes(1);
	});
});

/* ------------------------------------------------------------------ */
/*  A28-Weltzeit: DOT-Marke und proportionaler Ablauf                  */
/* ------------------------------------------------------------------ */

describe("A28-Weltzeit: DOT-Marke und Wirkungs-Ablauf (WeltzeitAblauf v1)", () => {
	const run = (worldTime) => handlerFor("a28DotLastWorldTimeMark")(worldTime);

	const actorWithTurnEnd = (rounds) => {
		const effect = { id: "e1", statuses: new Set(), getFlag: () => ({ turnEndRounds: rounds }) };
		const actor = makeEngineActor({ id: "victim", effects: [effect] });
		actor.updateEmbeddedDocuments = vi.fn(async () => []);
		actor.deleteEmbeddedDocuments = vi.fn(async () => []);
		canvas.tokens.placeables = [{ actor, name: "Opfer" }];
		return actor;
	};

	it("Erstabgleich setzt beide Marken ohne Sofort-Ablauf", async () => {
		const actor = actorWithTurnEnd(3);
		await run(HOUR);
		expect(get("a28DotLastWorldTimeMark")).toBe(4);
		expect(get("a28ExpiryWorldTimeMark")).toBe(4);
		expect(actor.updateEmbeddedDocuments).not.toHaveBeenCalled();
		expect(actor.deleteEmbeddedDocuments).not.toHaveBeenCalled();
	});

	it("PROPORTIONAL: zwei verstrichene Takte ziehen zwei Runden ab", async () => {
		set("a28DotLastWorldTimeMark", 4);
		set("a28ExpiryWorldTimeMark", 4);
		const actor = actorWithTurnEnd(3);
		await run(HOUR + 2 * 900);
		expect(get("a28ExpiryWorldTimeMark")).toBe(6);
		expect(actor.updateEmbeddedDocuments).toHaveBeenCalledWith("ActiveEffect", [{ _id: "e1", "flags.symbaroum.flagData.turnEndRounds": 1 }]);
	});

	it("grosser Zeitsprung (+8 h) laesst kurze Wirkungen sofort ablaufen", async () => {
		set("a28DotLastWorldTimeMark", 4);
		set("a28ExpiryWorldTimeMark", 4);
		const actor = actorWithTurnEnd(3);
		await run(9 * HOUR);
		expect(actor.deleteEmbeddedDocuments).toHaveBeenCalledWith("ActiveEffect", ["e1"]);
	});

	it("im Kampf: DOT-Marke NICHT gespeichert, Ablauf-Marke still mitgefuehrt, Hinweis je Marke einmal", async () => {
		set("a28DotLastWorldTimeMark", 4);
		set("a28ExpiryWorldTimeMark", 4);
		const actor = actorWithTurnEnd(3);
		game.combat = { active: true };
		await run(2 * HOUR);
		await run(2 * HOUR + 60);
		expect(get("a28DotLastWorldTimeMark")).toBe(4);
		expect(get("a28ExpiryWorldTimeMark")).toBe(8);
		expect(actor.updateEmbeddedDocuments).not.toHaveBeenCalled();
		expect(ui.notifications.info).toHaveBeenCalledTimes(1);
	});
});

/* ------------------------------------------------------------------ */
/*  MM2-Zugbeginn und Sterbend                                         */
/* ------------------------------------------------------------------ */

describe("MM2-Weltzeit-Zugbeginn", () => {
	const run = (worldTime) => handlerFor("mm2TurnWorldTimeMark")(worldTime);

	it("Marke rueckt ausserhalb des Kampfs vor, im Kampf nicht", async () => {
		game.combat = { active: true };
		await run(HOUR);
		expect(get("mm2TurnWorldTimeMark")).toBeUndefined();
		game.combat = null;
		await run(HOUR);
		expect(get("mm2TurnWorldTimeMark")).toBe(4);
	});
});

/* MM-5 "Mental" v1 (11.12.2026): DOPPEL-TAKT der Abschuettel-Proben
   (Verängstigen, Fesseln Meister) mit eigener Marke. */
describe("MM-5-Mental-Weltzeit-Takt", () => {
	const run = (worldTime) => handlerFor("mentalTurnWorldTimeMark")(worldTime);

	it("Marke rueckt ausserhalb des Kampfs vor, im Kampf nicht, rueckwaerts wird geklemmt", async () => {
		globalThis.canvas = { scene: { tokens: [] }, tokens: { placeables: [] } };
		game.combat = { active: true };
		await run(HOUR);
		expect(get("mentalTurnWorldTimeMark")).toBeUndefined();
		game.combat = null;
		await run(HOUR);
		expect(get("mentalTurnWorldTimeMark")).toBe(4);
		await run(HOUR / 2);
		expect(get("mentalTurnWorldTimeMark")).toBe(2);
	});
});

describe("Sterbend am Weltzeit-Takt", () => {
	const run = (worldTime) => handlerFor("sterbendPostDeathRequestCard")(worldTime);

	const dyingHero = (id, dying = true, type = "player") => {
		const actor = makeEngineActor({ id, name: id, type });
		actor.hasCondition = (key) => dying && key === "dying";
		return actor;
	};

	it("postet je sterbendem Spieler-Charakter und Marke genau eine Karte", async () => {
		game.actors = [dyingHero("sterbend-a"), dyingHero("gesund", false), dyingHero("monster", true, "monster")];
		await run(HOUR);
		await run(HOUR + 60);
		expect(chat).toHaveLength(1);
		expect(chat[0].content).toContain('data-actor-id="sterbend-a"');
		await run(2 * HOUR);
		expect(chat).toHaveLength(2);
	});

	it("im Kampf gewinnt der Zug-Takt: keine Weltzeit-Karte", async () => {
		game.actors = [dyingHero("sterbend-b")];
		game.combat = { active: true };
		await run(3 * HOUR);
		expect(chat).toHaveLength(0);
	});
});
