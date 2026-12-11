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
 *
 * v1.3 (Rudolfs Testrunde 1, Punkt 3): Kraft-/Attribut-Localization ueber
 * injizierte Resolver (Engine-Refs wie "shapeshift"/"resolute" erscheinen
 * nie roh; Fallback roher Ref bei unbekanntem Ref); attributeName/
 * attributeChange als kuratierte Eigenschaftszeile, level als Stufe;
 * casterName & Co. fallen aus dem generischen Fallback; Hintzeile ist aus
 * dem Template ENTFERNT (Key EFFECTS_HINT geloescht); Spieler-Entfernen
 * nur mit SL-Freigabe (Ausnahme: eigener Urheber-Aktor), Anker des
 * Freigabe-Flows in player.js/hooks.js statisch verifiziert.
 *
 * v1.6 (Paket 2 "Widerstand & Befreiung", Rudolfs Baufreigabe 01.12.):
 *  - B7 GENERISCHER Widerstands-Snapshot flagData.probe = {ref, value}
 *    (Verallgemeinerung des v1.4-'resolute'-Hardcodes, Muster A24) als
 *    Subline-Datum hinter dem Urheber; v1.4-Belt bleibt unberuehrt
 *    (A24-Maintain: identisches Bild).
 *  - B5 OBJEKT-ANZEIGE: mm2Liberate am bind als kuratierter Befreiungs-
 *    chip (Attributs-Notation + Zielwert), poisoncoat als Gift-Grad-
 *    chip; beide Objekte fallen aus dem generischen Fallback.
 *  - Statische Anker aller Push-Stellen (item.js/hooks.js): Netz bind +
 *    Missgunst (cunning/creatureSF), Fangend inline + SC-Dispatcher
 *    (accurate, reist als attackerAccurate in der Anfrage), Erdrueckende
 *    Umarmung inline + SC-Dispatcher sowie Greifklauen (strong);
 *    clawsMaster-bind bewusst OHNE Snapshot (keine Befreiungsprobe).
 *
 * v1.7 (Paket 3 "Chips & Dauer", Rudolfs Baufreigabe 01.12.):
 *  - B4 CHIP-KURATIERUNG (Rudolfs Inventur-Entscheidung 5): dazed-
 *    Penalty, attackerFavour, thorncloakArmor, stormArrow und choice
 *    (Sphaere, via resolveAttribute) bekommen kuratierte Labels;
 *    addObject wird als reiner Engine-Schluessel ausgesiebt.
 *  - CHIP-VERDICHTUNG: mehrfache Eigenschafts-Chips desselben
 *    Attributs summieren anzeigeseitig zu EINEM Chip.
 *  - B6 DAUER (Rudolfs Entscheidung 7, Option A): Effekt ohne Rest-
 *    laufzeit bekommt einen Dauer-Chip "permanent"; Heil-Ticks (dot
 *    resource 'heal') bekommen eine EIGENE Familien-/Chip-Bezeichnung
 *    statt "Rundenschaden" (Familie bleibt 'dot', Farbe unveraendert).
 *
 * v1.7.1 (Sammel-Fix nach Rudolfs Testrunde v1.7, Freigabe "Ja, aber
 * mit Ergaenzung" + Ergaenzung "Dauer Konzentration"):
 *  - (1) RESTLAUFZEIT-FALLBACK: effectDuration als dritte Quelle (Pein-
 *    Stun reist OHNE durationRounds; Rudolfs Befund "Dauer permanent
 *    ist falsch, ist 1 Runde"); Elixiere behalten genau EINEN Chip,
 *    Zaehler 1 im Singular ("1 Runde").
 *  - (2) TIER-Label am Stufen-Chip: 1 = Novize, 2 = Adept, 3 = Meister
 *    (en Novice/Adept/Master) ueber Bestands-Keys, Fallback Ziffer,
 *    deckt Dornenmantel + Sphaere ab ("auch bei Sphaere").
 *  - (3) DAUER-KASKADE (Rudolfs Ergaenzung): durch Konzentration aktiv
 *    gehaltene Kraefte (maintained-Marker, z. B. Maintain-Kraefte)
 *    zeigen "Dauer Konzentration"; Reihenfolge Restlaufzeit >
 *    Konzentration > permanent.
 *
 * MM-4 v1.2 (Rudolfs Testrunde v1.1, Punkte 8a(b)+8a(c), Freigabe
 * 12.12.2026):
 *  - GENERISCHES SL-X: JEDER statuslose Chip mit Engine-flagData bekommt
 *    das X fuer die SL (Vorfall: Blutrausch-Trance-Chip flagData.mm4Trance;
 *    Muster Nagend). Spieler und rein lesender Zugriff bleiben gesperrt.
 *  - GENERISCHER Bruch-Hinweis flagData.liberate = { labelKey, textKey }:
 *    der Tab kuratiert Label UND Text per injiziertem localize (Vorlage
 *    mm2Liberate-"Befreiung"-Chip). Erstnutzer Trance: "Trance brechen:
 *    [Willenskraft<-Willenskraft]" (Novize/Adept) bzw. Meister NUR
 *    Schaden an der Kreatur (RAW ohne Runden-Widerstand).
 *
 * MM-4 v1.2.1 (Rudolfs Testrunde v1.2, Punkte 3+4, Freigabe
 * 12.12.2026): Zielzahl liberate.value als {value}-Token im Text
 * ("Trance brechen: [Willenskraft<-Willenskraft 13]", Muster
 * Befreiung "Staerke<-Scharfsinn 13"); ohne endlichen Wert faellt
 * der Token weg (generischer Vertrag, Alt-Chips). MEISTER traegt
 * GAR KEIN liberate mehr (mm4.js-Anker, s. mm4-anchors-Spec): die
 * Schadens-Variante CHIP_BREAK_DAMAGE ist entfallen.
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
		/* v1.7: ohne Restlaufzeit folgt hinten der Dauer-Chip. */
		expect(kv).toHaveLength(2);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_ABILITY"]);
		expect(kv[0].v).toBe("Bardische Hymne");
		expect(kv[1].k).toBe(deLang["MODERN.EFFECTS_KV_DURATION"]);
		expect(kv[1].v).toBe(deLang["MODERN.EFFECTS_KV_PERMANENT"]);
	});

	it("v1.3: abilityRef wird ueber injizierten Resolver lokalisiert (Ref -> Label)", () => {
		const resolveAbility = (ref) => (ref === "combathymn" ? "Kampfhymne" : ref);
		const kv = buildEffectKv({ abilityRef: "combathymn" }, localizeDe, { resolveAbility });
		/* v1.7: plus Dauer-Chip "permanent" (keine Restlaufzeit). */
		expect(kv).toHaveLength(2);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_ABILITY"]);
		expect(kv[0].v).toBe("Kampfhymne");
	});

	it("v1.3: unbekannter abilityRef faellt auf den rohen Ref zurueck (kein undefined/leer)", () => {
		const kv = buildEffectKv({ abilityRef: "unbekannteskraftref" }, localizeDe, { resolveAbility: (ref) => ref });
		expect(kv).toHaveLength(2);
		expect(kv[0].v).toBe("unbekannteskraftref");
	});

	it("v1.3: attributeName/attributeChange => kuratierte Eigenschaftszeile mit Suffix", () => {
		const resolveAttribute = (ref) => (ref === "resolute" ? "Willenskraft" : ref);
		const kv = buildEffectKv({ attributeName: "resolute", attributeChange: 1 }, localizeDe, { resolveAttribute });
		/* v1.7: plus Dauer-Chip "permanent" (keine Restlaufzeit). */
		expect(kv).toHaveLength(2);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(kv[0].v).toBe("Willenskraft (+1)");
		/* Negative Aenderung: Suffix mit Minus; Aenderung 0 ohne Suffix. */
		expect(buildEffectKv({ attributeName: "resolute", attributeChange: -1 }, localizeDe, { resolveAttribute })[0].v).toBe("Willenskraft (-1)");
		expect(buildEffectKv({ attributeName: "resolute", attributeChange: 0 }, localizeDe, { resolveAttribute })[0].v).toBe("Willenskraft");
		/* Ohne Resolver (Default Identity): roher Ref, nie "undefined". */
		expect(buildEffectKv({ attributeName: "resolute" }, localizeDe)[0].v).toBe("resolute");
	});

	it("v1.3: level => Stufen-Chip (v1.7.1: Tier-Label statt Ziffer)", () => {
		const kv = buildEffectKv({ level: 2 }, localizeDe);
		/* v1.7: plus Dauer-Chip "permanent" (keine Restlaufzeit). */
		expect(kv).toHaveLength(2);
		expect(kv[0].k).toBe(deLang["MODERN.EFFECTS_KV_LEVEL"]);
		/* v1.7.1 (Sammel-Fix, Punkt 2): 1/2/3 -> Novize/Adept/Meister. */
		expect(kv[0].v).toBe(deLang["ABILITY.ADEPT"]);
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

	it("v1.3: kuratierte/Urheber-Schluessel erscheinen NICHT generisch (keine Dubletten, kein castername)", () => {
		const kv = buildGenericKv({
			abilityRef: "combathymn",
			attributeName: "resolute",
			attributeChange: 1,
			attrSymbol: true,
			level: 2,
			casterName: "Sybara",
			casterResolute: 13,
			customNote: "Segen",
		});
		expect(kv).toHaveLength(1);
		expect(kv[0].k).toBe("customNote");
	});

	it("MM-5 v1.2: Wirker-Kennungen der Mental-Symbole erscheinen NICHT als Chip", () => {
		const kv = buildGenericKv({ casterUuid: "Actor.abc", casterTokenId: "tok1", customNote: "Segen" });
		expect(kv).toHaveLength(1);
		expect(kv[0].k).toBe("customNote");
	});

	it("v1.3: buildEffectRow reicht Resolver durch (Kraft-Chip lokalisiert, casterName nur Subline)", () => {
		const resolveAbility = (ref) => (ref === "combathymn" ? "Kampfhymne" : ref);
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Kampfhymne (aktiv)", statuses: ["blessed"], flagData: { abilityRef: "combathymn", casterName: "Sybara", durationRounds: 3 } })],
			{ localize: localizeDe, canRemove: false, resolveAbility },
		);
		expect(ctx.rows).toHaveLength(1);
		const kvKeys = ctx.rows[0].kv.map((e) => e.k);
		expect(kvKeys).toContain(deLang["MODERN.EFFECTS_KV_ABILITY"]);
		expect(ctx.rows[0].kv.find((e) => e.k === deLang["MODERN.EFFECTS_KV_ABILITY"]).v).toBe("Kampfhymne");
		/* casterName NICHT als generischer Chip, sondern in der Subline. */
		expect(kvKeys).not.toContain("casterName");
		expect(ctx.rows[0].sub).toContain("Sybara");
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

describe("Effekte-Tab v1.4: echte Hymnen-/Symbol-flagData (Rudolfs Testrunde v1.3, Punkte 3+4)", () => {
	const resolveAttribute = (ref) => (ref === "resolute" ? "Willenskraft" : ref === "quick" ? "Gewandtheit" : ref);
	/* Reale Form des Hymnen-Symbols auf dem EFFEKT: Die GM-Anwenden-Karte
	   (hooks.js) merge-t conditionData zu genau diesen Schluesseln -
	   attributeName/attributeChange liegen NIE auf dem Effekt (nur auf
	   der fluechtigen Karte, die temporaryMod setzt). */
	const hymnFlagData = {
		caster: "actor-id-1",
		ability: "combathymn",
		resolute: 15,
		casterName: "Sybara",
		maintained: true,
		attrSymbol: true,
		attributeChanges: [{ name: "resolute", value: 1 }],
	};

	it("v1.4: attributeChanges-Array wird je Eintrag kuratiert (Eigenschafts-Chip mit +n/(-n)-Suffix)", () => {
		const kv = buildEffectKv(hymnFlagData, localizeDe, { resolveAttribute });
		const attrChips = kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(attrChips).toHaveLength(1);
		expect(attrChips[0].v).toBe("Willenskraft (+1)");
		/* Mehrere Eintraege = ein Chip je Eintrag, Array-Reihenfolge bleibt. */
		const multi = buildEffectKv(
			{ attributeChanges: [{ name: "resolute", value: 1 }, { name: "quick", value: -1 }] },
			localizeDe,
			{ resolveAttribute },
		);
		const chips = multi.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(chips).toHaveLength(2);
		expect(chips[0].v).toBe("Willenskraft (+1)");
		expect(chips[1].v).toBe("Gewandtheit (-1)");
		/* Ohne Resolver (Default Identity): roher Ref, nie "undefined". */
		expect(buildEffectKv({ attributeChanges: [{ name: "resolute", value: 1 }] }, localizeDe)[0].v).toBe("resolute (+1)");
	});

	it("v1.4: resolute-Snapshot faellt aus dem generischen Fallback und laeuft in die Urheber-Subline", () => {
		/* Kein roher "resolute"-Chip mehr (Rudolfs Befund: "resolute 15"). */
		const generic = buildGenericKv(hymnFlagData);
		expect(generic.map((e) => e.k)).not.toContain("resolute");
		expect(generic).toHaveLength(0);
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Kampfhymne (aktiv)", statuses: ["blessed"], flagData: hymnFlagData })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.MAINTAIN);
		/* Snapshot hinter dem Urheber: "Urheber: Sybara · Willenskraft 15". */
		expect(row.sub).toContain("Willenskraft 15");
		expect(row.sub.indexOf("Sybara")).toBeLessThan(row.sub.indexOf("Willenskraft 15"));
		/* Der Snapshot ist kein Key-Value-Chip der Zeile. */
		expect(row.kv.map((e) => e.v)).not.toContain("15");
	});

	it("v1.4: Zeilen-Integration des Symbols ohne maintained-Flag - Familie Bonus, Chip + Snapshot-Subline", () => {
		/* Symbol nach Gesangsende (setSymbolMarkersUnmaintained raeumt das
		   maintained-Flag) oder Elixier-Weg: attrSymbol + attributeChanges
		   schlagen auf BONUS durch - Rudolfs Frage "Familie bleibt Bonus?":
		   Ja, unveraendert. */
		const flagData = { ...hymnFlagData, maintained: undefined };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Kampfhymne (Symbol)", statuses: ["blessed"], flagData })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.BONUS);
		expect(row.sub).toContain("Willenskraft 15");
		const attrChips = row.kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(attrChips).toHaveLength(1);
		expect(attrChips[0].v).toBe("Willenskraft (+1)");
	});

	it("v1.4: nicht-numerischer resolute-Wert erzeugt KEINE Subline-Zeile (nur endliche Snapshots)", () => {
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Kampfhymne (kaputt)", statuses: ["blessed"], flagData: { ...hymnFlagData, resolute: "keinezahl" } })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		expect(ctx.rows[0].sub).not.toContain("keinezahl");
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
			/* v1.3: kuratierte Eigenschaft/Stufe + Freigabe-Flow. */
			"MODERN.EFFECTS_KV_ATTRIBUTE",
			"MODERN.EFFECTS_KV_LEVEL",
			/* v1.6 (Paket 2): Befreiungs-/Gift-Grad-Chips. */
			"MODERN.EFFECTS_KV_LIBERATE",
			"MODERN.EFFECTS_KV_GRADE",
			/* v1.7 (Paket 3): B4-Marker-Chips + B6 Dauer-/Heil-Tick-Bezeichner. */
			"MODERN.EFFECTS_FAMILY_HEAL",
			"MODERN.EFFECTS_KV_DAZED",
			"MODERN.EFFECTS_KV_FAVOUR",
			"MODERN.EFFECTS_KV_THORNCLOAK",
			"MODERN.EFFECTS_KV_STORMARROW",
			"MODERN.EFFECTS_KV_CHOICE",
			"MODERN.EFFECTS_KV_DURATION",
			"MODERN.EFFECTS_KV_PERMANENT",
			"MODERN.EFFECTS_KV_HEAL",
			/* v1.7.1 (Sammel-Fix): Singular-Restlaufzeit + Konzentration
			   + Tier-Label-Keys des Stufen-Chips (Bestands-Keys). */
			"MODERN.EFFECTS_ROUNDS_VALUE_ONE",
			"MODERN.EFFECTS_KV_CONCENTRATION",
			"ABILITY.NOVICE",
			"ABILITY.ADEPT",
			"ABILITY.MASTER",
			"MODERN.EFFECTS_REMOVE_REQ_TITLE",
			"MODERN.EFFECTS_REMOVE_REQ_LINE",
			"MODERN.EFFECTS_REMOVE_APPROVE",
			"MODERN.EFFECTS_REMOVE_DENY",
			"MODERN.EFFECTS_REMOVE_DENIED",
			"MODERN.EFFECTS_REMOVE_NO_GM",
		];
		for (const key of keys) {
			expect(deLang[key]).toBeDefined();
			expect(enLang[key]).toBeDefined();
		}
		const ph = (template) => new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
		expect(ph(deLang["MODERN.EFFECTS_ROUNDS_VALUE"])).toStrictEqual(ph(enLang["MODERN.EFFECTS_ROUNDS_VALUE"]));
		/* v1.7.1: Singular-Variante mit identischen Platzhaltern. */
		expect(ph(deLang["MODERN.EFFECTS_ROUNDS_VALUE_ONE"])).toStrictEqual(ph(enLang["MODERN.EFFECTS_ROUNDS_VALUE_ONE"]));
		/* v1.3: Anfrage-/Absagetext mit identischen Platzhaltern je Sprache. */
		expect(ph(deLang["MODERN.EFFECTS_REMOVE_REQ_LINE"])).toStrictEqual(ph(enLang["MODERN.EFFECTS_REMOVE_REQ_LINE"]));
		expect(ph(deLang["MODERN.EFFECTS_REMOVE_DENIED"])).toStrictEqual(ph(enLang["MODERN.EFFECTS_REMOVE_DENIED"]));
	});

	it("v1.3: geloeschter Hint-Key existiert nirgends mehr (Template und Sprachen)", () => {
		expect(deLang["MODERN.EFFECTS_HINT"]).toBeUndefined();
		expect(enLang["MODERN.EFFECTS_HINT"]).toBeUndefined();
	});
});

describe("Effekte-Tab v1.3: statische Anker des Freigabe-Flows", () => {
	const effectsHbs = readFileSync(repoPath("template", "sheet", "modern", "tab", "effects.hbs"), "utf8");
	const playerJs = readFileSync(repoPath("script", "sheet", "player.js"), "utf8");
	const hooksJs = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");

	it("effects.hbs: Hintzeile (m-hint/EFFECTS_HINT) entfernt, kuratierte Chips bleiben", () => {
		expect(effectsHbs).not.toContain("m-hint");
		expect(effectsHbs).not.toContain("EFFECTS_HINT");
		expect(effectsHbs).toContain("m-eff-kv");
	});

	it("player.js: Resolver injiziert (Kraft/Attribut nie roh) + Entfernen-Flow mit GM-Direktpfad", () => {
		/* Kontext: Resolver haengen am buildEffectsContext-Aufruf. */
		expect(playerJs).toContain("resolveAbility");
		expect(playerJs).toContain("resolveAttribute");
		expect(playerJs).toContain("powersList");
		expect(playerJs).toContain("attributeLabels");
		/* Entfernen: SL direkt, Ausnahme eigener Urheber, kein SL online =
		   blockieren, sonst Freigabe-Karte. */
		expect(playerJs).toContain("if (game.user.isGM)");
		expect(playerJs).toContain("casterActor?.isOwner");
		expect(playerJs).toContain("MODERN.EFFECTS_REMOVE_NO_GM");
		expect(playerJs).toContain("effectsRemoveRequest");
		expect(playerJs).toContain("getWhisperRecipients('GM')");
	});

	it("hooks.js: GM-Entscheidung mit Doppelklick-Guard und Absage-Whisper", () => {
		expect(hooksJs).toContain("effectsRemoveRequest");
		expect(hooksJs).toContain("eff-remove-approve");
		expect(hooksJs).toContain("eff-remove-deny");
		expect(hooksJs).toContain("MODERN.EFFECTS_REMOVE_DENIED");
		expect(hooksJs).toContain("decided: true");
		expect(hooksJs).toContain("removeCondition(fresh.statusId)");
	});
});

describe("Effekte-Tab v1.5 (Paket 1 Quelle & Urheber): generisches sourceLabel", () => {
	const resolveAttribute = (ref) => (ref === "resolute" ? "Willenskraft" : ref);
	/* Reale Form nach dem Merge des GM-Anwenden-Handlers (hooks.js):
	   das sourceLabel der Anwenden-Aktion liegt FLACH auf dem Effekt
	   (wie casterName), NICHT in mm2Bind. */

	it("v1.5: sourceLabel laeuft als Quelle-Subline, NICHT als generischer Chip", () => {
		const flagData = { sourceLabel: "Wildpfriem", attrSymbol: true, attributeChanges: [{ name: "resolute", value: 1 }] };
		/* Kein roher "sourceLabel"-Chip (GENERIC_SKIP, Muster casterName). */
		const generic = buildGenericKv(flagData);
		expect(generic.map((e) => e.k)).not.toContain("sourceLabel");
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Attribut-Symbol", statuses: ["elixirattr"], flagData })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.BONUS);
		/* Rudolfs Wunsch aus der v1.4-Testrunde: "Quelle: Wildpfriem". */
		expect(row.sub).toContain(`${deLang["MODERN.EFFECTS_KV_SOURCE"]}: Wildpfriem`);
		expect(row.kv.map((e) => e.v)).not.toContain("Wildpfriem");
	});

	it("v1.5: Netz-bind - Quelle (Merkmal) und Urheber (Kreatur) in der Subline", () => {
		/* Form nach mm2WebEntangleGmActions + Merge: mm2Bind ohne
		   sourceLabel (Name-Suffix "Gebunden (Netz)" bleibt Registry-
		   Sache), Quelle + Urheber flach. */
		const flagData = { mm2Bind: { source: "web" }, sourceLabel: "Netz", casterName: "Netzspinner" };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Gebunden (Netz)", statuses: ["bind"], flagData })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.BOUND);
		expect(row.sub).toContain(`${deLang["MODERN.EFFECTS_KV_SOURCE"]}: Netz`);
		expect(row.sub).toContain(`${deLang["MODERN.EFFECTS_KV_CASTER"]}: Netzspinner`);
	});

	it("v1.5: Netz-Missgunst (ohne Zone) - Bezug zu Merkmal und Kreatur statt nackter Zeile", () => {
		/* Nicht-Zonen-Fall (Geschoss-Missgunst): keine mm2WebZone-
		   Referenz, nur Quelle + Urheber. */
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Missgunst", statuses: ["missgunst"], flagData: { sourceLabel: "Netz", casterName: "Netzspinner" } })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.OTHER);
		expect(row.sub).toContain("Netz");
		expect(row.sub).toContain("Netzspinner");
	});

	it("v1.5: Subline-Reihenfolge Quelle -> Urheber -> Snapshot (Belt v1.2/v1.4 bleibt)", () => {
		const flagData = { sourceLabel: "Anathema", casterName: "Sybara", resolute: 15 };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Verwirrt", statuses: ["confused"], flagData })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		const sub = ctx.rows[0].sub;
		expect(sub.indexOf("Anathema")).toBeLessThan(sub.indexOf("Sybara"));
		expect(sub.indexOf("Sybara")).toBeLessThan(sub.indexOf("Willenskraft 15"));
		/* mm2Bind.sourceLabel-Zweig (v1.2-Belt, Erdfessel) unveraendert:
		   gleiche Quelle-Subline ueber den Fessel-Zweig. */
		const bindCtx = buildEffectsContext(
			[makeEffect({ name: "Erdfessel", statuses: ["bind"], flagData: { mm2Bind: { sourceLabel: "Erdfessel" }, casterName: "Sybara" } })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(bindCtx.rows[0].sub).toContain(`${deLang["MODERN.EFFECTS_KV_SOURCE"]}: Erdfessel`);
	});

	it("v1.5: Anlegestellen schicken sourceLabel mit (statische Anker der Push-Sites)", () => {
		const elixirsJs = readFileSync(repoPath("script", "common", "elixirs.js"), "utf8");
		const itemJs = readFileSync(repoPath("script", "common", "item.js"), "utf8");
		const boonJs = readFileSync(repoPath("script", "common", "boon.js"), "utf8");
		const rollJs = readFileSync(repoPath("script", "common", "roll.js"), "utf8");
		/* B3: alle Elixier-Pushes (Heil/Regression-DoT, Conditions,
		   Attributsymbol, Saeure, Wurf-Conditions) tragen den Elixiernamen:
		   4 Objekt-Literale + 2 Zuweisungs-Formen (Condition-Loops). */
		expect(elixirsJs.match(/sourceLabel: item\.name/g)?.length ?? 0).toBe(4);
		expect(elixirsJs.match(/conditionData\.sourceLabel = item\.name/g)?.length ?? 0).toBe(2);
		/* B2: Netz - Merkmals-Label als Quelle, Kreaturname als Urheber
		   an bind (Zuweisung) UND missgunst (Zonen-/Nicht-Zonen-Fall,
		   je Objekt-Literal). */
		expect(itemJs).toContain("conditionData.sourceLabel = traitsLabel");
		expect(itemJs.match(/sourceLabel: traitsLabel/g)?.length ?? 0).toBe(2);
		/* B8: Angst (Bannsigel-Kette + Zonen-Maintain) mit Kraft +
		   Wirkendem, Beruhigt mit Segen + Musikant. */
		expect(itemJs.match(/sourceLabel: functionStuff\.abilityName, casterName: functionStuff\.actingCharName/g)?.length ?? 0).toBe(2);
		expect(boonJs).toContain("sourceLabel: functionStuff.abilityName");
		/* B8: Epileptisch-Last als Quelle beider Anfall-Symbole. */
		expect(rollJs).toContain("BURDEN_LABEL.EPILEPTIC");
	});
});

describe("Effekte-Tab v1.6 (Paket 2): B7 Widerstands-Snapshot flagData.probe", () => {
	const resolveAttribute = (ref) =>
		({ cunning: "Scharfsinn", accurate: "Praezision", strong: "Staerke", quick: "Gewandtheit", resolute: "Willenskraft" }[ref] ?? ref);

	it("v1.6: probe laeuft als Urheber-Subline-Datum, NICHT als generischer Chip", () => {
		/* Reale Form nach mm2WebEntangleGmActions + Merge: Netz-bind mit
		   Quelle/Urheber aus v1.5 plus Widerstands-Snapshot (B7). */
		const flagData = {
			mm2Bind: { source: "web" },
			sourceLabel: "Netz",
			casterName: "Netzspinner",
			probe: { ref: "cunning", value: 12 },
		};
		const generic = buildGenericKv(flagData);
		expect(generic.map((e) => e.k)).not.toContain("probe");
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Gebunden (Netz)", statuses: ["bind"], flagData })],
			{ localize: localizeDe, canRemove: true, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.BOUND);
		expect(row.sub).toContain("Scharfsinn 12");
		expect(row.kv.map((e) => e.v)).not.toContain("12");
	});

	it("v1.6: Subline-Reihenfolge Quelle -> Urheber -> Snapshot; v1.4-resolute-Belt unberuehrt", () => {
		const flagData = { sourceLabel: "Anathema", casterName: "Sybara", probe: { ref: "resolute", value: 14 } };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Verwirrt", statuses: ["confused"], flagData })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		const sub = ctx.rows[0].sub;
		expect(sub.indexOf("Anathema")).toBeLessThan(sub.indexOf("Sybara"));
		expect(sub.indexOf("Sybara")).toBeLessThan(sub.indexOf("Willenskraft 14"));
		/* Belt: der v1.4-Schluessel bleibt parallel lesbar (A24-Maintain
		   zeigt identisches Bild wie v1.4, KEINE Migration). */
		const belt = buildEffectsContext(
			[makeEffect({ name: "Verwirrt", statuses: ["confused"], flagData: { casterName: "Sybara", resolute: 15 } })],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(belt.rows[0].sub).toContain("Willenskraft 15");
	});

	it("v1.6: probe ohne endlichen Wert erzeugt KEINE Subline-Zeile (Guards)", () => {
		const ctx = buildEffectsContext(
			[
				makeEffect({ name: "Alt-Karte", statuses: ["bind"], flagData: { mm2Bind: { source: "fangend" }, probe: { ref: "accurate" } } }),
				makeEffect({ name: "Alt-Karte 2", statuses: ["bind"], flagData: { mm2Bind: { source: "web" }, probe: { value: 12 } } }),
			],
			{ localize: localizeDe, canRemove: false, resolveAttribute },
		);
		expect(ctx.rows).toHaveLength(2);
		expect(ctx.rows[0].sub).not.toContain("Praezision");
		expect(ctx.rows[1].sub).not.toContain("Praezision");
	});

	it("v1.6: Fangend-Bind - Befreiungs-Chip (mm2Liberate) + Praezision-Snapshot", () => {
		/* Reale Form nach fangendQualityRider/bindFrameGmActions + Merge:
		   liberate.attr ist ein lokalisiertes Notations-Label. */
		const flagData = {
			mm2Bind: { source: "fangend", sourceLabel: "Netzwerfer" },
			casterName: "Jaegerin",
			mm2Liberate: {
				target: 13,
				source: "fangend",
				attr: "Praezision<-Gewandtheit",
				attackerName: "Jaegerin",
			},
			probe: { ref: "accurate", value: 12 },
		};
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Gebunden (Netzwerfer)", statuses: ["bind"], flagData })],
			{ localize: localizeDe, canRemove: true, resolveAttribute },
		);
		const row = ctx.rows[0];
		const kv = buildEffectKv(flagData, localizeDe, { resolveAttribute });
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_LIBERATE"] && e.v.includes("Praezision<-Gewandtheit 13"))).toBe(true);
		expect(row.sub).toContain("Praezision 12");
		/* mm2Liberate ist ein Objekt: kein roher generischer Chip. */
		expect(row.kv.map((e) => e.k)).not.toContain("mm2Liberate");
	});
});

describe("Effekte-Tab v1.6 (Paket 2): B5 Befreiungs- und Gift-Grad-Chips", () => {
	const resolveAttribute = (ref) => (ref === "strong" ? "Staerke" : ref);

	it("v1.6: Umarmungs-Bind zeigt Befreiungs-Chip mit Zielwert, Familie Gebunden", () => {
		const flagData = {
			mm2Bind: { source: "embrace" },
			mm2Liberate: { target: 11, source: "embrace", attr: "Staerke<-Staerke" },
			probe: { ref: "strong", value: 9 },
		};
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Gebunden (Umarmung)", statuses: ["bind"], flagData })],
			{ localize: localizeDe, canRemove: true, resolveAttribute },
		);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.BOUND);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_LIBERATE"] && e.v === "Staerke<-Staerke 11")).toBe(true);
		expect(row.sub).toContain("Staerke 9");
	});

	it("v1.6: mm2Liberate ohne endlichen Zielwert -> KEIN Befreiungs-Chip", () => {
		const kv = buildEffectKv({ mm2Liberate: { source: "web", attr: "Staerke<-Scharfsinn" } }, localizeDe, {});
		expect(kv.map((e) => e.k)).not.toContain(deLang["MODERN.EFFECTS_KV_LIBERATE"]);
	});

	it("v1.6: poisoncoat zeigt Gift-Grad-Chip statt unsichtbarem Objekt", () => {
		const flagData = { poisoncoat: { grade: 2 } };
		const generic = buildGenericKv(flagData);
		expect(generic.map((e) => e.k)).not.toContain("poisoncoat");
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Giftbeschichtet", statuses: ["poisoncoat"], flagData })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.OTHER);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_GRADE"] && e.v === "2")).toBe(true);
		expect(enLang["MODERN.EFFECTS_KV_GRADE"]).toBeDefined();
		expect(enLang["MODERN.EFFECTS_KV_LIBERATE"]).toBeDefined();
	});
});

