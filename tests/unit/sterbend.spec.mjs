/**
 * GEISTFORM-PAKET v1.2 (Rudolfs Sterbend-Freigabe 02.12.2026, Vault-RAW
 * "Sterbende Charaktere"): Unit-Suite fuer das Sterbend-Modell, die
 * Testrunden-Fixes 4a (Dialog-Layout) und die GM-Karten-Bullets.
 *
 * v1.2-Kern (gilt fuer BEIDE Todespfade - Zaehigkeit 0 und gebuchte
 * Eigenschaft 0):
 *  - SPIELERCHARAKTERE brechen bei 0 zusammen und gelten als STERBEND
 *    (Bedingung "Sterbend", Condition id "dying", Core-Icon unconscious,
 *    KEIN Sofort-Totenschaedel, kein defeated, keine Bedingung "Tot").
 *  - Die Todesprobe wird je Zug zum Zugbeginn angefordert: updateCombat-
 *    Takt postet EINE Aufforderungs-Karte mit Button (Dedup je Takt,
 *    nur aktiver GM), der Klick oeffnet den normalen Todesprobe-Dialog
 *    (prepareRollDeathTest, Spieler ODER SL, kein Verbrauchs-Flag).
 *  - Heilung ueber 0 stabilisiert: Sterbend/Overlay + Tot-Bedingung
 *    werden entfernt, Todesproben-Marker (nbrOfFailedDeathRoll)
 *    zurueckgesetzt, EINE Info-Zeile (CHAT.STABILIZED).
 *  - Todesproben-Ausgaenge (roll.js): 1 = aufwachen (Sterbend weg),
 *    20 oder 3 Fehlschlaege = tot (Sterbend gegen Tot-Overlay getauscht).
 *  - NPCs/Monster sterben UNVERAENDERT sofort (Bestandsschutz A25 F11).
 *  - Fix 4a: Das Bonus-Feld des Alternativen Schadens ist im Dialog
 *    eine EIGENE Zeile unter der Checkbox-Zeile (beide Designs).
 *  - GM-Karte: Alternativer Schaden / Eigenschafts-Heilung bekommen
 *    eigene Bullets (symbcomms.js attributeChange-Zweig).
 *
 * Muster: statische Anker (Stil gm-apply-guard/geistform), nur die
 * config.js-Registry wird behavioral gegen die echten Exporte geprueft
 * (hooks.js/roll.js/item.js/symbcomms.js sind im Harness nicht ladbar).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");
const hooksJs = readSrc("script", "common", "hooks.js");
const rollJs = readSrc("script", "common", "roll.js");
const itemJs = readSrc("script", "common", "item.js");
const commsJs = readSrc("script", "common", "symbcomms.js");
const configJs = readSrc("script", "common", "config.js");
const dialogHbs = readSrc("template", "chat", "dialog.hbs");
const dialogModernHbs = readSrc("template", "chat", "dialog-modern.hbs");
/*_v1.4: Todeskarte (rig-Zeile) und Resize-CSS:*/
const deathHbs = readSrc("template", "chat", "death.hbs");
const symbaroumCss = readSrc("css", "symbaroum.css");
const deJson = JSON.parse(readSrc("lang", "de.json"));
const enJson = JSON.parse(readSrc("lang", "en.json"));
/*_lang/*.json fuehrt die Keys FLAT (ausgeschrieben mit Punkt) im Root-Objekt:*/
const lookup = (dict, key) => dict[key];

describe("config.js: Bedingung Sterbend (Condition dying)", () => {
	it("Registry-Eintrag dying existiert mit Label/Name CONDITION.DYING und Core-Icon", () => {
		const entries = SYMBAROUM.systemConditionEffects;
		const dying = entries.filter((e) => e.id === "dying");
		expect(dying).toHaveLength(1);
		expect(dying[0].label).toBe("CONDITION.DYING");
		expect(dying[0].name).toBe("CONDITION.DYING");
		expect(dying[0].icon).toBe("icons/svg/unconscious.svg");
	});
	it("dying sitzt NACH dazed (Nachbarschaft im Quellcode erhalten)", () => {
		const dazedIdx = configJs.indexOf('id: "dazed"');
		const dyingIdx = configJs.indexOf('id: "dying"');
		expect(dazedIdx).toBeGreaterThan(-1);
		expect(dyingIdx).toBeGreaterThan(dazedIdx);
	});
});

