/**
 * Wurfkern-Verhalten (Option B, Rudolfs Freigabe 10.12.2026): baseRoll,
 * getRollResultLevelKey, getAttributeValue und upgradeDice aus roll.js
 * werden AUSGEFUEHRT, mit steuerbaren Wuerfeln (tests/helpers/foundry-
 * runtime.mjs). Abgesichert sind die Regeln, auf denen alle Kraefte,
 * Merkmale und Paket-Engines aufsetzen:
 *  - Zielwert = Attribut + Modifikator + (10 - Widerstand),
 *  - Gunst/Ungunst als 2d20kl/2d20kh,
 *  - Klemme [1,19], sobald eine Kanten-Option aktiv ist,
 *  - Kritische Ergebnisse (optionalCrit) und seltene Kritische
 *    (optionalRareCrit, Bestaetigung nur durch ERNEUTE 1 bzw. 20),
 *  - Perspektivwechsel beim Widerstandswurf (resistRoll),
 *  - Test-Rig (/rig) verzehrt sich am naechsten Basiswurf.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { baseRoll, getRollResultLevelKey, getAttributeValue, upgradeDice } from "../../script/common/roll.js";
import { installDice, makeEngineActor } from "../helpers/foundry-runtime.mjs";

const settings = game.__testSettings;
const setOption = (key, value) => settings.set(`symbaroum.${key}`, value);

beforeEach(() => {
	for (const key of ["alwaysSucceedOnOne", "optionalCrit", "optionalRareCrit"]) settings.delete(`symbaroum.${key}`);
	game.symbaroum.riggedDie = 0;
	game.symbaroum.api.getAttributeLabel = (_actor, name) => name;
	game.symbaroum.api.formatRollResult = (data) => data;
});

const hero = () => makeEngineActor({ id: "hero", type: "player", attributes: { accurate: 13, resolute: 12 } });
const foe = () => makeEngineActor({ id: "foe", attributes: { quick: 8, resolute: 14 } });

describe("roll.js getAttributeValue", () => {
	it("liest total, defense aus dem Kampfblock und custom = 10", () => {
		const actor = hero();
		actor.system.combat.defense = 7;
		expect(getAttributeValue(actor, "accurate")).toBe(13);
		expect(getAttributeValue(actor, "defense")).toBe(7);
		expect(getAttributeValue(actor, "custom")).toBe(10);
	});
});

describe("roll.js baseRoll: Zielwert und Erfolg", () => {
	it("ohne Ziel: Zielwert = Attribut + Modifikator, Wurf <= Ziel ist Erfolg", async () => {
		installDice([15]);
		const result = await baseRoll(hero(), "accurate", null, null, 0, 2);
		expect(result.diceTarget).toBe(15);
		expect(result.diceResult).toBe(15);
		expect(result.hasSucceed).toBe(true);
		expect(result.trueActorSucceeded).toBe(true);
	});

	it("mit Widerstand: Zielwert = Attribut + (10 - Widerstand)", async () => {
		installDice([12]);
		const result = await baseRoll(hero(), "accurate", foe(), "quick", 0, 0);
		/* 13 + (10 - 8) = 15 */
		expect(result.diceTarget).toBe(15);
		expect(result.resistAttributeValue).toBe(8);
		expect(result.hasSucceed).toBe(true);
	});

	it("Wurf ueber dem Zielwert ist Fehlschlag", async () => {
		installDice([14]);
		const result = await baseRoll(hero(), "resolute", foe(), "resolute", 0, 0);
		/* 12 + (10 - 14) = 8 */
		expect(result.diceTarget).toBe(8);
		expect(result.hasSucceed).toBe(false);
		expect(result.trueActorSucceeded).toBe(false);
	});

	it("Gunst wuerfelt 2d20kl (niedrigerer Wurf zaehlt), Ungunst 2d20kh", async () => {
		const favour = installDice([18, 4]);
		const good = await baseRoll(hero(), "accurate", null, null, 1, 0);
		expect(favour.rolled).toEqual(["2d20kl"]);
		expect(good.diceResult).toBe(4);
		expect(good.dicesResult).toEqual([18, 4]);

		const disfavour = installDice([18, 4]);
		const bad = await baseRoll(hero(), "accurate", null, null, -1, 0);
		expect(disfavour.rolled).toEqual(["2d20kh"]);
		expect(bad.diceResult).toBe(18);
		expect(bad.hasSucceed).toBe(false);
	});

	it("ohne Kanten-Optionen keine Klemme: Zielwert darf 20 ueberschreiten", async () => {
		installDice([20]);
		const result = await baseRoll(hero(), "accurate", null, null, 0, 10);
		expect(result.diceTarget).toBe(23);
		expect(result.hasSucceed).toBe(true);
	});

	it("alwaysSucceedOnOne klemmt den Zielwert auf [1,19]", async () => {
		setOption("alwaysSucceedOnOne", true);
		installDice([20, 1]);
		const high = await baseRoll(hero(), "accurate", null, null, 0, 10);
		expect(high.diceTarget).toBe(19);
		expect(high.hasSucceed).toBe(false);
		const low = await baseRoll(hero(), "accurate", null, null, 0, -30);
		expect(low.diceTarget).toBe(1);
		expect(low.hasSucceed).toBe(true);
	});
});

