/**
 * ATTRIBUT-ANZEIGE v1 (Rudolfs Freigabe 02.12.2026): Unit-Suite fuer das
 * Chip-Paar "Aktueller Wert/Basiswert" bei temporaer veraenderten
 * Eigenschaften plus Hunger/Durst als Reise-Condition-Chips.
 *
 * Design-Entscheidungen der Freigaberunde:
 *  - Paar "8/10" einzeilig am modernen Chip; aktueller Wert rot bei
 *    Abzug, gruen bei Bonus; Basis = value + bonus (Segen/Lasten bleiben
 *    unsichtbar); nur sichtbar, wenn temporaryMod != 0 oder Hunger aktiv.
 *  - NPC-Modifikator-Modus (showNpcModifiers): Paar "+2/+4" aus den
 *    Modifikatoren; Faerbung folgt der Eigenschafts-Delta, nicht dem
 *    Modifikator-Vorzeichen.
 *  - S4-v1.2-Hunger-Badge (m-attr-pen) ENTFERNT (Template, Chip-Daten,
 *    CSS-Block); der Hunger-Malus fliesst nur noch ueber a.total in die
 *    Delta-Berechnung ein.
 *  - Anzeige-Fusion statt echter Buchung: actor.js zeigt den Hunger-
 *    Malus in der Tooltip-Modifikator-Zeile wie ein temporaryMod mit
 *    (tempShown), die total-Formel ist UNVERAENDERT; die Quelle der
 *    Wahrheit bleibt das Flag (travel.js): Heil-Pfad/Heilziel-Select/
 *    Saldierung bleiben unberuehrt (3 bewiesene Konflikte).
 *  - Hunger/Durst als Conditions (Muster Sterbend/Gelaehmt): config.js-
 *    Registry-Ids "hungern"/"duersten", travel.js syncTravelCondition-
 *    Chips zieht idempotent nach (updateActor/createActor, nur aktiver
 *    GM, entfernt verwaiste Chips auch bei abgeschalteten Regeln),
 *    X-Button im Effekte-Tab gesperrt (effectsTab.js NON_REMOVABLE_
 *    STATUSES).
 *  - MonsterSheet erbt vom PlayerSheet: EINE Stelle deckt beide
 *    Blaetter ab; klassische Ansicht bleibt stillgelegt.
 *
 * v1.2 (Rudolfs Freigabe 02.12., alle 4 Bausteine + Rohzaehler-
 * Entscheidung):
 *  - Baustein a (Befund 1a: Doppelte Duersten-Chips): Reentrancy-Lock
 *    je Aktor (ueberlappende Sync-Laefe laufen als Nachlauf-Markierung
 *    mit, genau EIN Folgelau) plus selbstheilende Entfernung (ALLE
 *    Treffer je Condition via collectStatusEffects; bei inaktiv alle
 *    loeschen, bei aktiv genau EINEN behalten - Bestands-Duplikate der
 *    v1.1-Race raeumt der naechste Sync ab).
 *  - Baustein b (Punkt 12: Chips bei ausgeschalteten Reise-Regeln):
 *    onChange-Rueckruf an den drei Reise-Schaltern ruft
 *    syncAllTravelConditionChips (nur aktiver GM, alle player/monster).
 *  - Baustein c (Wuensche: Tageszahl und Staerke-Abzug im Effekt-Chip,
 *    Rohzaehler): Die Sync haelt einen Zaehler-Snapshot im flagData
 *    aktuell (hungern: travelDays + travelStrengthLoss, duersten:
 *    travelDays); effectsTab.js zeigt ihn kuratiert (behavioral in der
 *    effects-tab-Suite).
 *  - Baustein d (Toter Icon-Pfad im Reise-Toggle-Makro): macro.js
 *    goblet.svg -> goblet-worn-white.webp (erprobtes Kern-Asset).
 *
 * Muster: statische Anker (Stil sterbend/geistform); config.js und
 * effectsTab.js werden behavioral gegen die echten Exporte geprueft
 * (player.js/hooks.js/actor.js/travel.js sind im Harness nicht ladbar).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import { buildEffectsContext } from "../../script/common/effectsTab.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const playerJs = readSrc("script", "sheet", "player.js");
const actorJs = readSrc("script", "common", "actor.js");
const travelJs = readSrc("script", "common", "travel.js");
const hooksJs = readSrc("script", "common", "hooks.js");
const effectsTabJs = readSrc("script", "common", "effectsTab.js");
const macroJs = readSrc("script", "common", "macro.js");
const agentsMd = readSrc("AGENTS.md");
const sidebarHbs = readSrc("template", "sheet", "modern", "sidebar.hbs");
const symbaroumCss = readSrc("css", "symbaroum.css");
const deJson = JSON.parse(readSrc("lang", "de.json"));
const enJson = JSON.parse(readSrc("lang", "en.json"));

/* Chip-Bauer-Block in player.js abgrenzen (der Einstell-Dialog weiter
   unten nutzt getHungerPenalty legitim weiter und darf nicht anschlagen). */
