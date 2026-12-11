/**
 * MM-5 "MENTAL" v1 (Rudolfs Bau-Freigabe 11.12.2026 "Baue es",
 * Konzeptrunde F1-F5 vom 10.12.2026): Verängstigen (terrify) und
 * Fesseln (enthrall).
 *
 * Verhalten (traitMental.js wird geladen, roll.js teilweise gemockt):
 *  - F1 Opfer-Regel "alle ausser der eigenen Seite": gleiche NICHT-
 *    neutrale Disposition raus, Neutrale immer drin, Kreatur, Objekte
 *    und Tote raus.
 *  - Proben-Durchgang: gelungene Kreatur-Probe = GM-Anwenden-Eintrag
 *    mit dem Status (fear / enthrall); Fesseln Novize/Adept mit turnEnd,
 *    Meister und Verängstigen ohne; Stufe reitet als mentalLevel mit.
 *  - Abschuetteln: nur Verängstigen und Fesseln Meister; Erfolg
 *    loescht das Symbol, Fehlschlag haelt es.
 *  - Fesseln Meister: Verletzung (Zaehigkeit sinkt) hebt den Bann auf.
 *  - Handgesetzte bzw. fremde fear-Symbole (Dominieren) bleiben
 *    unberuehrt.
 * Anker: Dispatcher in item.js, Status/Konstanten/Badge in config.js,
 * Hook-Registrierung in hooks.js, i18n de/en.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";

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
	mentalVictimFilter,
	mentalConditions,
	mentalNeedsShake,
	rollMentalVictims,
	resolveMentalShake,
	mentalDamageBreak,
	toughnessDrop,
	releaseMentalVictims,
	mentalEntryFromCaster,
} from "../../script/common/traitMental.js";
import { installChat, makeEngineActor, makeAbility, makeToken, makeScene } from "../helpers/foundry-runtime.mjs";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");

let chat;
let actorsById;

/* Status-Effekt mit flagData (Muster addCondition: flags.symbaroum.flagData). */
function makeStatusEffect(statusId, flagData) {
	const effect = {
		statuses: new Set([statusId]),
		deleted: false,
		getFlag: (scope, key) => (scope === "symbaroum" && key === "flagData" ? flagData : undefined),
		async delete() {
			effect.deleted = true;
		},
	};
	return effect;
}

function creatureWith(ref, level, id = "kreatur") {
	const creature = makeEngineActor({ id, name: "Sirene", items: [makeAbility(ref, level)] });
	actorsById[id] = creature;
	return creature;
}

beforeEach(() => {
	vi.clearAllMocks();
	chat = installChat();
	game.symbaroum.config = SYMBAROUM;
	game.symbaroum.log = vi.fn();
	game.symbaroum.emit = vi.fn(async () => {});
	foundry.utils.duplicate ??= (value) => JSON.parse(JSON.stringify(value));
	game.symbaroum.api.getAttributeLabel = (_actor, name) => name;
	game.symbaroum.api.formatRollResult = (data) => data;
	actorsById = {};
	game.actors = { get: (id) => actorsById[id] ?? null };
	globalThis.fromUuidSync = (uuid) => actorsById[String(uuid).replace(/^Actor\./, "")] ?? null;
	CONFIG.statusEffects = [
		{ id: "fear", name: "fear" },
		{ id: "enthrall", name: "CONDITION.ENTHRALLED" },
	];
	globalThis.canvas = { grid: { size: 100 }, scene: null, tokens: { placeables: [] } };
});