describe("roll.js baseRoll: Widerstandswurf (resistRoll)", () => {
	it("tauscht die Rollen: der Verteidiger wuerfelt, Gunst und Modifikator kehren sich um", async () => {
		const dice = installDice([17, 6]);
		/* Angreifer hero, Verteidiger foe; Angreifer hat Gunst +1 und
		   Modifikator +2 - fuer den Verteidiger wird daraus Ungunst/-2. */
		const result = await baseRoll(hero(), "resolute", foe(), "resolute", 1, 2, true);
		expect(dice.rolled).toEqual(["2d20kh"]);
		/* Verteidiger-Ziel: 14 - 2 + (10 - 12) = 10, Wurf 17 = Fehlschlag */
		expect(result.diceTarget).toBe(10);
		expect(result.diceResult).toBe(17);
		expect(result.hasSucceed).toBe(false);
		/* Fehlschlag des Verteidigers = Erfolg aus Sicht des Angreifers */
		expect(result.trueActorSucceeded).toBe(true);
	});

	it("Erfolg des Verteidigers = Fehlschlag aus Sicht des Angreifers", async () => {
		installDice([3]);
		const result = await baseRoll(hero(), "resolute", foe(), "resolute", 0, 0, true);
		expect(result.hasSucceed).toBe(true);
		expect(result.trueActorSucceeded).toBe(false);
	});
});

describe("roll.js baseRoll: Kritische Ergebnisse", () => {
	it("optionalCrit: natuerliche 1 = kritischer Erfolg, 20 = kritischer Patzer", async () => {
		setOption("optionalCrit", true);
		installDice([1, 20]);
		const one = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(one.critSuccess).toBe(true);
		expect(one.critFail).toBe(false);
		expect(one.resultLevelKey).toBe("CHAT.CRITICAL_SUCCESS");
		const twenty = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(twenty.critFail).toBe(true);
		expect(twenty.resultLevelKey).toBe("CHAT.CRITICAL_FAILURE");
	});

	it("optionalCrit im Widerstandswurf: die 20 des Verteidigers ist aus Angreifersicht gut", async () => {
		setOption("optionalCrit", true);
		installDice([20]);
		const result = await baseRoll(hero(), "resolute", foe(), "resolute", 0, 0, true);
		expect(result.critSuccess).toBe(true);
		expect(result.critFail).toBe(false);
		/* Etikett gehoert dem Wuerfelnden (Verteidiger): kritischer Patzer */
		expect(result.resultLevelKey).toBe("CHAT.CRITICAL_FAILURE");
	});

	/* Seltene Krits werden hier MIT optionalCrit geprueft: der Kern
	   bestaetigt nur einen bereits erkannten Krit (critGood/critBad
	   stammen aus dem optionalCrit-Zweig). Ob optionalRareCrit allein
	   ebenfalls bestaetigen soll, ist eine offene Bewertungsfrage
	   (Befund Option B, 10.12.2026) und hier bewusst nicht festgezurrt. */
	it("optionalRareCrit: Bestaetigung NUR durch eine erneute natuerliche 1", async () => {
		setOption("optionalCrit", true);
		setOption("optionalRareCrit", true);
		const confirmed = installDice([1, 1]);
		const yes = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(confirmed.rolled).toEqual(["1d20", "1d20"]);
		expect(yes.critSuccess).toBe(true);
		expect(yes.resultLevelKey).toBe("CHAT.CRITICAL_SUCCESS");

		installDice([1, 2]);
		const no = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(no.critSuccess).toBe(false);
		expect(no.hasSucceed).toBe(true);
		expect(no.resultLevelKey).toBe("CHAT.OUTSTANDING_SUCCESS");
	});

	it("optionalRareCrit: Patzer nur mit erneuter 20, sonst Aussergewoehnlicher Patzer", async () => {
		setOption("optionalCrit", true);
		setOption("optionalRareCrit", true);
		installDice([20, 20]);
		const yes = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(yes.critFail).toBe(true);
		expect(yes.resultLevelKey).toBe("CHAT.CRITICAL_FAILURE");
		installDice([20, 19]);
		const no = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(no.critFail).toBe(false);
		expect(no.resultLevelKey).toBe("CHAT.FUMBLE");
	});

	it("ohne Kanten-Optionen kein Zweitwurf und keine Krits", async () => {
		const dice = installDice([1]);
		const result = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(dice.rolled).toEqual(["1d20"]);
		expect(result.critSuccess).toBe(false);
		expect(result.resultLevelKey).toBe("CHAT.SUCCEED");
	});
});