const chipStart = playerJs.indexOf("const attributes = [];");
const chipEnd = playerJs.indexOf("Belastungs-Gauge", chipStart);
const chipBlock = playerJs.slice(chipStart, chipEnd);

/* Mock im Stil der Effekte-Tab-Suite (V14: statuses als Set). */
const makeEffect = ({ name = "Effekt", img = "icons/svg/aura.svg", statuses = [], flagData = null }) => ({
	name,
	img,
	statuses: new Set(statuses),
	flagData,
});
const localizeDe = (key) => deJson[key] ?? key;

describe("player.js: Chip-Paar Aktueller/Basiswert", () => {
	it("Basis = value + bonus, Delta und changed-Anker", () => {
		expect(chipBlock).toContain("const baseTotal = a.value + (a.bonus ?? 0);");
		expect(chipBlock).toContain("const delta = a.total - baseTotal;");
		expect(chipBlock).toContain("const changed = delta !== 0;");
	});

	it("NPC-Modifikator-Modus: Basis-Modifikator (10 - Basis) mit Vorzeichen", () => {
		expect(chipBlock).toContain("const baseModifier = 10 - baseTotal;");
		expect(chipBlock).toContain(
			"const baseDisplay = isNPC && showMods ? `${baseModifier > 0 ? '+' : ''}${baseModifier}` : String(baseTotal);"
		);
		/* Aktueller Wert unveraendert (Bestandsschutz Display-Logik). */
		expect(chipBlock).toContain(
			"display: isNPC && showMods ? `${a.modifier > 0 ? '+' : ''}${a.modifier}` : String(a.total),"
		);
	});

	it("Chip-Datenobjekt traegt baseDisplay/changed/changeClass (rot bei Abzug, gruen bei Bonus)", () => {
		expect(chipBlock).toContain("baseDisplay,");
		expect(chipBlock).toContain("changed,");
		expect(chipBlock).toContain("changeClass: changed ? (delta < 0 ? 'neg' : 'pos') : null,");
	});

	it("Hunger-Badge-Daten (hungerPenalty) sind aus dem Chip-Bauer ENTFERNT", () => {
		expect(chipBlock).not.toContain("hungerPenalty");
		expect(chipBlock).not.toContain("m-attr-pen");
		/* Der Einstell-Dialog (Hinweiszeile) nutzt den Malus weiter. */
		expect(playerJs).toContain("hungerPenalty: getHungerPenalty(this.actor),");
	});
});