describe("F1 Opfer-Regel: alle ausser der eigenen Seite", () => {
	it("gleiche nicht-neutrale Disposition raus, Neutrale und Gegner drin, Kreatur/Objekte/Tote raus", () => {
		const creature = creatureWith("enthrall", 2);
		const self = makeToken({ id: "t-self", actor: creature, disposition: -1 });
		const ally = makeToken({ id: "t-ally", actor: makeEngineActor({ id: "ally" }), disposition: -1 });
		const hero = makeToken({ id: "t-hero", actor: makeEngineActor({ id: "hero", type: "player" }), disposition: 1 });
		const neutral = makeToken({ id: "t-neutral", actor: makeEngineActor({ id: "neutral" }), disposition: 0 });
		const object = makeToken({ id: "t-obj", actor: makeEngineActor({ id: "obj", system: { isObject: true } }), disposition: 1 });
		const deadActor = makeEngineActor({ id: "dead", type: "player" });
		deadActor.statuses.add("dead");
		const dead = makeToken({ id: "t-dead", actor: deadActor, disposition: 1 });
		const ids = mentalVictimFilter(self, [self, ally, hero, neutral, object, dead]).map((t) => t.id);
		expect(ids).toEqual(["t-hero", "t-neutral"]);
	});
	it("eine NEUTRALE Kreatur trifft alle (auch andere Neutrale)", () => {
		const creature = creatureWith("terrify", 2);
		const self = makeToken({ id: "t-self", actor: creature, disposition: 0 });
		const other = makeToken({ id: "t-other", actor: makeEngineActor({ id: "other" }), disposition: 0 });
		const hostile = makeToken({ id: "t-hostile", actor: makeEngineActor({ id: "hostile" }), disposition: -1 });
		expect(mentalVictimFilter(self, [self, other, hostile]).map((t) => t.id)).toEqual(["t-other", "t-hostile"]);
	});
});

describe("Proben-Durchgang (Manuell und Zone)", () => {
	const victimPair = () => {
		const a = makeToken({ id: "t-a", actor: makeEngineActor({ id: "a", name: "Alva", type: "player" }), disposition: 1 });
		const b = makeToken({ id: "t-b", actor: makeEngineActor({ id: "b", name: "Bror", type: "player" }), disposition: 1 });
		for (const t of [a, b]) t.actor.hasCondition = () => false;
		return [a, b];
	};

	it("Fesseln Adept: Treffer bekommt enthrall mit turnEnd, Widerstand nichts; eine Ergebniskarte", async () => {
		const creature = creatureWith("enthrall", 2);
		baseRoll
			.mockResolvedValueOnce({ hasSucceed: true, diceResult: 4, diceTarget: 10, rolls: [] })
			.mockResolvedValueOnce({ hasSucceed: false, diceResult: 15, diceTarget: 10, rolls: [] });
		await rollMentalVictims({ creature, ref: "enthrall", level: 2, victims: victimPair() });
		expect(baseRoll).toHaveBeenCalledWith(creature, "resolute", expect.anything(), "resolute", 0, -0, false);
		expect(createModifyTokenChatButton).toHaveBeenCalledTimes(1);
		const [entry] = createModifyTokenChatButton.mock.calls[0][0];
		expect(entry.tokenId).toBe("t-a");
		expect(entry.addEffect.id).toBe("enthrall");
		expect(entry.turnEnd).toBe(true);
		expect(entry.abilityRef).toBe("enthrall");
		expect(entry.casterId).toBe("kreatur");
		expect(entry.conditionData.level).toBe(2);
		expect(entry.conditionData.casterUuid).toBe("Actor.kreatur");
		expect(chat).toHaveLength(1);
		expect(chat[0].content).toContain("Alva ist gebannt und verliert beide Aktionen in der nächsten Runde.");
		expect(chat[0].content).toContain("Bror widersteht dem Bann.");
	});

	it("Fesseln Meister und Verängstigen: kein turnEnd", async () => {
		const enthraller = creatureWith("enthrall", 3);
		baseRoll.mockResolvedValue({ hasSucceed: true, diceResult: 4, diceTarget: 10, rolls: [] });
		await rollMentalVictims({ creature: enthraller, ref: "enthrall", level: 3, victims: victimPair().slice(0, 1) });
		expect(createModifyTokenChatButton.mock.calls[0][0][0].turnEnd).toBeUndefined();
		const terrifier = creatureWith("terrify", 2, "geist");
		await rollMentalVictims({ creature: terrifier, ref: "terrify", level: 2, victims: victimPair().slice(0, 1) });
		const terrifyEntry = createModifyTokenChatButton.mock.calls[1][0][0];
		expect(terrifyEntry.addEffect.id).toBe("fear");
		expect(terrifyEntry.turnEnd).toBeUndefined();
	});

	it("liegt das Symbol schon, kommt kein zweiter Anwenden-Eintrag", async () => {
		const creature = creatureWith("terrify", 2);
		const [a] = victimPair();
		a.actor.hasCondition = (id) => id === "fear";
		baseRoll.mockResolvedValue({ hasSucceed: true, diceResult: 1, diceTarget: 10, rolls: [] });
		await rollMentalVictims({ creature, ref: "terrify", level: 2, victims: [a] });
		expect(createModifyTokenChatButton).not.toHaveBeenCalled();
	});
});