describe("Effekte-Tab v1.6: statische Anker der Push-Stellen (B7/B5)", () => {
	it("item.js: Snapshots an allen Anlegestellen (Netz, Fangend, Umarmung, Greifklauen)", () => {
		const itemJs = readFileSync(repoPath("script", "common", "item.js"), "utf8");
		/* Netz: bind UND Missgunst (Zonen- + Geschoss-Fall) teilen den
		   Snapshot (Scharfsinn = creatureSF). */
		expect(itemJs).toContain('const webProbeSnapshot = { probe: { ref: "cunning", value: creatureSF } };');
		expect(itemJs.match(/\.\.\.webProbeSnapshot/g)?.length ?? 0).toBe(2);
		expect(itemJs).toContain("Object.assign(conditionData, webProbeSnapshot);");
		/* Fangend: Inline-Pfad (extraBindData) + Anfrage-Daten
		   (attackerAccurate reist in der SC-Anfrage mit). */
		expect(itemJs).toContain('probe: { ref: "accurate", value: getAttributeValue(attacker, "accurate") },');
		expect(itemJs).toContain('attackerAccurate: getAttributeValue(attacker, "accurate"),');
		/* Umarmung + Greifklauen: Staerke-Snapshot am inline-bind (2x)
		   und attackerStrong in der SC-Anfrage der Umarmung. */
		expect(itemJs.match(/probe: \{ ref: "strong", value: getAttributeValue\(attacker, "strong"\) \},/g)?.length ?? 0).toBe(2);
		expect(itemJs).toContain('attackerStrong: getAttributeValue(attacker, "strong"),');
		/* clawsMaster-Bind bleibt bewusst OHNE Snapshot (Meister-Bind
		   hat keine Befreiungsprobe). */
		expect(itemJs).toContain('conditionData: { mm2Bind: { source: "clawsMaster" } },');
	});

	it("hooks.js: SC-Dispatcher legen den Snapshot im bind ab (Fangend + Umarmung)", () => {
		const hooksJs = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");
		expect(hooksJs).toContain("extraBindData: { probe: { ref: 'accurate', value: probe.attackerAccurate } },");
		expect(hooksJs).toContain("probe: { ref: 'strong', value: probe.attackerStrong },");
	});
});

