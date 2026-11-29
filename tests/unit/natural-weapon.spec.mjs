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
import { SymbaroumItem, isNaturalAttack } from "../../script/common/item.js";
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

	it("Ruhestand: getItemModifierNaturalweapon existiert NICHT mehr (dynamischer Dispatch)", () => {
		expect(SymbaroumItem.prototype.getItemModifierNaturalweapon).toBeUndefined();
	});

	it("Ruhestand-Wirkung: naturalweapon-Merkmal stuft KEINE getragene Waffenlos-Waffe mehr hoch", () => {
		const trait = makeTraitItem({ id: "nwrest", level: 3 });
		const unarmed = makeWeaponItem({ id: "waffenlos", name: "Waffenlos" });
		const actor = makeProtoActor([trait, unarmed]);
		const allWeapons = actor._getWeapons();
		const combatMods = buildCombatMods(allWeapons);
		/* Dispatch wie actor.js: getItemModifiers ist dynamisch - ohne
		   die Methode laeuft reference 'naturalweapon' still durch. */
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
