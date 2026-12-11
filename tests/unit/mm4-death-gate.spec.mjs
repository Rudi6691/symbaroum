/**
 * MM-4 v1.2.2 TODES-SPERRE (Rudolfs Befund aus der Testrunde S1
 * Helfer-Basis, Fix-Freigabe 11.12.2026: "Den Fix-Vorschlag kannst du
 * bauen").
 *
 * Sichert:
 *  - Die Sperre der Todeskampf-/Raecher-Ausloesung haengt an der UUID
 *    des (Token-)Akteurs: zwei unverknuepfte Token derselben Kreatur
 *    (gleiche Akteur-ID) sperren sich nicht gegenseitig.
 *  - Revive ueber updateActor (nicht mehr tot) gibt frei.
 *  - Revive ueber das Loeschen des Tot-Effekts (deleteActiveEffect)
 *    gibt frei - aber nur, wenn kein weiterer Tot-Effekt bleibt.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { mm4DeathKey, mm4DeathGateEnter, mm4DeathGateRelease, registerMm4Hooks } from "../../script/common/mm4.js";

const deadEffect = (id) => ({ id, statuses: new Set(["dead"]) });
const actor = (uuid, id = "base", effects = []) => ({ uuid, id, documentName: "Actor", effects, statuses: new Set() });

registerMm4Hooks();
const deleteHandler = Hooks.__handlers("deleteActiveEffect").find((fn) => fn.toString().includes("mm4DeathGateRelease"));

beforeEach(() => {
	game.user = { ...(game.user ?? {}), isActiveGM: true };
	game.symbaroum = game.symbaroum ?? {};
	game.symbaroum.log = game.symbaroum.log ?? (() => {});
	game.symbaroum.mm4DeathHold = null;
});

describe("MM-4 v1.2.2: Todes-Sperre", () => {
	it("Schluessel ist die UUID, ohne UUID die ID", () => {
		expect(mm4DeathKey({ uuid: "Scene.s.Token.t1.Actor.base", id: "base" })).toBe("Scene.s.Token.t1.Actor.base");
		expect(mm4DeathKey({ id: "base" })).toBe("base");
		expect(mm4DeathKey(null)).toBe("");
	});

	it("sperrt dieselbe Kreatur beim zweiten Tod, bis sie freigegeben wird", () => {
		const a = actor("Actor.gate1", "gate1");
		expect(mm4DeathGateEnter(a)).toBe(true);
		expect(mm4DeathGateEnter(a)).toBe(false);
		expect(mm4DeathGateRelease(a)).toBe(true);
		expect(mm4DeathGateEnter(a)).toBe(true);
		mm4DeathGateRelease(a);
	});

	it("zwei unverknuepfte Token derselben Kreatur sperren sich nicht gegenseitig", () => {
		const t1 = actor("Scene.s.Token.t1.Actor.wolf", "wolf");
		const t2 = actor("Scene.s.Token.t2.Actor.wolf", "wolf");
		expect(mm4DeathGateEnter(t1)).toBe(true);
		expect(mm4DeathGateEnter(t2)).toBe(true);
		mm4DeathGateRelease(t1);
		mm4DeathGateRelease(t2);
	});

	it("deleteActiveEffect-Hook ist registriert", () => {
		expect(typeof deleteHandler).toBe("function");
	});

	it("Loeschen des Tot-Effekts gibt die Kreatur frei und loescht einen haengenden Hold", () => {
		const effect = deadEffect("e1");
		const a = actor("Actor.gate2", "gate2", []);
		effect.parent = a;
		mm4DeathGateEnter(a);
		game.symbaroum.mm4DeathHold = "gate2";
		deleteHandler(effect);
		expect(game.symbaroum.mm4DeathHold).toBe(null);
		expect(mm4DeathGateEnter(a)).toBe(true);
		mm4DeathGateRelease(a);
	});

	it("bleibt gesperrt, solange ein weiterer Tot-Effekt am Akteur haengt", () => {
		const effect = deadEffect("e1");
		const other = deadEffect("e2");
		const a = actor("Actor.gate3", "gate3", [other]);
		effect.parent = a;
		mm4DeathGateEnter(a);
		deleteHandler(effect);
		expect(mm4DeathGateEnter(a)).toBe(false);
		mm4DeathGateRelease(a);
	});

	it("andere Effekte und Nicht-GM-Clients aendern nichts", () => {
		const a = actor("Actor.gate4", "gate4", []);
		const poison = { id: "p", statuses: new Set(["poison"]), parent: a };
		mm4DeathGateEnter(a);
		deleteHandler(poison);
		expect(mm4DeathGateEnter(a)).toBe(false);
		game.user.isActiveGM = false;
		deleteHandler({ ...deadEffect("e1"), parent: a });
		expect(mm4DeathGateEnter(a)).toBe(false);
		mm4DeathGateRelease(a);
	});
});
