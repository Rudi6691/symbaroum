/**
 * Suite 5: "Natürliche Waffe" v1 (Rudolfs Baufreigabe 29.11.2026,
 * 6-Entscheidungs-Runde). Umsetzung nach den ENTSCHEIDUNGEN:
 *
 *  - (1) KALIBRIERUNG = RAW-LEITER 1W6/1W8/1W10 je Stufe 1/2/3
 *    (NSC-Festwerte 3/4/5 über npcFixedFromSides), NICHT die
 *    naturalWeaponSides-Präzedenz der Cross-Waffen (1W8/1W10/1W12).
 *  - (2) BESTANDSAUTOMAT ERSETZT: Merkmals-Zeile stufenautomatisch,
 *    Waffenlos bleibt nackt (keine Doppel-Kronen); der Bestandsautomat
 *    getItemModifierNaturalweapon ist in Ruhestand (dynamischer
 *    Dispatch, typeof-Gate).
 *  - (3) ZENTRALER HELFER isNaturalAttack: erkennt reference 'unarmed'
 *    UND 'naturalweapon' UND das EFFEKTIVE weaponReference (gepflegtes
 *    Feld gewinnt, sonst Kanonik-Default aus CROSS_WEAPON_TRAITS);
 *    MM1/MM2-Rider-Attach-Loops und die beiden Trait-Ketten feuern auf
 *    beide Zeilen.
 *  - (4) GESTALTWANDEL: Form (formLevel >= 2) erhöht die Merkmals-Zeile
 *    um eine Stufe zusätzlich (DiceUpgrade 2, Deckel 1W12 analog Klauen);
 *    Fehlt das Merkmal, bleibt der Bestandsschutz (Waffenlos-Upgrade).
 *  - (5) KANONIK-ATTRIBUT accurate wie das Waffenlos-Item.
 *  - (6) BEGLEITPUNKT LOOT-FILTER: additives GM-Feld system.notLootable
 *    (weapon/armor/trait, Default false, "true"-String gilt mit),
 *    KANONIK-VORKONFIGURATION (Cross-Merkmale deklarativ; Standard-Namen
 *    Waffenlos/Unarmed combat/Natürliche Waffe/Natural weapon bei
 *    reference 'unarmed'), Filter an Geben (player.js) und Loot
 *    (loot.js Entries + Claims); Kampfklaue bleibt LOOTBAR.
 *
 * Muster: armor-cross.spec.mjs (Proto-Actor gegen die echten
 * Produktmodule, repoPath statt import.meta.url-URLs).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";
import { SYMBAROUM } from "../../script/common/config.js";
import { SymbaroumActor } from "../../script/common/actor.js";
import { SymbaroumItem, isNaturalAttack, shapeshiftFormQualities } from "../../script/common/item.js";
import { getLootEntries, executeLootClaims } from "../../script/common/loot.js";

/* Mock-Lücken (Muster armor-cross): setup.mjs deckt i18n/settings/
   Hooks; diese Suite braucht die Waffen-Seite der combatMods-Sammlung
   und den system-Kontext des Marker-Lookups. */
game.symbaroum.config = SYMBAROUM;
game.symbaroum.htmlEscape = game.symbaroum.htmlEscape ?? ((text) => String(text));
game.symbaroum.error = game.symbaroum.error ?? (() => {});
game.system = game.system ?? { id: "symbaroum" };
foundry.utils.deepClone = foundry.utils.deepClone ?? ((data) => JSON.parse(JSON.stringify(data)));
/* Foundry-Erweiterung String.capitalize (dynamischer Dispatch in
   getItemModifiers baut "getItemModifier" + ref.capitalize()): */
String.prototype.capitalize =
	String.prototype.capitalize ??
	function () {
		return this.charAt(0).toUpperCase() + this.slice(1);
	};

/* -------------------------------------------- */
/*  Fixtures                                     */
/* -------------------------------------------- */

const ALL_ATTRIBUTES = () => ({
	accurate: { total: 10, label: "GE" },
	quick: { total: 10, label: "GE" },
	resolute: { total: 10, label: "EN" },
	strong: { total: 10, label: "ST" },
	persuasive: { total: 8, label: "CH" },
	vigilant: { total: 10, label: "WA" },
});

function makeProtoActor(items, system = {}, isPlayer = true) {
	const actor = Object.create(SymbaroumActor.prototype);
	actor.items = items;
	actor.system = {
		isPlayer,
		attributes: ALL_ATTRIBUTES(),
		bonus: { defense: 0 },
		...system,
	};
	return actor;
}

function makeTraitItem({
	id,
	name = "Natürliche Waffe",
	reference = "naturalweapon",
	level = 1,
	type = "trait",
	hasLevels = true,
	system = {},
}) {
	return {
		id,
		name,
		type,
		img: `systems/symbaroum/assets/traits/${reference}.webp`,
		isOwned: true,
		system: {
			reference,
			hasLevels,
			isWeapon: false,
			isArmor: false,
			crossFlag: "none",
			baseDamage: "",
			attribute: "",
			alternativeDamage: "none",
			qualities: {},
			bonus: {},
			...system,
		},
		getLevel: () => ({ level }),
		_getPackageFormat(label) {
			return { id, label: label ?? name, type: game.symbaroum.config.PACK_CHECK, member: [] };
		},
		_getBaseFormat() {
			return { id, label: name, reference, member: [] };
		},
	};
}

