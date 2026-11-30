/**
 * Suite: "Master-Bind v1.5" (Rudolfs Baufreigabe 30.11.2026): REINE
 * Registry-Andockung von Schlingranken (entanglingvines) und Erdfessel
 * (earthbinding) an SYMBAROUM.bindSources inkl. Quellen-Suffix mit
 * Zauberername.
 *
 * Umsetzung nach den Entscheidungen:
 *  - (1) ANDOCKUNG REINER FORM: beide Maintain-Fesseln bekommen Registry-
 *    Eintraege (rhythm "round", liberateRoller "victim", dockedMaintain),
 *    Verhaltenscode und Befreiung bleiben unberuehrt (Maintain-Kette,
 *    A23/A25) - Schlingranken behalten die EIGENE Condition, Erdfessel
 *    setzt wie bisher bind.
 *  - (2) QUELLEN-SUFFIX MIT ZAUBERERNAME: mm2BindDockFlag() in item.js
 *    haengt an FRISCHEN Anwendungen der angedockten Kraefte Quellen-Daten
 *    (mm2Bind.source + sourceLabel = Zauberername, Muster Fangend mit
 *    Waffenname) im Aktiv-Maintain-Push (v1.5.1-Fix: v1.5 dockte noch im
 *    addTargetEffect-Block, den die angedockten Kraefte nie erreichen);
 *    hooks.js reitet mm2Bind wie dot/turnEnd/maintained in
 *    die Condition, actor.js addCondition baut den Suffix (Registry-Label
 *    als Fallback). KEINE retroaktive Umbenennung (R1-Praezedenz).
 *  - (3) ABGRENZUNG: alle weiteren Maintain-Kraefte (Fluch, Willen beugen,
 *    Dornenmantel ...) und die Bestands-Quellen bleiben OHNE mm2Bind -
 *    keine Verhaltensaenderung, keine Teilautomatisierung.
 *
 * Muster: bind-frame.spec.mjs (echtes de.json aus setup.mjs, Proto-Actor
 * gegen die echten Produktmodule, statische Anker fuer Push-Stelle und
 * Ride-Through).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import { SymbaroumActor } from "../../script/common/actor.js";
import { mm2BindDockFlag } from "../../script/common/item.js";

/* Mock-Luecken (Muster bind-frame): setup.mjs deckt i18n (ECHTES de.json
   - Registry-Labels loesen wirklich auf)/Settings/Hooks; diese Suite
   braucht den config-Kontext fuer die Registry, system.id fuer die
   Flag-Namen und foundry.utils.duplicate/isNewerVersion fuer den
   addCondition-Anlege-Pfad. */
game.symbaroum.config = SYMBAROUM;
game.symbaroum.htmlEscape = game.symbaroum.htmlEscape ?? ((text) => String(text));
game.symbaroum.error = game.symbaroum.error ?? (() => {});
game.symbaroum.log = game.symbaroum.log ?? (() => {});
game.system = game.system ?? { id: "symbaroum" };
foundry.utils.duplicate = foundry.utils.duplicate ?? ((data) => JSON.parse(JSON.stringify(data)));
foundry.utils.isNewerVersion = foundry.utils.isNewerVersion ?? (() => false);
globalThis.CONST = globalThis.CONST ?? { ACTIVE_EFFECT_SHOW_ICON: { ALWAYS: 2 } };

/* CONFIG.statusEffects: bind (Erdfessel) und die EIGENE Schlingranken-
   Condition, mit den Katalog-Labels des Systems. */
const BIND_EFFECT = { id: "bind", label: "POWER_LABEL.BOUND", name: "POWER_LABEL.BOUND" };
const VINES_EFFECT = { id: "entanglingvines", label: "POWER_LABEL.ENTANGLING_VINES", name: "POWER_LABEL.ENTANGLING_VINES" };
CONFIG.statusEffects = [BIND_EFFECT, VINES_EFFECT];

