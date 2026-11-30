/**
 * EFFEKTE-TAB v1 (Rudolfs Baufreigabe 30.11.2026): Unit-Suite fuer den
 * puren Kontext-Bau (script/common/effectsTab.js).
 *
 * Getestet werden die Design-Entscheidungen der Designrunde:
 *  - Familien-Erkennung kuratiert (mm2Bind -> Gebunden, maintained ->
 *    Aufrechterhalten, dot/Gift -> Rundenschaden, Attribut-Verschiebung
 *    -> Bonus, Rest -> Sonstiger Effekt).
 *  - Kuratierte Key-Value-Labels (Restlaufzeit aus durationRounds/
 *    turnEndRounds, Rundenschaden aus dot/formula/Stapel, Kraft) plus
 *    generischer Fallback fuer unbekannte PRIMITIVE Schluessel; Objekte/
 *    Arrays und Id-Schluessel fallen durch.
 *  - Entfernen nur bei Besitzrecht UND auflösbarer statusId - sonst ist
 *    die Zeile reine Anzeige (removeCondition-Pfad bleibt dem Sheet
 *    vorbehalten, das rohe Effect.delete ist nie Teil des Tabs).
 *  - Supprimierte/abgelaufene Effekte (V14-Core-Zustände) erscheinen
 *    NICHT; Effekte ohne Engine-Anteil (weder statusId noch flagData)
 *    ebenfalls nicht (v1: nur Engine-Effekte).
 *  - i18n: alle vom Modul und Template referenzierten Keys existieren
 *    in de UND en mit identischen Platzhaltern (Paritaetsstil der Suite).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import {
	buildEffectsContext,
	buildEffectKv,
	buildGenericKv,
	detectEffectFamily,
	EFFECT_FAMILY,
} from "../../script/common/effectsTab.js";

/* i18n-Stub: lokalize wie Foundry (fehlender Key => Key selbst) gegen
   das echte lang/de.json - konsistent mit dem Stil der i18n-Suite. */
const deLang = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
const enLang = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
const localizeDe = (key) => deLang[key] ?? key;

const makeEffect = ({ name = "Effekt", img = "icons/svg/aura.svg", statuses = [], flagData = null, suppressed = false, expired = false }) => ({
	name,
	img,
	statuses: new Set(statuses),
	isSuppressed: suppressed,
	isExpired: expired,
	flagData,
});

describe("Effekte-Tab: Familien-Erkennung (kuratiert)", () => {
	it("mm2Bind => Gebunden", () => {
		expect(detectEffectFamily({ mm2Bind: { source: "net" } })).toBe(EFFECT_FAMILY.BOUND);
	});

	it("maintained => Aufrechterhalten", () => {
		expect(detectEffectFamily({ maintained: true, caster: "a1" })).toBe(EFFECT_FAMILY.MAINTAIN);
	});

	it("dot und Gift (conditionData.poison) => Rundenschaden", () => {
		expect(detectEffectFamily({ dot: { formula: "1d4" } })).toBe(EFFECT_FAMILY.DOT);
		expect(detectEffectFamily({ conditionData: { poison: { formula: "1d4", rounds: 3 } } })).toBe(EFFECT_FAMILY.DOT);
	});

	it("Attribut-Verschiebung => Bonus", () => {
		expect(detectEffectFamily({ attributeName: "precise", attributeChange: 1 })).toBe(EFFECT_FAMILY.BONUS);
	});

	it("unbekannte flagData => Sonstiger Effekt", () => {
		expect(detectEffectFamily({ corruptionChange: 1 })).toBe(EFFECT_FAMILY.OTHER);
		expect(detectEffectFamily(null)).toBe(EFFECT_FAMILY.OTHER);
	});
});

describe("Effekte-Tab: kuratierte Key-Value-Labels", () => {
	it("durationRounds/turnEndRounds => Restlaufzeit mit Rundenzahl", () => {
		const kv = buildEffectKv({ durationRounds: 3 }, localizeDe);
		expect(kv).toHaveLength(1);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_ROUNDS"]);
		expect(kv[0].v).toContain("3");
		expect(buildEffectKv({ turnEndRounds: 2 }, localizeDe)[0].v).toContain("2");
	});

	it("dot-Formel inklusive Stapel => Rundenschaden", () => {
		expect(buildEffectKv({ dot: { formula: "1d4" } }, localizeDe)[0].v).toBe("1d4");
		expect(buildEffectKv({ dot: { formula: "1d6", stacks: 3 } }, localizeDe)[0].v).toBe("1d6 x 3");
	});

	it("ability => Kraft-Label", () => {
		const kv = buildEffectKv({ ability: "Bardische Hymne" }, localizeDe);
		expect(kv).toHaveLength(1);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_ABILITY"]);
		expect(kv[0].v).toBe("Bardische Hymne");
	});
});

describe("Effekte-Tab: generischer flagData-Fallback", () => {
	it("primitive unbekannte Schluesser kommen als Key-Value durch", () => {
		const kv = buildGenericKv({ corruptionChange: 2, customNote: "Segen" });
		expect(kv).toHaveLength(2);
		expect(kv.map((e) => e.k)).toContain("customNote");
	});

	it("Objekte/Arrays, Id-Schluessel und Engine-Marker werden ausgesiebt", () => {
		const kv = buildGenericKv({
			mm2Bind: { source: "net" },
			dot: { formula: "1d4" },
			attributeChanges: [{ attributeName: "quick" }],
			tokenId: "abc",
			caster: "c1",
			maintained: true,
			turnEnd: true,
			durationRounds: 3,
			ability: "x",
			visibleProtection: 2,
		});
		expect(kv).toHaveLength(1);
		expect(kv[0].k).toBe("visibleProtection");
	});

	it("leere/null-Werte erscheinen nicht", () => {
		expect(buildGenericKv({ empty: "", nul: null, undef: undefined, zero: 0 })).toHaveLength(1);
	});
});