function makeWeaponItem({
	id,
	name = "Waffenlos",
	reference = "unarmed",
	baseDamage = "1d4",
	alternativeDamage = "none",
	isActive = true,
	system = {},
}) {
	return {
		id,
		name,
		type: "weapon",
		img: "systems/symbaroum/assets/weapons/waffenlos.webp",
		system: {
			reference,
			isWeapon: true,
			isActive,
			isEquipped: true,
			isMelee: true,
			isDistance: false,
			attribute: "quick",
			baseDamage,
			bonusDamage: "",
			alternativeDamage,
			qualities: {},
			bonus: {},
			...system,
		},
		getLevel: () => ({ level: 0 }),
		_getPackageFormat(label) {
			return { id, label: label ?? name, type: game.symbaroum.config.PACK_CHECK, member: [] };
		},
		_getBaseFormat() {
			return { id, label: name, reference, member: [] };
		},
	};
}

/* combatMods-Aufbau wie actor.js prepareDerivedData (Waffen-Schleife
   inkl. Cross-maxAttackNb-Wiring) - für Proto-Actor-Tests gespiegelt. */
function buildCombatMods(allWeapons) {
	const combatMods = { initiative: [], toughness: [], corruption: [], mystic: [], traditions: [], abilities: {}, armors: {}, weapons: {} };
	for (const w of allWeapons) {
		const defaultPack = w._getPackageFormat("default");
		defaultPack.type = game.symbaroum.config.PACK_DEFAULT;
		combatMods.weapons[w.id] = { package: [defaultPack], maxAttackNb: 1, specialEffects: [] };
	}
	for (const w of allWeapons) {
		const crossCfg = game.symbaroum.config.CROSS_WEAPON_TRAITS[w.system.reference];
		if (!crossCfg) continue;
		const lvl = w.getLevel?.()?.level ?? 0;
		combatMods.weapons[w.id].maxAttackNb = lvl >= (crossCfg.numAttacksFromLevel ?? 1) ? Math.max(1, crossCfg.numAttacks) : 1;
	}
	return combatMods;
}

function makeShapeshiftMarkerActor(formLevel) {
	return {
		hasCondition: () => ({ getFlag: () => ({ level: formLevel }) }),
		items: [],
	};
}

/* -------------------------------------------- */
/*  1. Entscheidung 1 + 5: Kanonik-Eintrag       */
/* -------------------------------------------- */

describe("NW v1 Kanonik (CROSS_WEAPON_TRAITS.naturalweapon)", () => {
	it("Eintrag existiert mit den 6-Entscheidungs-Feldern", () => {
		const cfg = SYMBAROUM.CROSS_WEAPON_TRAITS.naturalweapon;
		expect(cfg).toBeDefined();
		expect(cfg.attribute).toBe("accurate");
		expect(cfg.isMelee).toBe(true);
		expect(cfg.isDistance).toBe(false);
		expect(cfg.baseDamageByLevel).toEqual({ 1: "1d6", 2: "1d8", 3: "1d10" });
		expect(cfg.numAttacks).toBe(1);
		expect(cfg.rowFromLevel).toBe(1);
	});

	it("Entscheidung 3: weaponReference-Kanonik-Default 'unarmed' (keine neue Waffenklasse)", () => {
		expect(SYMBAROUM.CROSS_WEAPON_TRAITS.naturalweapon.weaponReference).toBe("unarmed");
	});

	it("RAW-Abgleich: NSC-Festwerte 3/4/5 aus der Leiter (npcFixedFromSides)", () => {
		const sides = [6, 8, 10];
		const expected = [3, 4, 5];
		for (let i = 0; i < 3; i++) {
			expect(SYMBAROUM.npcFixedFromSides(sides[i])).toBe(expected[i]);
		}
	});
});

/* -------------------------------------------- */
/*  2. Entscheidung 2: Zeile + Ruhestand        */
/* -------------------------------------------- */

describe("NW v1 Merkmals-Waffenzeile (_getWeapons/_evaluateWeapons)", () => {
	it("Gelernt-Gate: Stufe 1-3 legt die Zeile an, Stufe 0 nicht", () => {
		const active = makeProtoActor([makeTraitItem({ id: "nw1", level: 1 })]);
		const inactive = makeProtoActor([makeTraitItem({ id: "nw0", level: 0 })]);
		expect(active._getWeapons().some((w) => w.id === "nw1")).toBe(true);
		expect(inactive._getWeapons().some((w) => w.id === "nw0")).toBe(false);
	});

	it("RAW-Leiter (SC): 1W6/1W8/1W10 je Stufe 1/2/3", () => {
		const expected = { 1: "1d6", 2: "1d8", 3: "1d10" };
		for (const [lvl, formula] of Object.entries(expected)) {
			const trait = makeTraitItem({ id: `nw-${lvl}`, level: Number(lvl) });
			const actor = makeProtoActor([trait]);
			const allWeapons = actor._getWeapons();
			const rows = actor._evaluateWeapons(allWeapons, buildCombatMods(allWeapons));
			const row = rows.find((r) => r.id === trait.id);
			expect(row).toBeDefined();
			expect(row.damage.base).toBe(formula);
		}
	});

	it("RAW-Leiter (NSC-Festwerte): 3/4/5 je Stufe 1/2/3", () => {
		const expected = { 1: 3, 2: 4, 3: 5 };
		for (const [lvl, fixed] of Object.entries(expected)) {
			const trait = makeTraitItem({ id: `nwn-${lvl}`, level: Number(lvl) });
			const actor = makeProtoActor([trait], {}, false);
			const allWeapons = actor._getWeapons();
			const rows = actor._evaluateWeapons(allWeapons, buildCombatMods(allWeapons));
			const row = rows.find((r) => r.id === trait.id);
			expect(row.damage.npcBase).toBe(fixed);
		}
	});

	it("GM-Formel am Merkmals-Item gewinnt über die Kanonik-Leiter", () => {
		const trait = makeTraitItem({ id: "nwgm", level: 1, system: { baseDamage: "1d10+1d4" } });
		const actor = makeProtoActor([trait]);
		const allWeapons = actor._getWeapons();
		const rows = actor._evaluateWeapons(allWeapons, buildCombatMods(allWeapons));
		expect(rows.find((r) => r.id === "nwgm").damage.base).toBe("1d10+1d4");
	});

	it("Zeilen-Marker: isCrossWeapon, reference 'naturalweapon', Merkmalsname/-bild", () => {
		const trait = makeTraitItem({ id: "nwrow", level: 1, name: "Natürliche Waffe" });
		const actor = makeProtoActor([trait]);
		const allWeapons = actor._getWeapons();
		const row = actor._evaluateWeapons(allWeapons, buildCombatMods(allWeapons)).find((r) => r.id === "nwrow");
		expect(row.isCrossWeapon).toBe(true);
		expect(row.reference).toBe("naturalweapon");
		expect(row.name).toBe("Natürliche Waffe");
	});

	/* v1.1 (Punkt 5a) hebt den v1-Ruhestand bewusst auf: die Methode
	   existiert WIEDER, aber nur als schlanker Bonus-Schaden-Konsum
	   (_getOwnWeaponBonuses-Durchgriff auf die EIGENE Zeile) - KEIN
	   Stufen-/Wuerfelseiten-Revival (Details Abschnitt 8). */
	it("v1.1: getItemModifierNaturalweapon existiert WIEDER (schlanker Bonus-Konsum)", () => {
		expect(SymbaroumItem.prototype.getItemModifierNaturalweapon).toBeDefined();
	});

	it("Ruhestand-Wirkung: naturalweapon-Merkmal stuft KEINE getragene Waffenlos-Waffe mehr hoch", () => {
		const trait = makeTraitItem({ id: "nwrest", level: 3 });
		const unarmed = makeWeaponItem({ id: "waffenlos", name: "Waffenlos" });
		const actor = makeProtoActor([trait, unarmed]);
		const allWeapons = actor._getWeapons();
		const combatMods = buildCombatMods(allWeapons);
		/* Dispatch wie actor.js: getItemModifiers ist dynamisch - v1.1
		   laeuft die Methode, aber sie stuft KEINE getragene Waffe hoch
		   (nur Bonus-Schaden auf die eigene Zeile, Abschnitt 8). */
		SymbaroumItem.prototype.getItemModifiers.call(trait, combatMods, [], allWeapons, []);
		const members = combatMods.weapons.waffenlos.package[0].member;
		expect(members.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE)).toBe(false);
	});
});

