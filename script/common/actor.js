import { modifierDialog, standardPowerResult, getActorAbilityLevel, isHeavyWeapon, findSphereMarkerByCaster, sphereRescanMaintain, mm2WebShotsFlow, getExceptionalAttributeBonus } from "./item.js";
import { symbDialog } from "./symbDialog.js";
import { modernDialogClasses, isModernDialogActive } from "./modernSheetConfig.js";
// Hymnen-Paket 1.2: Übernahme der im Ausführungsdialog frisch platzierten
// Gesangsfläche (Consume-once-Map in aoe.js). Zyklenfrei: aoe.js importiert
// weder actor.js noch item.js.
import { takePendingHymnZone } from "./aoe.js";
import { applyCardAudience } from "./cardVisibility.js";
import { prepareRollAttribute } from "../common/dialog.js";
import { baseRoll } from "./roll.js";
// A39 Belastungssystem: Last-Berechnung (optionale APG-Regeln)
import { getEncumbranceData } from "./encumbrance.js";
// Hunger-Paket v1 (Rudolfs Option A, 09.11.2026): Der Stärke-Malus
// scheiternder Hungerproben wird in den GESAMTWERT gebacken (A-live:
// strengthLoss-Flag bleibt alleinige Wahrheitsquelle, Reset über den
// Reisetag-Dialog wirkt sofort, keine Vermischung mit temporaryMod).
// Import zyklenfrei verifiziert: travel.js importiert nicht actor.js.
import { getHungerPenalty } from "./travel.js";
// Munitionsverbrauch v1: Pre-Flight in rollWeapon (Angriff ohne Munition
// verweigern, Notification aus dem ammo-Modul - die volle Pruefung mit
// Angriffsanzahl passiert im Wurf-Submit, script/common/dialog.js)
import { checkWeaponAmmoReady } from "./ammo.js";
// Segen & Lasten S1 (04.11.): Kanonik-Check fuer markScripted
// (isScripted-Badge der Kacheln) - die Wurf-Setups selbst leben in boon.js
import { isBoonRollScripted, isBoonLineBonus } from "./boon.js";

export class SymbaroumActor extends Actor {
	prepareBaseData() {
		// Foundry VTT V14: resets the Active Effect application phases (two-phase application)
		super.prepareBaseData();
		// console.log("SymbaroumActor - prepareBaseData");
		this._initializeData(this.system);
	}

	prepareDerivedData()
	{
		// console.log("SymbaroumActor - prepareDerivedData");
		this.system.numRituals = 0;
		this.system["is" + this.type.capitalize()] = true;

		let items = this.items.contents.sort((a, b) => {
			if (a.type == b.type) {
				return a.name.toLowerCase() == b.name.toLowerCase() ? 0 : a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
			} else {
				return game.symbaroum.config.itemSortOrder.indexOf(a.type) - game.symbaroum.config.itemSortOrder.indexOf(b.type);
			}
		});
		this._computeItems(items);
		// console.log("Compute _computeSecondaryAttributes");
		this._computeSecondaryAttributes(this.system);
	}

	_initializeData(system) {
		let armorData = foundry.utils.deepClone(game.model.Item.armor);
		armorData.baseProtection = "0";
		armorData.id = null;
		armorData.name = game.i18n.localize("ITEM.TypeArmor");
		system.combat = armorData;

		let bonus = foundry.utils.deepClone(game.model.Item.armor.bonus);
		system.bonus = bonus;
	}

	_computeItems(items) {
		// for (let item of Object.values(items)) {
		for (const [key, item] of items.entries()) {
			item.prepareData();
			// Segen & Lasten S1: auch Boons/Burdens auf Skriptung pruefen
			// (Typ-W-Kanonik in boon.js), Muster bleibt identisch
			if (
				(item.system.isAbility || item.system.isMysticalPower || item.system.isTrait || item.system.isBoon || item.system.isBurden) &&
				!item.system?.script
			)
				markScripted(item);
			if (item.system.isPower) this._computePower(this.system, item);
			if (item.system.isGear) this._computeGear(this.system, item);
		}
	}

	_createArmorModifiers(system) {}

	_createWeaponModifiers(system) {}

	_createCombat(system) {}

	_computeSecondaryAttributes(system) {
		// Hunger-Paket v1 (Rudolfs Option A, 09.11.2026): Der Stärke-Malus
		// scheiternder Hungerproben ist ab jetzt im Gesamtwert gebacken —
		// alle Stärkeproben (auch interne baseRoll-Kampfproben), die
		// Widerstandsrichtung, der NPC-Modifikator und die abgeleiteten
		// Werte (Zähigkeit max/Schmerzschwelle unten in dieser Methode,
		// Traglast über getEncumbranceData) folgen automatisch. Die
		// roll-seitigen Subtraktionen (dialog.js/item.js) sind entfallen,
		// der Tod-durch-Hunger-Check in travel.js prüft jetzt schlicht
		// strong.total <= 0.
		const strongHungerPenalty = getHungerPenalty(this);
		for (var aKey in system.attributes) {
			// If there are corrupt attributes added, ignore this
			if (!!!system.attributes[aKey].value || !!!system.attributes[aKey].label) continue;

			system.attributes[aKey].bonus = system.bonus[aKey] ?? 0;

			system.attributes[aKey].total =
				system.attributes[aKey].value + system.attributes[aKey].bonus + system.attributes[aKey].temporaryMod -
				(aKey === "strong" ? strongHungerPenalty : 0);
			system.attributes[aKey].modifier = 10 - system.attributes[aKey].total;
			if (this.system.isMonster) {
				let modSign = "";
				if (system.attributes[aKey].modifier > 0) {
					modSign = "+";
				}
				// Kosmetik v1 (Rudolfs Wunsch): Hover-Tooltip beginnt mit dem
				// Eigenschafts-Namen, erst danach folgt der Wert-Breakdown.
				system.attributes[aKey].msg =
					game.i18n.localize(system.attributes[aKey].label) +
					": " +
					game.i18n.localize("TOOLTIP.BONUS_TOTAL") +
					` ${system.attributes[aKey].total} (${modSign}${system.attributes[aKey].modifier})<br />${game.i18n.localize("ATTRIBUTE.BASE")}(${system.attributes[
						aKey
					].value.toString()}) ${system.bonus[aKey + "_msg"] ?? ""}`;
			} else {
				// Kosmetik v1: siehe Monster-Zweig - Name voranstellen.
				system.attributes[aKey].msg =
					game.i18n.localize(system.attributes[aKey].label) +
					": " +
					game.i18n.localize("TOOLTIP.BONUS_TOTAL") +
					` ${system.attributes[aKey].total}` +
					"<br />" +
					game.i18n.localize("ATTRIBUTE.BASE") +
					"(" +
					system.attributes[aKey].value.toString() +
					")" +
					`${system.bonus[aKey + "_msg"] ?? ""}`;
			}
			/* Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Anzeige-
			   Fusion: der Hunger-Staerke-Malus wird in der Modifikator-
			   Zeile wie ein temporaryMod MITGEZEIGT, damit Chip-Paar und
			   Tooltip denselben "aktuellen Wert" aufschluesseln. Die
			   echte Buchung bleibt beim Flag (travel.js, KEIN Heil-Pfad-
			   Konflikt), die total-Formel ist unveraendert; die Hunger-
			   Zeile unten bleibt als Quellen-Aufschluesselung erhalten. */
			const tempShown = system.attributes[aKey].temporaryMod - (aKey === "strong" ? strongHungerPenalty : 0);
			if (tempShown != 0) {
				system.attributes[aKey].msg += "<br />" + game.i18n.localize("ATTRIBUTE.MODIFIER") + "(" + tempShown.toString() + ")";
			}
			// Hunger-Paket v1: Hunger-Zeile im Aufschlüsselungs-Tooltip
			// (deckt Chips, Modern-Dialog-Label-Tooltips und NSC-Hover ab;
			// die gesperrte Zeile im Eigenschaften-Dialog rendert separat).
			if (aKey === "strong" && strongHungerPenalty > 0) {
				system.attributes[aKey].msg += "<br />" + game.i18n.localize("TRAVEL.STRENGTH_AUTOPARAM_LABEL") + "(-" + strongHungerPenalty.toString() + ")";
			}
		}

		system.experience.spent = system.bonus.experience.cost - system.bonus.experience.value;
		system.experience.available = system.experience.total - system.experience.artifactrr - system.experience.spent;

		// A39 Belastungssystem: Last, Grenzen und Malus berechnen (vor
		// _evaluateArmors - der Verteidigungs-Malus wird dort je Rüstung
		// abgezogen, analog zur Rüstungsbehinderung). Bei deaktivierter
		// optionaler Regel bleibt system.encumbrance.show false und es
		// greift weder Balken noch Malus.
		system.encumbrance = getEncumbranceData(this);

		const combatMods = {
			initiative: [],
			toughness: [],
			corruption: [],
			mystic: [],
			traditions: [],
			abilities: {},
			weapons: {},
			armors: {},
		};
		let abilitiesArray = this.items.filter((element) => element.system.isAbility);
		for (let i = 0; i < abilitiesArray.length; i++) {
			// build it
			let defaultPack = abilitiesArray[i]._getPackageFormat("default");
			defaultPack.type = game.symbaroum.config.PACK_DEFAULT;
			combatMods.abilities[abilitiesArray[i].id] = {
				package: [defaultPack],
				maxAttackNb: 1,
				specialEffects: [],
			};
		}

		/*
        let extraArmorBonus = this._getExtraArmorBonuses();
        let activeArmor = this._getActiveArmor(data, extraArmorBonus);
        let defense = this._getDefenseValue(data, activeArmor);
        let damageProt = this._getDamageProtection();
        let totDefense = defense.attDefValue - activeArmor.impedingMov + system.bonus.defense;        
        */

		let allArmors = this._getArmors();
		// game.symbaroum.log("All armors ",allArmors);

		let primaryArmor = null; // No armor
		// system.armors = activeArmors;
		// If we have not got an equipped non-stackable armor
		for (let i = 0; i < allArmors.length; i++) {
			if (allArmors[i].system.isActive && !allArmors[i].system.isStackableArmor) {
				primaryArmor = allArmors[i];
			}
		}
		if (primaryArmor === null) {
			/* B2 „Rüstungs-Cross“ (Konzept Runde 4 §3.7): Eine gepflegte
			   Signatur-Natürliche-Rüstung (Gepanzert) wird primär, solange
			   keine getragene Rüstung aktiv ist - dann bewusst KEIN
			   NoArmor-Stummel (die natürliche Rüstung IST die Abdeckung).
			   Getragene Rüstungen gewinnen immer (obenIsActive-Loop). */
			const crossSignature = this._getCrossSignatureArmor(allArmors);
			if (crossSignature !== null) {
				primaryArmor = crossSignature;
			} else {
				// Create No Armor and add to system.armors
				// Note that this has the structure of Symbaroum Armor Item but is not an item
				primaryArmor = this._getNoArmor();
				allArmors.push(primaryArmor);
			}
		}

		const allWeapons = this._getWeapons();

		for (let i = 0; i < allWeapons.length; i++) {
			// build it
			let defaultPack = allWeapons[i]._getPackageFormat("default");
			defaultPack.type = game.symbaroum.config.PACK_DEFAULT;
			combatMods.weapons[allWeapons[i].id] = {
				package: [defaultPack],
				maxAttackNb: 1,
				specialEffects: [],
			};
		}
		/* MM-Paket 2 v1.2 Cross-Flag-Waffen: Serien-Angriffszahl aus der
		   Kanonik (Greifklauen 2 Klaueangriffe, Knochengeschoss erst ab
		   Adept 2 Projektile) - der Wuerfeldialog zeigt das 1x/2x-Radio
		   (maxAttackNb), die Angriffs-Vorbelegung der Serie laeuft ueber die
		   vorbereitete Waffe (_evaluateWeapons, numAttacks-Feld). */
		for (let i = 0; i < allWeapons.length; i++) {
			const crossCfg = game.symbaroum.config.CROSS_WEAPON_TRAITS[allWeapons[i].system.reference];
			if (!crossCfg) continue;
			const crossLvl = allWeapons[i].getLevel?.()?.level ?? 0;
			combatMods.weapons[allWeapons[i].id].maxAttackNb =
				crossLvl >= (crossCfg.numAttacksFromLevel ?? 1) ? Math.max(1, crossCfg.numAttacks) : 1;
		}
		for (let i = 0; i < allArmors.length; i++) {
			combatMods.armors[allArmors[i].id] = {
				specialEffects: [],
				attributes: [],
				defenseModifiers: [],
				impedingModifiers: [],
				damageReductions: [],
				protectionChoices: [],
				PowerResistances: [],
			};
		}

		//add scripted abilities / Mystic powers / traits
		// Segen & Lasten S1: Boons/Burdens in dieselbe combatMods-Sammlung
		// aufnehmen - ihre Tiles nutzen bereits activate-ability (isPower),
		// usePower findet das Setup jetzt in combatMods.abilities
		const allAbilities = this.items.filter(
			(element) => element.system.isAbility || element.system.isMysticalPower || element.system.isTrait || element.system.isBoon || element.system.isBurden
		);

		for (let i = 0; i < allAbilities.length; i++) {
			switch (allAbilities[i].type) {
				case "ability":
					combatMods.abilities[allAbilities[i].id] = allAbilities[i].getAbilitiesConfig();
					break;
				case "mysticalPower":
					combatMods.abilities[allAbilities[i].id] = allAbilities[i].getMysticPowersConfig();
					break;
				case "trait":
					combatMods.abilities[allAbilities[i].id] = allAbilities[i].getTraitsConfig();
					break;
				case "boon":
					combatMods.abilities[allAbilities[i].id] = allAbilities[i].getBoonsConfig();
					break;
				case "burden":
					combatMods.abilities[allAbilities[i].id] = allAbilities[i].getBurdensConfig();
					break;
			}
		}
		// get modifiers
		for (const [key, item] of this.items.entries()) {
			item.getItemModifiers(combatMods, allArmors, allWeapons, allAbilities);
		}
		// Hook - itemModifiers retrieved
		game.symbaroum.api.symbaroumItemModifiersSetup(this, combatMods, allArmors, allWeapons, allAbilities);

		/* B2 „Rüstungs-Cross“: Bonus-Schutz der Cross-Items verteilen -
		   nach den getItemModifier*-Beiträgen, vor _evaluateArmors (die
		   protectionChoices fließen in den Schutztext der Zeilen). */
		this._applyCrossArmorBonuses(combatMods, allArmors);

		/* Kräfte-Paket 1 (Sphäre, Rudolfs Baufreigabe 21.11., Baustein C):
		   Konditionsbasierte Defense-Substitution für Marker-Halter OHNE
		   eigenes Sphäre-Item - der Regelfall der Meister-Verbündeten-
		   Sphäre (sphereMasterAllyPlacement in item.js setzt den Marker
		   mit {level:3, choice} auf den Verbündeten). Mystiker MIT Item
		   bekommen die Substitution über getItemModifierSphere (dort
		   choice-geprüft), das Item-Vorkommen verhindert die Doppelung.
		   choice "quick" = keine Substitution (Wahlmodell B, Bindung bis
		   Kraftende); Legacy-Marker ohne Wahl behalten das A16-Verhalten
		   (Substitution nur, wenn Willenskraft die höhere Eigenschaft ist). */
		const sphereMarkerSelf = this.hasCondition?.("sphere");
		if (sphereMarkerSelf && !this.items.some((it) => it.system?.reference === "sphere")) {
			const sphereFd = sphereMarkerSelf.getFlag(game.system.id, "flagData") ?? null;
			const sphereChoice = sphereFd && typeof sphereFd === "object" ? sphereFd.choice ?? null : null;
			if (sphereChoice !== "quick") {
				const forceSphere = sphereChoice === "resolute";
				for (let i = 0; i < allArmors.length; i++) {
					if (allArmors[i].system.isStackableArmor) {
						continue;
					}
					combatMods.armors[allArmors[i].id].attributes.push({
						id: "sphere-marker",
						label: game.i18n.localize("POWER_LABEL.SPHERE"),
						attribute: "resolute",
						type: game.symbaroum.config.TYPE_ATTRIBUTE,
						abilityMod: true,
						force: forceSphere,
					});
				}
			}
		}

		this._getToughnessValues(combatMods.toughness);
		this._getCorruptionValues(combatMods.corruption);

		// activeArmor is the last active armor in the list of non-stackable armors

		let totDefense = 0;
		let defense = { attribute: "quick", defMsg: "No msg" };
		let damageProt = this._getDamageProtections();

		let activeArmor = {};
		if (allArmors.length > 0) {
			// Should always have an item
			system.armors = this._evaluateArmors(allArmors, combatMods);
			// Active Armor - last one
			for (let i = 0; i < system.armors.length; i++) {
				if (system.armors[i].id == primaryArmor.id) {
					// Just copy data
					// missing are:
					activeArmor = system.armors[i];
				}
			}
		}
		// let totDefense = defense.attDefValue - activeArmor.impedingMov + system.bonus.defense;
		system.weapons = this._evaluateWeapons(allWeapons, combatMods);

		// game.symbaroum.log("all the active armors",activeArmor);
		system.combat = activeArmor;
		// suppleant our combat details for weaponModifiers
		system.combat.combatMods = combatMods;

		if (!game.settings.get("symbaroum", "manualInitValue")) {
			this._getInitiativeAttribute(combatMods.initiative);
		}

		let attributeInit = system.initiative.attribute.toLowerCase();
		// Primary attribute
		// Secondary attribute / 10
		// Bonus
		// Skill bonus
		system.initiative.value = system.attributes[attributeInit].total + system.attributes.vigilant.total / 100;
		system.initiative.label = system.attributes[attributeInit].label;

		let rrAbility = this.items.filter((item) => item.system.reference === "rapidreflexes");
		if (rrAbility.length != 0) {
			if (rrAbility[0].system.master.isActive) system.initiative.value += game.symbaroum.config.RAPIREFLEXINIBONUS;
		}
		// Hook - symbaroumSecondary
	}

