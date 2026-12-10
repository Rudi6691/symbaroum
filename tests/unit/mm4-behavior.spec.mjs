/**
 * MM-4 "Tod & Reaktion" - VERHALTEN (Option B, Rudolfs Freigabe
 * 10.12.2026). Ergaenzt mm4-anchors.spec.mjs: Die Anker sichern die
 * Verdrahtung (Dispatcher, Flags, Tasten), diese Spec fuehrt die
 * Regel-Maschinen aus mm4.js tatsaechlich aus (mm4.js ist im Harness
 * ladbar; die Anmerkung "nicht ladbar" in mm4-anchors stammt aus der
 * Zeit vor dem Option-B-Mock-Ausbau).
 *
 * Abgedeckt (RAW-Entscheidungen F1, F7, F8 sowie v1.2-RAW-Fix):
 *  - Todeskampf-Reichweite: Chebyshev <= MM4_DEATH_RADIUS_FIELDS
 *    Felder, eigene Leute (gleiche NICHT-neutrale Disposition), Objekt-
 *    Aktoren und Tote bleiben draussen, Neutrale sind immer dabei.
 *  - Todeskampf-Waffe: erste echte Waffe, sonst Waffenlos, sonst null.
 *  - Blutrausch-Aufrechterhaltung: Drain je Stufe aus MM4_BLOODLUST_DRAIN,
 *    Heilung der Kreatur ab Adept, Meister wurflos, Opfer-Erfolg beendet
 *    die Trance, Spieler-Pfad bucht den Drain direkt (nicht unter 0).
 *  - Trance-Bruch: W20 <= max(1, Willenskraft der Kreatur - Schaden)
 *    haelt, darueber endet die Trance.
 *
 * roll.js wird teilweise gemockt (baseRoll, createModifyTokenChatButton),
 * damit die Spec die Probe-AUSGAENGE steuert; die Wurf-Mathematik selbst
 * deckt roll-engine.spec.mjs ab.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("../../script/common/roll.js", async (importOriginal) => {
	const original = await importOriginal();
	return {
		...original,
		baseRoll: vi.fn(),
		createModifyTokenChatButton: vi.fn(async () => {}),
	};
});

import { SYMBAROUM } from "../../script/common/config.js";
import { baseRoll, createModifyTokenChatButton } from "../../script/common/roll.js";
import {
	mm4MeleeEnemies,
	mm4DeathWeapon,
	mm4TranceChip,
	mm4ResolveBloodlustMaintain,
	mm4ResolveBloodlustBreak,
} from "../../script/common/mm4.js";
import { installDice, installChat, makeEngineActor, makeChip, makeToken, makeScene } from "../helpers/foundry-runtime.mjs";

let chat;

beforeEach(() => {
	vi.clearAllMocks();
	chat = installChat();
	game.symbaroum.config = SYMBAROUM;
	game.symbaroum.log = vi.fn();
	game.symbaroum.api.getAttributeLabel = (_actor, name) => name;
	game.symbaroum.api.formatRollResult = (data) => data;
	globalThis.canvas = { grid: { size: 100 }, scene: null, tokens: { placeables: [] } };
});

/* ------------------------------------------------------------------ */
/*  Todeskampf: Reichweite und Waffe                                   */
/* ------------------------------------------------------------------ */

describe("MM-4 Todeskampf: mm4MeleeEnemies (F1, Chebyshev-Radius)", () => {
	const dyingActor = makeEngineActor({ id: "dying" });
	const build = (others, myDisposition = -1) => {
		const self = makeToken({ id: "t-self", actor: dyingActor, x: 0, y: 0, disposition: myDisposition });
		const scene = makeScene({ tokens: [self, ...others] });
		return mm4MeleeEnemies(scene, self).map((token) => token.id);
	};
	const other = (id, x, y, options = {}) =>
		makeToken({ id, x, y, disposition: options.disposition ?? 1, actor: makeEngineActor({ id: `a-${id}`, ...(options.actor ?? {}) }) });

	it("nimmt orthogonal und diagonal angrenzende Gegner, nicht zwei Felder entfernte", () => {
		expect(build([other("east", 100, 0), other("diag", 100, 100), other("far", 200, 0)])).toEqual(["east", "diag"]);
	});

	it("schliesst den eigenen Akteur und eigene Leute (gleiche nicht-neutrale Disposition) aus", () => {
		const ally = other("ally", 100, 0, { disposition: -1 });
		expect(build([ally, other("enemy", 0, 100)])).toEqual(["enemy"]);
	});

	it("Neutrale sind immer dabei, auch Neutral neben Neutral (v1.1-Fix P3)", () => {
		expect(build([other("neutral", 100, 0, { disposition: 0 })], 0)).toEqual(["neutral"]);
	});

	it("schliesst Objekt-Aktoren und Tote aus", () => {
		const object = other("wall", 100, 0, { actor: { system: { isObject: true } } });
		const dead = other("dead", 0, 100);
		dead.actor.statuses = new Set(["dead"]);
		expect(build([object, dead, other("alive", 100, 100)])).toEqual(["alive"]);
	});

	it("Radius folgt MM4_DEATH_RADIUS_FIELDS (Konfiguration statt Konstante)", () => {
		const original = SYMBAROUM.MM4_DEATH_RADIUS_FIELDS;
		try {
			SYMBAROUM.MM4_DEATH_RADIUS_FIELDS = 2.5;
			expect(build([other("two", 200, 0)])).toEqual(["two"]);
		} finally {
			SYMBAROUM.MM4_DEATH_RADIUS_FIELDS = original;
		}
	});
});