/* -------------------------------------------- */
/*  3. Entscheidung 3: isNaturalAttack + Rider   */
/* -------------------------------------------- */

describe("NW v1 isNaturalAttack (zentrales Gate)", () => {
	it("erkennt reference 'unarmed' (Waffenlos UND Kampfklaue)", () => {
		expect(isNaturalAttack(makeWeaponItem({ id: "w1", name: "Waffenlos" }))).toBe(true);
		expect(isNaturalAttack(makeWeaponItem({ id: "k1", name: "Kampfklaue", baseDamage: "1d4+1" }))).toBe(true);
	});

	it("erkennt reference 'naturalweapon' (Merkmals-Zeile)", () => {
		expect(isNaturalAttack(makeTraitItem({ id: "nw" }))).toBe(true);
	});

	it("erkennt das EFFEKTIVE weaponReference: Kanonik-Default, Pflege gewinnt", () => {
		/* Greifzunge ohne Pflege: kein Kanonik-weaponReference -> kein
		   natürlicher Angriff. */
		expect(isNaturalAttack(makeTraitItem({ id: "gt", reference: "grapplingtongue" }))).toBe(false);
		/* SL-Pflege 'unarmed' klassifiziert die Cross-Waffe als natürlichen
		   Angriff (Bonus der Entscheidung 3). */
		expect(isNaturalAttack(makeTraitItem({ id: "gt2", reference: "grapplingtongue", system: { weaponReference: "unarmed" } }))).toBe(true);
		/* Gepflegtes Feld gewinnt AUCH abwaehlend: naturalweapon-Zeile mit
		   Waffenart 'short' ist KEIN natürlicher Angriff mehr. */
		expect(isNaturalAttack(makeTraitItem({ id: "nw2", system: { weaponReference: "short" } }))).toBe(false);
	});

	it("leere Waffenart-Pflege faellt auf die Kanonik zurueck (Wert-Gate)", () => {
		expect(isNaturalAttack(makeTraitItem({ id: "nw3", system: { weaponReference: "" } }))).toBe(true);
	});

	it("Zeilen-Stub ohne .system (flaches reference-Feld) und Nullwerte", () => {
		expect(isNaturalAttack({ reference: "unarmed" })).toBe(true);
		expect(isNaturalAttack({ reference: "1handed" })).toBe(false);
		expect(isNaturalAttack(null)).toBe(false);
		expect(isNaturalAttack(undefined)).toBe(false);
	});
});