describe("Symbole finden und Abschuetteln", () => {
	const victimWith = (effects) => {
		const actor = makeEngineActor({ id: "opfer", name: "Opfer", type: "player", effects });
		const token = makeToken({ id: "t-opfer", actor });
		globalThis.canvas.scene = makeScene({ id: "s1", tokens: [token] });
		game.scenes = { get: () => globalThis.canvas.scene };
		return { actor, token };
	};

	it("fear ohne Mental-flagData (Dominieren, handgesetzt) wird ignoriert", () => {
		creatureWith("terrify", 2);
		const foreign = makeStatusEffect("fear", { caster: "kreatur", ability: "dominate" });
		const manual = makeStatusEffect("fear", undefined);
		const { actor } = victimWith([foreign, manual]);
		expect(mentalConditions(actor)).toHaveLength(0);
	});

	it("Stufe aus mentalLevel, sonst aus dem Merkmal der Kreatur", () => {
		creatureWith("terrify", 3);
		const own = makeStatusEffect("fear", { caster: "kreatur", ability: "terrify", casterName: "Sirene" });
		const { actor } = victimWith([own]);
		const [entry] = mentalConditions(actor);
		expect(entry.level).toBe(3);
		expect(entry.creatureName).toBe("Sirene");
	});

	it("Abschuettel-Pflicht: Verängstigen immer, Fesseln nur Meister", () => {
		expect(mentalNeedsShake({ ref: "terrify", level: 1 })).toBe(true);
		expect(mentalNeedsShake({ ref: "enthrall", level: 2 })).toBe(false);
		expect(mentalNeedsShake({ ref: "enthrall", level: 3 })).toBe(true);
	});

	it("gelungene Probe loescht das Symbol, misslungene haelt es", async () => {
		const creature = creatureWith("terrify", 1);
		const effect = makeStatusEffect("fear", { caster: "kreatur", ability: "terrify", mentalLevel: 1 });
		const { actor } = victimWith([effect]);
		baseRoll.mockResolvedValueOnce({ hasSucceed: false, diceResult: 18, diceTarget: 10, rolls: [] });
		expect(await resolveMentalShake({ sceneId: "s1", tokenId: "t-opfer", ref: "terrify" })).toBe(false);
		expect(effect.deleted).toBe(false);
		expect(baseRoll).toHaveBeenCalledWith(actor, "resolute", creature, "resolute", -0, 0, false);
		baseRoll.mockResolvedValueOnce({ hasSucceed: true, diceResult: 3, diceTarget: 10, rolls: [] });
		expect(await resolveMentalShake({ sceneId: "s1", tokenId: "t-opfer", ref: "terrify" })).toBe(true);
		expect(effect.deleted).toBe(true);
		expect(chat.at(-1).content).toContain("Opfer schüttelt die Angst ab.");
	});

	it("Fesseln Novize/Adept wuerfelt nie (Ende ueber die Zugende-Engine)", async () => {
		creatureWith("enthrall", 2);
		const effect = makeStatusEffect("enthrall", { caster: "kreatur", ability: "enthrall", mentalLevel: 2 });
		victimWith([effect]);
		expect(await resolveMentalShake({ sceneId: "s1", tokenId: "t-opfer", ref: "enthrall" })).toBe(false);
		expect(baseRoll).not.toHaveBeenCalled();
	});

	it("Fesseln Meister: Verletzung hebt den Bann auf, Adept-Bann bleibt", async () => {
		creatureWith("enthrall", 3);
		const master = makeStatusEffect("enthrall", { caster: "kreatur", ability: "enthrall", mentalLevel: 3 });
		const { actor } = victimWith([master]);
		expect(await mentalDamageBreak(actor)).toBe(true);
		expect(master.deleted).toBe(true);
		expect(chat.at(-1).content).toContain("Die Verletzung hebt den Bann von Opfer auf.");
		const adept = makeStatusEffect("enthrall", { caster: "kreatur", ability: "enthrall", mentalLevel: 2 });
		const second = victimWith([adept]);
		expect(await mentalDamageBreak(second.actor)).toBe(false);
		expect(adept.deleted).toBe(false);
	});

	it("Verletzung = Zaehigkeit sinkt (verschachtelt und gepunktet)", () => {
		const actor = makeEngineActor({ toughness: 10 });
		expect(toughnessDrop(actor, { system: { health: { toughness: { value: 7 } } } })).toBe(3);
		expect(toughnessDrop(actor, { "system.health.toughness.value": 9 })).toBe(1);
		expect(toughnessDrop(actor, { system: { health: { toughness: { value: 12 } } } })).toBe(0);
		expect(toughnessDrop(actor, { name: "x" })).toBe(0);
	});
});