describe("Effekte-Tab v1.7 (Paket 3): B4 kuratierte Marker-Chips", () => {
	const resolveAttribute = (ref) => (ref === "resolute" ? "Willenskraft" : ref === "quick" ? "Gewandtheit" : ref);

	it("v1.7: dazedPenalty (Nebelball) => Malus-Chip mit Minus, kein roher Chip", () => {
		/* Reale Form nach dem conditionData-Merge (elixirs.js setzt die
		   positive Malus-Hoehe 1/3/5 je Alchemie-Stufe). */
		const kv = buildEffectKv({ dazedPenalty: 3 }, localizeDe);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DAZED"] && e.v === "-3")).toBe(true);
		expect(buildGenericKv({ dazedPenalty: 3 }).map((e) => e.k)).not.toContain("dazedPenalty");
	});

	it("v1.7: attackerFavour/thorncloakArmor/stormArrow (Marker) => reine Label-Chips", () => {
		/* Boolesche Marker: kuratierter Bezeichner ohne Wert (Template
		   zeigt nur das fette Label). */
		const favour = buildEffectKv({ attackerFavour: true }, localizeDe);
		expect(favour.some((e) => e.k === deLang["MODERN.EFFECTS_KV_FAVOUR"] && e.v === "")).toBe(true);
		const cloak = buildEffectKv({ thorncloakArmor: true }, localizeDe);
		expect(cloak.some((e) => e.k === deLang["MODERN.EFFECTS_KV_THORNCLOAK"] && e.v === "")).toBe(true);
		expect(buildGenericKv({ attackerFavour: true, thorncloakArmor: true }).map((e) => e.k)).not.toContain("attackerFavour");
		expect(buildGenericKv({ attackerFavour: true, thorncloakArmor: true }).map((e) => e.k)).not.toContain("thorncloakArmor");
	});

	it("v1.7: Sturmpfeil-Marker (reale Form) => Label-Chip, Familie Aufrechterhalten", () => {
		/* Reale Form des markers (item.js stormArrowApply): Bestands-
		   flag bleibt Wahrheit, das Symbol traegt die Maintain-Tags. */
		const flagData = { maintained: true, caster: "a1", ability: "stormarrow", stormArrow: true };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Sturmpfeil", statuses: ["stormarrow"], flagData })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.MAINTAIN);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_STORMARROW"] && e.v === "")).toBe(true);
		expect(row.kv.map((e) => e.k)).not.toContain("stormArrow");
	});

	it("v1.7: choice (Sphaere) => Attribut-Chip via resolveAttribute, kein roher Ref", () => {
		/* Reale Form des Sphaere-Markers (item.js): choice ist der
		   gewaehlte Angriffs-Attributs-Ref ('resolute'/'quick'). */
		const flagData = { level: 3, choice: "resolute", maintained: true, caster: "a1", ability: "sphere" };
		const kv = buildEffectKv(flagData, localizeDe, { resolveAttribute });
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_CHOICE"] && e.v === "Willenskraft")).toBe(true);
		expect(kv.some((e) => e.v === "resolute")).toBe(false);
		expect(buildEffectKv({ choice: "quick" }, localizeDe, { resolveAttribute }).some((e) => e.v === "Gewandtheit")).toBe(true);
		expect(buildGenericKv(flagData).map((e) => e.k)).not.toContain("choice");
	});

	it("v1.7: addObject (reiner Engine-Schluessel) wird ausgesiebt", () => {
		/* addObject ist die Item-Anlage der Hymnen (blessedshield/
		   thorncloakarmor) - kein Anzeige-Info-Gehalt, Dornenmantel-
		   Bezug laeuft ueber thorncloakArmor (Rudolfs Deutung). */
		expect(buildGenericKv({ addObject: "thorncloakarmor", protection: "1d6" }).map((e) => e.k)).toEqual(["protection"]);
		expect(buildEffectKv({ addObject: "blessedshield" }, localizeDe).some((e) => e.k === "addObject")).toBe(false);
	});
});