/* Fixtures: Muster bind-frame (addCondition-Anlege-Pfad abgefangen). */
function makeBindActor() {
	const actor = Object.create(SymbaroumActor.prototype);
	actor.id = "actor-dock-1";
	actor.created = [];
	actor.hasCondition = () => null;
	actor.createEmbeddedDocuments = async (_type, dataArray) => {
		actor.created.push(...dataArray);
		return dataArray;
	};
	return actor;
}

const bindFlag = (mm2Bind) => ({ mm2Bind });

/* -------------------------------------------- */
/*  (1) Registry-Andockung (config.js)           */
/* -------------------------------------------- */

describe("Master-Bind v1.5: Andockung Schlingranken/Erdfessel", () => {
	it("entanglingvines dockt auf die EIGENE Condition mit Runden-Rhythmus", () => {
		const entry = SYMBAROUM.bindSources.entanglingvines;
		expect(entry.conditionId).toBe("entanglingvines");
		expect(entry.labelKey).toBe("POWER_LABEL.ENTANGLING_VINES");
		expect(entry.rhythm).toBe("round");
		expect(entry.liberateRoller).toBe("victim");
		expect(entry.dockedMaintain).toBe(true);
	});

	it("earthbinding dockt auf bind mit Runden-Rhythmus", () => {
		const entry = SYMBAROUM.bindSources.earthbinding;
		expect(entry.conditionId).toBe("bind");
		expect(entry.labelKey).toBe("POWER_LABEL.EARTH_BINDING");
		expect(entry.rhythm).toBe("round");
		expect(entry.liberateRoller).toBe("victim");
		expect(entry.dockedMaintain).toBe(true);
	});

	it("Bestands-Quellen bleiben ohne dockedMaintain (kein Verhaltens-Flag)", () => {
		for (const source of ["embrace", "web", "claws", "devoured", "fangend"]) {
			expect(SYMBAROUM.bindSources[source].dockedMaintain ?? false, source).toBe(false);
		}
	});

	it("beide Andock-Labels loesen in de UND en auf (kein roter Katalog-Key)", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		for (const source of ["entanglingvines", "earthbinding"]) {
			const labelKey = SYMBAROUM.bindSources[source].labelKey;
			expect(de[labelKey], `de fehlt ${labelKey} (${source})`).toBeTruthy();
			expect(en[labelKey], `en fehlt ${labelKey} (${source})`).toBeTruthy();
		}
	});
});

/* -------------------------------------------- */
/*  (2) mm2BindDockFlag (item.js)                */
/* -------------------------------------------- */

describe("Master-Bind v1.5: Andock-Entscheidung mm2BindDockFlag", () => {
	it("Erdfessel + bind + Zauberername => Quellen-Daten mit sourceLabel", () => {
		expect(mm2BindDockFlag("earthbinding", "bind", "Yndara")).toEqual({ mm2Bind: { source: "earthbinding", sourceLabel: "Yndara" } });
	});

	it("Schlingranken + eigene Condition dockt genauso", () => {
		expect(mm2BindDockFlag("entanglingvines", "entanglingvines", "Yndara")).toEqual({ mm2Bind: { source: "entanglingvines", sourceLabel: "Yndara" } });
	});

	it("nicht angedockte Kraefte bekommen KEINE Quellen-Daten (Fluch, Willen beugen)", () => {
		expect(mm2BindDockFlag("curse", "curse", "Yndara")).toEqual({});
		expect(mm2BindDockFlag("bendwill", "confusion", "Yndara")).toEqual({});
	});

	it("falsche Effekt-ID dockt nicht (Erdfessel setzt bind, nicht die Ranken-Condition)", () => {
		expect(mm2BindDockFlag("earthbinding", "entanglingvines", "Yndara")).toEqual({});
		expect(mm2BindDockFlag("entanglingvines", "bind", "Yndara")).toEqual({});
	});

	it("ohne Zauberernamen kein sourceLabel (Registry-Label greift als Fallback)", () => {
		expect(mm2BindDockFlag("earthbinding", "bind", "")).toEqual({ mm2Bind: { source: "earthbinding" } });
		expect(mm2BindDockFlag("entanglingvines", "entanglingvines", undefined)).toEqual({ mm2Bind: { source: "entanglingvines" } });
	});
});