describe("NW v1 Rider-Attach (MM1/MM2-Loops auf beiden Zeilen)", () => {
	it("MM1: Säure-Angriff haengt sein Checkbox-Paket an Waffenlos UND die Merkmals-Zeile", () => {
		const nw = makeTraitItem({ id: "nwa", level: 1 });
		const unarmed = makeWeaponItem({ id: "waffe1", name: "Waffenlos" });
		const acid = makeTraitItem({ id: "acid", reference: "acidicattack", level: 1, name: "Säure-Angriff" });
		const combatMods = buildCombatMods([nw, unarmed]);
		SymbaroumItem.prototype.getItemModifierAcidicattack.call(acid, combatMods, [], [nw, unarmed], []);
		for (const wid of ["nwa", "waffe1"]) {
			const pack = combatMods.weapons[wid].package.find((p) => p.mm1TraitRef === "acidicattack");
			expect(pack).toBeDefined();
			expect(pack.preselect).toBe(true);
		}
	});

	it("MM2: Erdrückende Umarmung haengt ihr Checkbox-Paket an die Merkmals-Zeile", () => {
		const nw = makeTraitItem({ id: "nwb", level: 1 });
		const embrace = makeTraitItem({ id: "emb", reference: "crushingembrace", level: 1, name: "Erdrückende Umarmung" });
		const combatMods = buildCombatMods([nw]);
		SymbaroumItem.prototype.getItemModifierCrushingembrace.call(embrace, combatMods, [], [nw], []);
		const pack = combatMods.weapons.nwb.package.find((p) => p.mm2TraitRef === "crushingembrace");
		expect(pack).toBeDefined();
	});

	it("Nicht-natürliche Waffen erhalten KEIN Paket (1handed bleibt draussen)", () => {
		const sword = makeWeaponItem({ id: "sword", name: "Schwert", reference: "1handed", baseDamage: "1d8" });
		const acid = makeTraitItem({ id: "acid2", reference: "acidicattack", level: 1, name: "Säure-Angriff" });
		const combatMods = buildCombatMods([sword]);
		SymbaroumItem.prototype.getItemModifierAcidicattack.call(acid, combatMods, [], [sword], []);
		expect(combatMods.weapons.sword.package.some((p) => p.mm1TraitRef === "acidicattack")).toBe(false);
	});
});

/* -------------------------------------------- */
/*  4. Entscheidung 4: Gestaltwandel            */
/* -------------------------------------------- */

describe("NW v1 Gestaltwandel (Form erhoeht die Merkmals-Zeile)", () => {
	it("Form (formLevel >= 2): DiceUpgrade 2 auf die Merkmals-Zeile, Waffenlos bleibt nackt", () => {
		const nw = makeTraitItem({ id: "nws", level: 1 });
		const unarmed = makeWeaponItem({ id: "waffelos", name: "Waffenlos" });
		const shift = makeTraitItem({ id: "shift", reference: "shapeshift", level: 2, name: "Gestaltwandel" });
		shift.actor = makeShapeshiftMarkerActor(2);
		const combatMods = buildCombatMods([nw, unarmed]);
		SymbaroumItem.prototype.getItemModifierShapeshift.call(shift, combatMods, [], [nw, unarmed], []);
		const rowMembers = combatMods.weapons.nws.package[0].member;
		expect(rowMembers.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE && m.diceUpgrade === 2)).toBe(true);
		expect(combatMods.weapons.waffelos.package[0].member.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE)).toBe(false);
	});

	it("Bestandsschutz: OHNE Merkmals-Zeile wirkt das Waffenlos-Upgrade weiter (form-only-Mystiker)", () => {
		const unarmed = makeWeaponItem({ id: "waffelos2", name: "Waffenlos" });
		const shift = makeTraitItem({ id: "shift2", reference: "shapeshift", level: 2, name: "Gestaltwandel" });
		shift.actor = makeShapeshiftMarkerActor(2);
		const combatMods = buildCombatMods([unarmed]);
		SymbaroumItem.prototype.getItemModifierShapeshift.call(shift, combatMods, [], [unarmed], []);
		expect(combatMods.weapons.waffelos2.package[0].member.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE && m.diceUpgrade === 2)).toBe(true);
	});

	it("Deckel-Analogon: Leiter 1W10 (Meister) + Form +2 Seiten = 1W12 (struktur-Rechnung)", () => {
		/* Strukturpruefung der Konfiguration: max. Leiterwert 1W10, Upgrade 2
		   -> 12 Seiten (npcFixedFromSides(12) = 6). */
		expect(SYMBAROUM.npcFixedFromSides(10 + 2)).toBe(6);
	});
});

/* -------------------------------------------- */
/*  5. Entscheidung 6: Loot-Filter              */
/* -------------------------------------------- */

describe("NW v1 Loot-Filter (effectiveNotLootable)", () => {
	it("Namens-Kanonik: Waffenlos/Unarmed combat/Natürliche Waffe/Natural weapon (reference unarmed) sind nicht lootbar", () => {
		for (const name of ["Waffenlos", "Unarmed combat", "Natürliche Waffe", "Natural weapon"]) {
			expect(SYMBAROUM.effectiveNotLootable(makeWeaponItem({ id: `n-${name}`, name }))).toBe(true);
		}
	});

	it("Kampfklaue (eigene Qualitaeten, APG-Gut) bleibt LOOTBAR", () => {
		const klaue = makeWeaponItem({ id: "klaue", name: "Kampfklaue", baseDamage: "1d4+1", system: { qualities: { short: true, deepImpact: true } } });
		expect(SYMBAROUM.effectiveNotLootable(klaue)).toBe(false);
	});

	it("GM-Feld: gepflegtes true (und String-'true') gewinnt auf JEDEM Item", () => {
		expect(SYMBAROUM.effectiveNotLootable(makeWeaponItem({ id: "biss", name: "Biss", system: { notLootable: true } }))).toBe(true);
		expect(SYMBAROUM.effectiveNotLootable(makeWeaponItem({ id: "biss2", name: "Biss", system: { notLootable: "true" } }))).toBe(true);
		expect(SYMBAROUM.effectiveNotLootable(makeTraitItem({ id: "armor1", reference: "armored" }))).toBe(true);
	});

	it("Cross-Merkmale sind DEKLARATIV nicht lootbar (CROSS_WEAPON/CROSS_ARMOR)", () => {
		expect(SYMBAROUM.effectiveNotLootable(makeTraitItem({ id: "t-nw", reference: "naturalweapon" }))).toBe(true);
		expect(SYMBAROUM.effectiveNotLootable(makeTraitItem({ id: "t-arm", reference: "armored" }))).toBe(true);
	});

	it("Bestandsschutz: Schwert/Ruestung ohne Pflege bleiben lootbar", () => {
		expect(SYMBAROUM.effectiveNotLootable(makeWeaponItem({ id: "sw", name: "Schwert", reference: "1handed", baseDamage: "1d8" }))).toBe(false);
		expect(SYMBAROUM.effectiveNotLootable({ id: "a1", type: "armor", name: "Lederrüstung", system: { reference: "" } })).toBe(false);
	});

	it("getLootEntries fuehrt Waffenlos NICHT, Kampfklaue und Schwert WOHL", () => {
		const tokenActor = {
			items: [
				makeWeaponItem({ id: "lo-wl", name: "Waffenlos" }),
				makeWeaponItem({ id: "lo-kk", name: "Kampfklaue", baseDamage: "1d4+1" }),
				makeWeaponItem({ id: "lo-sw", name: "Schwert", reference: "1handed", baseDamage: "1d8" }),
			],
		};
		const ids = getLootEntries(tokenActor).map((e) => e.id);
		expect(ids).toContain("lo-kk");
		expect(ids).toContain("lo-sw");
		expect(ids).not.toContain("lo-wl");
	});

	it("executeLootClaims: Claim auf Waffenlos laeuft als missing durch", async () => {
		/* executeLootClaims liest tokenActor.items.get(id) (Foundry-
		   Collection-Semantik) - Map-Stub statt Array. */
		const waffenlos = makeWeaponItem({ id: "cl-wl", name: "Waffenlos" });
		const tokenActor = { items: new Map([[waffenlos.id, waffenlos]]) };
		const tokenDoc = { actor: tokenActor, getFlag: () => undefined, setFlag: async () => {} };
		const result = await executeLootClaims({ tokenDoc, targetActor: {}, claims: [{ id: "cl-wl", name: "Waffenlos", quantity: 1 }], mode: "claim", claimerUserId: "u1" });
		expect(result.taken).toHaveLength(0);
		expect(result.missing).toContain("Waffenlos");
	});
});

