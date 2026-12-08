/**
 * Suite 6: "Master-Bind-Modell + Fangend" Runde 1 (Rudolfs Baufreigabe
 * 29.11.2026, 4-Entscheidungs-Runde + Quellen-Suffix-Entscheidung).
 * Umsetzung nach den ENTSCHEIDUNGEN:
 *
 *  - (1) MASTER-BIND-MODELL analog zum Master-Zonen-Rahmen: Quellen-
 *    Registry config.js bindSources (embrace/web/claws/devoured docken
 *    per Eintrag an, Verhaltenscode unberuehrt - Staffelung: Erdfessel/
 *    Schlingranken Folgerunde).
 *  - (2) QUELLEN-SUFFIX im Condition-Namen (actor.js addCondition):
 *    "Gebunden (Spinnennetz)" - Hover/Effekte-Panel zeigen die Quelle;
 *    ein flagData.mm2Bind.sourceLabel am Apply gewinnt (Waffenname),
 *    sonst Registry-Label; keine retroaktive Umbenennung, Condition-ID
 *    und alle Engines unberuehrt.
 *  - (3) FANGEND (QUALITY.ENSNARING, APG) als Rider am normalen
 *    Angriff (Zungen-Muster): [Praezision<-Gewandtheit] des Angreifers
 *    INLINE auf der Angriffs-Karte, Gelingen = bind (Quelle "fangend")
 *    + Quellen-Missgunst (Disfavoured ueber Missgunst-Kette, MM2-
 *    Praezedenz "verfangen") + mm2Liberate-Haltedaten (Befreiungskarte
 *    am Opfer-Zugbeginn, der ANGREIFER wuerfelt neu - liberateRoller
 *    "attacker"); Freie Angriffe ohne Rider.
 *  - (4) ZU-BODEN-WURF (Rudolfs Entscheidung: Runde 1, eigene Kampf-
 *    aktion [ST<-ST], prone SYMBOL-ONLY - keine Auswertung vor der
 *    prone-Grundlagen-Runde): Button-Karte nur bei Nahkampfwaffen,
 *    1 Klick verbraucht, Kampfaktions-Buchung SL/Player.
 *
 * Effekte-Tab v1.6.1 (Rudolfs Baufreigabe 01.12.2026, Sammel-Fix nach
 * der v1.6-Testrunde, Greifklauen-Punkte (a)-(c)): clawsMaster dockt an
 * die Quellen-Registry (Meister-Bind OHNE liberateRoller - keine
 * Befreiungsprobe), die Fehlschlag-Karte reicht den {target}-Zielwert
 * nach (kein "undefined"), die CHAT_HELD-Hinweiszeile faellt samt
 * Restkey (Restkey-Scan: keine weitere Referenz).
 *
 * Muster: natural-weapon.spec.mjs (echtes de.json aus setup.mjs,
 * Proto-Actor gegen die echten Produktmodule, Mock-Luecken hier in
 * der Suite schliessen; statische Anker fuer Karten-Handler/Vorlage).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import { SymbaroumActor } from "../../script/common/actor.js";
import { bindFrameGmActions } from "../../script/common/item.js";

/* Mock-Luecken (Muster natural-weapon): setup.mjs deckt i18n (ECHTES
   de.json - Registry-Labels loesen wirklich auf)/Settings/Hooks; diese
   Suite braucht den config-Kontext fuer die Registry, system.id fuer
   die Flag-Namen, foundry.utils.duplicate fuer die GM-Aktionen und
   CONST/isNewerVersion fuer den addCondition-Anlege-Pfad. */
game.symbaroum.config = SYMBAROUM;
game.symbaroum.htmlEscape = game.symbaroum.htmlEscape ?? ((text) => String(text));
game.symbaroum.error = game.symbaroum.error ?? (() => {});
game.symbaroum.log = game.symbaroum.log ?? (() => {});
game.system = game.system ?? { id: "symbaroum" };
foundry.utils.duplicate = foundry.utils.duplicate ?? ((data) => JSON.parse(JSON.stringify(data)));
foundry.utils.isNewerVersion = foundry.utils.isNewerVersion ?? (() => false);
globalThis.CONST = globalThis.CONST ?? { ACTIVE_EFFECT_SHOW_ICON: { ALWAYS: 2 } };

/* CONFIG.statusEffects: die zwei Conditions, die der Rahmen anlegt
   (bind + missgunst), mit den Katalog-Labels des Systems. */