describe("Effekte-Tab v1.7 (Paket 3): Chip-Verdichtung gleicher Eigenschaften", () => {
	const resolveAttribute = (ref) => (ref === "strong" ? "Staerke" : ref === "resolute" ? "Willenskraft" : ref === "quick" ? "Gewandtheit" : ref);

	it("v1.7: gleiche Eigenschaft im attributeChanges-Array summiert zu EINEM Chip", () => {
		/* 2 Wildpfriem-Dosen-Stapelung in einem Effekt: "Staerke +4"
		   statt 2x "Staerke (+2)" (Raeumung summiert seit v1.5.1, die
		   Anzeige folgt - Rudolfs Inventur-Entscheidung). */
		const kv = buildEffectKv({ attributeChanges: [{ name: "strong", value: 2 }, { name: "strong", value: 2 }] }, localizeDe, { resolveAttribute });
		const chips = kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(chips).toHaveLength(1);
		expect(chips[0].v).toBe("Staerke (+4)");
	});

	it("v1.7: verschiedene Eigenschaften bleiben eigene Chips, Reihenfolge = erstes Auftreten", () => {
		const kv = buildEffectKv(
			{ attributeChanges: [{ name: "resolute", value: 1 }, { name: "quick", value: -1 }, { name: "resolute", value: 1 }] },
			localizeDe,
			{ resolveAttribute },
		);
		const chips = kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(chips).toHaveLength(2);
		expect(chips[0].v).toBe("Willenskraft (+2)");
		expect(chips[1].v).toBe("Gewandtheit (-1)");
	});

	it("v1.7: attributeName-Paar und attributeChanges-Array summieren gemeinsam", () => {
		const kv = buildEffectKv(
			{ attributeName: "strong", attributeChange: 2, attributeChanges: [{ name: "strong", value: 2 }] },
			localizeDe,
			{ resolveAttribute },
		);
		const chips = kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"]);
		expect(chips).toHaveLength(1);
		expect(chips[0].v).toBe("Staerke (+4)");
	});

	it("v1.7: Eintrag ohne endlichen Wert traegt 0 bei, Summe 0 bleibt ohne Suffix", () => {
		const noValue = buildEffectKv({ attributeChanges: [{ name: "strong" }, { name: "strong", value: 2 }] }, localizeDe, { resolveAttribute });
		expect(noValue.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"])[0].v).toBe("Staerke (+2)");
		const zeroSum = buildEffectKv({ attributeChanges: [{ name: "strong", value: 2 }, { name: "strong", value: -2 }] }, localizeDe, { resolveAttribute });
		expect(zeroSum.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ATTRIBUTE"])[0].v).toBe("Staerke");
	});
});

describe("Effekte-Tab v1.7 (Paket 3): B6 Dauer-Chip und Heil-Ticks", () => {
	it("v1.7: Effekt ohne Restlaufzeit => Dauer-Chip 'permanent' als LETZTER kuratierter Chip", () => {
		const kv = buildEffectKv({ level: 2 }, localizeDe);
		expect(kv[kv.length - 1].k).toBe(deLang["MODERN.EFFECTS_KV_DURATION"]);
		expect(kv[kv.length - 1].v).toBe(deLang["MODERN.EFFECTS_KV_PERMANENT"]);
		/* Effekt MIT Restlaufzeit behaelt den Restlaufzeit-Chip und
		   bekommt KEINEN Dauer-Chip (Rudolfs Entscheidung 7, Option A). */
		const withRounds = buildEffectKv({ durationRounds: 3 }, localizeDe);
		expect(withRounds).toHaveLength(1);
		expect(withRounds[0].k).toBe(deLang["MODERN.EFFECTS_KV_ROUNDS"]);
		expect(withRounds.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DURATION"])).toBe(false);
	});

	it("v1.7: Heil-Tick (dot resource 'heal', A35-Regeneration) => eigene Familien-/Chip-Bezeichnung", () => {
		/* Reale Form (hooks.js A35): dot.label + resource 'heal', keine
		   durationRounds (tickt fuer immer am Zugbeginn des Traegers). */
		const regenFlagData = { dot: { label: "TRAIT_LABEL.REGENERATION", resource: "heal", formula: "1d4", separateRoll: false } };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Regeneration", statuses: ["regeneration"], flagData: regenFlagData })],
			{ localize: localizeDe, canRemove: true },
		);
		expect(ctx.rows).toHaveLength(1);
		const row = ctx.rows[0];
		/* Familie bleibt 'dot' (Chip-Farbe), nur die Bezeichner wechseln. */
		expect(row.family).toBe(EFFECT_FAMILY.DOT);
		expect(row.familyLabel).toBe(deLang["MODERN.EFFECTS_FAMILY_HEAL"]);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_HEAL"] && e.v === "1d4")).toBe(true);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DAMAGE"])).toBe(false);
		/* Dauer-Chip: Heil-Tick ohne Restlaufzeit ist 'permanent'. */
		expect(row.kv[row.kv.length - 1].k).toBe(deLang["MODERN.EFFECTS_KV_DURATION"]);
	});

	it("v1.7: Elixier-Heil-DoT (reale Form) mit Stapelung => Heil-Chip mit x n", () => {
		/* Reale Form (elixirs.js): label + formula + resource 'heal',
		   damageType 'healing'; Stapelung wie beim Schaden. */
		const kv = buildEffectKv(
			{ dot: { label: "ELIXIR.DOT_HEAL", formula: "1d6", resource: "heal", damageType: "healing", separateRoll: false, stacks: 2 } },
			localizeDe,
		);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_HEAL"] && e.v === "1d6 x 2")).toBe(true);
	});

	it("v1.7: Schadens-DoT bleibt unveraendert (Rundenschaden-Familie und -Chip)", () => {
		const poisonFlagData = { conditionData: { poison: { formula: "1d4", rounds: 3 } } };
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Gift", statuses: ["poison"], flagData: poisonFlagData })],
			{ localize: localizeDe },
		);
		const row = ctx.rows[0];
		expect(row.family).toBe(EFFECT_FAMILY.DOT);
		expect(row.familyLabel).toBe(deLang["MODERN.EFFECTS_FAMILY_DOT"]);
		expect(row.kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DAMAGE"] && e.v === "1d4")).toBe(true);
	});
});
describe("Effekte-Tab v1.7.1 (Sammel-Fix nach Testrunde v1.7): Restlaufzeit-Fallback, Tier-Label, Dauer-Kaskade", () => {
	const resolveAttribute = (ref) => (ref === "resolute" ? "Willenskraft" : ref);

	it("v1.7.1: Pein-Stun (reale Form: effectDuration OHNE durationRounds) => Restlaufzeit 1 Runde", () => {
		/* Reale Form nach dem standardPowerResult-Push (item.js ~17309):
		   effectDuration 1, attackerFavour (Adept+), OHNE durationRounds/
		   turnEndRounds - Rudolfs Befund: ""Dauer permanent" ist falsch,
		   ist "1 Runde"". */
		const flagData = { effectDuration: 1, attackerFavour: true, abilityRef: "markoftorment", casterName: "Sybara" };
		const kv = buildEffectKv(flagData, localizeDe);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_ROUNDS"] && e.v === "1 Runde")).toBe(true);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DURATION"])).toBe(false);
		/* Kein roher generischer effectDuration-Chip mehr (GENERIC_SKIP). */
		expect(buildGenericKv(flagData).map((e) => e.k)).not.toContain("effectDuration");
	});

	it("v1.7.1: Elixiere (durationRounds UND effectDuration) behalten GENAU EINEN Restlaufzeit-Chip", () => {
		/* Reale Elixier-Form nach dem conditionData-Merge: BEIDE Schluessel
		   mit gleichem Wert - der Bestand gewinnt, der Fallback greift
		   nicht (keine Doppel-Chips). */
		const flagData = { turnEnd: true, effectDuration: 4, durationRounds: 4, conditionData: { dot: { formula: "1d4" } } };
		const kv = buildEffectKv(flagData, localizeDe);
		expect(kv.filter((e) => e.k === deLang["MODERN.EFFECTS_KV_ROUNDS"])).toHaveLength(1);
		const mixed = buildEffectKv({ durationRounds: 2, effectDuration: 9 }, localizeDe);
		expect(mixed.find((e) => e.k === deLang["MODERN.EFFECTS_KV_ROUNDS"]).v).toBe("2 Runden");
	});

	it("v1.7.1: Zaehler 1 im Singular '1 Runde', sonst Plural", () => {
		expect(buildEffectKv({ durationRounds: 1 }, localizeDe)[0].v).toBe("1 Runde");
		expect(buildEffectKv({ durationRounds: 3 }, localizeDe)[0].v).toBe("3 Runden");
		expect(buildEffectKv({ effectDuration: 1 }, localizeDe)[0].v).toBe("1 Runde");
		expect(buildEffectKv({ turnEndRounds: 1 }, localizeDe)[0].v).toBe("1 Runde");
	});

	it("v1.7.1: Maintain-Kraefte ohne Restlaufzeit => 'Dauer Konzentration' (Rudolfs Ergaenzung)", () => {
		/* Reale Form des Sphaere-Markers: maintained + level 3 - Kraefte,
		   die durch Konzentration aktiv gehalten werden, zeigen "Dauer
		   Konzentration" statt "permanent". */
		const sphere = { level: 3, choice: "resolute", maintained: true, caster: "a1", ability: "sphere" };
		const sphereKv = buildEffectKv(sphere, localizeDe, { resolveAttribute });
		expect(sphereKv[sphereKv.length - 1].k).toBe(deLang["MODERN.EFFECTS_KV_DURATION"]);
		expect(sphereKv[sphereKv.length - 1].v).toBe(deLang["MODERN.EFFECTS_KV_CONCENTRATION"]);
		/* Sturmpfeil-Marker ebenso (reale Form). */
		const storm = buildEffectKv({ maintained: true, caster: "a1", ability: "stormarrow", stormArrow: true }, localizeDe);
		expect(storm[storm.length - 1].v).toBe(deLang["MODERN.EFFECTS_KV_CONCENTRATION"]);
		/* NICHT maintained => "permanent" bleibt (z. B. A35-Regeneration,
		   Hymnen-Symbol nach Gesangsende ohne maintained-Flag). */
		const regen = buildEffectKv({ dot: { label: "TRAIT_LABEL.REGENERATION", resource: "heal", formula: "1d4" } }, localizeDe);
		expect(regen[regen.length - 1].v).toBe(deLang["MODERN.EFFECTS_KV_PERMANENT"]);
		expect(enLang["MODERN.EFFECTS_KV_CONCENTRATION"]).toBe("Concentration");
	});

	it("v1.7.1: maintained MIT Restlaufzeit => Restlaufzeit gewinnt (Kaskade Restlaufzeit > Konzentration)", () => {
		/* Pein-Stun einer maintain-faehigen Kraft: maintained + 1 Runde
		   Laufzeit - die Restlaufzeit ist das schaerfere Datum. */
		const kv = buildEffectKv({ maintained: true, effectDuration: 1, attackerFavour: true }, localizeDe);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_ROUNDS"])).toBe(true);
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_DURATION"])).toBe(false);
	});

	it("v1.7.1: Stufen-Chip zeigt Tier-Label (Novize/Adept/Meister), Fallback Ziffer", () => {
		expect(buildEffectKv({ level: 1 }, localizeDe).find((e) => e.k === deLang["MODERN.EFFECTS_KV_LEVEL"]).v).toBe(deLang["ABILITY.NOVICE"]);
		expect(buildEffectKv({ level: 3 }, localizeDe).find((e) => e.k === deLang["MODERN.EFFECTS_KV_LEVEL"]).v).toBe(deLang["ABILITY.MASTER"]);
		/* Rudolfs Wunsch "auch bei Sphaere": level 3 => "Meister". */
		expect(deLang["ABILITY.MASTER"]).toBe("Meister");
		expect(enLang["ABILITY.MASTER"]).toBe("Master");
		/* Fallback: ungewoehnliche Werte bleiben Ziffern (kein Tier). */
		expect(buildEffectKv({ level: 4 }, localizeDe).find((e) => e.k === deLang["MODERN.EFFECTS_KV_LEVEL"]).v).toBe("4");
	});
});