describe("sidebar.hbs: Paar-Markup statt Hunger-Badge", () => {
	it("m-attr-pen-Badge ist entfernt", () => {
		expect(sidebarHbs).not.toContain("m-attr-pen");
	});

	it("Paar-Span mit Faerbungs-Klassen und Basiswert-Span", () => {
		expect(sidebarHbs).toContain('{{#if a.changed}} m-attr-chg m-attr-{{a.changeClass}}{{/if}}');
		expect(sidebarHbs).toContain('{{#if a.changed}}<span class="m-attr-base">/{{a.baseDisplay}}</span>{{/if}}');
	});

	it("Chip-Kern unveraendert: display, Abkuerzung, Tooltip", () => {
		expect(sidebarHbs).toContain('<span class="v{{#if a.changed}} m-attr-chg m-attr-{{a.changeClass}}{{/if}}">{{a.display}}');
		expect(sidebarHbs).toContain('<span class="l">{{a.abbr}}</span>');
		expect(sidebarHbs).toContain('data-tooltip="{{{a.tooltip}}}"');
	});
});

describe("css/symbaroum.css: Faerbung des Paares", () => {
	it("m-attr-pen-Regeln sind entfernt", () => {
		expect(symbaroumCss).not.toContain(".m-attr-pen");
	});

	it("neg = rot (--m-bad), pos = gruen (--m-good)", () => {
		expect(symbaroumCss).toContain(".m-attr-chip .m-attr-chg.m-attr-neg");
		expect(symbaroumCss).toContain("color: var(--m-bad);");
		expect(symbaroumCss).toContain(".m-attr-chip .m-attr-chg.m-attr-pos");
		expect(symbaroumCss).toContain("color: var(--m-good);");
	});

	it("Basiswert gedaempft/kleiner; Theme-Variablen definiert beide Themes", () => {
		expect(symbaroumCss).toContain(".m-attr-chip .m-attr-base");
		expect(symbaroumCss).toContain("color: var(--m-muted);");
		const themeDefines = symbaroumCss.match(/--m-good:/g) ?? [];
		const badDefines = symbaroumCss.match(/--m-bad:/g) ?? [];
		expect(themeDefines.length).toBeGreaterThanOrEqual(2);
		expect(badDefines.length).toBeGreaterThanOrEqual(2);
	});
});

describe("actor.js: Anzeige-Fusion im Aufschluesselungs-Tooltip", () => {
	it("tempShown = temporaryMod - Hunger-Malus (nur Staerke)", () => {
		expect(actorJs).toContain(
			'const tempShown = system.attributes[aKey].temporaryMod - (aKey === "strong" ? strongHungerPenalty : 0);'
		);
	});

	it("Modifikator-Zeile zeigt tempShown statt temporaryMod", () => {
		expect(actorJs).toContain(
			'game.i18n.localize("ATTRIBUTE.MODIFIER") + "(" + tempShown.toString() + ")"'
		);
		expect(actorJs).not.toContain(
			'game.i18n.localize("ATTRIBUTE.MODIFIER") + "(" + system.attributes[aKey].temporaryMod.toString() + ")"'
		);
	});

	it("total-Formel UNVERAENDERT, Hunger-Zeile bleibt als Aufschluesselung", () => {
		expect(actorJs).toContain(
			"system.attributes[aKey].value + system.attributes[aKey].bonus + system.attributes[aKey].temporaryMod -"
		);
		expect(actorJs).toContain('game.i18n.localize("TRAVEL.STRENGTH_AUTOPARAM_LABEL") + "(-" + strongHungerPenalty.toString() + ")"');
	});
});

