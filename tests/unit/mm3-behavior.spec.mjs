/**
 * MM-3 "Flaechen & Auren" - VERHALTEN (Option B, Rudolfs Freigabe
 * 10.12.2026). Ergaenzt mm3-anchors.spec.mjs um ausgefuehrte Pruefungen
 * der wiederverwendbaren MM-3-Maschinen, auf die MM-4 (und kuenftig
 * MM-5) aufsetzen:
 *  - mm3Coupling: Stufen-Gate der Kopplungen (Alternativer Schaden,
 *    Korruptionsangriff, Giftig erst ab Merkmalsstufe), Feueratem
 *    koppelt nie (v1.2, Punkt 12).
 *  - mm3ResolveCreatureActor: UUID zuerst, dann Actor.-Praefix, dann
 *    Legacy-Id (v1.1 BUG-A-FIX).
 *  - mm3CreateAuraRegion / mm3AuraRegionFor / mm3RemoveAuraRegion:
 *    Region-Daten (Radius 1,5 Felder ums Token-Zentrum, Core-Clip
 *    restriction "move", REGEL 1 = genau EIN Level, Token-Anhang),
 *    Wiederverwendung statt Doppel-Region, Energie-Wahl gewinnt.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
	MM3_AURA_ZONE_FLAG,
	mm3Coupling,
	mm3ResolveCreatureActor,
	mm3AuraRegionFor,
	mm3CreateAuraRegion,
	mm3RemoveAuraRegion,
} from "../../script/common/mm3.js";
import { makeAbility, makeEngineActor, makeToken, makeScene } from "../helpers/foundry-runtime.mjs";

beforeEach(() => {
	game.symbaroum.log = vi.fn();
	globalThis.CONST = { REGION_VISIBILITY: { GAMEMASTER: 1, ALWAYS: 2 } };
	globalThis.canvas = { scene: null, tokens: { placeables: [] } };
});

/* ------------------------------------------------------------------ */
/*  Kopplungen                                                         */
/* ------------------------------------------------------------------ */

describe("MM-3 mm3Coupling (Stufen-Gate, RAW)", () => {
	const creature = (items) => makeEngineActor({ id: "c", items });

	it("ohne Kopplungs-Merkmale: alles null", () => {
		expect(mm3Coupling(creature([]), "harmfulaura", 1)).toEqual({ altAttribute: null, corruptionDie: null, poisonLevel: null });
	});

	it("Kopplung greift erst ab Merkmalsstufe (Rider-Stufe >= Merkmals-Stufe)", () => {
		const items = [
			makeAbility("alternativedamage", 1, { alternativeDamageAttribute: "resolute" }),
			makeAbility("corruptingattack", 1),
			makeAbility("poisonous", 1),
		];
		expect(mm3Coupling(creature(items), "harmfulaura", 1)).toEqual({ altAttribute: "resolute", corruptionDie: "1d4", poisonLevel: 1 });
		expect(mm3Coupling(creature(items), "harmfulaura", 2)).toEqual({ altAttribute: null, corruptionDie: null, poisonLevel: null });
	});

	it("Korruptionswuerfel folgt der Korruptionsangriff-Stufe (1d4/1d6/1d8)", () => {
		expect(mm3Coupling(creature([makeAbility("corruptingattack", 2)]), "gravelycold", 1).corruptionDie).toBe("1d6");
		expect(mm3Coupling(creature([makeAbility("corruptingattack", 3)]), "gravelycold", 2).corruptionDie).toBe("1d8");
	});

	it("Alternativer Schaden ohne gewaehlte Eigenschaft (leer/none) leitet nicht um", () => {
		expect(mm3Coupling(creature([makeAbility("alternativedamage", 3, { alternativeDamageAttribute: "none" })]), "harmfulaura", 1).altAttribute).toBeNull();
		expect(mm3Coupling(creature([makeAbility("alternativedamage", 3)]), "harmfulaura", 1).altAttribute).toBeNull();
	});

	it("Feueratem koppelt NIE (v1.2, Punkt 12)", () => {
		const items = [makeAbility("alternativedamage", 3, { alternativeDamageAttribute: "strong" }), makeAbility("corruptingattack", 3), makeAbility("poisonous", 3)];
		expect(mm3Coupling(creature(items), "firebreath", 1)).toEqual({ altAttribute: null, corruptionDie: null, poisonLevel: null });
	});
});

/* ------------------------------------------------------------------ */
/*  Wirker-Aufloesung                                                  */
/* ------------------------------------------------------------------ */