const BIND_EFFECT = { id: "bind", label: "POWER_LABEL.BOUND", name: "POWER_LABEL.BOUND" };
const MISSGUNST_EFFECT = { id: "missgunst", label: "CONDITION.MISSGUNST", name: "CONDITION.MISSGUNST" };
/* Produktionsform (Muster natural-weapon.spec): CONFIG.statusEffects
   ist ein Array von Effekten - addCondition und bindFrameGmActions
   suchen per .find() ueber die ELEMENTE, Objekt-Eigenschaften blieben
   fuer .find unsichtbar. */
CONFIG.statusEffects = [BIND_EFFECT, MISSGUNST_EFFECT];

/* -------------------------------------------- */
/*  Fixtures                                     */
/* -------------------------------------------- */

/* Proto-Actor mit abgefangenem Anlege-Pfad: addCondition legt ueber
   createEmbeddedDocuments("ActiveEffect", [effect]) an - der Stub
   faengt das Effect-Dokument ab, ohne Foundry-ActiveEffects. */
function makeBindActor() {
	const actor = Object.create(SymbaroumActor.prototype);
	actor.id = "actor-bind-1";
	actor.created = [];
	actor.hasCondition = () => null;
	actor.createEmbeddedDocuments = async (_type, dataArray) => {
		actor.created.push(...dataArray);
		return dataArray;
	};
	return actor;
}

/* flagData fuer addCondition: mm2Bind direkt (KEINE zweite Verpackung -
   addCondition(effect, flagData) nimmt das Flag-Objekt als zweiten
   Parameter, siehe actor.js). */
const bindFlag = (mm2Bind) => ({ mm2Bind });

/* -------------------------------------------- */
/*  (1) Quellen-Registry (config.js)             */
/* -------------------------------------------- */

describe("Master-Bind: Quellen-Registry bindSources", () => {
	it("fuehrt die bestehenden MM2-Quellen und den neuen Consumer fangend", () => {
		/* MM-2a Commit 2: Quelle 'rootwall' (Wurzelwand-Meister, liberateRoller
		   "victim", Netz-Muster) kommt hinzu. */
		expect(Object.keys(SYMBAROUM.bindSources).sort()).toEqual(["claws", "clawsMaster", "devoured", "earthbinding", "embrace", "entanglingvines", "fangend", "rootwall", "web"]);
	});

	it("fangend: aktionsbasierter Rhythmus, ANGREIFER wuerfelt die Halte-Probe [Praezision<-Gewandtheit]", () => {
		const fangend = SYMBAROUM.bindSources.fangend;
		expect(fangend.conditionId).toBe("bind");
		expect(fangend.rhythm).toBe("action");
		expect(fangend.liberateRoller).toBe("attacker");
		expect(fangend.holdAttack).toBe("precise");
		expect(fangend.holdDefense).toBe("quick");
		expect(fangend.labelKey).toBe("QUALITY.ENSNARING");
	});

	it("Opfer-Quellen behalten ihre Semantik (liberateRoller victim, bind-Symbol)", () => {
		for (const source of ["embrace", "web", "claws", "devoured"]) {
			const entry = SYMBAROUM.bindSources[source];
			expect(entry.conditionId, source).toBe("bind");
			expect(entry.liberateRoller, source).toBe("victim");
		}
	});

	it("jedes Registry-Label loest in de UND en auf (kein roter Katalog-Key)", async () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		for (const [source, entry] of Object.entries(SYMBAROUM.bindSources)) {
			expect(de[entry.labelKey], `de fehlt ${entry.labelKey} (${source})`).toBeTruthy();
			expect(en[entry.labelKey], `en fehlt ${entry.labelKey} (${source})`).toBeTruthy();
		}
	});
});

/* -------------------------------------------- */
/*  (2) Quellen-Suffix (actor.js addCondition)  */
/* -------------------------------------------- */

