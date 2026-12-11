/**
 * KARTEN-SICHTBARKEIT Schritt 1 (Rudolfs Freigabe "Baue es" 11.12.2026,
 * Konzept Vault 10-Projekte/"Karten-Sichtbarkeit - Konzept.md").
 *
 * Sichert script/common/cardVisibility.js:
 *  - Aktionskarte: SL + Besitzer von Handelndem und Betroffenen; ist ein
 *    Beteiligter in der Reisegruppe, zusaetzlich alle Gruppen-Besitzer.
 *  - Hinweis: nur SL + Besitzer des Handelnden, ohne Gruppe.
 *  - Einstellung aus = keine Aenderung; vorhandene Empfaenger
 *    (Wurfmodus privat/blind/nur ich) bleiben stehen.
 *  - Anker: die Schritt-1-Stellen rufen den Helfer.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";

const travelGroup = { members: [] };
vi.mock("../../script/common/travel.js", () => ({
	getTravelGroup: () => travelGroup.members,
}));

const { cardAudience, applyCardAudience, hideForeignPlaceholder, CARD_KIND, CARD_VISIBILITY_SETTING } = await import("../../script/common/cardVisibility.js");

const readSrc = (...parts) => readFileSync(repoPath(...parts), "utf8");

const user = (id, isGM = false) => ({ id, isGM });
const actorOwnedBy = (id, ...ownerIds) => ({ id, documentName: "Actor", testUserPermission: (u, level) => level === "OWNER" && ownerIds.includes(u.id) });

describe("cardVisibility.js cardAudience", () => {
	const pcA = actorOwnedBy("pcA", "pA");
	const pcB = actorOwnedBy("pcB", "pB");
	const pcOutside = actorOwnedBy("pcX", "pX");
	const monster = actorOwnedBy("mon");
	beforeEach(() => {
		game.users = [user("gm", true), user("pA"), user("pB"), user("pX")];
		game.user = { id: "gm", isGM: true };
		travelGroup.members = [pcA, pcB];
	});
	it("Monster gegen Monster: nur SL", () => {
		expect(cardAudience({ actor: monster, affected: [actorOwnedBy("mon2")] })).toEqual(["gm"]);
	});
	it("Monster greift Gruppenmitglied an: SL + ganze Reisegruppe, nicht Fremde", () => {
		expect(cardAudience({ actor: monster, affected: [pcA] }).sort()).toEqual(["gm", "pA", "pB"]);
	});
	it("Charakter ausserhalb der Gruppe: SL + eigener Besitzer", () => {
		game.user = { id: "pX", isGM: false };
		expect(cardAudience({ actor: pcOutside, affected: [monster] }).sort()).toEqual(["gm", "pX"]);
	});
	it("Betroffener ausserhalb der Gruppe sieht die Karte eines Gruppenmitglieds", () => {
		game.user = { id: "pA", isGM: false };
		expect(cardAudience({ actor: pcA, affected: [pcOutside] }).sort()).toEqual(["gm", "pA", "pB", "pX"]);
	});
	it("Hinweis: nur SL + Besitzer des Handelnden, keine Gruppe", () => {
		game.user = { id: "pA", isGM: false };
		expect(cardAudience({ kind: CARD_KIND.HINT, actor: pcA }).sort()).toEqual(["gm", "pA"]);
	});
	it("Token und Placeable werden zum Akteur aufgeloest", () => {
		expect(cardAudience({ actor: monster, affected: [{ actor: pcA }, { document: { actor: pcB } }] }).sort()).toEqual(["gm", "pA", "pB"]);
	});
});

describe("cardVisibility.js applyCardAudience", () => {
	beforeEach(() => {
		game.users = [user("gm", true), user("pA")];
		game.user = { id: "gm", isGM: true };
		travelGroup.members = [];
		game.__testSettings.delete(`symbaroum.${CARD_VISIBILITY_SETTING}`);
		game.__testSettings.delete("core.messageMode");
		globalThis.ChatMessage = {
			applyMode: vi.fn((data, mode) => {
				if (mode === "self") data.whisper = [game.user.id];
				else if (mode === "gm" || mode === "blind") {
					if (!(data.whisper?.length > 0)) data.whisper = ["gm"];
					data.blind = mode === "blind";
				}
				return data;
			}),
		};
	});
	it("setzt Empfaenger bei offener Karte", () => {
		const data = applyCardAudience({ content: "x" }, { actor: actorOwnedBy("pcA", "pA") });
		expect(data.whisper.sort()).toEqual(["gm", "pA"]);
	});
	it("vorhandene Empfaenger (Wurfmodus) bleiben stehen", () => {
		const data = applyCardAudience({ whisper: ["gm"] }, { actor: actorOwnedBy("pcA", "pA") });
		expect(data.whisper).toEqual(["gm"]);
	});
	it("v1.1: Wurfmodus privat/blind/nur ich entscheidet Core, nicht die Gruppe", () => {
		for (const mode of ["gm", "blind", "self"]) {
			game.__testSettings.set("core.messageMode", mode);
			const data = applyCardAudience({ content: "x" }, { actor: actorOwnedBy("pcA", "pA") });
			expect(ChatMessage.applyMode).toHaveBeenLastCalledWith(data, mode);
			expect(data.whisper).toEqual(["gm"]);
			expect(data.whisper).not.toContain("pA");
		}
	});
	it("v1.1: privat wirkt auch bei abgeschalteter Einstellung", () => {
		game.__testSettings.set(`symbaroum.${CARD_VISIBILITY_SETTING}`, false);
		game.__testSettings.set("core.messageMode", "blind");
		const data = applyCardAudience({ content: "x" }, { actor: actorOwnedBy("pcA", "pA") });
		expect(data.blind).toBe(true);
	});
	it("Schritt 2: Blind setzt das blind-Flag auch bei schon gesetzten SL-Empfaengern", () => {
		game.__testSettings.set("core.messageMode", "blind");
		const data = applyCardAudience({ whisper: ["gm"] }, { actor: actorOwnedBy("pcA", "pA") });
		expect(ChatMessage.applyMode).toHaveBeenLastCalledWith(data, "blind");
		expect(data.blind).toBe(true);
	});
	it("Einstellung aus: Karte bleibt oeffentlich", () => {
		game.__testSettings.set(`symbaroum.${CARD_VISIBILITY_SETTING}`, false);
		const data = applyCardAudience({ content: "x" }, { actor: actorOwnedBy("pcA", "pA") });
		expect(data.whisper).toBeUndefined();
	});
});

describe("v1.1 verdeckte Platzhalter ausblenden", () => {
	beforeEach(() => {
		game.__testSettings.delete(`symbaroum.${CARD_VISIBILITY_SETTING}`);
		game.user = { id: "pB", isGM: false };
	});
	const msg = (extra) => ({ whisper: ["gm"], isAuthor: false, isContentVisible: false, ...extra });
	it("fremder verdeckter Wurf wird ausgeblendet", () => {
		expect(hideForeignPlaceholder(msg())).toBe(true);
	});
	it("eigener verdeckter Wurf, SL, lesbare oder oeffentliche Karten bleiben", () => {
		expect(hideForeignPlaceholder(msg({ isAuthor: true }))).toBe(false);
		expect(hideForeignPlaceholder(msg({ isContentVisible: true }))).toBe(false);
		expect(hideForeignPlaceholder(msg({ whisper: [] }))).toBe(false);
		game.user = { id: "gm", isGM: true };
		expect(hideForeignPlaceholder(msg())).toBe(false);
	});
	it("Einstellung aus: nichts ausblenden", () => {
		game.__testSettings.set(`symbaroum.${CARD_VISIBILITY_SETTING}`, false);
		expect(hideForeignPlaceholder(msg())).toBe(false);
	});
});

describe("Anker: Schritt-1-Stellen nutzen den Helfer", () => {
	it("v1.1: kein festes applyMode-public mehr an den Helfer-Stellen, Render-Haken registriert", () => {
		const item = readSrc("script", "common", "item.js");
		const roll = readSrc("script", "common", "roll.js");
		for (const src of [item, roll]) {
			expect(src).not.toMatch(/applyMode\(chatData, "public"\);\s*\/\* Karten-Sichtbarkeit/);
		}
		expect(item).toMatch(/ChatMessage\.applyMode\(chatData\);\s*if \(functionStuff\.gmOnlyChatResultNPC/);
		expect(readSrc("script", "common", "hooks.js")).toContain("registerCardVisibilityHooks();");
	});
	it("Welt-Einstellung wird in hooks.js registriert", () => {
		expect(readSrc("script", "common", "hooks.js")).toContain("registerCardVisibilitySetting();");
	});
	it("Kraefte und Angriffe (item.js) und Proben (roll.js)", () => {
		const item = readSrc("script", "common", "item.js");
		expect(item.match(/applyCardAudience\(chatData, \{ actor: functionStuff\.actor, affected: \[functionStuff\.targetData\?\.actor\] \}\);/g)).toHaveLength(3);
		expect(item).toContain("applyCardAudience(chatData, { actor: functionStuff.actor, affected: [targetData.actor] });");
		const roll = readSrc("script", "common", "roll.js");
		expect(roll).toContain("applyCardAudience(chatData, { actor, affected: [targetActor] });");
		expect(roll).toContain("applyCardAudience(chatData, { actor });");
	});
	it("Netz: Geschoss-Zaehler als eigener Hinweis, nicht mehr in der Ergebniskarte", () => {
		const item = readSrc("script", "common", "item.js");
		expect(item.match(/kind: CARD_KIND\.HINT, actor: attacker/g)).toHaveLength(4);
		expect(item).not.toMatch(/introLines: \[[^\]]*MASTER_THREADS/);
		expect(item.match(/webAudience\)\);/g)).toHaveLength(2);
	});
	it("AoE-Ergebnis, Endprobe und 'keine Ziele'-Hinweise", () => {
		const aoe = readSrc("script", "common", "aoe.js");
		expect(aoe).toContain("}, { actor: casterActor, affected: [tokenDoc?.actor] }));");
		expect(aoe).toContain("}, { kind: CARD_KIND.HINT, actor: casterActor }));");
		expect(readSrc("script", "common", "mm3.js")).toContain("}, { kind: CARD_KIND.HINT, actor: creatureActor }));");
		expect(readSrc("script", "common", "traitMental.js")).toContain("}, { kind: CARD_KIND.HINT, actor: creature }));");
	});
});

describe("Schritt 2 Anker: Zustands- und Ablaufmeldungen", () => {
	const files = ["hooks.js", "actor.js", "macro.js", "elixirs.js", "gathering.js", "brewing.js", "travel.js", "item.js", "roll.js"];
	it("kein festes applyMode-public mehr im System", () => {
		for (const f of files) {
			expect(readSrc("script", "common", f)).not.toMatch(/applyMode\(chatData, ['"]public['"]\)/);
		}
	});
	it("hooks.js: 21 Zustandsmeldungen + Rundenschaden-Karte + Todesproben-Aufforderung laufen ueber den Helfer", () => {
		const hooks = readSrc("script", "common", "hooks.js");
		expect(hooks.match(/\}, \{ actor \}\)\);/g)).toHaveLength(21);
		expect(hooks).toContain("applyCardAudience(chatData, { actor });");
		expect(hooks).toContain("}, { kind: CARD_KIND.HINT, actor }));");
	});
	it("actor.js, macro.js, Elixiere, Sammeln, Brauen, Reise", () => {
		expect(readSrc("script", "common", "actor.js")).toContain("}, { actor: this }));");
		const macro = readSrc("script", "common", "macro.js");
		expect(macro).toContain("}, { actor: token.actor }));");
		expect(macro.match(/\}, \{ actor \}\)\);/g)).toHaveLength(3);
		for (const f of ["elixirs.js", "gathering.js", "brewing.js"]) {
			expect(readSrc("script", "common", f)).toContain("applyCardAudience(chatData, { actor });");
		}
		expect(readSrc("script", "common", "travel.js")).toContain("applyCardAudience(chatData, { affected: getTravelGroup() });");
	});
});