	_computePower(system, item) {
		if (item.system.isRitual) {
			item.system.actions = "Ritual";
			this.system.numRituals = this.system.numRituals + 1;
			if (this.system.numRituals > game.symbaroum.config.expCosts.ritual["free"]) {
				// This needs to check if running with alternative rules for additional rituals, APG p.102
				item.system.bonus.experience.cost = game.settings.get("symbaroum", "optionalMoreRituals") ? game.symbaroum.config.expCosts.ritual["cost"] : 0;
			}
		}

		/* Aussergewoehnliche Eigenschaft v1 (Rudolfs Freigabe 02.12.2026):
		   Stufenleiter +1/+2/+3 je gewaehlter Eigenschaft (Novizen-Dropdown
		   system.exceptionalAttribute). Der Bonus laeuft ueber denselben
		   _addBonusData-Kanal wie die Item-Bonus-Tabs (Aggregation, _msg-
		   Herkunfts-Nachweis, Bonus-Spalte/Gesamt im Eigenschaften-Dialog
		   gratis) - OHNE das gespeicherte Item zu veraendern: der Wert
		   wird je Neuberechnung neu abgeleitet, deshalb direkter Kanal
		   mit einem fluechtigen Objekt statt Schreibzugriff auf
		   item.system.bonus (keine Akkumulation, keine Doppelbuchung mit
		   einem zusaetzlich gepflegten Item-Bonus-Tab-Eintrag - beide
		   summieren sich korrekt additiv).
		   Badge-Fix v1.1 (Rudolfs Freigabe 02.12.2026, Doc 25.3): Die
		   Faehigkeit ist VOLLAUTOMATISCH passiv ohne Wuerfeldialog - das
		   Badge kommt deshalb NICHT aus scriptedAbilities/markScripted
		   (Proben-Badge), sondern aus diesem isIntegrated-Kanal (Muster
		   Alternativer Schaden in item.js), nur wenn die Engine
		   tatsaechlich liefert (Wahl + erlernte Stufe). */
		const exaBonus = getExceptionalAttributeBonus(item);
		if (exaBonus) {
			item.system.isIntegrated = true;
			this._addBonusData(system.bonus, item, { [exaBonus.attribute]: exaBonus.value }, exaBonus.attribute);
		}

		this._addBonus(system, item);
	}

	_computeGear(system, item) {
		if (item.system.isActive) {
			this._addBonus(system, item);
		}
	}

	_addbits(npcDamString) {
		var total = 0,
			s = npcDamString.match(/[+\-]*(\.\d+|\d+(\.\d+)?)/g) || [];
		while (s.length) {
			total += parseFloat(s.shift());
		}
		return total;
	}

	_getDamageProtections() {
		return {
			normal: 1,
			elemental: 1,
			mysticArm: 1,
			mysticIgnArm: 1,
			holy: 1,
			mysticalWeapon: 1,
			poison: 1,
			bleeding: 1,
		};
	}