/* -------------------------------------------- */
/*  6. Datenbasis: template.json + i18n          */
/* -------------------------------------------- */

describe("NW v1 Datenbasis (template.json, i18n, R1-Mikro-Fix)", () => {
	it("template.json: notLootable (Default false) in weapon/armor/trait", () => {
		const tpl = JSON.parse(readFileSync(repoPath("template.json"), "utf8"));
		for (const typ of ["weapon", "armor", "trait"]) {
			expect(tpl.Item[typ].notLootable).toBe(false);
		}
	});

	it("i18n: TITLE.NOT_LOOTABLE + Tooltip in de UND en (Paritaet)", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		expect(de["TITLE.NOT_LOOTABLE"]).toBeDefined();
		expect(en["TITLE.NOT_LOOTABLE"]).toBeDefined();
		expect(de["TITLE.NOT_LOOTABLE_TOOLTIP"]).toBeDefined();
		expect(en["TITLE.NOT_LOOTABLE_TOOLTIP"]).toBeDefined();
	});

	it("R1-Mikro-Fix: POWER_STORMARROW 'trifgt' ist korrigiert", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		expect(de["POWER_STORMARROW.CHAT_SHOT_SUCCESS"]).not.toContain("trifgt");
		expect(de["POWER_STORMARROW.CHAT_SHOT_SUCCESS"]).toContain("trifft");
	});
});

/* -------------------------------------------- */
/*  7. v1.1 Defekt-Fix: Zeilen-Formel (Punkt 7)  */
/* -------------------------------------------- */

/* Rudolfs Testrunde 1, Punkt 7: Stufen-Upgrade-Mitglieder (z. B.
   Gestaltwandel +2 Wuerfelseiten, DAM_DICEUPGRADE) erhoehten zwar
   diceSides, aber die Cross-Zeilen-Formel wurde nie daraus neu
   gebaut - SC zeigte 1W6, NSC-Festwert lief MIT Upgrade (Schieflage).
   v1.1: Cross-Zeilen normalisieren MIT, wenn die Basisformel eine
   REINE Wuerfelform ist; GM-Zusatzformeln bleiben unberuehrt. */
describe("NW v1.1 Defekt-Fix (Zeilen-Formel folgt Stufen-Upgrades)", () => {
	const diceUpgradeMember = () => ({
		id: "ss-member",
		label: "Gestaltwandel",
		type: SYMBAROUM.DAM_DICEUPGRADE,
		diceUpgrade: 2,
	});
	const runRow = (item, members = []) => {
		const actor = makeProtoActor([item]);
		const allWeapons = actor._getWeapons();
		const combatMods = buildCombatMods(allWeapons);
		if (members.length > 0) combatMods.weapons[item.id].package[0].member.push(...members);
		return actor._evaluateWeapons(allWeapons, combatMods).find((r) => r.id === item.id);
	};

	it("Merkmals-Zeile Stufe I (1W6) + Form-Upgrade +2 Seiten -> SC-Formel 1W8", () => {
		const row = runRow(makeTraitItem({ id: "nw-fix1", level: 1 }), [diceUpgradeMember()]);
		expect(row.damage.base).toBe("1d8");
		expect(row.damage.pc).toBe("1d8");
	});

	it("NSC-Schieflage behoben: Festwert folgt denselben Seiten (npcFixedFromSides(8) = 4)", () => {
		const row = runRow(makeTraitItem({ id: "nw-fix2", level: 1 }), [diceUpgradeMember()]);
		expect(row.damage.npcBase).toBe(4);
	});

	it("GM-Zusatzformel (1d10+1d4) bleibt UNBERUEHRT (keine 1dX-Kippung)", () => {
		const row = runRow(makeTraitItem({ id: "nw-fix3", level: 1, system: { baseDamage: "1d10+1d4" } }), [diceUpgradeMember()]);
		expect(row.damage.base).toBe("1d10+1d4");
		expect(row.damage.pc).toBe("1d10+1d4");
	});

	it("Regression: echte Waffe (1W4) + Upgrade +2 Seiten -> 1W6 wie bisher", () => {
		const row = runRow(
			makeWeaponItem({ id: "w-fix4", name: "Schwert", reference: "1handed", baseDamage: "1d4" }),
			[diceUpgradeMember()],
		);
		expect(row.damage.base).toBe("1d6");
	});

	it("Regression: ohne Upgrade bleibt die RAW-Leiter (1W6 / Festwert 3)", () => {
		const row = runRow(makeTraitItem({ id: "nw-fix5", level: 1 }));
		expect(row.damage.base).toBe("1d6");
		expect(row.damage.npcBase).toBe(3);
	});
});