describe("config.js: Reise-Conditions hungern/duersten (Registry)", () => {
	it("Eintrag hungern: Label/Name CONDITION.HUNGER, Kern-Icon bones.svg", () => {
		const entries = SYMBAROUM.systemConditionEffects;
		const hunger = entries.filter((e) => e.id === "hungern");
		expect(hunger).toHaveLength(1);
		expect(hunger[0].label).toBe("CONDITION.HUNGER");
		expect(hunger[0].name).toBe("CONDITION.HUNGER");
		expect(hunger[0].icon).toBe("icons/svg/bones.svg");
	});

	it("Eintrag duersten: Label/Name CONDITION.THIRST, Kern-Icon goblet-worn-white.webp (v1.1)", () => {
		const entries = SYMBAROUM.systemConditionEffects;
		const thirst = entries.filter((e) => e.id === "duersten");
		expect(thirst).toHaveLength(1);
		expect(thirst[0].label).toBe("CONDITION.THIRST");
		expect(thirst[0].name).toBe("CONDITION.THIRST");
		/* v1.1 (Rudolfs Testrunde): icons/svg/goblet.svg existiert NICHT
		   im Foundry-Kern (Token-Canvas "Invalid Asset"); Rudolfs Wahl
		   ist das containers-Kern-Icon (webp, canvas-tauglich). */
		expect(thirst[0].icon).toBe("icons/containers/kitchenware/goblet-worn-white.webp");
		expect(thirst[0].icon).not.toContain("icons/svg/goblet.svg");
	});

	it("beide sitzen NACH paralysis (Muster-Community wie dying/paralysis)", () => {
		const ids = SYMBAROUM.systemConditionEffects.map((e) => e.id);
		expect(ids.indexOf("paralysis")).toBeLessThan(ids.indexOf("hungern"));
		expect(ids.indexOf("hungern")).toBeLessThan(ids.indexOf("duersten"));
	});
});

describe("travel.js v1.2: Sync mit Reentrancy-Lock und selbstheilender Entfernung (Befund 1a: Doppelte Duersten-Chips)", () => {
	it("Export + Zustand aus getTravelState", () => {
		expect(travelJs).toContain("export async function syncTravelConditionChips");
		expect(travelJs).toContain("const st = getTravelState(actor);");
	});

	it("Reentrancy-Lock je Aktor: ueberlappende Aufrufe laufen als Nachlauf-Markierung, genau EIN Folgelau", () => {
		/* v1.1-Race (Befund 1a): Der Hook feuert ohne await, der Tages-
		   abschluss schreibt mehrere Actor-Updates in Folge - zwei
		   Sync-Laefe legten doppelt an, weil der erste Anlegelauf noch
		   nicht in der Collection stand. Der Lock schliesst das Fenster. */
		expect(travelJs).toContain("const travelSyncInFlight = new Map();");
		const fnStart = travelJs.indexOf("export async function syncTravelConditionChips");
		const fnBody = travelJs.slice(fnStart, travelJs.indexOf("\n/**", fnStart));
		expect(fnBody).toContain("const key = actor.id ?? actor.uuid ?? 'unknown';");
		expect(fnBody).toContain("if (travelSyncInFlight.has(key)) {");
		expect(fnBody).toContain(".rerun = true;");
		expect(fnBody).toContain("if (entry.rerun) {");
		expect(fnBody).toContain("await runTravelConditionSync(actor);");
		expect(fnBody).toContain("travelSyncInFlight.delete(key);");
	});

	it("Selbstheilende Entfernung: ALLE Treffer je Condition (collectStatusEffects), Einzeltreffer-Muster ist raus", () => {
		/* v1.1-Befund 1a: removeCondition loeschte nur den ERSTEN Treffer,
		   die Loeschung eines ActiveEffect feuert kein updateActor - der
		   zweite Chip blieb bis zum naechsten Actor-Update liegen. */
		expect(travelJs).toContain("function collectStatusEffects(actor, id)");
		expect(travelJs).toContain("e?.statuses?.has?.(id) === true");
		const fnStart = travelJs.indexOf("async function runTravelConditionSync");
		const fnBody = travelJs.slice(fnStart, travelJs.indexOf("\nexport async function syncTravelConditionChips", fnStart));
		expect(fnBody).toContain("const matches = collectStatusEffects(actor, id);");
		expect(fnBody).toContain("for (let i = 1; i < matches.length; i++) await matches[i]?.delete?.();");
		expect(fnBody).toContain("for (const eff of matches) await eff?.delete?.();");
		expect(fnBody).toContain("await actor.addCondition?.(id, snapshot);");
		expect(fnBody).not.toContain("actor.removeCondition");
		expect(fnBody).not.toContain("actor.hasCondition");
	});

	it("Zaehler-Snapshot im flagData (Wuensche: Tageszahl + Staerke-Abzug, Rohzaehler), idempotentes Update", () => {
		const fnStart = travelJs.indexOf("async function runTravelConditionSync");
		const fnBody = travelJs.slice(fnStart, travelJs.indexOf("\nexport async function syncTravelConditionChips", fnStart));
		expect(fnBody).toContain("const hungerDays = st.foodDays >= cfg.TRAVEL_HUNGER_DAYS ? st.foodDays : st.rationDays;");
		expect(fnBody).toContain("['hungern', st.hunger, { travelDays: hungerDays, travelStrengthLoss: st.strengthLoss }],");
		expect(fnBody).toContain("['duersten', st.thirst, { travelDays: st.waterDays }],");
		expect(fnBody).toContain("current.travelDays !== snapshot.travelDays");
		expect(fnBody).toContain("current.travelStrengthLoss !== snapshot.travelStrengthLoss");
		expect(fnBody).toContain("'flags.symbaroum.flagData': snapshot");
	});

	it("KEIN Frueh-Rueckweg auf isTravelEnabled (Chips fallen auch bei abgeschalteten Regeln weg)", () => {
		const fnStart = travelJs.indexOf("export async function syncTravelConditionChips");
		/* Nur die Funktion selbst (der Nachfolger getTravelStatusContext
		   hat legitim einen isTravelEnabled-Rueckweg). */
		const fnBody = travelJs.slice(fnStart, travelJs.indexOf("\n/**", fnStart));
		expect(fnBody).not.toContain("if (!isTravelEnabled()");
		expect(fnBody).not.toContain("return {");
	});
});