describe("MM-4 Todeskampf: mm4DeathWeapon", () => {
	it("nimmt die erste echte Waffe vor Waffenlos", () => {
		const actor = makeEngineActor({ system: { weapons: [{ id: "unarmed" }, { id: "sword" }] } });
		expect(mm4DeathWeapon(actor).id).toBe("sword");
	});
	it("faellt auf Waffenlos zurueck und liefert null ohne Waffen", () => {
		expect(mm4DeathWeapon(makeEngineActor({ system: { weapons: [{ id: "unarmed" }] } })).id).toBe("unarmed");
		expect(mm4DeathWeapon(makeEngineActor({ system: { weapons: [] } }))).toBeNull();
	});
});

/* ------------------------------------------------------------------ */
/*  Blutrausch: Trance-Chip, Aufrechterhaltung, Bruch                  */
/* ------------------------------------------------------------------ */

function bloodlustScene({ level = 1, victimToughness = 10, creatureResolute = 12 } = {}) {
	const creature = makeEngineActor({ id: "creature", name: "Blutsauger", attributes: { resolute: creatureResolute } });
	const chip = makeChip({ mm4Trance: { creatureActorUuid: "Actor.creature", creatureTokenId: "t-creature", level } });
	const victim = makeEngineActor({ id: "victim", name: "Opfer", type: "player", toughness: victimToughness, effects: [chip] });
	const victimToken = makeToken({ id: "t-victim", actor: victim });
	const scene = makeScene({ id: "s1", tokens: [victimToken] });
	game.scenes = { get: (id) => (id === "s1" ? scene : undefined) };
	globalThis.fromUuidSync = (uuid) => (uuid === "Actor.creature" ? creature : null);
	return { creature, victim, chip, args: { sceneId: "s1", tokenId: "t-victim", level } };
}

describe("MM-4 Blutrausch: mm4TranceChip", () => {
	it("findet nur statuslose Chips mit mm4Trance", () => {
		const statusChip = makeChip({ mm4Trance: { level: 1 } });
		statusChip.statuses = new Set(["paralysis"]);
		const other = makeChip({ mm3Immunity: true });
		const trance = makeChip({ mm4Trance: { level: 2 } });
		const actor = makeEngineActor({ effects: [statusChip, other, trance] });
		expect(mm4TranceChip(actor).effect).toBe(trance);
		expect(mm4TranceChip(makeEngineActor({ effects: [statusChip, other] }))).toBeNull();
	});
});