/* -------------------------------------------- */
/*  8. v1.1 Punkt 5a: Bonus-Schaden am Merkmal   */
/* -------------------------------------------- */

/* Rudolfs Testrunde 1, Punkt 5a: Das bonusDamage-Feld am Merkmals-
   Status-Tab (B2-Aera) hatte nie einen Consumer. v1.1: der zurueck-
   gekehrte getItemModifierNaturalweapon reicht nur an _getOwnWeapon-
   Bonuses weiter - gepflegtes Feld pusht ein DAM_MOD-Mitglied auf
   die EIGENE Zeile (NSC-Festwert = halbierter maximierter Wurf). */
describe("NW v1.1 5a (Bonus-Schaden am Merkmal wird konsumiert)", () => {
	globalThis.Roll = globalThis.Roll ?? class StubRollBonus {
		constructor(formula) {
			this.formula = String(formula);
		}
		/* Maximize-Semantik fuer "1d4" -> 4 (NSC = ceil(4/2) = 2). */
		evaluateSync() {
			return { total: 4 };
		}
	};
	/* Trait-Stubs sind Plain-Objects: die echte Klassen-Methode wird
	   aufgebunden (wie .call beim Modifikator selbst), _getBaseFormat
	   liefert der Stub mit. */
	const bonusTrait = (opts) => {
		const trait = makeTraitItem(opts);
		trait._getOwnWeaponBonuses = SymbaroumItem.prototype._getOwnWeaponBonuses;
		return trait;
	};

	it("gepflegtes bonusDamage pusht EIN DAM_MOD-Mitglied auf die eigene Zeile", () => {
		const trait = bonusTrait({ id: "nw-bonus", level: 1, system: { bonusDamage: "1d4" } });
		const combatMods = buildCombatMods([trait]);
		SymbaroumItem.prototype.getItemModifierNaturalweapon.call(trait, combatMods, [], [trait], []);
		const members = combatMods.weapons["nw-bonus"].package[0].member;
		expect(members).toHaveLength(1);
		expect(members[0].type).toBe(SYMBAROUM.DAM_MOD);
		expect(members[0].alternatives[0].damageMod).toBe("+1d4");
		expect(members[0].alternatives[0].damageModNPC).toBe(2);
	});

	it("ohne Pflegefeld entsteht KEIN Phantom-Mitglied (Bestandsschutz)", () => {
		const trait = bonusTrait({ id: "nw-nobonus", level: 1 });
		const combatMods = buildCombatMods([trait]);
		SymbaroumItem.prototype.getItemModifierNaturalweapon.call(trait, combatMods, [], [trait], []);
		expect(combatMods.weapons["nw-nobonus"].package[0].member).toHaveLength(0);
	});

	it("Plus-praefixierte Pflege bleibt plus-frei im damageMod (kein '++')", () => {
		const trait = bonusTrait({ id: "nw-plus", level: 1, system: { bonusDamage: "+1d4" } });
		const combatMods = buildCombatMods([trait]);
		SymbaroumItem.prototype.getItemModifierNaturalweapon.call(trait, combatMods, [], [trait], []);
		expect(combatMods.weapons["nw-plus"].package[0].member[0].alternatives[0].damageMod).toBe("+1d4");
	});
});

/* -------------------------------------------- */
/*  9. v1.1 Hausregel: Form-Gepanzert            */
/* -------------------------------------------- */

/* Q2-Hausregel: Die Form-Gepanzert-Wahl skaliert als GESAMTSTUFE -
   ohne eigenes Gepanzert bleibt es 1W4 wie bisher, mit eigenem
   Merkmal 1W6/1W8; ab eigenem Meister KEINE Wahl mehr (Dopplung). */
describe("NW v1.1 Hausregel (Form-Gepanzert als Gesamtstufe)", () => {
	const skinArmor = () => ({
		id: "skin",
		name: "Haut",
		system: { isStackableArmor: false, isSkin: true },
		isNoArmor: false,
	});
	const shiftWith = (ownArmored, formLevel = 2) => {
		const shift = makeTraitItem({ id: "shift-hr", reference: "shapeshift", level: 2, name: "Gestaltwandel" });
		shift.actor = {
			hasCondition: () => ({ getFlag: () => ({ level: formLevel }) }),
			items:
				ownArmored > 0
					? [makeTraitItem({ id: "own-armored", reference: "armored", level: ownArmored, name: "Gepanzert" })]
					: [],
		};
		return shift;
	};
	const protectionChoices = (shift) => {
		const combatMods = { armors: { skin: { protectionChoices: [] } }, weapons: {} };
		SymbaroumItem.prototype.getItemModifierShapeshift.call(shift, combatMods, [skinArmor()], [], []);
		return combatMods.armors.skin.protectionChoices;
	};

	it("ohne eigenes Gepanzert: Form-Grant Stufe I (diceUpgrade 4 = 1W4, Bestand wie bisher)", () => {
		expect(protectionChoices(shiftWith(0))[0].diceUpgrade).toBe(4);
	});

	it("eigenes Novize: Gesamtstufe II (diceUpgrade 6 = 1W6)", () => {
		expect(protectionChoices(shiftWith(1))[0].diceUpgrade).toBe(6);
	});

	it("eigenes Adept: Gesamtstufe III (diceUpgrade 8 = 1W8)", () => {
		expect(protectionChoices(shiftWith(2))[0].diceUpgrade).toBe(8);
	});

	it("eigenes Meister: Leiter voll - KEINE Wahl mehr (leere choices)", () => {
		expect(protectionChoices(shiftWith(3))).toHaveLength(0);
	});

	it("Regression: Merkmals-Zeilen-Boost bleibt neben der Gepanzert-Wahl intakt", () => {
		const shift = shiftWith(1);
		const nw = makeTraitItem({ id: "nw-hr", level: 1 });
		const combatMods = buildCombatMods([nw]);
		combatMods.armors = { skin: { protectionChoices: [] } };
		SymbaroumItem.prototype.getItemModifierShapeshift.call(shift, combatMods, [skinArmor()], [nw], []);
		expect(combatMods.weapons["nw-hr"].package[0].member.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE && m.diceUpgrade === 2)).toBe(true);
		expect(combatMods.armors.skin.protectionChoices[0].diceUpgrade).toBe(6);
	});
});