	_evaluateArmors(activeArmors, combatMods) {
		let armorArray = [];
		for (let item of activeArmors) {
			/* B2 „Rüstungs-Cross“ (Konzept Runde 4 §3.7): Cross-Items
			   (natürliche Rüstung aus Merkmalen) haben KEIN volles
			   Rüstungs-Datenmodell - impeding-Getter fehlt, Bonus-Only-
			   Items (Robust) haben keine NdM-Signatur. Guards: Behinderung
			   per ?? 0 (kein NaN in der Verteidigung), KEIN 1d4-Fallback
			   und KEIN Würfelseiten-Parse für Cross-Zeilen ohne gepflegte
			   Signatur (leere Schutzanzeile statt erfundener Werte). */
			const isCrossArmor = item.type !== "armor" && !item.isNoArmor;
			/* B2 v2: Zeilen-Name/Icon-Override (crossArmorName/crossArmorIcon,
			   leer = Merkmalsname/-bild; ?? ''-Guards, denn template-Defaults
			   füllen Altdaten nicht auf - AGENTS.md). Marker isCrossArmor
			   filtert die Merkmals-Zeilen im Ausrüstungs-Tab heraus (nur
			   Kampf-Tab-Anzeige, Rudolfs v2-Wunsch 3). */
			const crossNameOverride = isCrossArmor ? String(item.system?.crossArmorName ?? "").trim() : "";
			const crossIconOverride = isCrossArmor ? String(item.system?.crossArmorIcon ?? "").trim() : "";
			// baseDamage = roll formula or "0"
			/* B2 v2.1: Cross-Zeilen nutzen den EFFEKTIVEN Grund-Schutz
			   (SL-Pflege ODER stufenautomatischer Kanonik-Default);
			   echte Rüstungen weiter aus item.system.baseProtection. */
			let baseProtection = isCrossArmor ? this._getEffectiveCrossBaseProtection(item) : item.system.baseProtection;
			if (!baseProtection && !isCrossArmor) {
				baseProtection = "1d4"; // TODO move literal to config
			}
			let diceSides = 0;
			if (!item.system.isStackableArmor && !item.isNoArmor && !item.system.isSkin && baseProtection) {
				const sidesMatch = baseProtection.match(/[0-9]d([0-9]+)/);
				diceSides = sidesMatch ? parseInt(sidesMatch[1]) : 0;
			}
			// Start of with full damage from all
			let damageProtection = this._getDamageProtections();
			let defense = {
				defMsg: "",
				attribute: "quick", // TODO move literal to config
			};
			let impeding = item.impeding ?? 0; // B2: Cross-Zeilen ohne impeding-Getter
			let impedingMov = impeding;
			let impedingMagic = impeding;
			let tooltip = "";
			let totDefense = this.system.attributes[defense.attribute].total;
			let allDefenseProt = "";
			let allDefenseProtNPC = 0;
			let unfavourPcProt = "";

			let armorModifiers = combatMods.armors[item.id];

			for (let i = 0; i < armorModifiers.attributes.length; i++) {
				// weaponModifers.attribute[i].label
				let replacementAttribute = armorModifiers.attributes[i].attribute;
				/* Kräfte-Paket 1 (Sphäre, Wahlmodell B): force-Mitglieder
				   setzen die Wahl DIREKT durch (keine Höher-Wert-Automatik:
				   die Dialog-Wahl bindet bis zum Kraftende); ohne force
				   bleibt die Taktiker-Mechanik (ersetze nur, wenn höher). */
				if (armorModifiers.attributes[i].force) {
					if (defense.attribute !== replacementAttribute) {
						defense.attribute = replacementAttribute;
						defense.defMsg = `${game.symbaroum.htmlEscape(armorModifiers.attributes[i].label)}<br/>`;
						totDefense = this.system.attributes[defense.attribute].total;
					}
				} else if (this.system.attributes[defense.attribute].total < this.system.attributes[replacementAttribute].total) {
					defense.attribute = replacementAttribute;
					defense.defMsg = `${game.symbaroum.htmlEscape(armorModifiers.attributes[i].label)}<br/>`;
					totDefense = this.system.attributes[defense.attribute].total;
				}
			}
			if (armorModifiers.specialEffects.includes(game.symbaroum.config.SPECIAL_MIN_DEFENSE)) {
				// Magic drop
				totDefense = 5;
			}

			for (let i = 0; i < armorModifiers.defenseModifiers.length; i++) {
				totDefense = totDefense + armorModifiers.defenseModifiers[i].modifier;

				defense.defMsg += ` ${game.symbaroum.htmlEscape(armorModifiers.defenseModifiers[i].label)}(${armorModifiers.defenseModifiers[i].modifier})<br/>`;
			}

			for (let i = 0; i < armorModifiers.protectionChoices.length; i++) {
				let protChoice = armorModifiers.protectionChoices[i];
				if (protChoice.type == game.symbaroum.config.DAM_DICEUPGRADE) {
					diceSides += protChoice.diceUpgrade;
					tooltip += `${game.symbaroum.htmlEscape(protChoice.label)}</br>`;
				} else {
					let restricted = false;
					let alternatives = protChoice.alternatives;
					for (let j = 0; j < alternatives.length; j++) {
						allDefenseProt += `${alternatives[j].protectionMod}[${game.symbaroum.htmlEscape(protChoice.label)}]`;
						allDefenseProtNPC += alternatives[j].protectionModNPC;
						// tooltip += `${game.symbaroum.htmlEscape(protChoice.label)}</br>`;
						tooltip += `${game.symbaroum.htmlEscape(protChoice.label)}</br>`;
					}
				}
			}

			for (let i = 0; i < armorModifiers.impedingModifiers.length; i++) {
				if (armorModifiers.impedingModifiers[i].modifier !== undefined) {
					impedingMov = Math.max(0, impedingMov - armorModifiers.impedingModifiers[i].modifier);
					defense.defMsg += ` ${game.symbaroum.htmlEscape(armorModifiers.impedingModifiers[i].label)}<br/>`;
				}
				if (armorModifiers.impedingModifiers[i].modifierMagic !== undefined) {
					impedingMagic = Math.max(0, impedingMagic - armorModifiers.impedingModifiers[i].modifierMagic);
				}
			}
			totDefense -= impedingMov;

			// A39 Belastungssystem: automatischer Verteidigungs-Malus bei
			// Überlastung (optional, nur bei aktivierter Regel) - genau wie
			// die Rüstungsbehinderung ein Abzug auf die Verteidigung; der
			// Hinweis erscheint in der Rüstungs-Tooltip-Meldung.
			const encumbranceMalus = this.system.encumbrance?.defenseMalus ?? 0;
			if (encumbranceMalus > 0) {
				totDefense -= encumbranceMalus;
				defense.defMsg += `${game.i18n.localize("WEIGHT.DEFENSE_MALUS_LABEL")} (-${encumbranceMalus})<br/>`;
			}

			for (let i = 0; i < armorModifiers.damageReductions.length; i++) {
				// Multiplciable at the moment? or should we just do lowest? no one knows
				if (armorModifiers.damageReductions[i].normal !== undefined) {
					damageProtection.normal = damageProtection.normal * armorModifiers.damageReductions[i].normal;
				}
				if (armorModifiers.damageReductions[i].elemental !== undefined) {
					damageProtection.elemental = damageProtection.elemental * armorModifiers.damageReductions[i].elemental;
				}
				if (armorModifiers.damageReductions[i].mysticArm !== undefined) {
					damageProtection.mysticArm = damageProtection.mysticArm * armorModifiers.damageReductions[i].mysticArm;
				}
				if (armorModifiers.damageReductions[i].mysticIgnArm !== undefined) {
					damageProtection.mysticIgnArm = damageProtection.mysticIgnArm * armorModifiers.damageReductions[i].mysticIgnArm;
				}
				if (armorModifiers.damageReductions[i].holy !== undefined) {
					damageProtection.holy = damageProtection.holy * armorModifiers.damageReductions[i].holy;
				}
				if (armorModifiers.damageReductions[i].mysticalWeapon !== undefined) {
					damageProtection.mysticalWeapon = damageProtection.mysticalWeapon * armorModifiers.damageReductions[i].mysticalWeapon;
				}
				if (armorModifiers.damageReductions[i].poison !== undefined) {
					damageProtection.poison = damageProtection.poison * armorModifiers.damageReductions[i].poison;
				}
				if (armorModifiers.damageReductions[i].bleeding !== undefined) {
					damageProtection.bleeding = damageProtection.bleeding * armorModifiers.damageReductions[i].bleeding;
				}
			}
			if (this.system.bonus.defense) {
				totDefense = totDefense + this.system.bonus.defense;

				defense.defMsg += `${game.i18n.localize("ATTRIBUTE.BONUS")} (${this.system.bonus.defense.toString()})<br/>`;
			}
			// game.symbaroum.log(armorModifiers);
			let diceRoller = "";
			if ((item.isNoArmor || item.system.isSkin) && diceSides === 0) {
				// allDefenseProtNPC contains a 0 if npc
				diceRoller = this.system.isPlayer ? "0" : "";
			} else if (!item.system.isStackableArmor && (!isCrossArmor || diceSides > 0)) {
				/* B2: Cross-Bonus-Zeilen (Robust, keine Signatur) bleiben
				   ohne Würfelanteil - der RS-Bonus wandert über die
				   protectionChoices auf die Zielformeln. */
				diceRoller = this.system.isPlayer ? `1d${diceSides}` : game.symbaroum.config.npcFixedFromSides(diceSides);
				unfavourPcProt = `2d${diceSides}kl${allDefenseProt}`;
			}
			let finalProtText = diceRoller + (this.system.isPlayer ? allDefenseProt : allDefenseProtNPC) + "";

			if (isNaN(totDefense)) {
				game.symbaroum.error("totDefense is NaN - resetting to 0 - investigate logs");
				ui.notifications?.error("totDefense is NaN - resetting to 0 - investigate logs");
				totDefense = 0;
			}

			armorArray.push({
				_id: item.id,
				id: item.id,
				name: crossNameOverride || item.name, // B2 v2: crossArmorName-Override
				base: isCrossArmor ? baseProtection : item.system.baseProtection, // B2 v2.1: effektiver Grund-Schutz auf Cross-Zeilen
				bonus: item.system.bonusProtection,
				displayText: finalProtText.replace(/(d1\[[^\]]+\])/g, ""),
				displayTextShort: finalProtText.replace(/(d1\[[^\]]+\])/g, "").replace(/\[[^\]]+\]/g, ""),
				protectionPc: finalProtText,
				protectionNpc: game.symbaroum.config.npcFixedFromSides(diceSides) + allDefenseProtNPC + "",
				unfavourPcProt: unfavourPcProt,
				tooltip: tooltip,
				impeding: impeding,
				impedingMov: impedingMov,
				impedingMagic: impedingMagic,
				isActive: item.system.isActive,
				isEquipped: item.system.isEquipped,
				isNoArmor: item.isNoArmor,
				isCrossArmor: isCrossArmor, // B2 v2: Ausrüstungs-Tab-Filter-Basis
				img: crossIconOverride || item.img, // B2 v2: crossArmorIcon-Override
				tooltipProt: tooltip,
				defense: totDefense,
				defenseAttribute: {
					attribute: defense.attribute,
					label: this.system.attributes[defense.attribute].label,
				},
				defmod: 10 - totDefense,
				msg: defense.defMsg,
				damageProt: damageProtection,
				damageReductions: armorModifiers.damageReductions,
			});
		}
		return armorArray;
	}

	_evaluateWeapons(activeWeapons, combatMods) {
		let weaponArray = [];
		for (let item of activeWeapons) {
			/* MM-Paket 2 v1.2 Cross-Flag-Waffen (Konzept Runde 3, Teil A - Commit 1):
			   Merkmals-Waffen laufen durch dieselbe Vorbereitung wie echte
			   Waffen. Kanonik aus config.js (CROSS_WEAPON_TRAITS), GM-Override
			   je Merkmals-Item ueber die additiven Felder system.baseDamage /
			   system.attribute (modernes Blatt, GM-only; leer = Kanonik). */
			const crossCfg = game.symbaroum.config.CROSS_WEAPON_TRAITS[item.system.reference] ?? null;
			let crossNumAttacks = 1;
			let crossNoDamage = false;
			if (crossCfg !== null) {
				const crossLvl = item.getLevel?.()?.level ?? 0;
				crossNumAttacks = crossLvl >= (crossCfg.numAttacksFromLevel ?? 1) ? Math.max(1, crossCfg.numAttacks) : 1;
			}
			let attribute = item.system.attribute;
			if (crossCfg !== null && !attribute) attribute = crossCfg.attribute;
			/* Geistform-Paket v1.1 (Rudolfs R5-Entscheidung 01.12.): Die
			   Waffen-Felder fuer Alternativen Schaden sind STILLGELEGT -
			   der Waffen-DTO traegt dieses Feld nicht mehr; das Merkmal
			   (Trait) steuert den Angriffsdialog-Block. */
			let tooltip = "";
			let baseDamage = item.system.baseDamage;
			if (baseDamage === undefined) {
				baseDamage = "1d8"; // TODO move literal to config
			}
			if (crossCfg !== null) {
				const gmBase = String(baseDamage ?? "").trim();
				if (gmBase !== "") {
					/* GM-Formel gewinnt (auch exotische wie "1d10+1d4" - die
					   Normalisierung unten fasst Cross-Formeln nicht an). */
					baseDamage = gmBase;
				} else if (crossCfg.noDamage) {
					/* "speziell" (Bola- bzw. Spuck-Form): kein Wurfschaden -
					   die Waffe trifft/Kritisiert, aber wuerfelt 0 Schaden;
					   Anzeige "speziell" (Rider/Zeilen tragen die Wirkung). */
					crossNoDamage = true;
					baseDamage = "0";
				} else if (crossCfg.damageFromUnarmed) {
					/* Greifklauen: unbewaffnete Waffe inkl. Natuerliche-
					   Waffe-Staffelung (+2 Wuerfelseiten je Stufe, max 1W12;
					   ohne Item-Fallback 1W6). */
					const unarmedItem = activeWeapons.find((w) => w?.system?.reference === "unarmed");
					const sidesMatch = String(unarmedItem?.system?.baseDamage ?? "").match(/[0-9]d([0-9]+)/);
					let clawSides = sidesMatch ? parseInt(sidesMatch[1]) : 6;
					clawSides = Math.min(12, clawSides + 2 * getActorAbilityLevel(this, "naturalweapon"));
					baseDamage = `1d${clawSides}`;
				} else if (crossCfg.naturalWeaponSides) {
					/* Knochengeschoss (Vault-Steckbrief): Schaden nach der
					   Stufe des Merkmals Natuerliche Waffe (0-3 ->
					   1W6/1W8/1W10/1W12). */
					const boneSides = Math.min(12, 6 + 2 * getActorAbilityLevel(this, "naturalweapon"));
					baseDamage = `1d${boneSides}`;
				} else if (crossCfg.baseDamageByLevel) {
					/* "Natuerliche Waffe" v1: stufenautomatische RAW-Leiter
					   (1W6/1W8/1W10 je Stufe 1/2/3; NSC-Festwerte 3/4/5
					   entstehen unten ueber npcFixedFromSides). GM-Formel
					   gewinnt oben, Waffenlos bleibt nackt (keine Doppel-
					   Kronen); Zeilen-Gate rowFromLevel 1 sichert lvl >= 1. */
					const naturalLvl = item.getLevel?.()?.level ?? 0;
					baseDamage = crossCfg.baseDamageByLevel[naturalLvl] ?? "1d6";
				} else {
					baseDamage = crossCfg.baseDamage ?? "1d6";
				}
			}
			let bonusDamage = "";
			let damageFavour = 0;
			let pcDamage = "";
			let npcDamage = 0;
			let attributeMod = 0;
			let numAttacks = 1;
			let weaponModifiers = combatMods.weapons[item.id];
			// game.symbaroum.log("weaponModifiers",weaponModifiers)
			// Loop through attribute selection - pick highest
			weaponModifiers.package[0].member.forEach((member) => {
				if (member.type == game.symbaroum.config.TYPE_ATTRIBUTE) {
					// weaponModifers.attribute[i].label
					let replacementAttribute = member.attribute;
					if (this.system.attributes[attribute].total < this.system.attributes[replacementAttribute].total) {
						attribute = replacementAttribute;
					}
				}
			});

			// Max number of attacks with this weapon (caveat, abilities that uses two different weapons still apply as we can't figure out order)
			numAttacks = weaponModifiers.maxAttackNb;

			for (let i = 0; i < weaponModifiers.attackModifiers?.length; i++) {
				// weaponModifers.attribute[i].label
				attributeMod += weaponModifiers.attackModifiers[i].modifier;
				tooltip += game.symbaroum.htmlEscape(weaponModifiers.attackModifiers[i].label) + ", ";
			}

			let displayText = "";
			let firstAttack = "";
			let plusAttacks = ""; // bonus for non-first attacks
			let allAttacks = ""; // bonus for all attacks (including first & single)
			let singleAttack = [];

			let firstAttackNPC = 0;
			let plusAttacksNPC = 0;
			let allAttacksNPC = 0; // bonus for all attacks (including first & single)
			let singleAttackNPC = [];

			/* MM-Paket 2 v1.2 Cross-Flag-Waffen: "speziell"-Waffen (Greifzunge/
			   Giftspucke) tragen bewusst KEINE Wuerfelformel (0 Schaden) - der
			   Regex greift dann leer, diceSides bleibt 0 (alle npcFixedFromSides-
			   Verbraucher sind 0-sicher). */
			let diceSidesMatch = baseDamage.match(/[0-9]d([0-9]+)/);
			let diceSides = diceSidesMatch ? parseInt(diceSidesMatch[1]) : 0; // NEEDS CHANGING - assumes base damage is always a dice (might be true)
			weaponModifiers.package.forEach((pack) => {
				let isDefaultPackage = pack.type === game.symbaroum.config.PACK_DEFAULT;
				for (let i = 0; i < pack.member.length; i++) {
					let damChoice = pack.member[i];

					if (damChoice.type == game.symbaroum.config.DAM_DICEUPGRADE) {
						diceSides += damChoice.diceUpgrade;
					} else if (damChoice.type == game.symbaroum.config.DAM_MOD || damChoice.type == game.symbaroum.config.DAM_RADIO) {
						let restricted = false;
						let alternatives = damChoice.alternatives;

						// game.symbaroum.log("Weapon alts", alternatives);

						for (let j = 0; j < alternatives.length; j++) {
							/*if(ecDamage) {
                                if(!ecOptional) {
                                    pcDamage += alternatives[j].damageMod+"["+damChoice.label+"]";
                                    npcDamage += parseInt(alternatives[j].damageModNPC);
                                    tooltip += damChoice.label +", ";
                                } else {
                                    tooltip += damChoice.label +", ";
                                }
                                ecDamage = false;
                            }*/
							if (alternatives[j].restrictions) {
								if (alternatives[j].restrictions.includes(game.symbaroum.config.DAM_ACTIVE)) {
									singleAttack.push(alternatives[j].damageMod + "[" + damChoice.label + "]");
									singleAttackNPC.push(alternatives[j].damageModNPC);
								} else if (alternatives[j].restrictions.includes(game.symbaroum.config.DAM_1STATTACK)) {
									firstAttack += alternatives[j].damageMod + "[" + damChoice.label + "]";
									firstAttackNPC += alternatives[j].damageModNPC;
								} else if (alternatives[j].restrictions.includes(game.symbaroum.config.DAM_NOTACTIVE)) {
									plusAttacks += alternatives[j].damageMod + "[" + damChoice.label + "]";
									plusAttacksNPC += alternatives[j].damageModNPC;
								} else {
									// terminate
									allAttacks += alternatives[j].damageMod + "[" + damChoice.label + "]";
									allAttacksNPC += alternatives[j].damageModNPC;
								}
							} else {
								// terminate
								allAttacks += alternatives[j].damageMod + "[" + damChoice.label + "]";
								allAttacksNPC += alternatives[j].damageModNPC;
							}
						}
					}
				}
			});
			// game.symbaroum.log("Weapon stats", item.name,"attacks", numAttacks, "1d"+diceSides,"plus ",plusAttacksNPC, "single", singleAttackNPC, "first", firstAttackNPC, "Allattacks", allAttacksNPC, "npcDamage", npcDamage);
			// game.symbaroum.log("Weapon stats", item.name,"attacks", numAttacks, "1d"+diceSides,"plus ",plusAttacks, "single", singleAttack, "first", firstAttack, "Allattacks", allAttacks);
			npcDamage = game.symbaroum.config.npcFixedFromSides(diceSides) + npcDamage; // TODO max dice sides == 12

			// Display Npc damage is:
			for (let i = 0; i < numAttacks; i++) {
				let dam = game.symbaroum.config.npcFixedFromSides(diceSides) + (i == 0 ? firstAttackNPC : 0) + plusAttacksNPC + allAttacksNPC;
				displayText += dam;
				if (!game.settings.get("symbaroum", "showNpcAttacks")) {
					break;
				}
				if (i + 1 < numAttacks) {
					// not last element
					displayText += "/";
				}
			}
			// Prefix with all single attacks, if any
			let singleText = "";
			if (game.settings.get("symbaroum", "showNpcAttacks")) {
				for (let i = 0; i < singleAttackNPC.length; i++) {
					let dam = game.symbaroum.config.npcFixedFromSides(diceSides) + firstAttackNPC + allAttacksNPC + singleAttackNPC[i];
					singleText += dam + " ";
					if (i + 1 < singleAttackNPC.length) {
						// not last element
						singleText += "| ";
					}
				}
				if (singleText !== "") {
					singleText += ", ";
				}
			}
			/* MM-Paket 2 v1.2 Cross-Flag-Waffen: echte Waffen normalisieren
			   wie bisher auf "1d{sides}". "Natuerliche Waffe" v1.1 (Rudolfs
			   Testrunde 1, Punkt 7 - Defektfix): Cross-Zeilen normalisieren
			   MIT, wenn die Basisformel eine REINE Wuerfelform ist (nur
			   XdY ohne Zusatzterme) - vorher fielen Stufen-Upgrade-
			   Mitglieder (z. B. Gestaltwandel +2 Wuerfelseiten) ins
			   Leere: diceSides stieg, aber die Zeilen-Formel wurde nie
			   daraus neu gebaut (SC zeigte 1d6, NSC-Festwert dagegen
			   npcFixedFromSides(diceSides) MIT Upgrade - Schieflage).
			   "Speziell" ("0", keine 1d0-Kippung) und GM-Formeln mit
			   Zusatztermen (z. B. "1d10+1d4") bleiben vollstaendig
			   durchgereicht. */
			const crossPlainDice =
				crossCfg !== null && !crossNoDamage && /^(0|[1-9]\d*)d[1-9]\d*$/.test(String(baseDamage ?? ""));
			if (!crossNoDamage && (!crossCfg || crossPlainDice) && diceSides > 0) baseDamage = `1d${diceSides}`;
			let baseDamageNPC = game.symbaroum.config.npcFixedFromSides(diceSides);
			if (weaponModifiers.specialEffects.includes(game.symbaroum.config.DAM_FAVOUR) && !crossNoDamage) {
				baseDamage = `2d${diceSides}kh`;
				damageFavour = 1;
			}
			pcDamage = baseDamage + allAttacks;

			if (this.system.isPlayer) {
				displayText = baseDamage + firstAttack + allAttacks;
			} else {
				displayText = singleText + displayText;
			}
			/* MM-Paket 2 v1.2 Cross-Flag-Waffen: "speziell"-Anzeige statt der
			   0er-Formel (Kampf-Tab-Zeile + Wuerfeldialog). */
			if (crossNoDamage) {
				displayText = game.i18n.localize("TRAIT_MM2.CROSS_DAMAGE_SPECIAL");
			}

			/* B2 v2: Merkmals-Waffenzeilen - Name/Icon-Override
			   (crossWeaponName/crossWeaponIcon, leer = Merkmalsname/-bild,
			   ?? ''-Guards für Altdaten) und isCrossWeapon-Marker
			   (Ausrüstungs-Tab-Filter: Merkmals-Zeilen nur Kampf-Tab). */
			const isCrossWeapon = item.type !== "weapon";
			const crossWeaponNameOverride = isCrossWeapon ? String(item.system?.crossWeaponName ?? "").trim() : "";
			const crossWeaponIconOverride = isCrossWeapon ? String(item.system?.crossWeaponIcon ?? "").trim() : "";
			let itemID = item.id;
			weaponArray.push({
				id: itemID,
				sort: item.sort,
				name: crossWeaponNameOverride || item.name, // B2 v2: crossWeaponName-Override
				img: crossWeaponIconOverride || item.img, // B2 v2: crossWeaponIcon-Override
				attribute: attribute,
				attributeLabel: this.system.attributes[attribute].label,
				attributeValue: this.system.attributes[attribute].total + attributeMod,
				attributeMod: 10 - attributeMod - this.system.attributes[attribute].total,
				tooltip: tooltip,
				/* MM-Paket 2 v1.2 Cross-Flag-Waffen: Merkmals-Waffen sind immer
				   aktiv/angelegt (das Merkmal selbst ist das "Tragen") und
				   tragen die Reichweiten-/Nahkampf-Flags aus der Kanonik. */
				isCrossWeapon: isCrossWeapon, // B2 v2: Ausrüstungs-Tab-Filter-Basis
				isActive: crossCfg !== null || item.system.isActive,
				isEquipped: crossCfg !== null || item.system.isEquipped,
				reference: item.system.reference,
				isMelee: crossCfg !== null ? crossCfg.isMelee : item.system.isMelee,
				isDistance: crossCfg !== null ? crossCfg.isDistance : item.system.isDistance,
				/* Serien-Vorbelegung (nur Cross-Waffen belegt): enhancedAttack-
				   Roll uebernimmt sie als numberofAttacks-Preset (Dialog-Radio
				   bleibt uebersteuerbar). */
				numAttacks: crossNumAttacks,
				isArtifact: item.system.isArtifact,
				qualities: item.system.qualities,
				damage: {
					base: baseDamage,
					npcBase: baseDamageNPC,
					bonus: bonusDamage,
					displayText: displayText,
					displayTextShort: displayText.replace(/(d1\[[^\]]+\])/g, "").replace(/\[[^\]]+\]/g, ""),
					pc: pcDamage,
					npc: npcDamage,
					damageFavour: damageFavour,
				},
			});
		}
		return weaponArray;
	}

	_getActiveArmors() {
		// let armorList = this.system.items.filter(element => element.system.isArmor);
		let armorList = Array.from(armorList.values()).sort((a, b) => {
			if (a.type == b.type) {
				return a.name == b.name ? 0 : a.name < b.name ? -1 : 1;
			} else {
				return game.symbaroum.config.itemSortOrder.indexOf(a.type) - game.symbaroum.config.itemSortOrder.indexOf(b.type);
			}
		});
		return armorList;
	}

	_getInitiativeAttribute(initiativeSelection) {
		let attributeInit = "quick";
		for (let i = 0; i < initiativeSelection.length; i++) {
			// game.symbaroum.log("Initiative - compare",initiativeSelection[i].attribute, this.system.attributes[attributeInit].total, this.system.attributes[initiativeSelection[i].attribute].total)
			if (this.system.attributes[attributeInit].total < this.system.attributes[initiativeSelection[i].attribute].total) {
				attributeInit = initiativeSelection[i].attribute;
			}
		}
		this.system.initiative.attribute = attributeInit;
	}

	_getToughnessValues(toughnessMods) {
		let strong = this.system.attributes.strong.total;
		let toughBonus = this.system.bonus.toughness.max;
		let noPain = false;
		let toughMax = strong > 10 ? strong : 10;
		for (let i = 0; i < toughnessMods.length; i++) {
			if (toughnessMods[i].type == game.symbaroum.config.SEC_ATT_MULTIPLIER) {
				toughMax = Math.ceil(strong * toughnessMods[i].value);
			}
			if (toughnessMods[i].type == game.symbaroum.config.SEC_ATT_BONUS) {
				toughBonus += toughnessMods[i].value;
			}
			if (toughnessMods[i].type == game.symbaroum.config.NO_TRESHOLD) {
				noPain = true;
			}
		}
		this.system.health.toughness.max = toughMax + toughBonus;

		// Hunger v1.1 (Testrunde 1, Punkt 7 — Rudolfs Freigabe
		// „Variante 1"): Istwert wirksam auf das (ggf. durch den
		// Hunger-Stärke-Malus gesenkte) Maximum klemmen — rein
		// berechnet, NICHT persistiert (A-live wie der Malus selbst):
		// nach dem Verzehren kehrt der alte Istwert zurück, es geht
		// nichts verloren. Alle Konsumenten, die
		// system.health.toughness.value lesen (Vitalanzeige, Heilung,
		// Loot-Tod-Automatik), sehen den geklemmten Wert.
		if (this.system.health.toughness.value > this.system.health.toughness.max) {
			this.system.health.toughness.value = this.system.health.toughness.max;
		}

		this.system.hasNoPainThreshold = noPain;
		if (noPain) {
			this.system.health.toughness.threshold = 0;
		} else {
			this.system.health.toughness.threshold = Math.ceil(strong / 2) + this.system.bonus.toughness.threshold;
			/* MM-Paket 2 v1 (Gestaltwandel-Baustein, Rudolfs Baufrage-
			   Antwort "Kern MIT Gestaltwandel bauen"): Robust (M) I in
			   Bestiengestalt - die Meister-Form liest +2 auf die
			   Zaehigkeitsschwelle DIREKT vom aktiven shapeshift-Marker
			   (Feuerseele-Gate-Muster firesoulActiveLevel). Bewusst
			   INLINE gelesen: actor.js importiert item.js nicht, der
			   Marker-Read entspricht shapeshiftActiveLevel in item.js
			   (Legacy-Zahlen-flagData und Objekt-flagData mit .level). */
			const ssMarker = this.hasCondition?.('shapeshift');
			if (ssMarker) {
				const ssFlagData = ssMarker.getFlag?.(game.system.id, 'flagData');
				if ((Number(ssFlagData?.level) || 0) >= 3) {
					/* "Natuerliche Waffe" v1.1 (Q2-Sichtbarkeit, Rudolfs
					   Hausregel): Das Form-Merkmal Robust erhoehen den
					   GESAMTEFFEKT um maximal eine Stufe - besitzt der
					   Mystiker Robust selbst, greift die Form eine Stufe
					   hoeher (Schwellen-Beitrag 2/3/4 nach Gesamtstufe
					   I/II/III, Progression 1 + Stufe). Der v1.1-Form-
					   Marker schreibt den Hausregel-Wert als robustBonus
					   (mysticPowerSetupShapeshift); Altdaten-Marker ohne
					   das Feld behalten den pauschalen +2-Fallback. */
					const robustBonus = Number(ssFlagData?.robustBonus);
					this.system.health.toughness.threshold += Number.isFinite(robustBonus) && robustBonus > 0
						? robustBonus
						: game.symbaroum.config.MM2_ROBUST_BONUS_PER_LEVEL;
				}
			}
		}
	}

	_getCorruptionValues(corruptionMods) {
		let resolute = this.system.attributes.resolute.total;
		let corruptionBonus = this.system.bonus.corruption.max;
		let corruptionThreshold = Math.ceil(resolute / 2);
		let isThoroughlyCorrupt = false;
		let corruptionMax = resolute;
		for (let i = 0; i < corruptionMods.length; i++) {
			if (corruptionMods[i].type == game.symbaroum.config.SEC_ATT_MULTIPLIER) {
				corruptionMax = Math.ceil(resolute * corruptionMods[i].value);
			}
			if (corruptionMods[i].type == game.symbaroum.config.THRESHOLD_MULTIPLIER) {
				corruptionThreshold = Math.ceil(resolute * corruptionMods[i].value);
			}
			if (corruptionMods[i].type == game.symbaroum.config.SEC_ATT_BONUS) {
				corruptionBonus += corruptionMods[i].value;
			}
			if (corruptionMods[i].type == game.symbaroum.config.NO_TRESHOLD) {
				isThoroughlyCorrupt = true;
			}
		}

		this.system.isThoroughlyCorrupt = isThoroughlyCorrupt;
		if (isThoroughlyCorrupt) {
			this.system.health.corruption.threshold = 0;
			this.system.health.corruption.max = 0;
		} else {
			this.system.health.corruption.threshold = corruptionThreshold + this.system.bonus.corruption.threshold;
			this.system.health.corruption.max = corruptionMax + corruptionBonus;
		}
		let corr = this.system.health.corruption;
		corr.value = corr.temporary + corr.longterm + corr.permanent;
	}

	_getNoArmor() {
		// create noArmor
		let noArmor = {};
		noArmor.system = {};
		noArmor.system = foundry.utils.deepClone(game.model.Item.armor);
		noArmor.impeding = 0;

		noArmor.id = game.symbaroum.config.noArmorID;
		noArmor.name = game.i18n.localize("ARMOR.NOARMOR_NAME");
		noArmor.type = noArmor.type = "armor";
		noArmor.img = "icons/equipment/chest/shirt-simple-white.webp";
		noArmor.system.isArmor = true;
		noArmor.system.isActive = true;
		noArmor.system.isStackableArmor = false;
		noArmor.isNoArmor = true;
		return noArmor;
	}

	_getCrossArmorCandidates() {
		/* B2 v2 „Rüstungs-Cross“: Kandidaten-Menge der natürlichen
		   Rüstungen - Kanonik (CROSS_ARMOR_TRAITS, Gelernt-Gate mit
		   rowFromLevel) ODER crossFlag='armor' (R4-8: Bestandswelten
		   ohne Radio-Submit laufen über die Kanonik weiter; gestufte
		   Flag-Items erst mit aktiver Novize-Stufe), Rezeptur-Typ-Gate
		   (R4-11: Elixiere bleiben reine Sheet-Vorbereitung). Geteilt
		   zwischen _getArmors (Zeilen nur mit gepflegtem Grund-Schutz,
		   Signatur) und _applyCrossArmorBonuses (Bonus-/Stapelbar-
		   Verteiler, auch ohne eigene Zeile). */
		return this.items.filter((element) => {
			if (element.type === "rezeptur") return false;
			const crossCfg = element.type === "trait" ? game.symbaroum.config.CROSS_ARMOR_TRAITS[element.system.reference] : null;
			if (crossCfg) {
				if (game.symbaroum.config.LEVELLESS_TRAITS.includes(element.system.reference)) return true;
				const lvl = element.getLevel?.()?.level ?? 0;
				if (lvl > 0 && lvl >= (crossCfg.rowFromLevel ?? 1)) return true;
			}
			if (element.system.crossFlag !== "armor") return false;
			if (element.system.hasLevels && (element.getLevel?.()?.level ?? 0) === 0) return false;
			return true;
		});
	}

	_getEffectiveCrossBaseProtection(item) {
		/* B2 v2.1 (Testrunde 28.11., Punkt 4a): Effektiver Grund-Schutz
		   einer Cross-Zeile - SL-gepflegtes Feld gewinnt, sonst stufen-
		   automatischer Kanonik-Default (CROSS_ARMOR_TRAITS.<ref>.
		   baseProtectionByLevel, z. B. Gepanzert 1d4/1d6/1d8 nach
		   Stufe; Progression aus dem Bestandsautomaten abgeleitet).
		   Custom-Items und Robust (bonus-only) erhalten KEINEN
		   Kanonik-Grund-Schutz: leer = keine Signatur-Zeile. */
		const maintained = (item.system?.baseProtection ?? "").toString().trim();
		if (maintained !== "") return maintained;
		const crossCfg = item.type === "trait" ? game.symbaroum.config.CROSS_ARMOR_TRAITS[item.system.reference] : null;
		if (!crossCfg?.baseProtectionByLevel) return "";
		const lvl = item.getLevel?.()?.level ?? 0;
		return (crossCfg.baseProtectionByLevel[lvl] ?? "").toString();
	}

	_getArmors() {
		/* B2 v2 „Rüstungs-Cross“ (MM2, Konzept Runde 4 §3.7): Merkmals-
		   Referenzen aus CROSS_ARMOR_TRAITS (Gepanzert = Signatur-
		   natürliche Rüstung, Robust = RS-Bonus) laufen als ADDITIVE
		   Rüstungen durch DIESEN Eintrittspunkt - bewusst NICHT über
		   einen system.isArmor-Flip (Präzedenz B1-Waffenpfad: alle
		   type==='armor'-Filter bleiben unberührt, Cross-Items bleiben
		   trait-Typ). Wert-Gate v2: Zeilen entstehen NUR aus gepflegtem
		   Grund-Schutz-Feld (Signatur); Bonus-only-Items (Robust) sind
		   reine Verteiler ohne eigene Zeile (_applyCrossArmorBonuses
		   scannt die Kandidaten direkt) - Bestandsschutz: nie submittete
		   Radio-Presets bleiben unsichtbar. */
		/* B2 v2: Zeilen entstehen NUR mit effektivem Grund-Schutz
		   (SL-Pflege ODER stufenautomatischer Kanonik-Default, v2.1);
		   Bonus-only-Items (Robust) sind reine Verteiler ohne eigene
		   Zeile (_applyCrossArmorBonuses scannt die Kandidaten direkt). */
		const crossArmorSet = new Set(this._getCrossArmorCandidates().map((element) => element.id));
		let armorArray = this.items.filter(
			(element) =>
				element.system.isArmor ||
				(crossArmorSet.has(element.id) && this._getEffectiveCrossBaseProtection(element) !== "")
		);
		armorArray = Array.from(armorArray.values()).sort((a, b) => {
			if (a.type == b.type) {
				return a.name == b.name ? 0 : a.name < b.name ? -1 : 1;
			} else {
				return game.symbaroum.config.itemSortOrder.indexOf(a.type) - game.symbaroum.config.itemSortOrder.indexOf(b.type);
			}
		});
		return armorArray;
	}

	_getCrossSignatureArmor(allArmors) {
		/* B2 „Rüstungs-Cross“: Cross-Item MIT NdM-Grund-Schutz-Signatur
		   (natürliche Rüstung, z. B. Gepanzert 1W8) - Kandidat für die
		   primäre Rüstung, solange keine getragene Rüstung aktiv ist.
		   B2 v2.1: auch die stufenautomatische Kanonik-Signatur (leeres
		   SL-Feld) zählt - effektiver Grund-Schutz statt Rohfeld.
		   Nur-Bonus-Items (Robust) sind keine Signatur; echte Rüstungen
		   laufen weiter über den isArmor-Pfad (kein Cross). */
		return (
			allArmors.find(
				(item) =>
					item.type !== "armor" &&
					!item.isNoArmor &&
					/[0-9]d[0-9]+/.test(this._getEffectiveCrossBaseProtection(item))
			) ?? null
		);
	}

	_applyCrossArmorBonuses(combatMods, allArmors) {
		/* B2 v2 „Rüstungs-Cross“ (MM2, Konzept Runde 4 §3.7): Der Verteiler
		   scannt die Cross-Kandidaten DIREKT aus this.items (Bonus-only-
		   Items wie Robust erzeugen seit v2 keine eigene Zeile mehr).
		   Zwei Hebel aus den SL-gepflegten Feldern:
		   (a) Bonus-Schutz: feste Schutz-Alternative (Stapelrüstungs-
		       Muster aus _getOwnArmorBonuses: NSC-Festwert = halbierter
		       maximierter Wurf). ZIELE: Item MIT eigener Signatur nur
		       die EIGENE Zeile (kein Selbst-Schub zusätzlich); Item OHNE
		       Signatur (Robust) alle nicht-stapelbaren Zeilen AUSSER
		       sich selbst - getragene Rüstungen, die NoArmor-Stummel-
		       Zeile und fremde Signatur-Zeilen.
		   (b) crossArmorStackable (B2 v2, Default aus): der gepflegte
		       GRUND-Schutz wirkt zusätzlich als feste Alternative auf
		       alle anderen nicht-stapelbaren Zeilen (Semantik-Anker
		       Schutzrunen, getItemModifierProtectiverunes) - die Kreatur
		       trägt ihre natürliche Rüstung UNTER der getragenen. Der
		       Zeilenname (crossArmorName, leer = Merkmalsname) steht im
		       Alternativen-Label. */
		for (const item of this._getCrossArmorCandidates()) {
			/* B2 v2.1: effektiver Grund-Schutz (SL-Pflege ODER stufenautomatischer
			   Kanonik-Default); das Bonus-Feld bleibt SL-Pflege-only. */
			const base = this._getEffectiveCrossBaseProtection(item);
			const bonus = (item.system?.bonusProtection ?? "").toString().trim();
			/* B2 v2.1 (Testrunde 28.11., Punkt 5): Foundry-Submits ohne
			   data-dtype="Boolean" materialisieren das Häkchen als STRING
			   "true" - defensiv auswerten (Rettet Altdaten; echte Booleans
			   und alles andere laufen wie bisher). */
			const stackable = item.system?.crossArmorStackable === true || item.system?.crossArmorStackable === "true";
			if (bonus === "" && !(stackable && base !== "")) continue;
			const hasSignature = /[0-9]d[0-9]+/.test(base);
			const label = String(item.system?.crossArmorName ?? "").trim() || item.name; // B2 v2: Zeilenname-Override
			const nonStackTargets = allArmors.filter(
				(row) =>
					row.id !== item.id &&
					!row.system.isStackableArmor &&
					/* MM-2a v1.1 (Punkt 13b, Rudolfs Freigabe 05.12.): EFFEKTIVER
					   Grund-Schutz statt Rohfeld - stufenautomatische Gepanzert-
					   Zeilen (v2.1-Kanonik, LEERES SL-Feld) sind jetzt Ziele des
					   Robust-Bonus, genau wie SL-gepflegte Signatur-Zeilen. */
					(row.type === "armor" || /[0-9]d[0-9]+/.test(this._getEffectiveCrossBaseProtection(row)))
			);
			// (a) Bonus-Schutz
			if (bonus !== "") {
				const targets = hasSignature ? [item] : nonStackTargets;
				if (targets.length > 0) {
					// NSC - cant get away from this (Muster _getOwnArmorBonuses)
					let npcProt = 0;
					try {
						npcProt = Math.ceil(new Roll(item.system.bonusProtection).evaluateSync({ maximize: true }).total / 2);
					} catch (err) {
						ui.notifications?.error(`Could not evaluate cross armor bonus protection for ${item.name} - check bonus protection field - ` + err);
						continue;
					}
					let plus = "+";
					if (item.system.bonusProtection.charAt(0) === "+") {
						plus = "";
					}
					const mod = plus + item.system.bonusProtection;
					const choice = {
						id: item.id,
						label: label,
						reference: item.system.reference,
						abilityMod: !!item.system?.isPower,
						type: game.symbaroum.config.DAM_FIXED,
						alternatives: [
							{
								protectionMod: mod,
								protectionModNPC: npcProt,
								displayMod: mod,
							},
						],
					};
					for (const target of targets) {
						combatMods.armors[target.id]?.protectionChoices.push(choice);
					}
				}
			}
			// (b) Stapelbarer Grund-Schutz (Schutzrunen-Muster)
			if (stackable && base !== "") {
				if (nonStackTargets.length > 0) {
					let npcProt = 0;
					try {
						npcProt = Math.ceil(new Roll(base).evaluateSync({ maximize: true }).total / 2);
					} catch (err) {
						ui.notifications?.error(`Could not evaluate cross armor base protection for ${item.name} - check base protection field - ` + err);
						continue;
					}
					const mod = base.charAt(0) === "+" ? base : `+${base}`;
					const choice = {
						id: item.id,
						label: label,
						reference: item.system.reference,
						abilityMod: !!item.system?.isPower,
						type: game.symbaroum.config.DAM_FIXED,
						alternatives: [
							{
								protectionMod: mod,
								protectionModNPC: npcProt,
								displayMod: mod,
							},
						],
					};
					for (const target of nonStackTargets) {
						combatMods.armors[target.id]?.protectionChoices.push(choice);
					}
				}
			}
		}
	}

	_getWeapons() {
		/* MM-Paket 2 v1.2 Cross-Flag-Waffen (Konzept Runde 3, Teil A - Commit 1):
		   Merkmals-Referenzen aus CROSS_WEAPON_TRAITS laufen als ADDITIVE Waffen
		   durch DIESEN Eintrittspunkt - bewusst NICHT ueber einen
		   system.isWeapon-Flip (prepareData wuerde das Merkmal zum isGear-Item
		   machen und Inventar-/Status-Chips streifen; Cross-Items bleiben
		   trait-Typ, alle type==='weapon'-Filter bleiben unberuehrt). Gelernt-
		   Gate: stufenlose Referenzen (LEVELLESS_TRAITS) gelten mit Itembesitz,
		   gestufte erst mit aktiver Novize-Stufe. */
		const crossSet = new Set(
			this.items
				.filter((element) => {
					const crossCfg =
						element.type === "trait" ? game.symbaroum.config.CROSS_WEAPON_TRAITS[element.system.reference] : null;
					if (!crossCfg) return false;
					if (game.symbaroum.config.LEVELLESS_TRAITS.includes(element.system.reference)) return true;
					/* B1 „Kampftab & Netz" (R4-13/§11.6): rowFromLevel-Gate -
					   die NETZ-Zeile entsteht erst ab ADEPT (Novize 0 Geschosse
					   und keine Zeile); alle uebrigen Kanonik-Eintraege bleiben
					   wie bisher mit aktiver Novize-Stufe dabei. */
					const lvl = element.getLevel?.()?.level ?? 0;
					return lvl > 0 && lvl >= (crossCfg.rowFromLevel ?? 1);
				})
				.map((element) => element.id)
		);
		/* B1 „Kampftab & Netz": crossFlag='weapon' ODER Kanonik (R4-8,
		   Bestand laeuft unberuehrt weiter). Rezeptur-Typ-Gate (R4-11):
		   Elixiere bleiben reine Sheet-Vorbereitung, bis die Elixier-
		   Waffen-Runde sie in die Engine hebt. Gestufe crossFlag-Items
		   wirken erst mit aktiver Novize-Stufe (dasselbe Gelernt-Gate
		   wie die Kanonik; stufenlose Typen hat getLevel?.() nicht). */
		let weaponArray = this.items.filter(
			(element) =>
				element.system.isWeapon ||
				crossSet.has(element.id) ||
				(element.type !== "rezeptur" &&
					element.system.crossFlag === "weapon" &&
					!(element.system.hasLevels && (element.getLevel?.()?.level ?? 0) === 0))
		);
		weaponArray = Array.from(weaponArray.values()).sort((a, b) => {
			if (a.type == b.type) {
				return a.name == b.name ? 0 : a.name < b.name ? -1 : 1;
			} else {
				return game.symbaroum.config.itemSortOrder.indexOf(a.type) - game.symbaroum.config.itemSortOrder.indexOf(b.type);
			}
		});

		return weaponArray;
	}

	_addBonusData(currentb, item, itemb, bonusType) {
		if (currentb[bonusType + "_msg"] === undefined) {
			currentb[bonusType + "_msg"] = "";
		}
		if (itemb[bonusType] != 0) {
			currentb[bonusType] += itemb[bonusType];
			currentb[bonusType + "_msg"] += "<br />" + game.symbaroum.htmlEscape(item.name) + "(" + itemb[bonusType] + ")";
		}
	}

	_addBonus(system, item) {
		let currentBonus = system.bonus;
		let currentBonusToughness = currentBonus.toughness;
		let currentBonusCorruption = currentBonus.corruption;
		let currentBonusExperience = currentBonus.experience;
		let itemBonus = item.system.bonus;
		let itemBonusToughness = itemBonus.toughness;
		let itemtBonusCorruption = itemBonus.corruption;
		let itemBonusExperience = itemBonus.experience;

		this._addBonusData(currentBonus, item, itemBonus, "defense");
		game.symbaroum.config.attributes.forEach((value, index, arr) => {
			this._addBonusData(currentBonus, item, itemBonus, value);
		});
		this._addBonusData(currentBonusToughness, item, itemBonusToughness, "max");
		this._addBonusData(currentBonusToughness, item, itemBonusToughness, "threshold");
		this._addBonusData(currentBonusCorruption, item, itemtBonusCorruption, "max");
		this._addBonusData(currentBonusCorruption, item, itemtBonusCorruption, "threshold");
		this._addBonusData(currentBonusExperience, item, itemBonusExperience, "cost");
		this._addBonusData(currentBonusExperience, item, itemBonusExperience, "value");
	}

	

	async addCondition(effect, flagData) {
		if (typeof effect === "string") {
			effect = CONFIG.statusEffects[effect] ?? CONFIG.statusEffects.find((e) => e.id == effect);
		}
		if (!effect) return "No Effect Found";
		if (!effect.id) return "Conditions require an id field";

		let existing = this.hasCondition(effect.id);

		// Elixiere v1.4 (v1.3-Nachtest, Rudolfs Befund): Liegt ein Effekt
		// derselben Condition auf dem Aktor, den Foundry V14 Core als
		// abgelaufen markiert hat (duration.expired - supprimiert, Icon weg,
		// aber NICHT geloescht), blockierte er bisher den Neu-Antrag ueber den
		// existing-Fallthrough: Das Statussymbol liess sich nicht wieder
		// aufsetzen, bis die A34/A28-Engine den Zombie ihrerseits loeschte.
		// Solche Reste werden jetzt entfernt und die Condition FRISCH
		// angelegt (raeumt auch Alt-Zombies aus der Zeit vor der
		// Core-Entwaftung des duration-Aufbaus ab).
		if (existing && (existing.isExpired === true || existing.duration?.expired === true)) {
			await existing.delete();
			existing = null;
		}

		if (!existing) {
			effect = foundry.utils.duplicate(effect);
			effect.label = game.i18n.localize(effect.label)?.replace(/(^\w{1})|(\s+\w{1})/g, (letter) => letter.toUpperCase());
			effect.name = game.i18n.localize(effect.name)?.replace(/(^\w{1})|(\s+\w{1})/g, (letter) => letter.toUpperCase());
			// A35 (Rudolf's test round 2, Befund 10): belt for the German status names - the
			// ready-time palette patch (hooks.js setupStatusEffectNames) covers the CONFIG
			// entries; this belt makes newly applied conditions German even if that patch
			// cannot run: a SYMBAROUM.STATUS_<ID> translation wins over the localized label.
			// System conditions have no STATUS_ key for their id and stay untouched.
			const statusNameKey = `SYMBAROUM.STATUS_${effect.id?.toUpperCase?.() ?? ''}`;
			const mappedStatusName = game.i18n.localize(statusNameKey);
			if (mappedStatusName !== statusNameKey) effect.name = mappedStatusName;
			// MASTER-BIND-MODELL Runde 1 (Rudolfs Baufreigabe 29.11.2026): Quellen-
			// Suffix im Condition-Namen - Hover ueber dem Token-Symbol und das
			// Effekte-Panel zeigen die Fessel-Quelle ("Gebunden (Netz)"). Die
			// Condition-ID bleibt unangetastet (hasCondition/Engines/A35-Germani-
			// zierung), ein flagData.mm2Bind.sourceLabel am Apply gewinnt ueber
			// das Registry-Label (z.B. Waffenname bei der Qualitaet Fangend);
			// bereits liegende Conditions aelterer Quellen werden NICHT retro-
			// aktiv umbenannt (Rudolfs Testrunde prueft Neu-Anwendungen).
			if (flagData?.mm2Bind?.source) {
				const bindSourceCfg = game.symbaroum.config?.bindSources?.[flagData.mm2Bind.source];
				const sourceLabel = flagData.mm2Bind.sourceLabel ?? (bindSourceCfg ? game.i18n.localize(bindSourceCfg.labelKey) : '');
				if (sourceLabel && sourceLabel !== bindSourceCfg?.labelKey) {
					effect.name = `${effect.name} (${sourceLabel})`;
				}
			}
			if (foundry.utils.isNewerVersion('11', game.version) ) {
				effect["flags.core.statusId"] = effect.id;
			}
			if( flagData ) {
				effect[`flags.${game.system.id}.flagData`] = flagData;
				// Elixiere v1.4.1 (v1.4-Nachtest, Rudolfs Befund): engine-managed
				// conditions get NO duration object at all - DELIBERATELY. Since
				// Foundry 14.368 (foundryvtt#14725) the core ActiveEffect registry
				// checks duration.remaining <= 0 on EVERY combat event and marks
				// effects expired/suppressed whenever it can compute a remaining
				// value from {value, units} - regardless of the expiry field. Our
				// engines treat duration.value as a decrementing counter while core
				// treats it as a maximum minus elapsed combat time: that double
				// countdown suppressed effects after roughly half the duration
				// (v1.3: with expiry field, v1.4: without). The only state core
				// leaves alone is the documented "truly indefinite duration" -
				// value AND expiry null (API: ActiveEffectDuration) - the very
				// state permanent conditions (K6 precedent) have always lived in.
				// The flagData round counters (hooks.js A28 tick / A34 turn-end
				// engines) remain the sole authority, the round count keeps living
				// in the chat cards, and the token icon stays visible because
				// showIcon is ALWAYS (see below).
			}
			// V14: statuses must be the array of status ids (a plain id string is not accepted by the
			// data model), showIcon ALWAYS displays the icon on the token for permanent conditions
			// too (the schema default CONDITIONAL only shows effects with a temporary duration)
			effect["statuses"] = [effect.id];
			effect.showIcon = CONST.ACTIVE_EFFECT_SHOW_ICON?.ALWAYS ?? 2;
			effect.img ??= effect.icon;
			delete effect.id;
			return this.createEmbeddedDocuments("ActiveEffect", [effect]);
		} else if (flagData?.attrSymbol) {
			// Elixier-Automatisierung v1.2: eine weitere Attribut-Verschiebung
			// (Kriegsbemalung/Wildpfriem) erweitert das liegende Bonus-Symbol -
			// die attributeChanges-Liste wird gemerged; beim Entfernen des
			// Symbols revertiert der deleteActiveEffect-Haken (hooks.js) ALLE
			// gesammelten Verschiebungen auf einmal.
			const existingFlagData = existing.getFlag(game.system.id, "flagData") ?? {};
			const merged = [...(existingFlagData.attributeChanges ?? []), ...(flagData.attributeChanges ?? [])];
			await existing.update({ [`flags.${game.system.id}.flagData.attributeChanges`]: merged });
			return existing;
		} else if (flagData?.dot?.stackable) {
			// A28 G3 (Aderlass): another hit on an already bleeding target does not create
			// a second condition - the existing effect's stack counter is raised by +1 and
			// the increase is posted to the chat (damage per round = stacks, formula "1";
			// only the round/DoT engine reads dot.stacks, all other callers are untouched)
			const existingFlagData = existing.getFlag(game.system.id, "flagData") ?? {};
			const dot = existingFlagData.dot ?? foundry.utils.duplicate(flagData.dot);
			dot.stacks = (dot.stacks ?? 1) + 1;
			const newFlagData = foundry.utils.mergeObject(existingFlagData, { dot });
			await existing.update({ [`flags.${game.system.id}.flagData`]: newFlagData });
			/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
			await ChatMessage.create(applyCardAudience({
				speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: this.id }),
				content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format("COMBAT.DOT_STACK_LINE", { name: this.name, count: dot.stacks })}</p></div></div></div>`,
			}, { actor: this }));
			return existing;
		}
	}

	async removeCondition(effect) {
		if (typeof effect === "string") effect = CONFIG.statusEffects[effect] ?? CONFIG.statusEffects.find((e) => e.id == effect);
		if (!effect) return "No Effect Found";
		if (!effect.id) return "Conditions require an id field";
		let existing = this.hasCondition(effect.id);
		if (existing) {
			return this.deleteEmbeddedDocuments("ActiveEffect", [existing._id]);
		}
	}

	hasCondition(conditionKey) {
		let existing = "";
		if (foundry.utils.isNewerVersion('11', game.version) ) {
			existing = this.effects.find((i) => i.getFlag("core", "statusId") == conditionKey);
		} else {
			existing = this.effects.find((effect) => effect.statuses.has(conditionKey));
		}
		return existing;
	}

	//evaluate the temmporary corruption to be received by the actor
	async getCorruption(functionStuff) {
		if (this.system.isThoroughlyCorrupt || functionStuff.corruption === game.symbaroum.config.TEMPCORRUPTION_NONE) {
			return { value: 0 };
		}
		let corruptionFormula = functionStuff.corruptionFormula ?? "1d4"; // TODO move literal to config
		let sorceryRoll;
		if (functionStuff.corruption === game.symbaroum.config.TEMPCORRUPTION_ONE) {
			return { value: 1 };
		} else if (functionStuff.corruption === game.symbaroum.config.TEMPCORRUPTION_TESTFORONE) {
			sorceryRoll = await baseRoll(this, "resolute", null, null, 0, 0, false);
			if (sorceryRoll.trueActorSucceeded) {
				return { value: 1, tradition: "sorcery", sorceryRoll: sorceryRoll };
			}
		} else if (functionStuff.corruption === game.symbaroum.config.TEMPCORRUPTION_FAVOUR) {
			corruptionFormula = "2d4kl";
		} else {
			// Is this actually used anywhere?  If it is, should we extend this to allow for all the other options too?
			for (let i = 0; i < this.system.combat.combatMods.corruption.length; i++) {
				if (this.system.combat.combatMods.corruption[i].type === game.symbaroum.config.TEMPCORRUPTION_FAVOUR) {
					corruptionFormula = "2d4kl";
				}
			}
		}
		game.symbaroum.log("getCorruption", corruptionFormula, functionStuff);
		let corRoll = await (new Roll(corruptionFormula)).evaluate();
		return { value: corRoll.total, sorceryRoll: sorceryRoll, corruptionRoll: corRoll };
	}

	async usePower(ability, options = {}) {
		const api = game.symbaroum.api;
		if (!ability.isOwned || ability.system.reference === undefined || ability.system.reference === null) {
			return;
		}
		// A13: block the use of unlearned abilities, powers and traits (level 0)
		// MM-Paket 2 v1.1 (Rudolfs Nachtest 16/6): stufen-lose Merkmale
		// (LEVELLESS_TRAITS, z.B. Greifzunge) sind ohne aktivierte Stufe nutzbar
		if (ability.system.hasLevels && ability.getLevel().level === 0 && !game.symbaroum.config.LEVELLESS_TRAITS.includes(ability.system.reference)) {
			ui.notifications.warn(game.i18n.format("ERROR.NOT_LEARNED", { name: ability.name }));
			return;
		}
		// get acting token
		let actingToken = api.getActorToken(this);
		if (this.system.combat.combatMods.abilities[ability.id]) {
			let specificStuff = foundry.utils.deepClone(this.system.combat.combatMods.abilities[ability.id]);
			if (!specificStuff.isScripted) return;
			//need token?
			if (specificStuff.needToken && !actingToken) {
				ui.notifications.error(game.i18n.localize("ERROR.NO_TOKEN_SELECTED"));
				return;
			}
			// A16: staff magic powers require an active weapon of quality "Long" ("Lang") to cast
			if (game.symbaroum.config.staffMagicPowers.includes(ability.system.reference)) {
				// an active toggle can always be deactivated, even without the weapon
				const toggleActive =
					specificStuff.flagTest && (this.hasCondition(specificStuff.flagTest) || this.getFlag(game.system.id, specificStuff.flagTest));
				if (!toggleActive && !this.items.some((it) => it.type === "weapon" && it.system.isActive && it.system.isMelee && it.system.reference === "long")) {
					ui.notifications.warn(game.i18n.format("ERROR.NO_STAFF", { name: ability.name }));
					return;
				}
			}
			//casting attribute
			if (specificStuff.attributes.length > 0) {
				let castingAttribute = specificStuff.castingAttributeName;
				let castingAttributeValue = this.system.attributes[castingAttribute].total;
				let autoParams = "";
				for (let base of specificStuff.attributes) {
					let alternateValue = this.system.attributes[base.attribute].total;
					if (castingAttributeValue < alternateValue) {
						castingAttribute = base.attribute;
						castingAttributeValue = alternateValue;
						autoParams = base.label + ", ";
					}
				}
				specificStuff.castingAttributeName = castingAttribute;
				specificStuff.autoParams += autoParams;
			}
			//resist attribute
			if (specificStuff.multipleTargets) {
				try {
					specificStuff.targets = getTargets(specificStuff.targetResistAttribute, specificStuff.multipleTargetsNb);
				} catch (error) {}
				specificStuff.targetData = { hasTarget: false };
			} else if (specificStuff.getTarget) {
				try {
					/* AoE v2.2 (Rudolfs Entscheidung 2): Aufrechterhalten
					   ist multi-zielfähig - der A29-Erinnerungsflow
					   (hooks.js, presetMaintain) darf mehrere markierte
					   Ziele mitbringen: das zuerst markierte Ziel ist das
					   Primärziel des Dialog-Tests, die übrigen gehaltenen
					   Ziele läuft die A23-Kette über ihre Szenen-Suche
					   (maintainChainResult). Ohne presetMaintain bleibt
					   der Erstsprich strikt einzeln (RAW). */
					/* v2.9 (Rudolfs Testrunde 8, Befunde 5a/5b/5c, Rudolfs
					   Fix-Wahl „Primärziel automatisch aus Maintain-
					   Symbolen"): Der Maintain braucht KEIN markiertes
					   Ziel mehr - ohne Markierung wird das Primärziel
					   des Dialog-Tests automatisch aus den eigenen
					   Maintain-Symbolen gewählt (Szenen-Scan, Muster
					   a29ScanMaintainedPowers). Die Markierung behält
					   Vorrang (v2.2-Multi-Mark-Semantik); der Fehler
					   bleibt nur, wenn gar kein Maintain-Symbol
					   existiert (dann hätte der A29-Reminder ohnehin
					   nicht feuern dürfen). */
					if (options?.presetMaintain) {
						const marked = Array.from(game.user.targets);
						if (marked.length > 0) {
							specificStuff.targetData = getTargets(specificStuff.targetResistAttribute, marked.length)[0];
						} else {
							const fallback = getMaintainedTargetData(this, ability?.system?.reference, specificStuff.targetResistAttribute);
							if (!fallback) throw game.i18n.localize("ABILITY_ERROR.TARGET");
							specificStuff.targetData = fallback;
						}
					} else {
						specificStuff.targetData = getTarget(specificStuff.targetResistAttribute);
					}
				} catch (error) {
					if (specificStuff.targetMandatory) {
						ui.notifications.error(error);
						return;
					} else {
						specificStuff.targetData = { hasTarget: false };
					}
				}
			} else {
				specificStuff.targetData = { hasTarget: false };
			}

			if (specificStuff.targetPresentFSmod && specificStuff.targetData.hasTarget) {
				specificStuff = Object.assign({}, specificStuff, specificStuff.targetPresentFSmod);
			}

			// v2.13 (Rudolfs Testrunde 12, P6a + Entscheidung): der Novize-
			// Checkbox-Default greift auf das EINHEITLICHE unheilig-
			// Prädikat zurück (Kategorie undead/abomination ODER durch und
			// durch verdorben, config.js isUnholyCreatureTarget) - die
			// Checkbox fragt "Ziel unheilig?", nicht mehr nur den
			// Korruptionsstand ab (der Dialog-Text DIALOG.ASK_CORRUPTION
			// wurde entsprechend angepasst)
			specificStuff.targetFullyCorrupted =
				specificStuff.targetFullyCorruptedFSmod && specificStuff.targetData.hasTarget && game.symbaroum.config.isUnholyCreatureTarget(specificStuff.targetData.actor);

			if (specificStuff.targetImpeding && specificStuff.targetData.hasTarget)
				specificStuff.targetImpeding = specificStuff.targetData.actor.system.combat.impedingMov;

			if (
				specificStuff.targetData.hasTarget &&
				specificStuff.targetData.actor.system.combat.damageReductions.length &&
				specificStuff.targetResistAttribute === "resolute"
			) {
				for (let i = 0; i < specificStuff.targetData.actor.system.combat.damageReductions.length; i++) {
					if (specificStuff.targetData.actor.system.combat.damageReductions[i].type === game.symbaroum.config.TYPE_ALT_RESIST_ATTR_RESOLUTE) {
						let resistributeValue = specificStuff.targetData.actor.system.attributes["resolute"].total;
						let alternateValue =
							specificStuff.targetData.actor.system.attributes[specificStuff.targetData.actor.system.combat.damageReductions[i].attribute].total;
						if (resistributeValue < alternateValue) {
							specificStuff.targetData.resistAttributeName = specificStuff.targetData.actor.system.combat.damageReductions[i].attribute;
							specificStuff.targetData.autoParams += specificStuff.targetData.actor.system.combat.damageReductions[i].label + ", ";
						}
					}
				}
			}
			let fsDefault;
			try {
				fsDefault = await ability.getFunctionStuffDefault(actingToken?.actor ?? this, actingToken);
			} catch (error) {
				ui.notifications.error(error);
				return;
			}
			let functionStuff = Object.assign({}, fsDefault, specificStuff);
			/* Hymnen-Paket 1.2: Eine im Ausführungsdialog frisch platzierte
			   Gesangsfläche („Sichtweite | Zone platzieren | Abbrechen“,
			   aoe.js) wird hier übernommen - der Eintrag existiert nur
			   direkt nach der Platzierung (Consume-once), Maintain-Runden
			   lesen stattdessen das Actor-Flag (hymnZone.{ref}). */
			const pendingHymnZone = takePendingHymnZone(this.id);
			if (pendingHymnZone) functionStuff.hymnZone = pendingHymnZone;
			// A29 (G2b): the Zug-Start maintain reminder's "Ja" opens this dialog
			// preset to "Aufrechterhalten" (the F12 maintain radio) - everything
			// else stays exactly as if the player had clicked the power themselves
			if (options?.presetMaintain) functionStuff.presetMaintain = true;
			if (functionStuff.preDialogFunction) {
				await functionStuff.preDialogFunction(functionStuff);
			} else {
				/* Hymnen-Paket 1.2 (Rudolfs Testrunde v1.1, P4 + Antwort 1):
				   Die Toggle-Kräfte (flagTest) tragen jetzt eine ECHTE
				   Eigenschaftsprobe - die AKTIVIERUNG läuft über den vollen
				   Standard-Würfeldialog (casting CASTING + wählbare Eigen-
				   schaft, siehe die Setups in item.js), wirkt nur bei
				   Probeerfolg und bucht die Korruption AUCH bei Fehlschlag
				   (Standard-Pfad, ergebnisunabhängig). Die DEAKTIVIERUNG
				   (Symbol aktiv) fragt dieser kleine Ja/Nein-Dialog -
				   Ja wendet die flagPresent-Abwicklung direkt an (kein
				   Wurf, keine Korruption: alle flagPresentFSmods der
				   Toggles sind TEMPCORRUPTION_NONE). */
				if (functionStuff.flagTest) {
					const toggleActive = Boolean(
						functionStuff.actor.hasCondition(functionStuff.flagTest) || functionStuff.actor.getFlag(game.system.id, functionStuff.flagTest)
					);
					/* Kräfte-Paket 1 v1.5 (Rudolfs Testrunde v1.4 Punkt 5a): Bei
					   der Sphäre liegt der Marker bei der Meister-Projektion auf
					   dem VERBÜNDETEN - der Abbruch-Dialog muss auch dann
					   erscheinen (Caster-Scan, Muster A29-Maschinen; sonst kam
					   der Kachel-Klick beim aktiven Verbündeten in den Würfe-
					   dialog zurück). */
					const sphereToggleActive =
						functionStuff.flagTest === "sphere" && Boolean(findSphereMarkerByCaster(functionStuff.actor?.id));
					/* Kräfte-Paket 1 v1.6 (Rudolfs Testrunde v1.5, Rot 4/5/8; Freigabe
					   24.11.2026 „Baue v1.6“): Formloser Behalten-Zweig. Der A29-
					   Maintain-Reminder-„Ja“ (presetMaintain) ist bei den formlosen
					   Toggles (Feuerseele, Schutzrunen, Sphäre - maintain
					   MAINTAIN_NOT, bewusste RAW-Abweichungen, im Auslieferungsdoc
					   dokumentiert) KEINE neue Aktivierung: Bis v1.5 fiel das
					   Toggle-Gate hier auf den aktiven Marker und öffnete den
					   DEAKTIVIERUNGS-Dialog. „Ja“ = Behalten bestätigt jetzt still
					   (kein Dialog, kein Wurf, keine Korruption - Feuerseele/
					   Schutzrunen); die Sphäre läuft als A29-Rescan je eigene Runde
					   (Nahbereich 1,5 Zellen, Dornenmantel-thornCloakRescan-
					   Parallele: Verlassene verlieren Marker + Ende-Karte, auf dem
					   GM-Client - Spieler-Antwort via a29SphereRescan-Socket,
					   Muster der a29MaintainZoneRound-Delegation; Dornenmantel
					   und Hymnen sind nicht betroffen, sie treffen über ihre
					   preDialogFunction nie auf dieses Gate). Kachel-/Item-Klick
					   bleibt unverändert der Deaktivierungs-Dialog; ein gewürfelter
					   Maintain (MAINTAIN_RES) wird von der maintain-Prüfung nicht
					   verschluckt. */
					if (options?.presetMaintain && functionStuff.maintain === game.symbaroum.config.MAINTAIN_NOT && (toggleActive || sphereToggleActive)) {
						if (functionStuff.flagTest === "sphere") {
							if (game.user.isActiveGM) {
								await sphereRescanMaintain(functionStuff.actor, functionStuff.abilityName);
							} else {
								game.socket.emit("system.symbaroum", { type: "a29SphereRescan", data: { actorId: functionStuff.actor.id } });
							}
						}
						game.symbaroum.log("Kräfte-Paket 1 v1.6: Formlose Maintain-Runde (A29-„Ja“ = Behalten)", { actor: functionStuff.actor?.name, ability: functionStuff.abilityName });
						return;
					}
					if (toggleActive || sphereToggleActive) {
						symbDialog({
							title: functionStuff.abilityName,
							content: `<p>${game.i18n.format("DIALOG.CONFIRM_DEACTIVATE", { ability: functionStuff.abilityName })}</p>`,
							classes: isModernDialogActive() ? modernDialogClasses("modern-power-confirm-dialog") : [],
							buttons: {
								yes: {
									icon: '<i class="fas fa-check"></i>',
									label: game.i18n.localize("BUTTON.YES"),
									callback: async () => {
										await standardPowerResult(null, functionStuff);
									},
								},
								no: {
									icon: '<i class="fas fa-times"></i>',
									label: game.i18n.localize("BUTTON.NO"),
								},
							},
							default: "yes",
						});
						return;
					}
				}
				await modifierDialog(functionStuff);
			}
		}
		//if(ability.system?.script) ability.system?.script(ability, this);
	}

	async rollArmor() {
		const armor = this.system.combat;
		return prepareRollAttribute(this, "defense", armor, null);
	}

	async rollWeapon(weapon) {
		// Munitionsverbrauch v1: zentraler Choke-Point BEIDER Wurfpfade
		// (combatAutomation -> enhancedAttackRoll, sonst prepareRoll-
		// Attribute) - Pre-Flight fuer EINEN Angriff; blockiert, wenn
		// der Munitions-Bestand dafuer nicht reicht (kein Wurf, keine
		// Dialogoeffnung; Notification kam aus ammo.js).
		if (!checkWeaponAmmoReady(this, weapon)) return false;
		/* B1 „Kampftab & Netz" (R4-13/§11.6, M1-Probenmodell): Die
		   Netz-GESCHOSSE feuern ueber die Waffenzeile, loesen aber KEINEN
		   enhancedAttackRoll aus - je markiertem Ziel laeuft die [GE<-SF]-
		   Ausweichprobe des OPFERS (item.js mm2WebShotsFlow: SC-Anfrage-
		   karte kind 'mm2web', NSC inline + GM-Karte; Munition ueber
		   mm2WebThreads). Kampftab-Zeile und Makro-Aufruf laufen beide
		   durch DIESEN Choke-Point. */
		const mm2RollRef = weapon?.reference ?? weapon?.system?.reference ?? null;
		if (game.symbaroum.config.CROSS_WEAPON_TRAITS[mm2RollRef]?.probeShots) {
			return mm2WebShotsFlow(this, weapon);
		}
		if (game.settings.get("symbaroum", "combatAutomation")) {
			return this.enhancedAttackRoll(weapon);
		} else {
			return prepareRollAttribute(this, weapon.attribute, null, weapon);
		}
	}

	async rollAttribute(attributeName) {
		return prepareRollAttribute(this, attributeName, null, null);
	}

	async enhancedAttackRoll(weapon, presets = {}) {
		const api = game.symbaroum.api;
		let actingToken = api.getActorToken(this);
		let targetData;
		try {
			targetData = getTarget("defense");
		} catch (error) {
			ui.notifications.error(error);
			return;
		}
		let actingCharName = actingToken?.name ?? this.name;
		let functionStuff = {
			actor: this,
			token: actingToken,
			tokenId: actingToken?.id,
			actingCharName: actingCharName,
			actingCharImg: actingToken?.img ?? this.img,
			askIgnoreArmor: true,
			askTargetAttribute: false,
			askCastingAttribute: false,
			numberofAttacks: 1,
			attackFromPC: this.system.isPlayer,
			autoParams: "",
			checkMaintain: false,
			combat: true,
			corruption: false,
			dmgModifier: "",
			dmgModifierNPC: 0,
			dmgModifierAttackSupp: "",
			dmgModifierAttackSuppNPC: 0,
			favour: 0,
			modifier: 0,
			poison: 0,
			isMystical: weapon.qualities.mystical || weapon.isArtifact,
			isAlternativeDamage: false,
			alternativeDamageAttribute: "none",
			introText: actingCharName + game.i18n.localize("COMBAT.CHAT_INTRO") + weapon.name,
			targetData: targetData,
			targetText: game.i18n.localize("ABILITY.CHAT_TARGET_VICTIM"),
			resistRollText: "",
			corruptingattack: "",
			// Zweihandkraft v1.2 (Rudolfs Testrunde 2, 28.10.): die "Ruestung
			// ignorieren"-Checkbox ist im EC-Dialog GLEICH angehakt, wenn der
			// Angreifer eine Ruestung ignorierende Quelle hat (schwere Waffe +
			// Zweihandkraft-Meister, GRW) - dialog.js rendert den Haken
			// datengetrieben aus ecData.ignoreArm, der Callback macht ihn
			// abwaehlbar (Rudolfs Entscheidung: nur Vorbelegung, kein Zwang)
			ignoreArm: isHeavyWeapon(weapon) && getActorAbilityLevel(this, "twohandedforce") >= 3,
			castingAttributeName: weapon.attribute,
			weapon: weapon,
			damageOverTime: [],
		};
		// Axtkünstler v1 (Rudolfs Freigabe 29.10.): Preset-Marker (z. B.
		// axeArtistNovice/axeArtistDouble aus dem Fähigkeits-Trigger)
		// reisen mit dem functionStuff durch den EC-Dialog bis attackResult.
		// MM-Paket 2 v1.2 Cross-Flag-Waffen (Konzept Runde 3, Teil A - Commit 1):
		// Serien-Vorbelegung der vorbereiteten Cross-Waffe (Greifklauen 2x,
		// Knochengeschoss ab Adept 2x) - die Serie laeuft RAW in EINER Karte;
		// das 1x/2x-Attack-Radio im Wuerfeldialog bleibt uebersteuerbar.
		if (weapon?.numAttacks > 1) presets.numberofAttacks = presets.numberofAttacks ?? weapon.numAttacks;
		Object.assign(functionStuff, presets ?? {});
		// Elixiere v1.7: die alte Grad-Zeile "Gift aufgetragen?" (askPoison)
		// ist entfallen - die Waffengift-Zeile im EC-Dialog (dialog.js)
		// ermoeglicht jetzt Inventar-Gift UND Eigengift (Vergifter/Giftig)
		// und berechnet die Kandidaten selbst.
		return prepareRollAttribute(this, weapon.attribute, null, weapon, functionStuff);
	}
}

/*get the target token, its actor, and evaluate which attribute this actor will use for opposition
@Params: {string}   targetAttributeName : the name of the resist attribute. Can be defense, and can be null.
@returns:  {targetData object}*/
export function getTarget(targetAttributeName) {
	let targetsData;
	try {
		targetsData = getTargets(targetAttributeName, 1);
	} catch (error) {
		throw error;
	}
	return targetsData[0];
}

export function getTargets(targetAttributeName, maxTargets = 1) {
	let targets = Array.from(game.user.targets);
	if (targets.length == 0) {
		throw game.i18n.localize("ABILITY_ERROR.TARGET");
	}
	/* AoE v2.2 (Rudolfs Testrunde 2): „zu viele Ziele" bekommt eine
	   eigene Meldung - der alte Einheitstext („Du musst ein Ziel
	   auswählen") war bei mehreren markierten Zielen irreführend. */
	if (targets.length > maxTargets) {
		throw game.i18n.format("ABILITY_ERROR.TARGET_MANY", { max: maxTargets });
	}
	let targetsData = [];
	for (let target of targets) {
		let targetToken = target;
		let targetActor = target.actor;
		let autoParams = "";
		let leaderTarget = false;
		let leaderEffect = targetToken?.actor.hasCondition('eye');
		if (leaderEffect) {
			leaderTarget = true;
			autoParams += game.i18n.localize("COMBAT.CHAT_DMG_PARAMS_LEADER");
		}
		targetsData.push({
			hasTarget: true,
			token: targetToken,
			actor: targetActor,
			name: targetToken.name,
			tokenId: targetToken.id,
			resistAttributeName: targetAttributeName,
			leaderTarget: leaderTarget,
			autoParams: autoParams,
			isCorrupted: game.symbaroum.config.isThoroughlyCorruptTarget(target.actor),
		});
	}
	return targetsData;
}

/* v2.9 (Rudolfs Testrunde 8, Fix „Maintain ohne Zielmarkierung"):
   Szenen-Scan nach eigenen Maintain-Symbolen der Kraft - ein Symbol
   zählt nur mit ALLEN drei Flag-Bedingungen (maintained === true,
   caster === Wirker, ability === Kraft-Referenz), exakt wie der
   A29-Erinnerungs-Scan (a29ScanMaintainedPowers). Das erste gebundene
   Ziel wird als targetData für den Maintain-Dialog-Test aufbereitet,
   in derselben Form wie ein getTargets-Eintrag (der Dialog und die
   A23-Kette behandeln es damit wie ein markiertes Primärziel; die
   übrigen gebundenen Ziele läuft die Kette über ihre Szenen-Suche).
   Ohne eigenes Maintain-Symbol: null (Aufrufer zeigt dann den
   Standard-Fehler). */
export function getMaintainedTargetData(caster, abilityRef, targetAttributeName) {
	if (!caster || !abilityRef) return null;
	for (const token of canvas.tokens?.placeables ?? []) {
		const targetActor = token?.actor;
		if (!targetActor) continue;
		for (const effect of targetActor.effects) {
			const flagData = effect.getFlag(game.system.id, "flagData");
			if (flagData?.maintained !== true) continue;
			if (flagData.caster !== caster.id) continue;
			if (flagData.ability !== abilityRef) continue;
			let autoParams = "";
			let leaderTarget = false;
			const leaderEffect = targetActor.hasCondition("eye");
			if (leaderEffect) {
				leaderTarget = true;
				autoParams += game.i18n.localize("COMBAT.CHAT_DMG_PARAMS_LEADER");
			}
			return {
				hasTarget: true,
				token: token,
				actor: targetActor,
				name: token.name,
				tokenId: token.id,
				resistAttributeName: targetAttributeName,
				leaderTarget: leaderTarget,
				autoParams: autoParams,
				isCorrupted: game.symbaroum.config.isThoroughlyCorruptTarget(targetActor),
			};
		}
	}
	return null;
}

export function markScripted(item) {
	item.system.hasScript = false;
	if (game.symbaroum.config.scriptedAbilities.includes(item.system.reference)) {
		item.system.hasScript = true;
		item.system.script = true;
	} else if ((item.system.isBoon || item.system.isBurden) && isBoonRollScripted(item.system.reference)) {
		// Segen & Lasten S1: eigene Kanonik (BOON_ROLLS in boon.js), NICHT
		// die scriptedAbilities-Liste (die hat anderswo Kampf-Semantik) -
		// hasScript treibt das isScripted-Badge und das .automatic-Icon der
		// Kacheln in beiden Blattvarianten
		item.system.hasScript = true;
		item.system.script = true;
	}
	// S2.1 (P27): dritter Badge „situationsabhängiger Bonus/Malus" für
	// Segen/Lasten mit BOON_LINES-Zeilen — unabhängig von hasScript (ein
	// Segen kann Klick-Aktion UND Situations-Zeilen haben). Template-Seite:
	// .boonline-Badge klassisch + modern (Punkt unten links am Kachel-Icon).
	item.system.hasBoonLine = Boolean(
		(item.system.isBoon || item.system.isBurden) && isBoonLineBonus(item.system.reference)
	);
	return;
}

/* Effekte-Tab v1.5.1 (Rudolfs Hymnen-Befund, Fix 2): Reine Summierung
   der attributeChanges-Eintraege je Attribut. Der Revert-Haken
   (hooks.js, deleteActiveEffect) buchte bis v1.5 bei MEHREREN
   Eintraegen auf demselben Attribut nur EINEN zurueck: jede
   Schleifen-Iteration schrieb ihren Wert unter demselben Schluessel
   ins Update-Objekt und ueberschrieb die vorherige Zeile, weil beide
   vom unveranderten Ausgangs-temporaryMod rechneten (Hymnen-Doppel-
   Anwendung: Ruecknahme nur -1 statt -2, ein Rest von +1 blieb
   dauerhaft und unsichtbar im Aktor liegen - derselbe Fehler trifft
   auch die legale Elixier-Stapelung, wenn beide Dosen dasselbe
   Attribut schieben). Der Haken summiert jetzt je Attribut und zieht
   den Gesamtwert EINMAL ab. Die Funktion ist bewusst rein
   (Name -> Summe als Map), damit die Summen-Logik ohne Foundry-
   Laufzeit getestet werden kann. */
export function sumAttributeChangeEntries(entries) {
	const sums = new Map();
	if (!Array.isArray(entries)) return sums;
	for (const entry of entries) {
		if (!entry || typeof entry.name !== "string") continue;
		sums.set(entry.name, (sums.get(entry.name) ?? 0) + Number(entry.value ?? 0));
	}
	return sums;
}