describe("Verdrahtung (Anker)", () => {
	const itemJs = readSrc("script", "common", "item.js");
	const configJs = readSrc("script", "common", "config.js");
	const hooksJs = readSrc("script", "common", "hooks.js");
	const mentalJs = readSrc("script", "common", "traitMental.js");

	it("item.js: duenne traitSetups, Novize Standard-Wurffluss, ab Adept preDialog in traitMental.js", () => {
		expect(itemJs).toContain('return traitSetupMental(base, "fear", "TRAIT_TERRIFY", this.actor);');
		expect(itemJs).toContain('base = traitSetupMental(base, "enthrall", "TRAIT_ENTHRALL", this.actor);');
		/* v1.1 (rot 7/13): Ziel-Pflicht nur Novize, Herkunftsdaten auch im Standardpfad */
		expect(itemJs).toContain("base.targetMandatory = level < 2;");
		expect(itemJs).toContain("...(functionStuff.targetConditionData ? { conditionData: functionStuff.targetConditionData } : {}),");
		expect(itemJs).toContain("if (base.powerLvl.level < 3) base.targetEffectTurnEnd = true;");
		expect(itemJs).toContain("base.casting = game.symbaroum.config.CASTING_RES;");
		expect(itemJs).toContain("if (level >= 2) base.preDialogFunction = preDialogTraitMental;");
		expect(itemJs).toContain('const { mentalTraitExec } = await import("./traitMental.js");');
	});

	it("config.js: Status enthrall, Zonen-Konstanten 20 / 1,5 Felder, Integriert-Badge", () => {
		const status = SYMBAROUM.systemConditionEffects.find((e) => e.id === "enthrall");
		expect(status?.label).toBe("CONDITION.ENTHRALLED");
		expect(SYMBAROUM.ENTHRALL_ZONE_FIELDS).toBe(20);
		expect(SYMBAROUM.TERRIFY_RADIUS_FIELDS).toBe(1.5);
		expect(SYMBAROUM.scriptedAbilities).toEqual(expect.arrayContaining(["terrify", "enthrall"]));
		expect(configJs).toContain('id: "enthrall",');
	});

	it("hooks.js registriert die Paket-Hooks; Zone mit REGEL 1 und Zonenkarte", () => {
		expect(hooksJs).toContain("import { registerTraitMentalHooks } from './traitMental.js';");
		expect(hooksJs).toContain("registerTraitMentalHooks();");
		expect(mentalJs).toContain("levels: [tokenDoc.level],");
		/* v1.1: nur geraeuschblockierende Waende beschneiden die Zone */
		expect(mentalJs).toContain('restriction: { enabled: true, type: "sound", priority: 0 },');
		expect(mentalJs).not.toContain('type: "move"');
		expect(mentalJs).toContain("mental-zone-trigger");
		expect(mentalJs).toContain("mental-zone-cancel");
		expect(mentalJs).toContain('"mentalTurnWorldTimeMark"');
	});

	it("i18n: alle neuen Keys in de und en", () => {
		const de = JSON.parse(readSrc("lang", "de.json"));
		const en = JSON.parse(readSrc("lang", "en.json"));
		const keys = [...mentalJs.matchAll(/"((?:TRAIT_TERRIFY|TRAIT_ENTHRALL|TRAIT_MENTAL)\.[A-Z_]+)"/g)].map((m) => m[1]);
		keys.push("CONDITION.ENTHRALLED", "TRAIT_TERRIFY.CHAT_INTRO", "TRAIT_ENTHRALL.CHAT_INTRO");
		expect(keys.length).toBeGreaterThan(15);
		for (const key of keys) {
			expect(de[key], `de ${key}`).toBeTruthy();
			expect(en[key], `en ${key}`).toBeTruthy();
		}
	});
});