describe("Effekte-Tab v1.2 Attribut-Anzeige: Reise-Zaehler-Snapshot (Tageszahl und Staerke-Abzug im Effekt-Chip)", () => {
	it("hungern: Tage-Chip (Rohzaehler) + Staerke-Chip mit Minus-Praefix", () => {
		/* Rudolfs Wuensche 02.12. + Rohzaehler-Entscheidung: travel.js
		   legt den Snapshot aufs flagData, hier kuratierte Anzeige. */
		const kv = buildEffectKv({ travelDays: 6, travelStrengthLoss: 2 }, localizeDe);
		expect(kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"], v: "6" });
		expect(kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"], v: "-2" });
	});

	it("duersten: nur Tage-Chip, kein Staerke-Chip (kein Hunger-Malus)", () => {
		const kv = buildEffectKv({ travelDays: 4 }, localizeDe);
		expect(kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"], v: "4" });
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"])).toBe(false);
	});

	it("Staerke-Chip nur bei Malus > 0 (Malus 0 bleibt unsichtbar)", () => {
		const kv = buildEffectKv({ travelDays: 6, travelStrengthLoss: 0 }, localizeDe);
		expect(kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"], v: "6" });
		expect(kv.some((e) => e.k === deLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"])).toBe(false);
	});

	it("kein roher generischer Chip: travelDays/travelStrengthLoss sind kuratiert (GENERIC_SKIP)", () => {
		expect(buildGenericKv({ travelDays: 6, travelStrengthLoss: 2 })).toHaveLength(0);
	});

	it("Zeilen-Kontext: hungern-Effekt mit Snapshot zeigt beide Chips + Dauer permanent, X bleibt gesperrt", () => {
		const ctx = buildEffectsContext(
			[makeEffect({ name: "Hungern", statuses: ["hungern"], flagData: { travelDays: 6, travelStrengthLoss: 2 } })],
			{ localize: localizeDe, canRemove: true }
		);
		expect(ctx.rows).toHaveLength(1);
		expect(ctx.rows[0].kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"], v: "6" });
		expect(ctx.rows[0].kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"], v: "-2" });
		expect(ctx.rows[0].kv).toContainEqual({ k: deLang["MODERN.EFFECTS_KV_DURATION"], v: deLang["MODERN.EFFECTS_KV_PERMANENT"] });
		expect(ctx.rows[0].removable).toBe(false);
	});

	it("i18n: beide Keys existieren in de UND en (Paritaet)", () => {
		expect(deLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"]).toBe("Tage");
		expect(enLang["MODERN.EFFECTS_KV_TRAVEL_DAYS"]).toBe("Days");
		expect(deLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"]).toBeTruthy();
		expect(enLang["MODERN.EFFECTS_KV_TRAVEL_STRENGTH"]).toBeTruthy();
	});
});

describe("Effekte-Tab MM-4 v1.2 (Testrunde v1.1, 8a(b)+8a(c)): generisches SL-X und Bruch-Hinweis", () => {
	it("v1.2: statusloser Engine-Chip (mm4Trance) bekommt das X nur fuer die SL", () => {
		const trance = () => [
			makeEffect({
				name: "Blutrausch-Trance",
				flagData: {
					mm4Trance: { level: 1 },
					liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE" },
				},
			}),
		];
		/* SL mit Entfernen-Recht: X frei. */
		expect(buildEffectsContext(trance(), { localize: localizeDe, canRemove: true, isGM: true }).rows[0].removable).toBe(true);
		/* Spieler (kein SL) bleibt reine Anzeige. */
		expect(buildEffectsContext(trance(), { localize: localizeDe, canRemove: true, isGM: false }).rows[0].removable).toBe(false);
		/* Rein lesender Zugriff (auch fuer die SL) ohne canRemove: kein X. */
		expect(buildEffectsContext(trance(), { localize: localizeDe, canRemove: false, isGM: true }).rows[0].removable).toBe(false);
	});

	it("v1.2: anderer statusloser Engine-Chip (maintained) erbt das generische SL-X", () => {
		const rows = buildEffectsContext(
			[makeEffect({ flagData: { maintained: true, ability: "Bardische Hymne" } })],
			{ localize: localizeDe, canRemove: true, isGM: true },
		).rows;
		expect(rows[0].removable).toBe(true);
		/* Bestands-Anker bleibt unberuehrt: ohne isGM weiterhin gesperrt. */
		expect(
			buildEffectsContext([makeEffect({ flagData: { maintained: true, ability: "Bardische Hymne" } })], { localize: localizeDe, canRemove: true }).rows[0].removable,
		).toBe(false);
	});

	it("v1.2: liberate kuratiert Label UND Text per localize (Novize/Adept-Rundenprobe)", () => {
		const kv = buildEffectKv(
			{
				mm4Trance: { level: 2 },
				liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE", value: 13 },
			},
			localizeDe,
		);
		expect(kv).toContainEqual({ k: "Trance brechen", v: "[Willenskraft←Willenskraft 13]" });
	});

	it("v1.2.1: liberate OHNE endlichen Wert faellt auf die Wert-freie Notation zurueck ({value}-Token weg)", () => {
		const kv = buildEffectKv(
			{
				mm4Trance: { level: 2 },
				liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE" },
			},
			localizeDe,
		);
		expect(kv).toContainEqual({ k: "Trance brechen", v: "[Willenskraft←Willenskraft]" });
	});

	it("v1.2.1: nicht-numerischer liberate.value bleibt unsichtbar (Guard endliche Zahl, kein NaN im Chip)", () => {
		const kv = buildEffectKv(
			{
				mm4Trance: { level: 2 },
				liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE", value: "keine Zahl" },
			},
			localizeDe,
		);
		expect(kv).toContainEqual({ k: "Trance brechen", v: "[Willenskraft←Willenskraft]" });
	});

	it("v1.2: unvollstaendiges liberate erzeugt KEINEN Chip; liberate faellt aus dem generischen Fallback", () => {
		/* Ohne textKey kein kuratierter Chip (Guard auf beide Keys). */
		expect(
			buildEffectKv({ liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL" } }, localizeDe).some((e) => e.k === "Trance brechen"),
		).toBe(false);
		/* Komplettes liberate erscheint auch NICHT roh als Objekt-Chip. */
		expect(
			buildGenericKv({ liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE" } }),
		).toHaveLength(0);
	});

	it("v1.2: Zeilen-Integration - Trance-Chip zeigt den Bruch-Chip, Spieler ohne X", () => {
		const ctx = buildEffectsContext(
			[
				makeEffect({
					name: "Blutrausch-Trance",
					flagData: {
						mm4Trance: { level: 2 },
						liberate: { labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL", textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE", value: 13 },
					},
				}),
			],
			{ localize: localizeDe, canRemove: true, isGM: false },
		);
		expect(ctx.rows).toHaveLength(1);
		expect(ctx.rows[0].kv).toContainEqual({ k: "Trance brechen", v: "[Willenskraft←Willenskraft 13]" });
		expect(ctx.rows[0].removable).toBe(false);
	});
});