describe("hooks.js: updateCombat-Takt (Todesproben-Aufforderung je Zug)", () => {
	it("Hook ist registriert und gate-t NUR SC mit Bedingung Sterbend", () => {
		/*_Der A28-DoT-Hook feuert ebenfalls auf updateCombat - der Sterbend-
		  Takt ist die Registration unmittelbar VOR dem sterbend-Set:*/
		const seenSetIdx = hooksJs.indexOf("const sterbendDeathRequestSeen = new Set();");
		const regIdx = hooksJs.lastIndexOf("Hooks.on('updateCombat'", seenSetIdx);
		expect(seenSetIdx).toBeGreaterThan(-1);
		expect(regIdx).toBeGreaterThan(-1);
		expect(regIdx).toBeLessThan(seenSetIdx);
		const block = hooksJs.slice(regIdx, seenSetIdx + 400);
		expect(block).toContain("game.user.isActiveGM");
		expect(block).toContain("'turn' in changed");
		expect(block).toContain("'round' in changed");
		expect(block).toContain("actor.type !== 'player'");
		expect(block).toContain("actor.hasCondition?.('dying')");
		/*_Gate-Reihenfolge: aktiver GM zuerst, dann Takt, dann SC+Sterbend:*/
		expect(block.indexOf("game.user.isActiveGM")).toBeLessThan(block.indexOf("'turn' in changed"));
		expect(block.indexOf("actor.type !== 'player'")).toBeLessThan(block.indexOf("hasCondition?.('dying')"));
	});
	it("Dedup je Takt: seenKey aus combat/round/turn, Set-Abfrage VOR dem Posten", () => {
		const seenIdx = hooksJs.indexOf("sterbendDeathRequestSeen.has(seenKey)");
		expect(seenIdx).toBeGreaterThan(-1);
		expect(hooksJs).toContain("const sterbendDeathRequestSeen = new Set();");
		expect(hooksJs).toContain("${combat.id}:${combat.round}:${combat.turn}");
		const block = hooksJs.slice(seenIdx - 200, seenIdx + 200);
		expect(block.indexOf(".has(seenKey)")).toBeGreaterThan(-1);
		expect(block.indexOf(".add(seenKey)")).toBeGreaterThan(-1);
		expect(block.indexOf(".has(seenKey)")).toBeLessThan(block.indexOf(".add(seenKey)"));
	});
	it("Aufforderungs-Karte: DEATH_REQUEST-Text + Button mit Actor-ID + Button-Label", () => {
		const reqIdx = hooksJs.indexOf("CHAT.DEATH_REQUEST'");
		expect(reqIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(reqIdx, reqIdx + 500);
		expect(block).toContain('<button class="death-test-request"');
		expect(block).toContain("data-actor-id=\"${actor.id}\"");
		expect(block).toContain("CHAT.DEATH_REQUEST_BUTTON");
	});
});

describe("hooks.js: Klick-Handler fuer die Todesproben-Aufforderung", () => {
	it("renderChatMessageHTML-Handler sitzt VOR dem GM-Anwenden-Hook", () => {
		const firstIdx = hooksJs.indexOf("Hooks.on('renderChatMessageHTML'");
		const secondIdx = hooksJs.indexOf("Hooks.on('renderChatMessageHTML'", firstIdx + 1);
		expect(firstIdx).toBeGreaterThan(-1);
		expect(secondIdx).toBeGreaterThan(firstIdx);
		const firstBlock = hooksJs.slice(firstIdx, secondIdx);
		expect(firstBlock).toContain("button.death-test-request");
	});
	it("Klick laeuft ueber prepareRollDeathTest (Import ohne Zirkel), KEIN Verbrauchs-Flag", () => {
		expect(hooksJs).toContain("import { prepareRollDeathTest } from './dialog.js'");
		const btnIdx = hooksJs.indexOf("btn.dataset.actorId");
		expect(btnIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(btnIdx, btnIdx + 300);
		expect(block).toContain("prepareRollDeathTest(actor)");
		/*_Muster gm-apply-guard: keine Seen-/InFlight-Buchung im Klick-Pfad:*/
		expect(block).not.toContain("Seen");
		expect(block).not.toContain("InFlight");
	});
});

describe("roll.js: Todesproben-Ausgaenge an der Bedingung Sterbend", () => {
	it("Nur mit Bedingung Sterbend greift der Ausgangs-Block (Bestandsschutz)", () => {
		const gateIdx = rollJs.indexOf("actor.hasCondition?.('dying')");
		expect(gateIdx).toBeGreaterThan(-1);
		expect(rollJs).toContain("isCriticalSuccess");
		expect(rollJs).toContain("isCriticalFailure");
	});
	it("Kritischer Erfolg (1): Sterbend wird entfernt - der Charakter waechst auf", () => {
		const gateIdx = rollJs.indexOf("actor.hasCondition?.('dying')");
		const block = rollJs.slice(gateIdx, gateIdx + 700);
		const succIdx = block.indexOf("if (isCriticalSuccess)");
		expect(succIdx).toBeGreaterThan(-1);
		const succBlock = block.slice(succIdx, block.indexOf("} else if (isCriticalFailure)"));
		expect(succBlock).toContain("await actor.removeCondition('dying')");
	});
	it("20 oder 3 Fehlschlaege: Sterbend raus, Tot-Overlay inline rein", () => {
		const failIdx = rollJs.indexOf("} else if (isCriticalFailure)");
		expect(failIdx).toBeGreaterThan(-1);
		const block = rollJs.slice(failIdx, failIdx + 700);
		expect(block).toContain("await actor.removeCondition('dying')");
		expect(block).toContain("statuses.has('dead')");
		expect(block).toContain("toggleStatusEffect('dead', { active: true, overlay: true })");
		/*_Inline-Stil bewusst OHNE applyDeadOverlay (kein Zirkelbezug):*/
		expect(block).not.toContain("applyDeadOverlay");
	});
});

describe("item.js: Zaehigkeits-Sterbebloecke (Angriff + Widerstandsprobe)", () => {
	it("BEIDE Bloecke: bei Alternativem Schaden komplett stumm (2 Marker)", () => {
		const first = itemJs.indexOf("stumm: kein targetDies");
		const second = itemJs.indexOf("stumm: kein targetDies", first + 1);
		expect(first).toBeGreaterThan(-1);
		expect(second).toBeGreaterThan(first);
		expect(itemJs.indexOf("stumm: kein targetDies", second + 1)).toBe(-1);
		for (const idx of [first, second]) {
			const block = itemJs.slice(idx - 400, idx + 200);
			expect(block).toContain("functionStuff.isAlternativeDamage");
		}
	});
	it("Beide Bloecke: SC-Ziel im Normalangriff NUR targetDies + DYING-Text (kein Overlay)", () => {
		let from = 0;
		for (let i = 0; i < 2; i++) {
			const scIdx = itemJs.indexOf('else if (functionStuff.targetData.actor?.type === "player")', from);
			expect(scIdx).toBeGreaterThan(-1);
			const block = itemJs.slice(scIdx, itemJs.indexOf("} else {", scIdx));
			expect(block).toContain("targetDies = true");
			expect(block).toContain("COMBAT.CHAT_DAMAGE_DYING");
			expect(block).not.toContain("defeated");
			expect(block).not.toContain("addEffect");
			from = scIdx + 1;
		}
	});
	it("Bestandsschutz: NPC-Zweig beider Bloecke unveraendert (defeated/Overlay, A25 F11)", () => {
		expect(itemJs).toContain("A25 F11: Foundry V14 API");
		expect(itemJs).toContain("getCombatantsByToken");
		let from = 0;
		for (let i = 0; i < 2; i++) {
			const npcIdx = itemJs.indexOf("defeated: true", from);
			expect(npcIdx).toBeGreaterThan(-1);
			from = npcIdx + 1;
		}
	});
});

describe("hooks.js: toughnessChange-Pfad (Zaehigkeit 0 und Stabilisierung)", () => {
	it("Zaehigkeit 0: Karte danach NPC sofort tot, SC nur Sterbend-Condition", () => {
		const gateIdx = hooksJs.indexOf("newToughness === 0 && oldToughness > 0");
		expect(gateIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(gateIdx, gateIdx + 2200);
		expect(block).toContain("COMBAT.CHAT_DAMAGE_DYING");
		const npcGate = block.indexOf('if (actor.type !== "player")');
		expect(npcGate).toBeGreaterThan(-1);
		const npcBlock = block.slice(npcGate, block.indexOf("} else {", npcGate));
		expect(npcBlock).toContain("applyDeadOverlay(actor)");
		const scBlock = block.slice(block.indexOf("} else {", npcGate), npcGate + 2200);
		expect(scBlock).toContain('await actor.addCondition("dying")');
		expect(scBlock).not.toContain("applyDeadOverlay");
	});
	it("Heilung ueber 0 stabilisiert: Sterbend weg, Marker-Reset, EINE Info-Zeile", () => {
		const stabIdx = hooksJs.indexOf("sterbendStabilized");
		expect(stabIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(stabIdx, stabIdx + 1400);
		expect(block).toContain('removeCondition("dying")');
		expect(block).toContain("'system.nbrOfFailedDeathRoll': 0");
		/*_Einheitliche Info (kein Doppel-Post je Zweig):*/
		expect(block.match(/CHAT\.STABILIZED/g)).toHaveLength(1);
		expect(block).toContain("sterbendStabilized = true");
	});
});

describe("hooks.js: attributeChange-Pfad (Eigenschaft 0 und Revert)", () => {
	it("Eigenschaft 0: NPC sofort tot (Karte + Overlay), SC Sterbend-Karte + Condition", () => {
		const drainedIdx = hooksJs.indexOf("COMBAT.CHAT_ATTRIBUTE_DRAINED");
		expect(drainedIdx).toBeGreaterThan(-1);
		/*_Gate liegt VOR der NPC-Karte (NPC-Zweig zuerst):*/
		const npcGateAbs = hooksJs.lastIndexOf('if (actor.type !== "player")', drainedIdx);
		expect(npcGateAbs).toBeGreaterThan(-1);
		expect(npcGateAbs).toBeLessThan(drainedIdx);
		const block = hooksJs.slice(npcGateAbs, drainedIdx + 1600);
		const npcGate = npcGateAbs - npcGateAbs;
		const scIdx = block.indexOf("COMBAT.CHAT_ATTRIBUTE_DYING");
		expect(scIdx).toBeGreaterThan(npcGate);
		expect(block.slice(npcGate, block.indexOf("} else {", npcGate))).toContain("applyDeadOverlay(actor)");
		const scBlock = block.slice(scIdx, scIdx + 500);
		expect(scBlock).toContain('await actor.addCondition("dying")');
		expect(scBlock).not.toContain("applyDeadOverlay");
	});
	it("C.2-Revert: Heilung ueber 0 hebt Sterbend UND Tot samt Overlay auf", () => {
		const revertIdx = hooksJs.indexOf("flagData.attributeChange > 0");
		expect(revertIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(revertIdx, revertIdx + 1400);
		const dyingBranch = block.slice(block.indexOf('hasCondition?.("dying")'), block.indexOf('} else if (actor.hasCondition?.("dead"))'));
		expect(dyingBranch).toContain('removeCondition("dying")');
		expect(dyingBranch).toContain('"system.nbrOfFailedDeathRoll": 0');
		expect(dyingBranch).toContain("CHAT.STABILIZED");
		const deadBranch = block.slice(block.indexOf('} else if (actor.hasCondition?.("dead"))'));
		expect(deadBranch).toContain("removeDeadOverlay(actor)");
		expect(deadBranch).toContain("CHAT.STABILIZED");
	});
	it("Helfer removeDeadOverlay existiert (loescht ALLE dead-Effekte)", () => {
		const applyIdx = hooksJs.indexOf("async function applyDeadOverlay");
		const rmIdx = hooksJs.indexOf("async function removeDeadOverlay");
		expect(applyIdx).toBeGreaterThan(-1);
		expect(rmIdx).toBeGreaterThan(applyIdx);
		const block = hooksJs.slice(rmIdx, rmIdx + 500);
		expect(block).toContain("statuses.has('dead')");
	});
});

describe("symbcomms.js: GM-Karten-Bullets fuer Alternativen Schaden (Fix B)", () => {
	it("gmCardToken wird aus flagData.tokenId aufgeloest (Name + Actor aus dem Token)", () => {
		const tokIdx = commsJs.indexOf("const gmCardToken = flagData.tokenId");
		expect(tokIdx).toBeGreaterThan(-1);
		expect(commsJs).toContain("gmCardToken?.name");
		expect(commsJs).toContain("gmCardToken?.actor");
	});
	it("attributeChange-Zweig: Label ueber getAttributeLabel, Schaden/Heilung getrennt", () => {
		const branchIdx = commsJs.indexOf("flagData.attributeChange != null");
		expect(branchIdx).toBeGreaterThan(-1);
		const block = commsJs.slice(branchIdx, branchIdx + 1400);
		expect(block).toContain("game.symbaroum.api.getAttributeLabel");
		expect(block).toContain("AOE.GMCARD_ATTRIBUTE_DAMAGE");
		expect(block).toContain("AOE.GMCARD_ATTRIBUTE_HEALING");
		expect(block).toContain('value < 0 ? "AOE.GMCARD_ATTRIBUTE_DAMAGE" : "AOE.GMCARD_ATTRIBUTE_HEALING"');
		expect(block).toContain("Math.abs(value)");
	});
});

describe("i18n: die 7 neuen v1.2-Keys (Paritaet de/en)", () => {
	const NEW_KEYS = [
		"CONDITION.DYING",
		"COMBAT.CHAT_ATTRIBUTE_DYING",
		"CHAT.DEATH_REQUEST",
		"CHAT.DEATH_REQUEST_BUTTON",
		"MACRO.ALTDMG_DYING",
		"AOE.GMCARD_ATTRIBUTE_DAMAGE",
		"AOE.GMCARD_ATTRIBUTE_HEALING",
	];
	it("Alle 7 Keys existieren in de.json UND en.json mit nicht-leerem Wert", () => {
		for (const key of NEW_KEYS) {
			const de = lookup(deJson, key);
			const en = lookup(enJson, key);
			expect(de).toBeTruthy();
			expect(en).toBeTruthy();
		}
	});
	it("Bestandsschutz: CHAT.STABILIZED existiert weiterhin in beiden Sprachen", () => {
		expect(lookup(deJson, "CHAT.STABILIZED")).toBeTruthy();
		expect(lookup(enJson, "CHAT.STABILIZED")).toBeTruthy();
	});
});

describe("Dialog-Layout v1.2 (Fix 4a, beide Designs)", () => {
	it("dialog.hbs: Bonus-Feld ist EIGENE advantage-Zeile NACH der unveraenderten Checkbox-Zeile", () => {
		const bonusIdx = dialogHbs.indexOf('class="advantage altdmg-bonus-line"');
		expect(bonusIdx).toBeGreaterThan(-1);
		const line = dialogHbs.slice(bonusIdx - 30, dialogHbs.indexOf("{{/if}}", bonusIdx));
		expect(line).toContain('class="lblfavour"');
		expect(line).toContain("DIALOG.ALTDAMAGE_BONUS");
		expect(line).toContain('class="altdmgbonus-input"');
		/*_Eigenstaendige Zeile: kein packageInfo im Bonus-Block:*/
		expect(line).not.toContain("packageInfo");
		const checkboxIdx = dialogHbs.indexOf('class="checkbox"', bonusIdx - 2500);
		expect(checkboxIdx).toBeGreaterThan(-1);
		expect(checkboxIdx).toBeLessThan(bonusIdx);
	});
	it("dialog-modern.hbs: Bonus-Feld ist EIGENE Zeile NACH der Checkbox-Zeile (im v1.3-Rahmen)", () => {
		const bonusIdx = dialogModernHbs.indexOf('class="m-roll-check m-altdmg-bonus-line"');
		expect(bonusIdx).toBeGreaterThan(-1);
		/*_v1.3 (Rudolfs 7-Befund, Testrunde v1.2.1): Die Bonus-Zeile lebt
		   jetzt INNERHALB des m-ability-frame-Rahmens - als Zeilen-Ende
		   fuer den Block-Schnitt gilt der schliessende </div> der Zeile
		   (das naechste {{/if}} gehoert erst dem else-Zweig):*/
		const line = dialogModernHbs.slice(bonusIdx, dialogModernHbs.indexOf("</div>", bonusIdx));
		expect(line).toContain("DIALOG.ALTDAMAGE_BONUS");
		expect(line).toContain('class="altdmgbonus-input"');
		expect(line).toContain("min-width: 0");
		expect(line).not.toContain('class="checkbox"');
		const checkboxIdx = dialogModernHbs.indexOf('class="checkbox"', bonusIdx - 2500);
		expect(checkboxIdx).toBeGreaterThan(-1);
		expect(checkboxIdx).toBeLessThan(bonusIdx);
		const containerCloseIdx = dialogModernHbs.indexOf("</div>", checkboxIdx);
		expect(containerCloseIdx).toBeGreaterThan(-1);
		expect(containerCloseIdx).toBeLessThan(bonusIdx);
	});
});

describe("v1.2.1-Fixes (Testrunde v1.2: B1 Typ-Fix, B2 Layout, R1 Altstellen, R2 DoT-Pfad)", () => {
	it("B1/LERNWEIS: template.json kennt NUR player/monster - gepruefte Typen muessen existieren", () => {
		const templateJson = JSON.parse(readSrc("template.json"));
		const actorTypes = templateJson.Actor.types ?? [];
		expect(actorTypes).toContain("player");
		expect(actorTypes).toContain("monster");
		expect(actorTypes).not.toContain("character");
	});
	it("B1: keine gequoteten 'character'-Gates mehr in item.js/hooks.js/macro.js (alle Gates auf player)", () => {
		const macroJs = readSrc("script", "common", "macro.js");
		expect(itemJs).not.toContain('"character"');
		expect(itemJs).not.toContain("'character'");
		expect(hooksJs).not.toContain('"character"');
		expect(hooksJs).not.toContain("'character'");
		expect(macroJs).not.toContain('"character"');
		expect(macroJs).not.toContain("'character'");
		/*_Kanonischer Typ am Gate (Bestandsvorbild hooks.js 793):*/
		expect(hooksJs.indexOf("if (actor.type !== \"player\") {")).toBeGreaterThan(-1);
		expect(macroJs.indexOf('if (actor.type !== "player") {')).toBeGreaterThan(-1);
		/*_Beide v1.2-Sterbebloecke in item.js gate-geflipt (SC-Zweig player):*/
		expect(itemJs.split('targetData.actor?.type === "player"').length - 1).toBe(2);
	});
	it("R2: DoT-/Zugende-Todespfad mit SC-Gate (player -> Sterbend, NPC -> Overlay)", () => {
		const tickIdx = hooksJs.indexOf("updateData['system.health.toughness.value'] === 0 && oldToughness > 0");
		expect(tickIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(tickIdx, tickIdx + 1400);
		expect(block).toContain("COMBAT.CHAT_DAMAGE_DYING");
		expect(block).toContain("actor.type === 'player'");
		expect(block).toContain("addCondition('dying')");
		expect(block).toContain("applyDeadOverlay(actor)");
		expect(block.indexOf("actor.type === 'player'")).toBeLessThan(block.indexOf("applyDeadOverlay"));
	});
	it("R1: fuenf Bestandsstellen auf player (Feuerseele 3x, Sturz-Dialog + Ruestung, MM2 Rammen)", () => {
		expect(itemJs).toContain('sourceActor?.type === "player" || targetActor?.type === "monster"');
		expect(itemJs).toContain('if (actor.type === "player") addCandidate(actor);');
		const fallIdx = itemJs.indexOf("Fallschaden-Ruestungsformel");
		const fallBlock = itemJs.slice(fallIdx - 600, fallIdx + 400);
		expect(fallBlock).toContain('actor.type === "player"');
		const masterIdx = itemJs.indexOf("POWER_FIRESOUL.CHAT_PROTECTION");
		const masterBlock = itemJs.slice(masterIdx - 800, masterIdx + 200);
		expect(masterBlock).toContain('targetActor?.type === "player"');
		const dotIdx = hooksJs.indexOf("firesoulActiveLevel(actor)");
		const dotBlock = hooksJs.slice(dotIdx, dotIdx + 900);
		expect(dotBlock).toContain("actor.type === 'player'");
		const rammenIdx = hooksJs.indexOf("MM-Paket 2: Rammen-Ruestungsformel");
		const rammenBlock = hooksJs.slice(rammenIdx - 800, rammenIdx + 400);
		expect(rammenBlock).toContain("victimActor.type === 'player'");
	});
});

describe("v1.3-Fixes (Testrunde v1.2.1: 5a/5b ReferenceError, 5c Weltzeit-Aufforderung, 7 Rahmen)", () => {
	it("5a/5b: isCriticalFailure ist DEKLARIERT (QA-Gate nach dem F12-Befund, Nacktbezeichner-Verbot)", () => {
		/*_Rudolfs Konsolenbeweis "roll.js:278 ReferenceError: isCriticalFailure
		  is not defined": In v1.2 war isCriticalFailure nur eine rollData-
		  EIGENSCHAFT, der Sterbend-Block las den nackten Bezeichner - nur
		  der Wurf-1-Zweig lief, jede andere Todesprobe warf. Ab v1.3 ist
		  der Wert eine echte Variable VOR rollData; beide Leser nutzen
		  dieselbe (Deklarations-Check statt Ausfuehrungstest, da roll.js
		  im Harness nicht ladbar ist - Lernweis 02.12.).*/
		const declIdx = rollJs.indexOf("const isCriticalFailure = deathTotal === 20 || nbrOfFailedDeathRoll >= 3;");
		expect(declIdx).toBeGreaterThan(-1);
		/*_Deklaration ist das erste Vorkommen AUSSERHALB von Kommentaren
		  (Kommentar-Nennungen wie im v1.3-Hinweis oben sind harmlos; ein
		  nackter Leser VOR der Deklaration waere der v1.2-Fehler):*/
		const codeOnly = rollJs.replace(/\/\*[\s\S]*?\*\//g, "");
		const firstIdx = codeOnly.indexOf("isCriticalFailure");
		expect(firstIdx).toBeGreaterThan(-1);
		expect(codeOnly.slice(firstIdx - 40, firstIdx + 100)).toContain("const isCriticalFailure = deathTotal === 20 || nbrOfFailedDeathRoll >= 3;");
		const rollDataIdx = rollJs.indexOf("isCriticalFailure: isCriticalFailure,");
		expect(rollDataIdx).toBeGreaterThan(-1);
		const blockIdx = rollJs.indexOf("} else if (isCriticalFailure)");
		expect(blockIdx).toBeGreaterThan(-1);
		/*_Reihenfolge: Deklaration VOR rollData VOR dem Ausgangs-Block:*/
		expect(declIdx).toBeLessThan(rollDataIdx);
		expect(declIdx).toBeLessThan(blockIdx);
	});
	it("5c: Weltzeit-Hook registriert, Kampf gewinnt Frueh-Return, Setting-Gate und Marke wie A28", () => {
		const hookIdx = hooksJs.indexOf("Hooks.on('updateWorldTime'", hooksJs.indexOf("const sterbendWorldTimeRequestSeen = new Set();"));
		expect(hookIdx).toBeGreaterThan(-1);
		const block = hooksJs.slice(hookIdx, hookIdx + 1200);
		/*_Gate-Reihenfolge: aktiver GM -> aktiver Kampf -> Setting > 0 -> Marke -> Akteur-Sweep:*/
		expect(block.indexOf("game.user.isActiveGM")).toBeGreaterThan(-1);
		expect(block.indexOf("game.combat?.active")).toBeGreaterThan(block.indexOf("game.user.isActiveGM"));
		expect(block.indexOf("dotWorldTimeRoundMinutes")).toBeGreaterThan(block.indexOf("game.combat?.active"));
		expect(block).toContain("if (minutes <= 0) return;");
		expect(block).toContain("Math.floor(Number(worldTime ?? 0) / (minutes * 60))");
		expect(block).toContain("for (const actor of game.actors ?? [])");
		expect(block).toContain("actor.type !== 'player'");
		expect(block).toContain("actor.hasCondition?.('dying')");
		/*_Dedup Marke+Actor mit In-Memory-Set (Muster Kampf-Takt), has VOR add:*/
		expect(block).toContain("`weltzeit:${mark}:${actor.id}`");
		expect(block.indexOf("sterbendWorldTimeRequestSeen.has(seenKey)")).toBeGreaterThan(-1);
		expect(block.indexOf("sterbendWorldTimeRequestSeen.has(seenKey)")).toBeLessThan(block.indexOf("sterbendWorldTimeRequestSeen.add(seenKey)"));
	});
	it("5c: beide Takte posten ueber DIESELBE Karten-Factory (GLEICHER Text, Rudolfs Entscheidung)", () => {
		expect(hooksJs).toContain("async function sterbendPostDeathRequestCard(actor, deathName)");
		const factoryIdx = hooksJs.indexOf("async function sterbendPostDeathRequestCard");
		const factoryBlock = hooksJs.slice(factoryIdx, factoryIdx + 700);
		expect(factoryBlock).toContain("CHAT.DEATH_REQUEST'");
		expect(factoryBlock).toContain('<button class="death-test-request"');
		expect(factoryBlock).toContain("CHAT.DEATH_REQUEST_BUTTON");
		/*_Beide Hook-Rufer (Kampf-Takt + Weltzeit-Takt):*/
		expect(hooksJs.split("await sterbendPostDeathRequestCard(actor, deathName);").length - 1).toBe(2);
		/*_Kein zweiter inline-Kartenbau mehr: das Karten-Text-Literal
		  existiert nur noch EINMAL, und zwar in der Factory (eine Quelle,
		  keine Drift zwischen Kampf- und Weltzeit-Takt):*/
		expect(hooksJs.split("CHAT.DEATH_REQUEST'").length - 1).toBe(1);
	});
	it("7: MODERN - beide Alternativ-Schaden-Zeilen in EINEM m-ability-frame mit Merkmal-Legende", () => {
		const ifIdx = dialogModernHbs.indexOf("{{#if package.mm1AltDmgBonus}}");
		expect(ifIdx).toBeGreaterThan(-1);
		const elseIdx = dialogModernHbs.indexOf("{{else}}", ifIdx);
		expect(elseIdx).toBeGreaterThan(ifIdx);
		const frameBlock = dialogModernHbs.slice(ifIdx, elseIdx);
		/*_Rahmen-Muster der Radio-Pakete: fieldset + legend mit Merkmal-Label:*/
		expect(frameBlock).toContain('<fieldset class="m-ability-frame">');
		expect(frameBlock).toContain('<legend class="m-ability-label">{{package.label}}</legend>');
		/*_Zeile 1 = Checkbox-Zeile MIT Label, Zeile 2 = Bonus-Zeile:*/
		const checkboxIdx = frameBlock.indexOf('class="checkbox"');
		const bonusIdx = frameBlock.indexOf('m-altdmg-bonus-line');
		expect(checkboxIdx).toBeGreaterThan(-1);
		expect(bonusIdx).toBeGreaterThan(checkboxIdx);
		/*_Else-Zweig: Pakete OHNE Bonusfeld unveraendert (freeattack-suppress bleibt):*/
		const elseBlock = dialogModernHbs.slice(elseIdx, dialogModernHbs.indexOf("{{/if}}", elseIdx));
		expect(elseBlock).toContain("freeattack-suppress");
		expect(elseBlock).not.toContain("m-ability-frame");
	});
});

describe("v1.4-Fixes (Testrunde v1.3: /rig fuer Todesproben, Heil-auf-1-max-Regel, Resize-CSS)", () => {
	it("v1.4 rig: rollDeathTest verzehrt riggedDie NACH dem echten Wurf, VOR allen Auswertungen", () => {
		/*_Rudolfs 5-Entscheid: Wurf 1/20 und 3-Fehlschlaege live testbar machen.
		  Der Verzehr folgt dem S3-Muster (doBaseRoll), alle Ausgaenge
		  (Erfolg, Wurf 1, isCriticalFailure) laufen auf dem erzwungenen Wert:*/
		const forcedIdx = rollJs.indexOf("const forcedDeath = Number(game.symbaroum?.riggedDie) || 0;");
		expect(forcedIdx).toBeGreaterThan(-1);
		/*_v1.4.1: Roll#total hat nur einen Getter (Rudolfs F12-Beweis),
		  der erzwungene Wert liegt auf der Lokalvariable deathTotal,
		  die Roll-Instanz wird nicht mehr angeschrieben:*/
		const localIdx = rollJs.indexOf("let deathTotal = death.total;");
		expect(localIdx).toBeGreaterThan(-1);
		expect(localIdx).toBeLessThan(forcedIdx);
		const totalIdx = rollJs.indexOf("deathTotal = forcedDeath;");
		expect(totalIdx).toBeGreaterThan(forcedIdx);
		expect(rollJs).not.toContain("death.total = forcedDeath;");
		expect(totalIdx).toBeLessThan(rollJs.indexOf("let hasSucceed = deathTotal <= 10+modifier;"));
		expect(rollJs).toContain("let isCriticalSuccess = deathTotal <= (1+finalMod);");
		expect(rollJs).toContain("diceResult: deathTotal, dicesResult: dicesResult});");
		expect(totalIdx).toBeLessThan(rollJs.indexOf("const isCriticalFailure = deathTotal === 20 || nbrOfFailedDeathRoll >= 3;"));
		/*_rollData traegt den Wert fuer die Test-Rig-Zeile der Todeskarte,
		  der Bezeichner kommt genau 3x vor (Deklaration, Zuweisung, rollData):*/
		expect(rollJs.split("riggedDeath").length - 1).toBe(3);
		/*_Erholungswurf bei Wurf 1 bleibt UNRIGGED - zwischen dem
		  isCriticalSuccess-Block und der Heilung steht kein Verzehr:*/
		const critIdx = rollJs.indexOf("if (isCriticalSuccess) {");
		/*_Ab critIdx suchen: der Name taucht schon im v1.4-Kommentar
		  oberhalb des Blocks auf (erstes indexOf waere der Kommentar):*/
		const healIdx = rollJs.indexOf("baseHealDeathRollRecovery", critIdx);
		expect(healIdx).toBeGreaterThan(critIdx);
		expect(rollJs.slice(critIdx, healIdx)).not.toContain("riggedDie");
	});
	it("v1.4 death.hbs: Test-Rig-Zeile (RIG.CHAT_LINE) zwischen Modlabel und Wurf-Anzeige, Key de+en vorhanden", () => {
		const rigIdx = deathHbs.indexOf("{{#if rigged}}");
		expect(rigIdx).toBeGreaterThan(-1);
		expect(deathHbs.indexOf('{{localize "RIG.CHAT_LINE" value=rigged}}')).toBeGreaterThan(rigIdx);
		/*_Reihenfolge: nach dem Gunst-Etikett, vor dem Wurf-Ergebnis:*/
		expect(rigIdx).toBeGreaterThan(deathHbs.indexOf("{{#if deathModLabel}}"));
		expect(rigIdx).toBeLessThan(deathHbs.indexOf('<div class="dice-roll dice-total">'));
		/*_KEIN neuer i18n-Key - RIG.CHAT_LINE existiert bereits (S3):*/
		expect(lookup(deJson, "RIG.CHAT_LINE")).toBeDefined();
		expect(lookup(enJson, "RIG.CHAT_LINE")).toBeDefined();
	});
	it("v1.4 Heil-auf-1 (max-Regel): Zaehigkeit <= 0 bei Sterbenden springt auf mindestens 1", () => {
		/*_Rudolfs Heilprobe-Entscheid (max-Regel): max(1, alter Wert +
		  Heilbetrag) NUR bei Sterbenden mit Wert <= 0, VOR dem Update,
		  damit die Stabilisierung (> 0) immer greift:*/
		const gateIdx = hooksJs.indexOf("if (actor.hasCondition?.('dying') && oldToughness <= 0)");
		expect(gateIdx).toBeGreaterThan(-1);
		const jumpIdx = hooksJs.indexOf("newToughness = Math.max(1, newToughness);");
		expect(jumpIdx).toBeGreaterThan(gateIdx);
		expect(jumpIdx).toBeLessThan(hooksJs.indexOf("await actor.update({ 'system.health.toughness.value': newToughness });"));
		/*_Bestandsschutz: die 0-Klemme fuer Nicht-Sterbende bleibt:*/
		expect(hooksJs).toContain("Math.max(0, Math.min(actor.system.health.toughness.max, oldToughness + flagData.toughnessChange))");
	});
	it("v1.4 Heil-auf-1 (max-Regel): Eigenschafts-Total <= 0 trotz Heilung springt auf 1", () => {
		/*_Die Luecke: Eigenschafts-Totals duerfen negativ sein, kleine
		  Heilungen liessen den Charakter sonst trotz Erfolgs sterbend
		  (Revert-Gate verlangt total > 0). temporaryMod-Anpassung VOR dem
		  Update, dann greift die bestehende Stabilisierung:*/
		const gateIdx = hooksJs.indexOf("const beforeAttrTotal = Number(actor.system.attributes[flagData.attributeName]?.total ?? 0);");
		expect(gateIdx).toBeGreaterThan(-1);
		expect(hooksJs).toContain("const afterAttrTotal = beforeAttrTotal + flagData.attributeChange;");
		const adjustIdx = hooksJs.indexOf("newMod += 1 - afterAttrTotal;");
		expect(adjustIdx).toBeGreaterThan(gateIdx);
		expect(adjustIdx).toBeLessThan(hooksJs.indexOf("await actor.update({ [linkMod]: newMod });"));
	});
	it("v1.4 Resize-CSS: Dialog-Fensterinhalt scrollt wieder, Zeilenhoehen bleiben beim Resize stabil", () => {
		/*_Rudolfs 8-Entscheid (Gegenprobe: Basis-Defekt). Scroll-Fix nach
		  dem Item-Blatt-Rezept (7.2.8, fehlte fuer dialog.symb-dialog):*/
		const scrollIdx = symbaroumCss.indexOf("dialog.symb-dialog .window-content {");
		expect(scrollIdx).toBeGreaterThan(-1);
		expect(symbaroumCss.slice(scrollIdx, scrollIdx + 120)).toContain("overflow-y: auto;");
		/*_Der v1.4.1-Zeilen-Block (am CSS-Ende, ersetzt die v1.4-Regeln):
		  foundry2.css setzt flex-basis: 100% auf die Dialog-Kinder, erst
		  nach dem ersten Resize wirkt das - alle Direkt-Kinder bekommen
		  deswegen flex: 0 0 auto mit !important:*/
		expect(symbaroumCss.lastIndexOf("Geistform-Paket v1.4: Zeilen im modernen Wuerfeldialog")).toBe(-1);
		const rowIdx = symbaroumCss.lastIndexOf("Geistform-Paket v1.4.1: Alle Direkt-Kinder des modernen Wuerfeldialogs");
		expect(rowIdx).toBeGreaterThan(-1);
		const rowBlock = symbaroumCss.slice(rowIdx);
		expect(rowBlock).toContain("dialog.symb-dialog .symbaroum.modern-roll-dialog > * {");
		expect(rowBlock).toContain("flex: 0 0 auto !important;");
	});
});