/* -------------------------------------------- */
/*  10. v1.1 Hausregel: Meister-Marker            */
/* -------------------------------------------- */

/* Meister-Form: Regeneration als Gesamtstufe (1W4/1W6/1W8, Deckel
   III) auf dem Marker-DoT, Robust-Beitrag nach Gesamtstufe (2/3/4);
   actor.js liest robustBonus mit +2-Fallback fuer Altdaten-Marker. */
describe("NW v1.1 Hausregel (Meister-Form-Marker: Regeneration/Robust)", () => {
	const setupMaster = (own = {}, powerLevel = 3) => {
		globalThis.CONFIG.statusEffects = [{ id: "shapeshift", icon: "icons/svg/eye.svg" }];
		foundry.utils.duplicate = foundry.utils.duplicate ?? foundry.utils.deepClone;
		const power = makeTraitItem({ id: "pw-ss", reference: "shapeshift", level: powerLevel, name: "Gestaltwandel" });
		power.actor = {
			hasCondition: () => null,
			items: Object.entries(own).map(([ref, lvl]) =>
				makeTraitItem({ id: `own-${ref}`, reference: ref, level: lvl, name: ref }),
			),
		};
		const base = { powerLvl: { level: powerLevel } };
		SymbaroumItem.prototype.mysticPowerSetupShapeshift.call(power, base);
		return base.flagNotPresentFSmod.flagData;
	};

	it("ohne eigene Merkmale: Regeneration I (1W4-DoT) + Robust-Basis 2 (Bestand)", () => {
		const flagData = setupMaster();
		expect(flagData.level).toBe(3);
		expect(flagData.maintained).toBe(true);
		expect(flagData.ability).toBe("shapeshift");
		expect(flagData.dot.formula).toBe("1d4");
		expect(flagData.dot.resource).toBe("heal");
		expect(flagData.robustBonus).toBe(2);
	});

	it("mit eigenen Merkmalen: Gesamtstufe +1 (Regeneration II -> 1W6, Robust II -> 3)", () => {
		const flagData = setupMaster({ regeneration: 1, robust: 1 });
		expect(flagData.dot.formula).toBe("1d6");
		expect(flagData.robustBonus).toBe(3);
	});

	it("Deckel Leiter-Ende III: Regeneration III bleibt 1W8, Robust III -> 4", () => {
		const flagData = setupMaster({ regeneration: 2, robust: 2 });
		expect(flagData.dot.formula).toBe("1d8");
		const capped = setupMaster({ regeneration: 3, robust: 3 });
		expect(capped.dot.formula).toBe("1d8");
		expect(capped.robustBonus).toBe(4);
	});

	it("unter Meister bleibt der Marker schlank (kein dot, kein robustBonus)", () => {
		const flagData = setupMaster({ regeneration: 3 }, 2);
		expect(flagData.dot).toBeUndefined();
		expect(flagData.robustBonus).toBeUndefined();
	});
});

/* -------------------------------------------- */
/*  11. v1.1 Q2: Form-Qualitaeten-Helfer         */
/* -------------------------------------------- */

/* shapeshiftFormQualities: EINE Stelle fuer Blatt-Anzeige (virtuelle
   Merkmals-Kacheln, sheet/player.js) und Hausregel-Arithmetik. */