describe("MM-4 Blutrausch: Aufrechterhaltung am Opfer-Zugbeginn (F7)", () => {
	it("Novize, Kreatur gewinnt: Drain 2 am Opfer, KEINE Heilung, Trance haelt", async () => {
		const { creature, victim, chip, args } = bloodlustScene({ level: 1 });
		baseRoll.mockResolvedValue({ hasSucceed: true, rolls: [] });
		expect(await mm4ResolveBloodlustMaintain(args)).toBe(true);
		expect(baseRoll).toHaveBeenCalledWith(creature, "resolute", victim, "resolute", 0, 0, false);
		expect(createModifyTokenChatButton).toHaveBeenCalledWith([{ tokenId: "t-victim", toughnessChange: -SYMBAROUM.MM4_BLOODLUST_DRAIN[1] }]);
		expect(chip.deleted).toBe(false);
		expect(chat).toHaveLength(1);
	});

	it("Adept, Kreatur gewinnt: Drain am Opfer UND Heilung der Kreatur in gleicher Hoehe", async () => {
		const { args } = bloodlustScene({ level: 2 });
		baseRoll.mockResolvedValue({ hasSucceed: true, rolls: [] });
		await mm4ResolveBloodlustMaintain(args);
		const drain = SYMBAROUM.MM4_BLOODLUST_DRAIN[2];
		expect(createModifyTokenChatButton).toHaveBeenCalledWith([
			{ tokenId: "t-victim", toughnessChange: -drain },
			{ tokenId: "t-creature", toughnessChange: drain },
		]);
	});

	it("Meister: wurflos (keine Probe), Drain und Heilung nach Meister-Stufe (v1.2-RAW-Fix)", async () => {
		const { args } = bloodlustScene({ level: 3 });
		await mm4ResolveBloodlustMaintain(args);
		expect(baseRoll).not.toHaveBeenCalled();
		const drain = SYMBAROUM.MM4_BLOODLUST_DRAIN[3];
		expect(drain).toBe(3);
		expect(createModifyTokenChatButton).toHaveBeenCalledWith([
			{ tokenId: "t-victim", toughnessChange: -drain },
			{ tokenId: "t-creature", toughnessChange: drain },
		]);
	});

	it("Opfer gewinnt die Probe: Trance-Chip weg, keine Anwenden-Karte", async () => {
		const { chip, args } = bloodlustScene({ level: 2 });
		baseRoll.mockResolvedValue({ hasSucceed: false, rolls: [] });
		await mm4ResolveBloodlustMaintain(args);
		expect(chip.deleted).toBe(true);
		expect(createModifyTokenChatButton).not.toHaveBeenCalled();
	});

	it("Spieler-Pfad (viaPlayer): Drain direkt am Opfer, nur die Heilung geht als Anwenden-Karte", async () => {
		const { victim, args } = bloodlustScene({ level: 2, victimToughness: 10 });
		baseRoll.mockResolvedValue({ hasSucceed: true, rolls: [] });
		await mm4ResolveBloodlustMaintain({ ...args, viaPlayer: true });
		expect(victim.updates).toEqual([{ "system.health.toughness.value": 10 - SYMBAROUM.MM4_BLOODLUST_DRAIN[2] }]);
		expect(createModifyTokenChatButton).toHaveBeenCalledWith([{ tokenId: "t-creature", toughnessChange: SYMBAROUM.MM4_BLOODLUST_DRAIN[2] }]);
	});

	it("Spieler-Pfad klemmt die Zaehigkeit bei 0", async () => {
		const { victim, args } = bloodlustScene({ level: 1, victimToughness: 1 });
		baseRoll.mockResolvedValue({ hasSucceed: true, rolls: [] });
		await mm4ResolveBloodlustMaintain({ ...args, viaPlayer: true });
		expect(victim.updates).toEqual([{ "system.health.toughness.value": 0 }]);
	});

	it("ohne Trance-Chip passiert nichts", async () => {
		const { victim, args } = bloodlustScene();
		victim.effects.length = 0;
		expect(await mm4ResolveBloodlustMaintain(args)).toBe(false);
		expect(chat).toHaveLength(0);
	});
});

describe("MM-4 Blutrausch: Trance-Bruch durch Schaden an der Kreatur (F8)", () => {
	it("W20 gleich dem Zielwert max(1, Wil - Schaden) haelt die Trance", async () => {
		const { chip, args } = bloodlustScene({ creatureResolute: 12 });
		const dice = installDice([7]);
		expect(await mm4ResolveBloodlustBreak({ ...args, damage: 5 })).toBe(true);
		expect(dice.rolled).toEqual(["1d20"]);
		expect(chip.deleted).toBe(false);
		expect(chat[0].content).toContain("7 / 7");
	});

	it("W20 ueber dem Zielwert beendet die Trance", async () => {
		const { chip, args } = bloodlustScene({ creatureResolute: 12 });
		installDice([8]);
		await mm4ResolveBloodlustBreak({ ...args, damage: 5 });
		expect(chip.deleted).toBe(true);
	});

	it("Schaden ueber der Willenskraft: Zielwert bleibt 1 (nur die 1 haelt)", async () => {
		const { chip, args } = bloodlustScene({ creatureResolute: 12 });
		installDice([1]);
		await mm4ResolveBloodlustBreak({ ...args, damage: 30 });
		expect(chip.deleted).toBe(false);
		expect(chat[0].content).toContain("1 / 1");
	});
});