/* MM-5 v1.1 (Rudolfs Testrunde v1, 8.2): Tod oder Verschwinden der
   Kreatur raeumt die Opfer-Symbole; Badge-Regel ein Badge je Kachel. */
describe("v1.1 Raeumung bei Ende der Kreatur", () => {
	it("Symbole der Kreatur fallen ab, fremde bleiben", async () => {
		const creature = creatureWith("terrify", 2);
		const other = creatureWith("enthrall", 2, "andere");
		const own = makeStatusEffect("fear", { caster: "kreatur", ability: "terrify", level: 2, casterUuid: "Actor.kreatur" });
		const foreign = makeStatusEffect("enthrall", { caster: "andere", ability: "enthrall", level: 2, casterUuid: "Actor.andere" });
		const victim = makeEngineActor({ id: "opfer", type: "player", effects: [own, foreign] });
		game.actors = [victim];
		game.actors.get = (id) => actorsById[id] ?? null;
		game.scenes = [];
		expect(await releaseMentalVictims(creature)).toBe(1);
		expect(own.deleted).toBe(true);
		expect(foreign.deleted).toBe(false);
		expect(other).toBeTruthy();
	});
	it("Zuordnung: UUID gewinnt, Token-Id fuer geloeschte Token, nackte Id nur ohne UUID", () => {
		const creature = { id: "kreatur", uuid: "Scene.s.Token.t1.Actor.kreatur" };
		expect(mentalEntryFromCaster({ fd: { casterUuid: "Scene.s.Token.t1.Actor.kreatur" } }, creature)).toBe(true);
		expect(mentalEntryFromCaster({ fd: { casterUuid: "Scene.s.Token.t2.Actor.kreatur", caster: "kreatur" } }, creature)).toBe(false);
		expect(mentalEntryFromCaster({ fd: { casterUuid: "x", casterTokenId: "t1" } }, creature, "t1")).toBe(true);
		expect(mentalEntryFromCaster({ fd: { caster: "kreatur" } }, creature)).toBe(true);
	});
	it("Stufe aus flagData.level (generischer Stufen-Chip)", () => {
		creatureWith("enthrall", 1);
		const effect = makeStatusEffect("enthrall", { caster: "kreatur", ability: "enthrall", level: 3 });
		const actor = makeEngineActor({ id: "o", effects: [effect] });
		expect(mentalConditions(actor)[0].level).toBe(3);
	});
});

describe("v1.1 Badge-Regel: genau ein Badge je Kachel", () => {
	const itemJs = readSrc("script", "common", "item.js");
	it("MM-3-Kachelmerkmale und Dominieren ohne zusaetzliches isIntegrated", () => {
		for (const ref of ["Harmfulaura", "Gravelycold", "Deadlybreath", "Firebreath"]) {
			expect(itemJs).not.toContain(`getItemModifier${ref}(`);
		}
		const dominate = itemJs.slice(itemJs.indexOf("getItemModifierDominate("), itemJs.indexOf("getItemModifierDominate(") + 700);
		expect(dominate).not.toContain("isIntegrated = true");
	});
	it("Blutrausch Klick-Badge, Todeskampf und Raechender Nachfolger Integriert-Badge", () => {
		expect(SYMBAROUM.scriptedAbilities).toContain("bloodlust");
		expect(SYMBAROUM.scriptedAbilities).not.toContain("deathstruggle");
		expect(itemJs).toContain("getItemModifierDeathstruggle(");
		expect(itemJs).toContain("getItemModifierAvengingsuccessor(");
	});
});