describe("roll.js baseRoll: Test-Rig", () => {
	it("erzwingt den naechsten Wurf einmalig, der echte Wurf bleibt erhalten", async () => {
		installDice([3, 3]);
		game.symbaroum.riggedDie = 19;
		const rigged = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(rigged.rigged).toBe(19);
		expect(rigged.diceResult).toBe(19);
		expect(rigged.hasSucceed).toBe(false);
		expect(rigged.rolls[0].total).toBe(3);
		expect(game.symbaroum.riggedDie).toBe(0);
		const normal = await baseRoll(hero(), "accurate", null, null, 0, 0);
		expect(normal.rigged).toBeUndefined();
		expect(normal.diceResult).toBe(3);
	});
});

describe("roll.js getRollResultLevelKey (6-stufige Benennung)", () => {
	it("benennt Erfolg/Fehlschlag, Krits und seltene Ergebnisse", () => {
		expect(getRollResultLevelKey({ hasSucceed: true, diceResult: 5 })).toBe("CHAT.SUCCEED");
		expect(getRollResultLevelKey({ hasSucceed: false, diceResult: 15 })).toBe("CHAT.FAILED");
		expect(getRollResultLevelKey({ hasSucceed: true, diceResult: 1, critSuccess: true })).toBe("CHAT.CRITICAL_SUCCESS");
		expect(getRollResultLevelKey({ hasSucceed: false, diceResult: 20, critFail: true })).toBe("CHAT.CRITICAL_FAILURE");
		setOption("optionalRareCrit", true);
		expect(getRollResultLevelKey({ hasSucceed: true, diceResult: 1 })).toBe("CHAT.OUTSTANDING_SUCCESS");
		expect(getRollResultLevelKey({ hasSucceed: false, diceResult: 20 })).toBe("CHAT.FUMBLE");
	});

	it("resistRoll spiegelt die Krit-Flags auf den Wuerfelnden", () => {
		expect(getRollResultLevelKey({ hasSucceed: true, diceResult: 20, critFail: true }, true)).toBe("CHAT.CRITICAL_SUCCESS");
		expect(getRollResultLevelKey({ hasSucceed: false, diceResult: 1, critSuccess: true }, true)).toBe("CHAT.CRITICAL_FAILURE");
	});
});

describe("roll.js upgradeDice", () => {
	it("hebt die Wuerfelseiten um 2 je Stufe und behaelt Anzahl und Keep-Suffix", () => {
		expect(upgradeDice("1d8", 1)).toBe("1d10");
		expect(upgradeDice("1d6", 2)).toBe("1d10");
		expect(upgradeDice("2d4k1", 1)).toBe("2d6k1");
		expect(upgradeDice("1d8", 0)).toBe("1d8");
	});

	it("laesst Formeln ohne genau ein d unveraendert", () => {
		expect(upgradeDice("5", 2)).toBe("5");
		expect(upgradeDice("1d4+1d6", 1)).toBe("1d4+1d6");
	});
});