describe("Master-Bind: Quellen-Suffix im Condition-Namen", () => {
	it("sourceLabel am Apply gewinnt (Waffenname bei Fangend)", async () => {
		const actor = makeBindActor();
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag({ source: "fangend", sourceLabel: "Langpeitsche" }));
		expect(actor.created[0].name).toBe("Gebunden (Langpeitsche)");
	});

	it("Registry-Label als Fallback (Netz/Umarmung ohne sourceLabel)", async () => {
		const webActor = makeBindActor();
		await webActor.addCondition({ ...BIND_EFFECT }, bindFlag({ source: "web" }));
		expect(webActor.created[0].name).toBe("Gebunden (Netz)");
		const embraceActor = makeBindActor();
		await embraceActor.addCondition({ ...BIND_EFFECT }, bindFlag({ source: "embrace" }));
		expect(embraceActor.created[0].name).toBe("Gebunden (Erdrückende Umarmung)");
	});

	it("ohne mm2Bind-Quelle bleibt der Name unveraendert (kein Suffix)", async () => {
		const actor = makeBindActor();
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag({}));
		expect(actor.created[0].name).toBe("Gebunden");
	});

	it("die Condition-ID bleibt bind - Engines und hasCondition unberuehrt", async () => {
		const actor = makeBindActor();
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag({ source: "web", sourceLabel: "Spinnennetz" }));
		const created = actor.created[0];
		expect(created.statuses).toEqual(["bind"]);
		expect(created["flags.symbaroum.flagData"].mm2Bind).toEqual({ source: "web", sourceLabel: "Spinnennetz" });
	});
});

/* -------------------------------------------- */
/*  (1) ANWENDEN: bindFrameGmActions (item.js)   */
/* -------------------------------------------- */

describe("Master-Bind: bindFrameGmActions baut die GM-Anwenden-Aktionen", () => {
	it("bind-Aktion mit mm2Bind-Quelle, sourceLabel und mm2Liberate-Haltedaten", () => {
		const actions = bindFrameGmActions({
			tokenId: "token-1",
			victimName: "Opfer",
			source: "fangend",
			sourceLabel: "Langpeitsche",
			liberate: { target: 12, source: "fangend", attr: "Präzision←Gewandtheit", attackerName: "Angreifer", attackerActorId: "actor-a" },
			labelLine: "Fangend: gefesselt",
		});
		expect(actions).toHaveLength(1);
		expect(actions[0].tokenId).toBe("token-1");
		expect(actions[0].addEffect.id).toBe("bind");
		expect(actions[0].conditionData.mm2Bind).toEqual({ source: "fangend", sourceLabel: "Langpeitsche" });
		expect(actions[0].conditionData.mm2Liberate.source).toBe("fangend");
		expect(actions[0].conditionData.mm2Liberate.target).toBe(12);
		expect(actions[0].label).toBe("Fangend: gefesselt");
	});

	it("missgunstLine fuegt die zweite Aktion an (Quellen-Missgunst)", () => {
		const actions = bindFrameGmActions({
			tokenId: "token-1",
			victimName: "Opfer",
			source: "fangend",
			missgunstLine: "Fangend: verfangen",
			labelLine: "Fangend: gefesselt",
		});
		expect(actions).toHaveLength(2);
		expect(actions[1].addEffect.id).toBe("missgunst");
		expect(actions[1].conditionData).toEqual({});
	});

	it("liberate null = keine Befreiungsdaten in der Condition (z.B. Verschlingen)", () => {
		const actions = bindFrameGmActions({
			tokenId: "token-1",
			victimName: "Opfer",
			source: "devoured",
			labelLine: "Verschlingen: verschluckt",
		});
		expect(actions[0].conditionData.mm2Liberate).toBeUndefined();
	});
});

/* -------------------------------------------- */
/*  (3)+(4) Fangend-Rider: statische Anker       */
/* -------------------------------------------- */

const readSource = (...parts) => readFileSync(repoPath(...parts), "utf8");