describe("travel.js v1.2: Setting-Wechsel-Sync (Punkt 12: Chips bei ausgeschalteten Reise-Regeln)", () => {
	it("syncAllTravelConditionChips: nur aktiver GM, alle player/monster-Aktoren", () => {
		expect(travelJs).toContain("export function syncAllTravelConditionChips");
		const fnStart = travelJs.indexOf("export function syncAllTravelConditionChips");
		const fnBody = travelJs.slice(fnStart, travelJs.indexOf("\n/**", fnStart));
		expect(fnBody).toContain("if (!game.user?.isActiveGM) return;");
		expect(fnBody).toContain("if (actor?.type === 'player' || actor?.type === 'monster') {");
		expect(fnBody).toContain("syncTravelConditionChips(actor);");
	});

	it("onChange-Rueckruf an ALLEN drei Reise-Schaltern (Schalter feuern selbst keinen Actor-Update)", () => {
		const count = (travelJs.match(/onChange: syncAllTravelConditionChips,/g) ?? []).length;
		expect(count).toBe(3);
	});
});

describe("macro.js v1.2: Toter Icon-Pfad im Reise-Toggle-Makro ersetzt (Baustein d)", () => {
	it("TRAVEL_TOGGLE-Makro traegt das erprobte containers-Kern-Icon, goblet.svg ist vollstaendig weg", () => {
		expect(macroJs).toContain('img: "icons/containers/kitchenware/goblet-worn-white.webp",');
		expect(macroJs).not.toContain("icons/svg/goblet.svg");
	});
});

describe("AGENTS.md: Overlay-Zip-Regel (Rudolf, 02.12., mit v1.2 integriert)", () => {
	it("Overlay-Zip enthaelt NUR die geaenderten Dateien in Repo-Ordner-Struktur", () => {
		expect(agentsMd).toContain("Das Overlay-Zip enthaelt NUR");
		expect(agentsMd).toContain("die im jeweiligen Paket GEAENDERTEN Dateien, in Repo-Ordner-Struktur");
	});
});