/* -------------------------------------------- */
/*  (3) Quellen-Suffix (actor.js addCondition)   */
/* -------------------------------------------- */

describe("Master-Bind v1.5: Quellen-Suffix der angedockten Fesseln", () => {
	it("Erdfessel zeigt den Zauberernamen: Gebunden (Yndara)", async () => {
		const actor = makeBindActor();
		const dock = mm2BindDockFlag("earthbinding", "bind", "Yndara");
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag(dock.mm2Bind));
		expect(actor.created[0].name).toBe("Gebunden (Yndara)");
	});

	it("Schlingranken zeigen den Zauberernamen: Schlingranken (Yndara)", async () => {
		const actor = makeBindActor();
		const dock = mm2BindDockFlag("entanglingvines", "entanglingvines", "Yndara");
		await actor.addCondition({ ...VINES_EFFECT }, bindFlag(dock.mm2Bind));
		expect(actor.created[0].name).toBe("Schlingranken (Yndara)");
	});

	it("Fallback ohne Zauberernamen: Registry-Label Erdfessel", async () => {
		const actor = makeBindActor();
		const dock = mm2BindDockFlag("earthbinding", "bind");
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag(dock.mm2Bind));
		expect(actor.created[0].name).toBe("Gebunden (Erdfessel)");
	});

	it("Condition-ID und Flag bleiben unangetastet (Bestandsschutz)", async () => {
		const actor = makeBindActor();
		const dock = mm2BindDockFlag("entanglingvines", "entanglingvines", "Yndara");
		await actor.addCondition({ ...VINES_EFFECT }, bindFlag(dock.mm2Bind));
		const created = actor.created[0];
		expect(created.statuses).toEqual(["entanglingvines"]);
		expect(created["flags.symbaroum.flagData"].mm2Bind).toEqual({ source: "entanglingvines", sourceLabel: "Yndara" });
	});
});

/* -------------------------------------------- */
/*  (4) Statische Anker (Push + Ride-Through)    */
/* -------------------------------------------- */

describe("Master-Bind v1.5: statische Anker", () => {
	it("item.js ruft mm2BindDockFlag IM Aktiv-Maintain-Push (v1.5.1-Fix)", () => {
		const src = readFileSync(repoPath("script", "common", "item.js"), "utf8");
		const call = "...mm2BindDockFlag(functionStuff.ability?.reference, effect.id, functionStuff.actingCharName),";
		// Aufruf sitzt ZWISCHEN der aktiv-Maintain-Block-Bedingung und dem
		// naechsten removeEffect-Block (v1.5.1-Fix: Erdfessel und Schlingranken
		// legen ihre frischen Anwendungen NUR hier ab, nicht im addTargetEffect-Block)
		const pushStart = src.indexOf("!functionStuff.isMaintained && functionStuff.activelyMaintainedTargetEffect.length > 0");
		expect(pushStart).toBeGreaterThan(-1);
		const callIdx = src.indexOf(call, pushStart);
		expect(callIdx).toBeGreaterThan(pushStart);
		const pushEnd = src.indexOf("removeEffect", pushStart);
		expect(pushEnd).toBeGreaterThan(callIdx);
		const addStart = src.indexOf("functionStuff.addTargetEffect.length > 0");
		expect(addStart).toBeGreaterThan(-1);
		expect(src.slice(addStart, pushStart).includes(call)).toBe(false);
	});

	it("hooks.js reitet mm2Bind in die Condition (wie dot/turnEnd/maintained)", () => {
		const src = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");
		expect(src.includes("if (flagData.mm2Bind)")).toBe(true);
		expect(src.includes("{ mm2Bind: flagData.mm2Bind }")).toBe(true);
	});
});