describe("MM-3 mm3ResolveCreatureActor (v1.1 BUG-A-FIX)", () => {
	const byUuid = { id: "uuid-hit" };
	const byId = { id: "id-hit" };
	beforeEach(() => {
		globalThis.fromUuidSync = (uuid) => (uuid === "Scene.s.Token.t.Actor.x" ? byUuid : null);
		game.actors = { get: (id) => (id === "abc" ? byId : null) };
	});

	it("loest per UUID auf (auch token-eingebettete Akteure)", () => {
		expect(mm3ResolveCreatureActor("Scene.s.Token.t.Actor.x")).toBe(byUuid);
	});
	it("faellt bei Actor.-UUID ohne Treffer auf game.actors zurueck", () => {
		expect(mm3ResolveCreatureActor("Actor.abc")).toBe(byId);
	});
	it("akzeptiert die nackte Legacy-Id im UUID-Feld und im Legacy-Parameter", () => {
		expect(mm3ResolveCreatureActor("abc")).toBe(byId);
		expect(mm3ResolveCreatureActor(null, "abc")).toBe(byId);
	});
	it("liefert null ohne Treffer und schluckt fromUuidSync-Fehler", () => {
		globalThis.fromUuidSync = () => {
			throw new Error("kaputte UUID");
		};
		expect(mm3ResolveCreatureActor("Kaputt", "fehlt")).toBeNull();
		expect(game.symbaroum.log).toHaveBeenCalled();
	});
});

/* ------------------------------------------------------------------ */
/*  Aura-Regionen                                                      */
/* ------------------------------------------------------------------ */

describe("MM-3 Aura-Regionen", () => {
	const auraRegion = (id, kind, tokenId, energy = "none") => ({
		id,
		flags: { symbaroum: { [MM3_AURA_ZONE_FLAG]: { kind, tokenId, energy } } },
		setFlag: vi.fn(async () => {}),
	});
	const setup = ({ regions = [], width = 1 } = {}) => {
		const actor = makeEngineActor({ id: "c", name: "Grabwurm" });
		const token = makeToken({ id: "t1", actor, x: 300, y: 200, width, height: width, level: "lvl-a" });
		const scene = makeScene({ tokens: [token], regions, gridSize: 100 });
		return { token, scene };
	};

	it("legt eine Kreis-Region um das Token-Zentrum an: Radius 1,5 Felder, Core-Clip, GENAU EIN Level", async () => {
		const { token, scene } = setup();
		const region = await mm3CreateAuraRegion(token, "harmfulaura", "fire");
		expect(region).not.toBeNull();
		const data = scene.created[0];
		expect(data.shapes).toEqual([{ type: "circle", x: 350, y: 250, rotation: 0, radius: 150 }]);
		expect(data.restriction).toEqual({ enabled: true, type: "move", priority: 0 });
		expect(data.levels).toEqual(["lvl-a"]);
		expect(data.attachment).toEqual({ token: "t1" });
		expect(data.flags.symbaroum[MM3_AURA_ZONE_FLAG]).toMatchObject({ kind: "harmfulaura", tokenId: "t1", actorId: "c", energy: "fire" });
	});

	it("Zentrum beruecksichtigt die Token-Groesse in Feldern (2x2-Kreatur)", async () => {
		const { token, scene } = setup({ width: 2 });
		await mm3CreateAuraRegion(token, "gravelycold");
		expect(scene.created[0].shapes[0]).toMatchObject({ x: 400, y: 300 });
	});

	it("vorhandene Region wird wiederverwendet, abweichende Energie-Wahl nachgetragen", async () => {
		const existing = auraRegion("r1", "harmfulaura", "t1", "none");
		const { token, scene } = setup({ regions: [existing] });
		expect(await mm3CreateAuraRegion(token, "harmfulaura", "cold")).toBe(existing);
		expect(scene.created).toHaveLength(0);
		expect(existing.setFlag).toHaveBeenCalledWith("symbaroum", MM3_AURA_ZONE_FLAG, expect.objectContaining({ energy: "cold" }));
	});

	it("mm3AuraRegionFor unterscheidet nach Art und Token", () => {
		const aura = auraRegion("r1", "harmfulaura", "t1");
		const cold = auraRegion("r2", "gravelycold", "t1");
		const foreign = auraRegion("r3", "harmfulaura", "t9");
		const { scene } = setup({ regions: [foreign, aura, cold] });
		expect(mm3AuraRegionFor(scene, "t1", "harmfulaura")).toBe(aura);
		expect(mm3AuraRegionFor(scene, "t1", "gravelycold")).toBe(cold);
		expect(mm3AuraRegionFor(scene, "t2", "harmfulaura")).toBeNull();
	});

	it("mm3RemoveAuraRegion loescht nur die passende Region und ist still, wenn keine da ist", async () => {
		const aura = auraRegion("r1", "harmfulaura", "t1");
		const { token, scene } = setup({ regions: [aura, auraRegion("r2", "gravelycold", "t1")] });
		await mm3RemoveAuraRegion(token, "harmfulaura");
		expect(scene.deleted).toEqual(["r1"]);
		const empty = setup();
		await mm3RemoveAuraRegion(empty.token, "harmfulaura");
		expect(empty.scene.deleted).toEqual([]);
	});
});