describe("hooks.js: Wiring der Reise-Condition-Chips", () => {
	it("Import von syncTravelConditionChips + syncNagendConditionChip aus travel.js", () => {
		expect(hooksJs).toContain(
			"import { registerTravelSettings, setupTravelRuntime, registerTravelContextMenu, syncTravelConditionChips, syncNagendConditionChip, worldTimeRoundIndex } from './travel.js';"
		);
	});

	it("updateActor-Hook: nur aktiver GM, nur player/monster, ruft die Sync", () => {
		expect(hooksJs).toContain("Hooks.on('updateActor', (actor) => {");
		const hookStart = hooksJs.indexOf("Hooks.on('updateActor'");
		const hookBody = hooksJs.slice(hookStart, hookStart + 400);
		expect(hookBody).toContain("if (!game.user.isActiveGM) return;");
		expect(hookBody).toContain("if (actor?.type !== 'player' && actor?.type !== 'monster') return;");
		expect(hookBody).toContain("syncTravelConditionChips(actor);");
	});

	it("createActor-Hook analog (Import-Kante)", () => {
		expect(hooksJs).toContain("Hooks.on('createActor', (actor) => {");
		const hookStart = hooksJs.indexOf("Hooks.on('createActor'");
		const hookBody = hooksJs.slice(hookStart, hookStart + 400);
		expect(hookBody).toContain("if (!game.user.isActiveGM) return;");
		expect(hookBody).toContain("syncTravelConditionChips(actor);");
	});
});

describe("effectsTab.js: Hunger/Durst nicht per X entfernbar", () => {
	it("behavioral: hungern/duersten bleiben reine Anzeige trotz Besitzrecht", () => {
		const hunger = buildEffectsContext([makeEffect({ statuses: ["hungern"] })], { localize: localizeDe, canRemove: true });
		expect(hunger.rows).toHaveLength(1);
		expect(hunger.rows[0].statusId).toBe("hungern");
		expect(hunger.rows[0].removable).toBe(false);
		const thirst = buildEffectsContext([makeEffect({ statuses: ["duersten"] })], { localize: localizeDe, canRemove: true });
		expect(thirst.rows[0].removable).toBe(false);
	});

	it("behavioral: Kontroll-Status bleibt entfernbar (kein Rueckfall)", () => {
		const control = buildEffectsContext(
			[makeEffect({ statuses: ["entangled"], flagData: { mm2Bind: {} } })],
			{ localize: localizeDe, canRemove: true }
		);
		expect(control.rows[0].removable).toBe(true);
	});

	it("Anker: NON_REMOVABLE_STATUSES-Set und erweiterte removable-Pruefung", () => {
		expect(effectsTabJs).toContain("const NON_REMOVABLE_STATUSES = new Set(['hungern', 'duersten']);");
		expect(effectsTabJs).toContain(
			"row.removable = !!(canRemove && row.statusId && !NON_REMOVABLE_STATUSES.has(row.statusId));"
		);
	});
});

describe("i18n: CONDITION.HUNGER/THIRST in de UND en", () => {
	it("Keys existieren in beiden Sprachen mit identischer Bedeutung", () => {
		expect(deJson["CONDITION.HUNGER"]).toBe("Hungern");
		expect(deJson["CONDITION.THIRST"]).toBe("D\u00fcrsten");
		expect(enJson["CONDITION.HUNGER"]).toBe("Starving");
		expect(enJson["CONDITION.THIRST"]).toBe("Parched");
	});

	it("Paritaet: de und en bleiben key-identisch (3053=3053)", () => {
		const deKeys = new Set(Object.keys(deJson));
		const enKeys = new Set(Object.keys(enJson));
		expect(deKeys.size).toBe(enKeys.size);
		for (const key of deKeys) expect(enKeys.has(key)).toBe(true);
	});
});