describe("NW v1.1 Q2 (shapeshiftFormQualities)", () => {
	const actorWith = (formLevel, own = {}) => ({
		hasCondition: () => (formLevel > 0 ? { getFlag: () => ({ level: formLevel }) } : null),
		items: Object.entries(own).map(([ref, lvl]) =>
			makeTraitItem({ id: `qual-${ref}`, reference: ref, level: lvl, name: ref }),
		),
	});

	it("ohne aktiven Marker: leere Liste (auch bei Besitz)", () => {
		expect(shapeshiftFormQualities(actorWith(0, { naturalweapon: 2 }))).toEqual([]);
	});

	it("Novize-Form (I): nur Bestiengestalt, keine Form-Qualitaeten", () => {
		expect(shapeshiftFormQualities(actorWith(1))).toEqual([]);
	});

	it("Adept-Form: Gepanzert + Natuerliche Waffe als Form-Grant I (NOVICE)", () => {
		const qualities = shapeshiftFormQualities(actorWith(2));
		expect(qualities.map((q) => q.reference)).toEqual(["armored", "naturalweapon"]);
		for (const q of qualities) {
			expect(q.effectiveLevel).toBe(1);
			expect(q.lvlNameKey).toBe("ABILITY.NOVICE");
			expect(q.capped).toBe(false);
		}
	});

	it("Meister-Form: 4 Qualitaeten inkl. Regeneration + Robust", () => {
		expect(shapeshiftFormQualities(actorWith(3)).map((q) => q.reference)).toEqual([
			"armored",
			"naturalweapon",
			"regeneration",
			"robust",
		]);
	});

	it("Hausregel: eigenes Novize + Form = Gesamt II (ADEPT-Name)", () => {
		const qualities = shapeshiftFormQualities(actorWith(2, { naturalweapon: 1 }));
		const nw = qualities.find((q) => q.reference === "naturalweapon");
		expect(nw.ownLevel).toBe(1);
		expect(nw.effectiveLevel).toBe(2);
		expect(nw.lvlNameKey).toBe("ABILITY.ADEPT");
	});

	it("Hausregel-Deckel: eigenes Meister-Merkmal -> capped, effektiv III", () => {
		const qualities = shapeshiftFormQualities(actorWith(2, { armored: 3 }));
		const armored = qualities.find((q) => q.reference === "armored");
		expect(armored.capped).toBe(true);
		expect(armored.effectiveLevel).toBe(3);
		expect(armored.lvlNameKey).toBe("ABILITY.MASTER");
	});

	it("labelKeys zeigen auf die i18n-Merkmalsnamen (TRAIT_LABEL.*)", () => {
		const qualities = shapeshiftFormQualities(actorWith(3));
		expect(qualities[0].labelKey).toBe("TRAIT_LABEL.ARMORED");
		expect(qualities[1].labelKey).toBe("TRAIT_LABEL.NATURALWEAPON");
		expect(qualities[2].labelKey).toBe("TRAIT_LABEL.REGENERATION");
		expect(qualities[3].labelKey).toBe("TRAIT_LABEL.ROBUST");
	});
});

/* -------------------------------------------- */
/*  12. v1.1 Datenbasis: i18n-Kachel-Kennung     */
/* -------------------------------------------- */

describe("NW v1.1 Datenbasis (i18n: Form-Kachel-Kennung)", () => {
	it("POWER_SHAPESHIFT.FORM_TAG + FORM_TOOLTIP in de UND en (Paritaet)", () => {
		const de = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));
		const en = JSON.parse(readFileSync(repoPath("lang", "en.json"), "utf8"));
		for (const key of ["POWER_SHAPESHIFT.FORM_TAG", "POWER_SHAPESHIFT.FORM_TOOLTIP"]) {
			expect(de[key]).toBeDefined();
			expect(en[key]).toBeDefined();
		}
	});
});

/* -------------------------------------------- */
/*  MM-2a v1.1: NatKrieger/Korruptionsangriff   */
/*  über isNaturalAttack (Naht-Klasse Rohfeld)  */
/* -------------------------------------------- */

describe("MM-2a v1.1 NatKrieger/Korruptionsangriff (Zentral-Gate statt Roh-Referenz)", () => {
	it("Natürlicher Krieger trifft die Merkmals-Zeile (reference naturalweapon, kein SL-Feld)", () => {
		const nw = makeTraitItem({ id: "nw13", level: 1 });
		const unarmed = makeWeaponItem({ id: "waffe13", name: "Waffenlos" });
		const warrior = makeTraitItem({ id: "nk1", reference: "naturalwarrior", level: 1, name: "Natürlicher Krieger" });
		const combatMods = buildCombatMods([nw, unarmed]);
		SymbaroumItem.prototype.getItemModifierNaturalwarrior.call(warrior, combatMods, [], [nw, unarmed], []);
		const rowMembers = combatMods.weapons.nw13.package[0].member;
		expect(rowMembers.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE && m.diceUpgrade === 2)).toBe(true);
		/* Bestandsschutz: die Waffenlos-Waffe bleibt ebenfalls Ziel. */
		expect(combatMods.weapons.waffe13.package[0].member.some((m) => m.type === SYMBAROUM.DAM_DICEUPGRADE && m.diceUpgrade === 2)).toBe(true);
	});

	it("Korruptionsangriff trifft die Merkmals-Zeile (1d4 auf Novize-Stufe I)", () => {
		const nw = makeTraitItem({ id: "nw14", level: 1 });
		const corruptor = makeTraitItem({ id: "ca1", reference: "corruptingattack", level: 1, name: "Korruptionsangriff" });
		const combatMods = buildCombatMods([nw]);
		SymbaroumItem.prototype.getItemModifierCorruptingattack.call(corruptor, combatMods, [], [nw], []);
		const rowMembers = combatMods.weapons.nw14.package[0].member;
		expect(rowMembers.some((m) => m.type === SYMBAROUM.CORRUPTION_DAMAGE && m.damage === "1d4")).toBe(true);
	});

	it("Bestandsschutz: Nicht-natürliche Waffen bleiben draussen (Schwert 1handed)", () => {
		const sword = makeWeaponItem({ id: "schwert13", name: "Schwert", reference: "1handed", baseDamage: "1d8" });
		const warrior = makeTraitItem({ id: "nk2", reference: "naturalwarrior", level: 1, name: "Natürlicher Krieger" });
		const combatMods = buildCombatMods([sword]);
		SymbaroumItem.prototype.getItemModifierNaturalwarrior.call(warrior, combatMods, [], [sword], []);
		expect(combatMods.weapons.schwert13.package[0].member.length).toBe(0);
	});

	it("SL-Pflege 'short' an der Merkmals-Zeile hebt die Zuordnung ab (Wert-Gate)", () => {
		const nw = makeTraitItem({ id: "nw15", level: 1, system: { weaponReference: "short" } });
		const warrior = makeTraitItem({ id: "nk3", reference: "naturalwarrior", level: 1, name: "Natürlicher Krieger" });
		const combatMods = buildCombatMods([nw]);
		SymbaroumItem.prototype.getItemModifierNaturalwarrior.call(warrior, combatMods, [], [nw], []);
		expect(combatMods.weapons.nw15.package[0].member.length).toBe(0);
	});
});