describe("Master-Bind: Fangend-Rider am Angriff (statische Anker)", () => {
	const itemJs = readSource("script", "common", "item.js");
	const hooksJs = readSource("script", "common", "hooks.js");
	const combatHbs = readSource("template", "chat", "combat.hbs");

	it("Rider haengt am Angriffs-Pfad NACH den MM2-Traits (eine GM-Karte je Vorgang)", () => {
		const attackFlow = itemJs.indexOf("const mm2Traits = await mm2AttackerTraits(");
		const fangendCall = itemJs.indexOf("const bindFrameFangend = await fangendQualityRider(");
		expect(attackFlow).toBeGreaterThan(-1);
		expect(fangendCall).toBeGreaterThan(attackFlow);
	});

	it("Qualitaets-Gate: Checkbox ensnaring, Freie Angriffe und Alternativschaden bleiben ohne Rider", () => {
		expect(itemJs).toContain("weapon?.qualities ?? weapon?.system?.qualities");
		expect(itemJs).toContain("if (!weaponQualities.ensnaring) return flags;");
		expect(itemJs).toContain("if (functionStuff.freeAttack) return flags;");
		expect(itemJs).toContain("if (functionStuff.isAlternativeDamage) return flags;");
	});

	it("RAW-Fessel-Probe [Praezision<-Gewandtheit] des Angreifers, INLINE auf der Angriffs-Karte", () => {
		expect(itemJs).toContain('baseRoll(attacker, "accurate", victimActor, "quick", 0, 0, false)');
		expect(itemJs).toContain("templateData.printFangend = true");
		expect(itemJs).toContain("templateData.fangendRollString");
	});

	it("Halte-Zielwert Praezision + 10 - Gewandtheit des Opfers (mm2Liberate fuer die Befreiungskarte)", () => {
		expect(itemJs).toContain('getAttributeValue(attacker, "accurate") + (10 - getAttributeValue(victimActor, "quick"))');
		expect(itemJs).toContain("source: \"fangend\"");
	});

	it("Zu-Boden-Wurf nur bei NAHKAMPFwaffen, prone symbol-only", () => {
		expect(itemJs).toContain("if (weapon?.isMelee ?? weapon?.system?.isMelee) {");
		expect(itemJs).toContain("await bindFramePostWurfCard(attacker, victim, weapon.name);");
	});

	it("Wurf-Karte: [ST<-ST]-Zielwert, Button-Klasse und Chat-Flag", () => {
		expect(itemJs).toContain('getAttributeValue(attacker, "strong") + (10 - getAttributeValue(victim.actor, "strong"))');
		expect(itemJs).toContain('class="bindframe-wurf-probe"');
		expect(itemJs).toContain("bindFrameWurf`] = {");
	});

	it("templateData-Defaults: Fangend-Felder JS-seitig vorbereitet (Booleans, keine verschachtelten ifs)", () => {
		expect(itemJs).toContain("printFangend: false,");
		expect(itemJs).toContain("fangendIntro: \"\",");
		expect(combatHbs).toContain("{{#if printFangend}}");
	});

	it("Befreiungs-Sweep nimmt fangend auf (Kampf UND Weltzeit) - ANGREIFER wuerfelt", () => {
		/* Wurzelwand v2.3-Nachlieferung (Rudolfs npm-Lauf 613/614): Quelle
		   'rootwall' im Sweep plus Titel-Mapping-Anker (ohne den Eintrag
		   fehlformatiert die Wurzelwand-Befreiungskarte still, i18n-Titel
		   TRAIT_ROOTWALL.LIBERATE_TITLE; Rudolfs Entscheidung: Option B). */
		expect(hooksJs).toContain("const mm2LiberateSources = ['web', 'embrace', 'claws', 'fangend', 'rootwall'];");
		expect(hooksJs).toContain("rootwall: 'TRAIT_ROOTWALL.LIBERATE_TITLE'");
		expect(hooksJs).toContain("const isFangend = libData.source === 'fangend';");
		expect(hooksJs).toContain("extraRecipientsActor: attackerActor,");
		/* beide Sweeps laufen ueber denselben Helfer (ein Anker je Zweig) */
		expect(hooksJs).toContain("await postLiberateCardFor(liberateTokenId, creatureActor.name, libData);");
		expect(hooksJs).toContain("await postLiberateCardFor(token.id, tokenActor.name, libData);");
	});

	it("Karten-Handler: Fangend invertiert die Semantik (Angreifer-Erfolg = Fessel haelt, Misslingen = frei)", () => {
		expect(hooksJs).toContain("if (mm2Liberate.source === 'fangend') {");
		expect(hooksJs).toContain("'QUALITY_FANGEND.LIBERATE_HELD'");
		expect(hooksJs).toContain("'QUALITY_FANGEND.LIBERATE_FREE'");
		/* Befreiung entfernt bind UND Quellen-Missgunst, Halten NICHT */
		const heldIdx = hooksJs.indexOf("'QUALITY_FANGEND.LIBERATE_HELD'");
		const freeIdx = hooksJs.indexOf("'QUALITY_FANGEND.LIBERATE_FREE'");
		expect(heldIdx).toBeGreaterThan(-1);
		expect(freeIdx).toBeGreaterThan(heldIdx);
	});

	it("Wurf-Button-Handler: Erfolg setzt prone via GM-Anwenden-Karte, 1 Klick verbraucht", () => {
		expect(hooksJs).toContain("const bindFrameWurf = await chatItem.getFlag(game.system.id, 'bindFrameWurf');");
		expect(hooksJs).toContain("'QUALITY_FANGEND.WURF_SUCCESS'");
		expect(hooksJs).toContain("(e) => e.id === 'prone')");
		expect(hooksJs).toContain("s.disabled = true;");
	});

	it("Rider-Attribute liegen in der Attribut-Kanonik (v1.1: 'precise' ist eine Waffenqualitaet, nicht das Attribut)", () => {
		const canon = new Set([...SYMBAROUM.attributes, "custom", "defense"]);
		const start = itemJs.indexOf("export async function fangendQualityRider");
		const postStart = itemJs.indexOf("export async function bindFramePostWurfCard");
		expect(start).toBeGreaterThan(-1);
		expect(postStart).toBeGreaterThan(start);
		const rest = itemJs.slice(postStart);
		const stopRel = rest.indexOf("\nexport ");
		const riderSrc = itemJs.slice(start, stopRel === -1 ? itemJs.length : postStart + stopRel);
		/* alle Attribut-Literale aus baseRoll- und getAttributeValue-Aufrufen */
		const used = [];
		for (const m of riderSrc.matchAll(/baseRoll\(\s*[^,()]+,\s*"([^"]+)"/g)) used.push(m[1]);
		for (const m of riderSrc.matchAll(/baseRoll\(\s*[^,()]+,\s*"[^"]+",\s*[^,()]+,\s*"([^"]+)"/g)) used.push(m[1]);
		for (const m of riderSrc.matchAll(/getAttributeValue\(\s*[^,()]+,\s*"([^"]+)"\)/g)) used.push(m[1]);
		/* Fessel-Probe + Halte-Zielwert + [ST<-ST]-Wurf: mindestens 6 Nutzungen */
		expect(used.length).toBeGreaterThanOrEqual(6);
		for (const key of used) {
			expect(canon.has(key), `Attribut ${key} liegt nicht in der Kanonik SYMBAROUM.attributes`).toBe(true);
		}
		/* Regressions-Anker des v1.1-Fix: die Qualitaets-Werkstatt hatte
		   "precise" (Waffenqualitaet) statt "accurate" (Attribut) benutzt */
		expect(used).not.toContain("precise");
	});

	it("v1.2-Weiche: SC-Opfer wuerfeln selbst, wenn die Option an ist (mm1-Anfragekarte)", () => {
		expect(itemJs).toContain("const victimOwner = await mm1ProbeOwner(victimActor);");
		expect(itemJs).toContain('kind: "fangend",');
		expect(itemJs).toContain('game.i18n.format("QUALITY_FANGEND.CHAT_RESIST_PENDING"');
		/* Zielwert im OPFER-Modell: quick + (10 - accurate), aequivalent
		   zur INLINE-Angreifer-Probe */
		expect(itemJs).toContain('getAttributeValue(victimActor, "quick") + (10 - getAttributeValue(attacker, "accurate"))');
		/* NSC-Opfer und abgewaehlte Option: INLINE-Pfad bleibt */
		expect(itemJs).toContain('const probe = await baseRoll(attacker, "accurate", victimActor, "quick", 0, 0, false);');
	});

	it("v1.2-Dispatcher: Anfragekarten-Auswertung baut das GM-Paket identisch zum Inline-Pfad", () => {
		expect(hooksJs).toContain("probe.kind === 'fangend'");
		expect(hooksJs).toContain("...bindFrameGmActions({");
		expect(hooksJs).toContain("await bindFramePostWurfCard(wurfAttacker");
		/* MM-2a: der item.js-Import in hooks.js wurde um die Objekt-Engine- und
		   13a-Helfer erweitert - der Anker folgt dem neuen Zeilenende.
		   Objekt-Schutz-Paket (08.12.): Erweiterung um objectHealingBlocked
		   (Teil 2 Heil-Blockade) - der Anker folgt wieder dem Zeilenende.
		   Ziel-Typ-Engine (08.12., Paket "Target type engine"): Umbenennung
		   objectHealingBlocked -> objectEffectBlocked - der Anker folgt dem
		   neuen Zeilenende. */
		expect(hooksJs).toContain("bindFramePostWurfCard, isObjectActor, objectEffectBlocked, applyObjectToughnessChange, shapeshiftGrantFormItems, shapeshiftRemoveFormItems, shapeshiftSwapTokenImage, shapeshiftRestoreTokenImage } from './item.js';");
	});

	it("v1.3-B1: Abwahl-Checkbox im Waffenwuerfeldialog unterdrueckt den Rider komplett", () => {
		const dialog2Classic = readSource("template", "chat", "dialog2.hbs");
		const dialog2Modern = readSource("template", "chat", "dialog2-modern.hbs");
		/* Kette: Dialog-Bau + Submit-Read + Rider-Gate */
		expect(itemJs).toContain("askFangendChoice: isWeaponRoll");
		expect(itemJs).toContain('html[0].querySelector("#fangendchoice")');
		expect(itemJs).toContain("functionStuff.fangendSuppressed = true;");
		expect(itemJs).toContain("if (functionStuff.fangendSuppressed) return flags;");
		/* Gate-Reihenfolge: Abwahl NACH dem Qualitaets-Gate, VOR der
		   v1.2-Weiche (Anfrage-Karte) und der INLINE-Probe */
		const qGate = itemJs.indexOf("if (!weaponQualities.ensnaring) return flags;");
		const supGate = itemJs.indexOf("if (functionStuff.fangendSuppressed) return flags;");
		const weiche = itemJs.indexOf("const victimOwner = await mm1ProbeOwner(victimActor);");
		expect(qGate).toBeGreaterThan(-1);
		expect(supGate).toBeGreaterThan(qGate);
		expect(supGate).toBeLessThan(weiche);
		/* Beide Dialog-Varianten: Zeile nur bei Fangend-Waffe, Default ANGEWAEHLT */
		for (const hbs of [dialog2Classic, dialog2Modern]) {
			expect(hbs).toContain("{{#if askFangendChoice}}");
			expect(hbs).toContain('id="fangendchoice" checked');
			expect(hbs).toContain("QUALITY_FANGEND.DIALOG_CHOICE");
		}
	});
	it("v1.4-Defekt-Fix: Abwahl-Checkbox im KAMPF-Wuerfeldialog (dialog.hbs-Familie), dialog.js-Kette", () => {
		const dialogClassic = readSource("template", "chat", "dialog.hbs");
		const dialogModern = readSource("template", "chat", "dialog-modern.hbs");
		const dialogJs = readSource("script", "common", "dialog.js");
		/* Render-Gate: nur enhancedAttackRoll-Pfad (combat), nur Fangend-Waffe */
		expect(dialogJs).toContain('"askFangendChoice" : ecData.combat === true && !!(weapon?.qualities ?? weapon?.system?.qualities ?? {}).ensnaring,');
		/* Submit-Read: Abwahl setzt das Unterdrueckungs-Flag auf demselben ecData */
		expect(dialogJs).toContain('const fangendBox = html[0].querySelector("#fangendchoice-"+did);');
		expect(dialogJs).toContain("ecData.fangendSuppressed = true;");
		/* Rider-Gate (v1.3) bleibt bestehen */
		expect(itemJs).toContain("if (functionStuff.fangendSuppressed) return flags;");
		/* Beide Dialog-Varianten: Zeile nur bei Fangend-Waffe, Default ANGEWAEHLT */
		for (const hbs of [dialogClassic, dialogModern]) {
			expect(hbs).toContain("{{#if askFangendChoice}}");
			expect(hbs).toContain('id="fangendchoice-{{did}}" checked');
			expect(hbs).toContain("QUALITY_FANGEND.DIALOG_CHOICE");
		}
	});
});

/* -------------------------------------------- */
/*  i18n: Fangend-Keys de/en (Paritaet + Platzhalter) */
/* -------------------------------------------- */

describe("Master-Bind: i18n-Keys QUALITY_FANGEND (de/en)", () => {
	const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
	const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
	const keys = [
		"QUALITY_FANGEND.CHAT_INTRO",
		"QUALITY_FANGEND.CHAT_RESIST_PENDING",
		"QUALITY_FANGEND.RESIST_FREE_LINE",
		"QUALITY_FANGEND.RESIST_BOUND_LINE",
		"QUALITY_FANGEND.DIALOG_CHOICE",
		"QUALITY_FANGEND.CHAT_BOUND",
		"QUALITY_FANGEND.CHAT_RESISTED",
		"QUALITY_FANGEND.CHAT_MISSGUNST_LINE",
		"QUALITY_FANGEND.LIBERATE_TITLE",
		"QUALITY_FANGEND.LIBERATE_HINT",
		"QUALITY_FANGEND.LIBERATE_BUTTON",
		"QUALITY_FANGEND.LIBERATE_HELD",
		"QUALITY_FANGEND.LIBERATE_FREE",
		"QUALITY_FANGEND.LIBERATE_ATTR",
		"QUALITY_FANGEND.WURF_TITLE",
		"QUALITY_FANGEND.WURF_HINT",
		"QUALITY_FANGEND.WURF_BUTTON",
		"QUALITY_FANGEND.WURF_SUCCESS",
		"QUALITY_FANGEND.WURF_FAIL",
	];

	const placeholders = (template) => new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((m) => m[1]));

	it("alle Keys existieren in BEIDEN Pflegesprachen", () => {
		for (const key of keys) {
			expect(de[key], `de fehlt ${key}`).toBeTruthy();
			expect(en[key], `en fehlt ${key}`).toBeTruthy();
		}
	});

	it("Platzhalter-Saetze stimmen zwischen de und en ueberein (kein stiller UI-Bruch)", () => {
		for (const key of keys) {
			expect([...placeholders(de[key])].sort(), key).toEqual([...placeholders(en[key])].sort());
		}
	});
});

/* -------------------------------------------- */
/*  Greifklauen v1.6.1 (Sammel-Fix Testrunde)    */
/* -------------------------------------------- */

describe("Greifklauen v1.6.1: Meister-Quelle, Packen-Zielwert, CHAT_HELD-Restkey", () => {
	it("clawsMaster dockt an: bind-Symbol + Greifklauen-Label, OHNE liberateRoller (Meister-Bind ohne Befreiungsprobe)", () => {
		const entry = SYMBAROUM.bindSources.clawsMaster;
		expect(entry.conditionId).toBe("bind");
		expect(entry.labelKey).toBe("TRAIT_LABEL.PREHENSILECLAWS");
		expect(entry.rhythm).toBe("action");
		expect(entry.liberateRoller, "Meister-Bind hat KEINE Befreiungsprobe").toBeUndefined();
		expect(entry.dockedMaintain ?? false, "kein Maintain-Dock (mm2BindDockFlag greift nicht)").toBe(false);
	});

	it("Meister-Chip zeigt den Quellen-Suffix (Gebunden (Greifklauen)), Rudolfs Wunsch (a)", async () => {
		const actor = makeBindActor();
		await actor.addCondition({ ...BIND_EFFECT }, bindFlag({ source: "clawsMaster" }));
		expect(actor.created[0].name).toBe("Gebunden (Greifklauen)");
	});

	it("Fehlschlag-Karte reicht den Packen-Zielwert nach - kein 'undefined' mehr, Wunsch (b)", () => {
		const itemJs = readFileSync(repoPath("script", "common", "item.js"), "utf8");
		expect(itemJs).toContain('"TRAIT_PREHENSILECLAWS.CHAT_PACK_RESISTED", { targetname: victim.name, roll: probe.total, target: packTarget }');
	});

	it("CHAT_HELD-Platzhaltervertrag bleibt: {target} in de UND en (Schutz fuer Wunsch (b))", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		expect(de["TRAIT_PREHENSILECLAWS.CHAT_PACK_RESISTED"]).toContain("{target}");
		expect(en["TRAIT_PREHENSILECLAWS.CHAT_PACK_RESISTED"]).toContain("{target}");
	});

	it("CHAT_HELD-Zeile ist aus item.js entfernt (Erfolgskarte ohne Folgerunden-Hinweis), Wunsch (c)", () => {
		const itemJs = readFileSync(repoPath("script", "common", "item.js"), "utf8");
		expect(itemJs).not.toContain("TRAIT_PREHENSILECLAWS.CHAT_HELD");
	});

	it("CHAT_HELD ist Restkey-frei in de UND en", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		expect(de["TRAIT_PREHENSILECLAWS.CHAT_HELD"]).toBeUndefined();
		expect(en["TRAIT_PREHENSILECLAWS.CHAT_HELD"]).toBeUndefined();
	});
});