describe("Effekte-Tab: Zeilen und Kontext", () => {
	it("Zeile fuegt Fessel-/Urheber-Quelle in der Subline zusammen", () => {
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Schlingranken (Netz)", statuses: ["entangled"], flagData: { mm2Bind: { sourceLabel: "Netz" }, casterName: "Sybara" } })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		expect(ctx.rows[0].family).toBe(EFFECT_FAMILY.BOUND);
		expect(ctx.rows[0].sub).toContain(deLang["MODERN.EFFECTS_KV_SOURCE"]);
		expect(ctx.rows[0].sub).toContain(deLang["MODERN.EFFECTS_KV_CASTER"]);
		expect(ctx.rows[0].sub).toContain("Netz");
	});

	it("Entfernen nur mit Besitzrecht UND statusId", () => {
		const withStatus = [makeEffect({ statuses: ["entangled"], flagData: { mm2Bind: {} } })];
		expect(buildEffectsContext(withStatus, { localize: localizeDe, canRemove: true }).rows[0].removable).toBe(true);
		expect(buildEffectsContext(withStatus, { localize: localizeDe, canRemove: false }).rows[0].removable).toBe(false);
		/* Maintain-Marker ohne statusId: Anzeige ja, Entfernen-Button nein. */
		expect(buildEffectsContext([makeEffect({ flagData: { maintained: true } })], { localize: localizeDe, canRemove: true }).rows[0].removable).toBe(false);
	});

	it("supprimierte und abgelaufene Effekte erscheinen nicht", () => {
		const ctx = buildEffectsContext(
			[
				makeEffect({ name: "sichtbar", statuses: ["poison"], flagData: { dot: {} } }),
				makeEffect({ name: "supprimiert", suppressed: true, statuses: ["poison"], flagData: { dot: {} } }),
				makeEffect({ name: "abgelaufen", expired: true, statuses: ["poison"], flagData: { dot: {} } }),
			],
			{ localize: localizeDe },
		);
		expect(ctx.rows).toHaveLength(1);
		expect(ctx.rows[0].name).toBe("sichtbar");
	});

	it("Effekte ohne Engine-Anteil (weder statusId noch flagData) bleiben draussen", () => {
		const ctx = buildEffectsContext([makeEffect({ name: "Item-Transfer" })], { localize: localizeDe });
		expect(ctx.rows).toHaveLength(0);
	});

	it("Kopf-Chips zaehlen total / Aufrechterhalten / Gebunden", () => {
		const ctx = buildEffectsContext(
			[
				makeEffect({ statuses: ["entangled"], flagData: { mm2Bind: { source: "net" } } }),
				makeEffect({ statuses: ["entangled"], flagData: { mm2Bind: { source: "web" } } }),
				makeEffect({ statuses: ["blessed"], flagData: { maintained: true, ability: "Hymne" } }),
				makeEffect({ statuses: ["poison"], flagData: { dot: { formula: "1d4" } } }),
			],
			{ localize: localizeDe },
		);
		expect(ctx.count).toBe(4);
		expect(ctx.maintainCount).toBe(1);
		expect(ctx.boundCount).toBe(2);
	});

	it("leere Liste: count 0, rows leer (Leerzustand des Tabs)", () => {
		const ctx = buildEffectsContext([], { localize: localizeDe });
		expect(ctx.count).toBe(0);
		expect(ctx.rows).toHaveLength(0);
	});
});

describe("Effekte-Tab: i18n-Keys (de/en-Paritaet der Platzhalter)", () => {
	it("alle Tab-Keys existieren in de UND en; Runden-Platzhalter identisch", () => {
		const keys = [
			"MODERN.TAB_EFFECTS",
			"MODERN.EFFECTS_CHIP_COUNT",
			"MODERN.EFFECTS_CHIP_MAINTAIN",
			"MODERN.EFFECTS_CHIP_BOUND",
			"MODERN.EFFECTS_BOX_TITLE",
			"MODERN.EFFECTS_EMPTY",
			"MODERN.EFFECTS_REMOVE_TIP",
			"MODERN.EFFECTS_HINT",
			"MODERN.EFFECTS_FAMILY_BOUND",
			"MODERN.EFFECTS_FAMILY_MAINTAIN",
			"MODERN.EFFECTS_FAMILY_DOT",
			"MODERN.EFFECTS_FAMILY_BONUS",
			"MODERN.EFFECTS_FAMILY_OTHER",
			"MODERN.EFFECTS_KV_ROUNDS",
			"MODERN.EFFECTS_ROUNDS_VALUE",
			"MODERN.EFFECTS_KV_DAMAGE",
			"MODERN.EFFECTS_KV_ABILITY",
			"MODERN.EFFECTS_KV_CASTER",
			"MODERN.EFFECTS_KV_SOURCE",
		];
		for (const key of keys) {
			expect(deLang[key]).toBeDefined();
			expect(enLang[key]).toBeDefined();
		}
		const ph = (template) => new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
		expect(ph(deLang["MODERN.EFFECTS_ROUNDS_VALUE"])).toStrictEqual(ph(enLang["MODERN.EFFECTS_ROUNDS_VALUE"]));
	});
});
