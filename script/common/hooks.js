import { initializeHandlebars } from './handlebars.js';
import { SYMBAROUM } from './config.js';
// A38 Währungssystem: Crucible-Modell (Ganzzahl in Orteg), Custom-Element + Migration
import { initCurrency } from './currency.js';
import { sendDevMessage } from './devmsg.js';
import { SymbaroumAPI } from './api.js';
import { SymbaroumCommsListener } from './symbcomms.js';
import { SymbaroumMacros } from './macro.js';
import { SymbaroumConfig } from './symbaroumConfig.js';
// A6 Blatt-Überarbeitung: alternative (modernisierte) Blätter + Designeinstellungen
import { ModernSheetConfig, MODERN_SHEET_DEFAULT_DESIGN, isModernDialogActive, modernDialogClasses } from './modernSheetConfig.js';
import { enrichTextEditors } from './enricher.js';

import { SymbaroumActor, sumAttributeChangeEntries } from './actor.js';
import { SymbaroumItem, buildRolls, checkCorruptionThreshold, applyCorruptionMasterReactions, trollRerollInvoke, hymnPowerLabel, endActiveGlyph, endActiveSymbolZone, symbolZonePowerLabel, setSymbolMarkersUnmaintained, firesoulActiveLevel, sphereRescanMaintain, mm2ResolveDevourPending, mm2ResolveClawPull, mm2PostLiberateCard, mm2PullTokenAdjacent, mm2WebEntangleGmActions, mm2WebZoneRoundProbes, openFallDamageDialog, bindFrameGmActions, bindFramePostWurfCard, isObjectActor, objectEffectBlocked, applyObjectToughnessChange, shapeshiftGrantFormItems, shapeshiftRemoveFormItems, shapeshiftSwapTokenImage, shapeshiftRestoreTokenImage } from './item.js';
// A28 Stufe 1: the round/DoT engine attaches its damage rolls to the tick card
import { createRollData, getAttributeValue, getOwnerPlayer, createModifyTokenChatButton } from './roll.js';
// A29: the maintain reminder is a small dialog, rendered via the system's
// DialogV2 compatibility helper
import { symbDialog } from './symbDialog.js';
// Geistform-Paket v1.2 (Rudolfs Sterbend-Freigabe 02.12.): Todesproben-
// Dialog-Starter fuer den Klick-Handler der Sterbend-Aufforderungs-
// Karte (prepareRollDeathTest). Import bewusst HIER: dialog.js bindest
// hooks.js nicht ein, es gibt keinen Zirkelbezug.
import { prepareRollDeathTest } from './dialog.js';
// Übergabe v1 (spielimmersive Aktionen): Socket-Handler des Item-/Geld-
// transfers (Consent-Prompt am Empfänger, Ausführung beim Ziel-Besitzer)
import { transferSocketHandler } from './transfer.js';
// Loot v1 (spielimmersive Aktionen): Welt-Settings + Runtime-Hooks des
// Loot-Prozesses (Token-HUD, Tod-Automatik, Spieler-Einzelklick, Canvas-
// Drops, GM-arbitrierter Socket auf demselben System-Kanal, Typen 'loot*')
import { registerLootSettings, registerLootRuntimeHooks } from './loot.js';
// Ressourcen v1: Welt-Setting „Ressourcenverbrauch" (GM, Default AUS) -
// Sichtbarkeit auf der symbaroumConfig-GM-Seite; die Abbuch-/Match-Helfer
// leben in resources.js (Verbraucher-Registry, Medicus-Abbuchung beim
// Wurf, Kontextmenue-Dialog „Ressource verbrauchen")
import { registerResourceSettings } from './resources.js';
// S4-Paket „Tag/Reise/Ressourcen" (Rudolfs Freigabe 07.11.2026): Reise-
// Settings (Master „Reiseregeln" + „Rationsverfolgung", symbaroumConfig-
// GM-Seite) + Runtime-Hooks (updateWorldTime-Tageswechsel, Akteur-
// Kontextmenü, Chat-Karten-Buttons, Buschwissen-Ertrag). Engine: travel.js.
import { registerTravelSettings, setupTravelRuntime, registerTravelContextMenu, syncTravelConditionChips, syncNagendConditionChip, worldTimeRoundIndex } from './travel.js';
import { worldTimeTickPasses } from './travel.js';
// Munitionsverbrauch v1: Welt-Settings „Munitionsverbrauch“/„Bergungsoption“
// (GM, world, Default AUS, Registration direkt nach den Ressourcen-Settings)
// + Runtime-Hooks (Bergungs-Karte beim Kampfende, Bergungs-Button in der
// Chat-Karte) - Abbuchung/Pre-Flight/Recovery leben in ammo.js
// Munitionsverbrauch v1.2 (Rudolfs Punkt-11-Architektur-Entscheidung): Der
// komplette Bergungs-LAUZEIT-Ablauf ist ENTFERNT (Kampf-Zaehler, preDeleteCombat-
// Karte, GM-Anwendungskarte, 'ammoTrack'-Socket, Kontextmenue-Eintrag) - Bergen
// laeuft jetzt ausschliesslich ueber das Bergen-Makro (Spieler + GM, manuelle
// Anzahl-Eingabe). Die Bergungsoption bleibt als Makro-Gate bestehen.
import { registerAmmoSettings } from './ammo.js';
// AoE Stufe 1 (Rudolfs Startsignal „Leg los“ 09.11.2026): Welt-Setting
// „Flächeneffekte (AoE)“ (GM, world, Default AN) + Template-Platzierung
// mit Auto-Targeting aus dem Kraft-Item - Engine: aoe.js, Datenmodell
// system.areaZone (template.json, additives Feld).
import { registerAoeSettings, registerAoeHooks, aoeMaintainZoneRound, aoeFindZoneRegionFor, removeHymnZoneRegions, removeThornCloakZones, removeAuraZoneRegions } from './aoe.js';
import { registerRootwallHooks } from './rootwall.js';
// MM-Paket 3 „Flaechen & Auren“ (Rudolfs Freigabe 09.12.2026): Aura-
// Kreis-Regionen (Schaedliche Aura/Grabeskaelte), Zugbeginn-Sweeps,
// Grabeskaelte-Anfragekarten, Atem-Ketten + Feuerwolke (Engine: mm3.js).
import { registerMm3Hooks } from './mm3.js';
// MM-Paket 4 „Tod & Reaktion“: Todeskampf-Ausloeserkarte mit Freiem
// Angriff/voller Kampfaktion (Novize/Adept/Meister), Raecher-Erinne-
// rungskarte, Blutrausch-Bezauberung + Trance-Chip + Runden-Drain +
// Trance-Bruch (Engine: mm4.js; Muss VOR den MM-3-Hooks registriert
// werden, damit das Todeskampf-Hold-Gate die MM-3-Todesraeumung
// anhaelt, bis der letzte Angriff gelaufen ist).
import { registerMm4Hooks } from './mm4.js';
import { registerTraitMentalHooks } from './traitMental.js';
import { registerRequestCardQuery, isPrimaryClient } from './helpers.js';
import { registerCardVisibilitySetting, registerCardVisibilityHooks, applyCardAudience, CARD_KIND } from './cardVisibility.js';
// Brauen v1: Welt-Setting „Ökonomie-Modus“ (registerBrewSettings unten in
// der Foundry-Einstellungsliste, direkt unter den Munitions-Settings)
import { registerBrewSettings } from './brewing.js';
// Traditionen v1 (Rudolfs Startsignal „Leg los“ 03.11.2026): Welt-Setting
// „Bekannte Traditionen“ (GM-only, steuert NUR die Listen-Sichtbarkeit in
// Dropdowns/Chips/Filtern — NICHT die Zugangsprüfung) + zugehöriger
// Konfigurations-Dialog (settings.registerMenu, TraditionsKnownConfig in
// tradition.js). Default: alle 8 Traditionen außer Segnungen (Rudolfs
// Klärung i — Segnungen sind in seiner Spielwelt noch nicht bekannt).
import { TraditionsKnownConfig } from './tradition.js';

import { PlayerSheet } from '../sheet/player.js';
import { MonsterSheet } from '../sheet/monster.js';
import { TraitSheet } from '../sheet/trait.js';
import { AbilitySheet } from '../sheet/ability.js';
import { MysticalPowerSheet } from '../sheet/mystical-power.js';
import { RitualSheet } from '../sheet/ritual.js';
import { BurdenSheet } from '../sheet/burden.js';
import { BoonSheet } from '../sheet/boon.js';
import { WeaponSheet } from '../sheet/weapon.js';
import { ArmorSheet } from '../sheet/armor.js';
import { EquipmentSheet } from '../sheet/equipment.js';
import { ArtifactSheet } from '../sheet/artifact.js';
// Behältersystem (Projekt "Behälter" v1): Item-Blatt des neuen Typs "container"
import { ContainerSheet } from '../sheet/container.js';
// Brauen v1 (Rudolfs Freigabe 02.11.): Item-Blatt des neuen Typs "rezeptur"
// (Rezepturverwaltung, Verknüpfung per Drag&drop in sheet/rezeptur.js)
import { RezepturSheet } from '../sheet/rezeptur.js';
import { SymbaroumWide } from '../sheet/journal.js';

import { migrateWorld } from './migration.js';

import { tourSetup } from '../../tours/toursetup.js';

/* Kräfte-Paket 2 v3 (Rudolfs Baufreigabe 23.11.2026, Gesamtkonzept
   abgestimmt): CSS-Part-Architektur nach Domäne — Ladung über DIESEN
   EINEN Hooks.once("setup")-Hook, der die Part-Dateien in FESTER
   Reihenfolge als <link> ans Ende des <head> hängt (also NACH dem
   Upstream-Bündel css/symbaroum.css: gleiche Spezifität gewinnt, kein
   !important-Wildwuchs). system.json bleibt UNVERÄNDERT (Invariante
   aller Pakete — deshalb Hook statt styles-Eintrag); der Cache-Buster
   trägt Systemversion + Paket-Tag, damit Foundry-Updates und Paket-
   Iterationen die Browser-Caches sauberinvalidieren. Die Reihenfolge
   ist an genau DIESER Stelle definiert: common vor Domain-Dateien, ui
   zuletzt. */
Hooks.once('setup', () => {
	const cacheBuster = `?v=${game.system.version}-kraeftepaket2-v3`;
	const cssParts = ['common.css', 'powers.css', 'equipment.css', 'ui.css'];
	for (const part of cssParts) {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = `systems/${game.system.id}/css/${part}${cacheBuster}`;
		document.head.appendChild(link);
	}
});

Hooks.once('init', () => {
	const debouncedReload = foundry.utils.debounce(() => window.location.reload(), 250);

	CONFIG.Actor.documentClass = SymbaroumActor;
	CONFIG.Item.documentClass = SymbaroumItem;
	foundry.documents.collections.Actors.unregisterSheet('core', foundry.appv1.sheets.ActorSheet);
	foundry.documents.collections.Actors.registerSheet('symbaroum', PlayerSheet, { types: ['player'], makeDefault: true });
	foundry.documents.collections.Actors.registerSheet('symbaroum', MonsterSheet, { types: ['monster'], makeDefault: true });
	foundry.documents.collections.Actors.registerSheet('symbaroum', PlayerSheet, { types: ['monster'], makeDefault: false });
	foundry.documents.collections.Items.unregisterSheet('core', foundry.appv1.sheets.ItemSheet);
	foundry.documents.collections.Items.registerSheet('symbaroum', TraitSheet, { types: ['trait'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', AbilitySheet, { types: ['ability'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', MysticalPowerSheet, { types: ['mysticalPower'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', RitualSheet, { types: ['ritual'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', BurdenSheet, { types: ['burden'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', BoonSheet, { types: ['boon'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', WeaponSheet, { types: ['weapon'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', ArmorSheet, { types: ['armor'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', EquipmentSheet, { types: ['equipment'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', ArtifactSheet, { types: ['artifact'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', ContainerSheet, { types: ['container'], makeDefault: true });
	foundry.documents.collections.Items.registerSheet('symbaroum', RezepturSheet, { types: ['rezeptur'], makeDefault: true });
	foundry.documents.collections.Journal.registerSheet('symbaroum', SymbaroumWide, {
		label: game.i18n.localize('SYMBAROUM.OPTIONAL_CUSTOMSHEETJOURNAL'),
		makeDefault: false,
	});

	initializeHandlebars();

	// A38: registriert <symbaroum-currency> als Custom Element und injiziert die zugehörigen Styles
	initCurrency();

	// Hunger/Reise v1.1-Gesamtfix (Rudolfs Freigabe 09.11.): Das
	// Reisegruppen-Kontextmenü muss IM INIT registriert sein — Foundry
	// V14 baut das Kontextmenü des Aktor-Verzeichnisses EINMALIG beim
	// ersten App-Render auf (Dispatch VOR dem ready-Hook) und friert
	// die Einträge ein; die bisherige Registrierung im ready kam damit
	// immer zu spät und der Eintrag erschien nie. Root-Cause-Analyse
	// in travel.js (registerTravelContextMenu).
	registerTravelContextMenu();

	// Objekt-Schutz Teil 3 (Rudolfs Fund + Freigabe 08.12.): Die Prototyp-
	// Einträge des Aktor-Sidebar-Kontextmenüs sind KEIN V14-Core-Bestand
	// (foundry.mjs-Analyse Build 369: das Core-Menü hat nur Edit/Ownership/
	// CharArt/TokenArt/Export/Import/Clear/Delete/Duplicate; „Prototyp-
	// Figur“ (TOKEN.TitlePrototype) ist nur der Titelzeilen-Button des
	// Aktorblatts, ein Bild-Sync-Eintrag existiert nirgends in V14 - die
	// Erinnerung stammt aus V13 oder einem Modul). Zwei Eigenbau-Einträge
	// im Travel-Muster (registerTravelContextMenu), registriert IM INIT
	// (das Verzeichnis friert das Menü beim ersten Render ein), sichtbar
	// für ALLE Nutzer (Rudolfs Entscheidung - Speichern/Sync scheitert
	// serverseitig sauber an fehlenden Rechten):
	// (1) „Prototyp-Figur“ öffnet die Prototyp-Token-Konfiguration nach
	//     Core-Vorbild ActorSheetV2.#onConfigurePrototypeToken
	//     (CONFIG.Token.prototypeSheetClass am actor.prototypeToken);
	// (2) „Prototyp-Spielfigurenbild auf Szenen-Spielfiguren anwenden“
	//     übernimmt die Prototyp-Textur auf die platzierten Spielfiguren
	//     des Akteurs - NUR auf die AKTUELLE Szene und nur wenn dort
	//     mindestens eine liegt (Rudolfs Entscheidung 08.12.: sonst wird
	//     der Eintrag gar nicht erst angeboten).
	Hooks.on('getActorContextOptions', (app, menuItems) => {
		const actorFromContextLi = (li) => {
			li = li instanceof HTMLElement ? li : li?.[0];
			const id = li?.dataset?.documentId ?? li?.dataset?.entryId ?? li?.closest?.('[data-entry-id]')?.dataset?.entryId;
			return id ? game.actors.get(id) : null;
		};
		menuItems.push({
			name: game.i18n.localize('TOKEN.TitlePrototype'),
			icon: '<i class="fa-solid fa-circle-user"></i>',
			condition: (li) => !!actorFromContextLi(li),
			callback: (li) => {
				const actor = actorFromContextLi(li);
				if (!actor) return;
				new CONFIG.Token.prototypeSheetClass({ prototype: actor.prototypeToken }).render({ force: true });
			},
		});
		menuItems.push({
			name: game.i18n.localize('SYMBAROUM.CONTEXT_PROTOTYPE_IMAGE'),
			icon: '<i class="fa-solid fa-clone"></i>',
			condition: (li) => {
				const actor = actorFromContextLi(li);
				if (!actor) return false;
				const scene = canvas.scene;
				if (!scene) return false;
				return scene.tokens.some((t) => t.actorId === actor.id);
			},
			callback: async (li) => {
				const actor = actorFromContextLi(li);
				const scene = canvas.scene;
				if (!actor || !scene) return;
				const src = actor.prototypeToken?.texture?.src;
				if (!src) return;
				const updates = scene.tokens
					.filter((t) => t.actorId === actor.id && t.texture?.src !== src)
					.map((t) => ({ _id: t.id, 'texture.src': src }));
				if (updates.length === 0) return;
				await scene.updateEmbeddedDocuments('Token', updates);
			},
		});
	});

	game.symbaroum = {
		config: SYMBAROUM,
		SymbaroumConfig,
		debug: (...args) => {
			console.debug('%cSymbaroum |', game.symbaroum.config.CONSOLESTYLE, ...args);
		},
		error: (...args) => {
			console.error('%cSymbaroum |', game.symbaroum.config.CONSOLESTYLE, ...args);
		},
		info: (...args) => {
			console.info('%cSymbaroum |', game.symbaroum.config.CONSOLESTYLE, ...args);
		},
		log: (...args) => {
			console.log('%cSymbaroum |', game.symbaroum.config.CONSOLESTYLE, ...args);
		},
		api: new SymbaroumAPI(),
	};

	CONFIG.symbaroum = game.symbaroum.config;

	game.settings.register('symbaroum', 'worldTemplateVersion', {
		// worldTemplateVersion is deprecated - not to use anymore
		name: 'World Template Version',
		hint: 'Used to automatically upgrade worlds data when the template is upgraded.',
		scope: 'world',
		config: false,
		default: 0,
		type: Number,
	});

	game.settings.register('symbaroum', 'systemMigrationVersion', {
		name: 'World System Version',
		hint: 'Used to automatically upgrade worlds data when needed.',
		scope: 'world',
		config: false,
		default: '0',
		type: String,
	});

	game.settings.register('symbaroum', 'symbaroumDevMessageVersionNumber', {
		name: 'Message from the devs',
		hint: 'Used to track last message id from the Symbaroum devs',
		scope: 'world',
		config: false,
		default: 0,
		type: Number,
	});

	game.settings.register('symbaroum', 'combatAutomation', {
		name: 'SYMBAROUM.OPTIONAL_AUTOCOMBAT',
		hint: 'SYMBAROUM.OPTIONAL_AUTOCOMBAT_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	/* v2.14 (Rudolfs Festlegung, Testrunde 13: „eine Runde in Weltzeit
	   dauert 15 Minuten" - einstellbar in MINUTEN, 0 = keine Weltzeit-
	   Ticks, max. 60). EINHEITS-TAKT (Rudolfs Freigabe 12.12.): Dieses
	   Intervall ist die verbindliche Rundenlaenge fuer ALLE Weltzeit-
	   Runden-Verbraucher auf dem GEMEINSAMEN Mitternachts-Raster
	   (worldTimeRoundIndex in travel.js) - inklusive des Korruptions-
	   Abbaus (bis 12.12. feste 900 s) und der Kraft-Symbol-DOTs; siehe
	   die Weltzeit-Engines an den updateWorldTime-Hooks unten. */
	game.settings.register('symbaroum', 'dotWorldTimeRoundMinutes', {
		name: 'SYMBAROUM.OPTIONAL_WORLDTIME_ROUND',
		hint: 'SYMBAROUM.OPTIONAL_WORLDTIME_ROUND_HINT',
		scope: 'world',
		type: Number,
		default: 15,
		range: { min: 0, max: 60, step: 1 },
		config: true,
		restricted: true,
	});
	game.settings.register('symbaroum', 'a28DotLastWorldTimeMark', {
		name: 'A28 world-time DOT tick mark',
		hint: 'Technical marker (world-time round mark) for the DOT world-time tick.',
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	/* Marken-Initialisierung NUR hier NACH der Registrierung, OHNE Tick
	   (v2.7-Lernweis aus aoe.js aoeLastRoundMark: game.settings.get wirft
	   für unregistrierte Settings, und der erste updateWorldTime nach F5
	   soll keinen Sofort-Tick auslösen; 0 = noch nie initialisiert). */
	{
		const _initMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);
		if (_initMark !== null && !(Number(game.settings.get('symbaroum', 'a28DotLastWorldTimeMark')) || 0) && _initMark > 0) {
			game.settings.set('symbaroum', 'a28DotLastWorldTimeMark', _initMark);
		}
	}
	/* WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12.): eigene Marke fuer den
	   Wirkungs-DAUERN-Ablauf ueber Weltzeit, unabhaengig von der DOT-Tick-
	   Marke (die im Kampf bewusst NICHT gesetzt wird, damit der erste
	   Sweep nach Kampfende tickt). Diese Marke wird im Kampf STILL
	   mitgefuehrt: Kampfrunden haben die Dauern schon abgebaut, die
	   Weltzeit darf die Kampfzeit nicht doppelt belasten. Muster
	   a28DotLastWorldTimeMark: Init OHNE Ablauf nach F5, 0 = noch nie
	   initialisiert. */
	game.settings.register('symbaroum', 'a28ExpiryWorldTimeMark', {
		name: 'A28 world-time expiry mark',
		hint: 'Technical marker (unified takt) for the world-time effect-duration expiry.',
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	{
		const _expiryInitMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);
		if (_expiryInitMark !== null && !(Number(game.settings.get('symbaroum', 'a28ExpiryWorldTimeMark')) || 0) && _expiryInitMark > 0) {
			game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', _expiryInitMark);
		}
	}
	/* MM2 v1.2 (Rudolfs Freigabe, Punkt 4): eigene Marke fuer den
	   MM2-Weltzeit-Takt (unabhaengig von der A28-DOT-Marke, damit beide
	   Sweeps einzeln zurueckgesetzt werden koennen), Registrierung und
	   Marken-Initialisierung exakt im a28DotLastWorldTimeMark-Muster:
	   OHNE Tick nach F5, 0 = noch nie initialisiert. */
	game.settings.register('symbaroum', 'mm2TurnWorldTimeMark', {
		name: 'MM2 world-time turn mark',
		hint: 'Technical marker (world-time round mark) for the MM2 turn-start sweep.',
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	{
		const _mm2InitMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);
		if (_mm2InitMark !== null && !(Number(game.settings.get('symbaroum', 'mm2TurnWorldTimeMark')) || 0) && _mm2InitMark > 0) {
			game.settings.set('symbaroum', 'mm2TurnWorldTimeMark', _mm2InitMark);
		}
	}

	game.settings.register('symbaroum', 'playerResistButton', {
		name: 'SYMBAROUM.OPTIONAL_PLAYER_RESIST',
		hint: 'SYMBAROUM.OPTIONAL_PLAYER_RESIST_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	/* MM-4 v1.2 (6a, Rudolfs Testrunde v1.1 Idee + Freigabe 12.12.):
	   DsN-Skip fuer Sequenz-Angriffe - unterdrueckt die 3D-Animation
	   der Sequenzwuerfe mehrteiliger Merkmals-Angriffe (z. B. Meister-
	   Todeskampf) ueber das Message-Flag 'dice-so-nice.skip' (DsN 6.x,
	   am installierten 6.4.6 verifiziert: DsN liest das Flag beim
	   Karten-Aufbau und bricht die Animation ab, Dev-Vault-Notiz
	   'DSN - Dice So Nice'). Client-Scope: die Wuerfelseite entscheidet
	   (Sequenz-Effektive ist die SL); das Flag liegt auf der KARTE,
	   alle Clients sehen denselben Verzicht. Ohne DsN wirkungslos
	   (Feature-Gate im Hook, Hinweis im Setting-Text), ausserhalb
	   einer laufenden Sequenz bleibt ALLES beim alten Verhalten. */
	game.settings.register('symbaroum', 'diceSoNiceSkipSequences', {
		name: 'SYMBAROUM.OPTIONAL_DSN_SKIP_SEQUENCES',
		hint: 'SYMBAROUM.OPTIONAL_DSN_SKIP_SEQUENCES_HINT',
		scope: 'client',
		type: Boolean,
		default: true,
		config: true,
	});

	game.settings.register('symbaroum', 'alwaysSucceedOnOne', {
		name: 'SYMBAROUM.OPTIONAL_ALWAYSSUCCEDONONE',
		hint: 'SYMBAROUM.OPTIONAL_ALWAYSSUCCEDONONE_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'optionalCrit', {
		name: 'SYMBAROUM.OPTIONAL_CRIT',
		hint: 'SYMBAROUM.OPTIONAL_CRIT_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'optionalRareCrit', {
		name: 'SYMBAROUM.OPTIONAL_RARECRIT',
		hint: 'SYMBAROUM.OPTIONAL_RARECRIT_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	/* Karten-Sichtbarkeit Schritt 1 (Rudolfs Freigabe 11.12.2026):
	   Welt-Einstellung "Karten nur fuer Beteiligte" (cardVisibility.js). */
	registerCardVisibilitySetting();

	game.settings.register('symbaroum', 'critsApplyToAllTests', {
		name: 'SYMBAROUM.OPTIONAL_ALWAYSUSECRIT',
		hint: 'SYMBAROUM.OPTIONAL_ALWAYSUSECRIT_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'optionalMoreRituals', {
		name: 'SYMBAROUM.OPTIONAL_MORERITUALS',
		hint: 'SYMBAROUM.OPTIONAL_MORERITUALS_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'saveCombatRoll', {
		name: 'SYMBAROUM.OPTIONAL_SAVECOMBATROLL',
		hint: 'SYMBAROUM.OPTIONAL_SAVECOMBATROLL_HINT',
		scope: 'user',
		type: Boolean,
		default: false,
		config: true,
	});
	game.settings.register('symbaroum', 'saveAttributeRoll', {
		name: 'SYMBAROUM.OPTIONAL_SAVEATTRIBUTEROLL',
		hint: 'SYMBAROUM.OPTIONAL_SAVEATTRIBUTEROLL_HINT',
		scope: 'user',
		type: Boolean,
		default: false,
		config: true,
	});
	game.settings.register('symbaroum', 'showModifiersInDialogue', {
		name: 'SYMBAROUM.OPTIONAL_SHOWMODIFIERSINDIALOGUE',
		hint: 'SYMBAROUM.OPTIONAL_SHOWMODIFIERSINDIALOGUE_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});
	game.settings.register('symbaroum', 'showNpcModifiers', {
		name: 'SYMBAROUM.OPTIONAL_NPC_MODIFIERS',
		hint: 'SYMBAROUM.OPTIONAL_NPC_MODIFIERS_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});
	game.settings.register('symbaroum', 'showNpcAttacks', {
		name: 'SYMBAROUM.OPTIONAL_NPC_ATTACKS',
		hint: 'SYMBAROUM.OPTIONAL_NPC_ATTACKS_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		requiresReload: true,
		config: true,
	});
	game.settings.register('symbaroum', 'allowShowReference', {
		name: 'SYMBAROUM.OPTIONAL_SHOWREFERENCE',
		hint: 'SYMBAROUM.OPTIONAL_SHOWREFERENCE_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'hideIniativeRolls', {
		name: 'SYMBAROUM.OPTIONAL_INIATITIVEROLLS',
		hint: 'SYMBAROUM.OPTIONAL_INIATITIVEROLLS_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});
	game.settings.register('symbaroum', 'autoRollInitiative', {
		name: 'SYMBAROUM.OPTIONAL_AUTOROLLINITIATIVE',
		hint: 'SYMBAROUM.OPTIONAL_AUTOROLLINITIATIVE_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'enhancedDeathSaveBonus', {
		name: 'SYMBAROUM.OPTIONAL_ENHANCEDDEATHSAVEBONUS',
		hint: 'SYMBAROUM.OPTIONAL_ENHANCEDDEATHSAVEBONUS_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	game.settings.register('symbaroum', 'manualInitValue', {
		name: 'SYMBAROUM.OPTIONAL_INIT_MANUAL',
		hint: 'SYMBAROUM.OPTIONAL_INIT_MANUAL_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
	});

	// A38 Währungssystem: Umrechnungskurse als Welt-Einstellungen (Rudolfs Entscheidung (4)).
	// Default entspricht dem Setting-Kurs 1 Thaler = 10 Schilling = 100 Orteg.
	// A6v4 (Testrunde 3, Rudolfs Wunsch): kein range-Slider mehr, sondern die
	// normale Number-Eingabe - Range-Inputs reagieren auf das Mausrad und
	// verstellten sich beim Durchscrollen der Einstellungsseite.
	game.settings.register('symbaroum', 'currencyShillingOrteg', {
		name: 'SYMBAROUM.SETTING_CURRENCY_SHILLING_ORTEG',
		hint: 'SYMBAROUM.SETTING_CURRENCY_SHILLING_ORTEG_HINT',
		scope: 'world',
		type: Number,
		default: 10,
		config: true,
	});
	game.settings.register('symbaroum', 'currencyThalerShilling', {
		name: 'SYMBAROUM.SETTING_CURRENCY_THALER_SHILLING',
		hint: 'SYMBAROUM.SETTING_CURRENCY_THALER_SHILLING_HINT',
		scope: 'world',
		type: Number,
		default: 10,
		config: true,
	});

	// A39 Belastungssystem: optionaler Regelblock aus dem Advanced Player's
	// Guide. Default: deaktiviert (Rudolfs Entscheidung). Erst mit Aktivierung
	// werden Last berechnet, der Füllbalken im Werte-Tab angezeigt und der
	// Verteidigungs-Malus bei Überlastung angewandt.
	// FIX Runde 1 (fehlender Balken): prepareDerivedData läuft nach einer
	// Setting-Änderung NICHT von selbst neu - die Blätter zeigten die beim
	// Weltladen berechneten Daten (show false) weiter. onChange bereitet alle
	// Welt-Akteure neu auf und rendert offene Blätter sofort neu.
	const _refreshEncumbrance = () => {
		for (const actor of game.actors) {
			actor.prepareData();
			actor.render(false);
		}
	};
	game.settings.register('symbaroum', 'encumbranceEnabled', {
		name: 'SYMBAROUM.SETTING_ENCUMBRANCE_ENABLED',
		hint: 'SYMBAROUM.SETTING_ENCUMBRANCE_ENABLED_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
		onChange: _refreshEncumbrance,
	});
	// Schwellwert der harten Grenze: Stärke x Wert (APG-Default 2). Darüber
	// kann sich ein Charakter nur noch kurze Strecken bewegen (Anzeige).
	// A6v4 (Testrunde 3): Number-Eingabe statt range-Slider (Mausrad-Fund,
	// siehe currencyShillingOrteg oben).
	game.settings.register('symbaroum', 'encumbranceHardLimitMultiplier', {
		name: 'SYMBAROUM.SETTING_ENCUMBRANCE_HARD_LIMIT',
		hint: 'SYMBAROUM.SETTING_ENCUMBRANCE_HARD_LIMIT_HINT',
		scope: 'world',
		type: Number,
		default: 2,
		config: true,
		onChange: _refreshEncumbrance,
	});

	// A6 Blatt-Überarbeitung: modernisierter Blatt-Look für Spieler- und
	// Monsterblätter. STILLLEGUNG KLASSISCHE ANSICHT, STUFE 1 (Rudolfs
	// Entscheidung 30.11.2026): die Aktivierungs-Checkbox
	// 'modernSheetEnabled' ist ENTFALLEN - die modernisierte Ansicht ist die
	// einzige und gilt ohne Bedingung (kein Setting, kein User-Flag mehr).
	// Uebrig bleibt der Welt-Settings-Block mit der Taste
	// "Designeinstellungen…" (registerMenu-Dialog: Farbwelt, Belastungs-
	// variante - Icons und Standard-Ansicht sind mit den Runden vom 30.11.
	// entfallen). In Welt-Daten liegende Alt-Werte des Settings stoeren
	// nicht - niemand liest sie noch.
	game.settings.register('symbaroum', 'modernSheetDesign', {
		name: 'Modern sheet design',
		hint: 'Design of the alternative player and monster sheets (theme, gauge, icons, default style).',
		scope: 'world',
		type: Object,
		default: MODERN_SHEET_DEFAULT_DESIGN,
		config: false,
	});
	game.settings.registerMenu('symbaroum', 'modernSheetDesignMenu', {
		name: 'SYMBAROUM.SETTING_MODERNSHEET_DESIGN',
		label: 'SYMBAROUM.SETTING_MODERNSHEET_DESIGN',
		hint: 'SYMBAROUM.SETTING_MODERNSHEET_DESIGN_HINT',
		icon: 'fas fa-desktop',
		type: ModernSheetConfig,
		restricted: true,
	});

	game.settings.register('symbaroum', 'charBGChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/green_flower_light.webp) repeat',
	});
	game.settings.register('symbaroum', 'npcBGChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/purple_flower_light.webp) repeat',
	});
	game.settings.register('symbaroum', 'titleBGChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/title.webp)',
	});
	game.settings.register('symbaroum', 'editableChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/editable.webp)',
	});
	game.settings.register('symbaroum', 'nonEditableChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/not-editable.webp)',
	});

	game.settings.register('symbaroum', 'switchCharBGColour', {
		name: 'SYMBAROUM.OPTIONAL_PC_COLOUR_SELECTOR',
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/green_flower_light.webp) repeat',
	});
	game.settings.register('symbaroum', 'switchNpcBGColour', {
		name: 'SYMBAROUM.OPTIONAL_NPC_COLOUR_SELECTOR',
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/purple_flower_light.webp) repeat',
	});
	game.settings.register('symbaroum', 'switchTitleColour', {
		name: 'SYMBAROUM.OPTIONAL_TITLE_COLOUR_SELECTOR',
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/title.webp)',
	});
	game.settings.register('symbaroum', 'switchEditableColour', {
		name: 'SYMBAROUM.OPTIONAL_EDITABLE_COLOUR_SELECTOR',
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/editable.webp)',
	});
	game.settings.register('symbaroum', 'switchNoNEditableColour', {
		name: 'SYMBAROUM.OPTIONAL_EDITABLE_COLOUR_SELECTOR',
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/not-editable.webp)',
	});
	game.settings.register('symbaroum', 'chatBGChoice', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/editable.webp)',
	});
	game.settings.register('symbaroum', 'switchChatBGColour', {
		restricted: false,
		type: String,
		config: false,
		scope: 'client',
		default: 'url(../asset/image/background/green_flower_light.webp) repeat',
	});

	game.settings.registerMenu('symbaroum', 'symbaroumSettings', {
		name: 'SYMBAROUM.OPTIONAL_CONFIG_MENULABEL',
		label: 'SYMBAROUM.OPTIONAL_CONFIG_MENULABEL',
		hint: 'SYMBAROUM.OPTIONAL_CONFIG_MENUHINT',
		icon: 'fas fa-palette',
		type: SymbaroumConfig,
		restricted: false,
	});

	// register setting for add/remove menu button
	game.settings.register('symbaroum', 'addMenuButton', {
		name: 'SYMBAROUM.OPTIONAL_ADD_MENUNAME',
		hint: 'SYMBAROUM.OPTIONAL_ADD_MENUHINT',
		scope: 'world',
		config: true,
		default: SymbaroumConfig.getDefaults.addMenuButton,
		type: Boolean,
		onChange: (enabled) => {
			SymbaroumConfig.toggleConfigButton(enabled);
		},
	});

	game.settings.register('symbaroum', 'symSemaphore', {
		name: 'Semaphore Flag',
		hint: 'Flag for running sequential actions/scripts',
		scope: 'world',
		type: String,
		config: false,
		default: '',
	});

	// Loot v1 (spielimmersive Aktionen): Welt-Defaults des Loot-Prozesses
	// (Tod-Automatik, Auto-Löschung leerer Piles) - pro Token/Aktor über
	// die Token-HUD-Einstellungen überschreibbar.
	registerLootSettings();

	// Ressourcen v1: Welt-Setting „Ressourcenverbrauch" (GM, scope world,
	// Default AUS) - Sichtbarkeit bewusst NICHT per config:true in der
	// Foundry-Einstellungsliste, sondern auf der symbaroumConfig-GM-Seite
	// (Rudolfs Runde-2-Entscheidung, gilt gemeinsam mit dem späteren
	// „Munitionsverbrauch").
	registerResourceSettings();

	// Munitionsverbrauch v1 (Rudolfs Startsignal 31.10.): Welt-Settings
	// „Munitionsverbrauch" + „Bergungsoption" (GM, scope world, Default AUS)
	// - bewusst DIRECT UNTER den Ressourcen-Settings registriert (gleiche
	// Foundry-Einstellungsliste wie lootEnabled*/resourceConsumption,
	// Reihenfolge = Registrierungsreihenfolge).
	registerAmmoSettings();

	// Brauen v1 (Rudolfs Startsignal 02.11.): Welt-Setting „Brauen: Ökonomie-
	// Modus“ (GM, scope world, Default AUS) - bewusst DIRECT UNTER den
	// Munitions-Settings registriert (gleiche Foundry-Einstellungsliste
	// wie lootEnabled*/resourceConsumption/ammo*, Reihenfolge =
	// Registrierungsreihenfolge; Ökonomie = Rezeptur-Gate + Zutaten-
	// Buchung, Default bleibt der RAW-Modus).
	registerBrewSettings();

	// S4-Paket „Tag/Reise/Ressourcen" (Rudolfs Freigabe 07.11.2026): Welt-
	// Settings „Reiseregeln" (Master, Default AUS) + „Rationsverfolgung"
	// (Default AUS = „Endlose Ressourcen", Essen UND Wasser gemeinsam,
	// umschaltbar über das GM-Utility-Makro) - bewusst DIRECT UNTER den
	// Brau-Settings registriert (gleiche Foundry-Einstellungsliste wie
	// lootEnabled*/resourceConsumption/ammo*/brew*, Reihenfolge =
	// Registrierungsreihenfolge, Rudolfs Runde-1-Entscheidung „symbaroum-
	// Config-GM-Seite" = config:true + restricted:true).
	registerTravelSettings();

	// AoE Stufe 1 (Rudolfs Startsignal „Leg los“ 09.11.2026): Welt-Setting
	// „Flächeneffekte (AoE)“ (GM, scope world, Default AN - die Automati-
	// sierung ist abschaltbar, Muster travelEnabled) - bewusst DIRECT UNTER
	// den Reise-Settings registriert (gleiche Foundry-Einstellungsliste,
	// Reihenfolge = Registrierungsreihenfolge).
	registerAoeSettings();
	// AoE v2.4 (Rudolfs Testrunde 4, Entscheidung e): registerAoeHooks
	// läuft jetzt TOP-LEVEL (direkt vor dem A29-Maintain-Reminder weiter
	// unten) - der AoE-Zonen-Tick muss VOR dem Reminder-Scan ausgeführt
	// werden, damit eine ablaufende Zone ihre Symbole räumt, BEVOR der
	// Reminder sie sieht (v2.3 registrierte den Tick erst im init-Hook
	// und der Reminder scannte zuerst - Maintain-Dialog nach dem
	// Zonen-Ende).

	// Traditionen v1: Bekannte Traditionen der Welt (Array von Traditions-
	// Ids, config:false — gepflegt über den eigenen Konfigurations-Dialog
	// darunter). Steuert NUR, welche Traditionen in Dropdowns/Chips/Filtern
	// auftauchen (z. B. Segnungen erst „freischalten“, wenn die Welt sie
	// kennt); Zugangsprüfung und Tagging bleiben davon unberührt.
	game.settings.register('symbaroum', 'traditionsKnown', {
		name: 'TRADITION.SETTING_KNOWN',
		hint: 'TRADITION.SETTING_KNOWN_HINT',
		scope: 'world',
		type: Array,
		default: ['sorcery', 'staffmagic', 'symbolism', 'theurgy', 'trollsinging', 'witchcraft', 'wizardry'],
		config: false,
		restricted: true,
	});
	game.settings.registerMenu('symbaroum', 'traditionsKnownMenu', {
		name: 'TRADITION.SETTING_KNOWN',
		label: 'TRADITION.SETTING_KNOWN_LABEL',
		hint: 'TRADITION.SETTING_KNOWN_HINT',
		icon: 'fas fa-eye',
		type: TraditionsKnownConfig,
		restricted: true,
	});
	/* AoE v2.5 (Baustein h - Weltzeit-A29-Reminder): technischer Marker
	   fuer den Weltzeit-Takt des Maintain-Reminders ausserhalb aktiver
	   Kämpfe. WeltzeitAblauf v1 (Rudolfs Freigabe 12.12.): laeuft jetzt
	   auf dem EINHEITS-TAKT (worldTimeRoundIndex, Setting dotWorld-
	   TimeRoundMinutes; bei Standard-Setting 15 identische Nummerierung
	   zum alten 15-Min-Modell, KEINE Migration noetig). Kein config: true
	   - reine interne Buchhaltung. */
	game.settings.register('symbaroum', 'a29LastWorldtimeReminder', {
		name: 'A29 last world-time maintain reminder',
		hint: 'Technical marker for the world-time maintain reminder (unified takt).',
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});

	game.symbaroum.macros = new SymbaroumMacros();

	game.symbaroum.htmlEscape = function (str) {
		let escapeMap = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;',
			'/': '&#x2F;',
			'`': '&#x60;',
			'=': '&#x3D;',
		};
		return str.replace(/[&<>"'`=\/]/g, function (s) {
			return escapeMap[s];
		});
	};

	enrichTextEditors();
	// MOVE TO READY?!
	setupStatusEffects();
});

Hooks.once('ready', () => {
	game.symbaroum.macros.macroReady();
	const originalVersion = game.settings.get('symbaroum', 'systemMigrationVersion');
	migrateWorld();
	sendDevMessage();
	showReleaseNotes(originalVersion);
	setupConfigOptions();
	setupEmit();
	// A29: maintain-reminder dialogs/answers ride the same system socket channel
	// as the established comms (symbcomms.js ignores unknown message types)
	game.socket.on('system.symbaroum', a29SocketHandler);
	// Übergabe v1: Consent- und Execute-Nachrichten des Item-/Geldtransfers
	// auf demselben System-Kanal (disjunkte Nachrichtentypen 'transfer*')
	game.socket.on('system.symbaroum', transferSocketHandler);
	// Loot v1: Runtime-Hooks des Loot-Prozesses (HUD, Tod-Automatik,
	// Klick-Interception, Canvas-Drop) + 'loot*'-Socket-Nachrichten
	registerLootRuntimeHooks();
	// S4 „Tag/Reise/Ressourcen": Laufzeit-Hooks der Reise-Engine —
	// updateWorldTime-Tageswechsel (Tag-Schlüssel-Vergleich, SL-Dialog,
	// NIEMALS Auto-Abbuchung), Chat-Karten-Buttons der Tageskarte +
	// Buschwissen-Ertrag. (Das Akteur-Kontextmenü läuft separat IM
	// INIT, siehe registerTravelContextMenu oben.)
	setupTravelRuntime();
	// Munitionsverbrauch v1.2: Bergen-Laufzeit ENTFERNT (Rudolfs Punkt-11-
	// Entscheidung: Zaehler, preDeleteCombat-Karte, GM-Anwendungskarte,
	// 'ammoTrack'-Socket fielen weg); Bergen laeuft jetzt ueber das
	// Bergen-Makro (Spieler + GM). Settings-Registration bleibt oben.
	setup3PartySettings();
	// A35 (Befund 10): German core status names - at ready all system
	// translations are loaded (the A34-Fix1 init-time patch never ran)
	setupStatusEffectNames();
	// enrichTextEditors();
	tourSetup();

	if (!CONFIG.Combat.settings.turnMarker.src) {
		CONFIG.Combat.settings.turnMarker.src = 'systems/symbaroum/asset/image/head.webp';
	}
});

Hooks.on('preDocumentSheetRegistrarInit', (settings) => {
	settings['JournalEntry'] = true;
});

Hooks.on('documentSheetRegistrarInit', (documentTypes) => {
	DocumentSheetConfig.updateDefaultSheets(game.settings.get('core', 'sheetClasses'));
});

// create/remove the quick access config button
Hooks.once('renderSettings', () => {
	SymbaroumConfig.toggleConfigButton(JSON.parse(game.settings.get('symbaroum', 'addMenuButton')));
});

Hooks.on('preCreateActor', (doc, createData, options, userid) => {
	let createChanges = {};
	foundry.utils.mergeObject(createChanges, {
		'prototypeToken.displayName': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
		'prototypeToken.displayBars': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
		'prototypeToken.disposition': CONST.TOKEN_DISPOSITIONS.NEUTRAL,
		'prototypeToken.name': createData.name,
	});

	if (doc.img === 'icons/svg/mystery-man.svg') {
		createChanges.img = 'systems/symbaroum/asset/image/unknown-actor.png';
	}

	if (doc.type === 'player') {
		createChanges.prototypeToken.vision = true;
		createChanges.prototypeToken.actorLink = true;
	}

	// A38 Währungssystem: system.currency explizit bei NEUANLAGE setzen.
	// Bewusst NICHT über template.json-Defaults: Foundry mischt Template-
	// Defaults zur Laufzeit in ALLE bestehenden Dokumente - die Migrations-
	// erkennung (system.currency === undefined) würde dann nie zuschlagen
	// und Alt-Akteure würden stillschweigend als migriert gelten.
	// Guard: nur wenn currency fehlt UND die alten money-Felder leer sind -
	// Duplikate und Importe von Alt-Akteuren behalten ihren Zustand und
	// landen weiter im Migrationsdialog.
	if (doc.type === 'player' || doc.type === 'monster') {
		if (doc.system.currency === undefined) {
			const money = doc.system.money ?? {};
			const moneyEmpty = !(Number(money.thaler) || Number(money.shilling) || Number(money.orteg));
			if (moneyEmpty) createChanges['system.currency'] = 0;
		}
	}

	doc.updateSource(createChanges);
});

// A38 Währungssystem: Preisfeld bei NEUANLAGE von weapon/armor/equipment
// setzen - gleicher Schutz wie beim Aktor: nicht per template.json
// (Laufzeit-Mischung), und nur wenn price fehlt UND cost leer ist, damit
// Importe von Alt-Items nicht stillschweigend vor-migriert werden
// (Duplikate bringen ihr migriertes price bereits mit).
Hooks.on('preCreateItem', (doc, createData, options, userid) => {
	// A38 Währungssystem: Preisfeld bei NEUANLAGE von weapon/armor/equipment
	// setzen - gleicher Schutz wie beim Aktor: nicht per template.json
	// (Laufzeit-Mischung), und nur wenn price fehlt UND cost leer ist, damit
	// Importe von Alt-Items nicht stillschweigend vor-migriert werden
	// (Duplikate bringen ihr migriertes price bereits mit).
	if (['weapon', 'armor', 'equipment'].includes(doc.type)) {
		if (doc.system.price === undefined && String(doc.system.cost ?? '').trim() === '') {
			doc.updateSource({ 'system.price': 0 });
		}
	}
	// A39 Belastungssystem: Gewichtskategorie "Keine Angabe" (= Nullwert) bei
	// NEUANLAGE von weapon/armor/equipment/artifact setzen - gleicher Schutz
	// wie beim A38-Preis: NICHT per template.json (Laufzeit-Mischung in alle
	// Bestände). Alt-Items (system.weight === undefined) bleiben unberührt
	// und werden vom GM-Makro encumbranceMigration() mit Vorschlägen versehen.
	// Bewusst ohne Guard gegen Importe: es gibt kein Alt-Feld mit echten
	// Gewichtsdaten, "Keine Angabe" ist der ehrliche Zustand - importierte
	// Alt-Items lassen sich nachträglich manuell oder per Blatt kategorisieren
	// (im Auslieferungs-Doc dokumentiert).
	if (['weapon', 'armor', 'equipment', 'artifact'].includes(doc.type)) {
		if (doc.system.weight === undefined) {
			doc.updateSource({ 'system.weight': 'none' });
		}
	}
	// AP2 Stapeln: system.stackable (Artefakte) und system.number (Artefakt-
	// Typ) bei NEUANLAGE setzen - gleicher A38-Schutz wie oben: NICHT per
	// template.json (Laufzeit-Mischung in alle Bestände). Alt-Items behalten
	// undefined: Stapelbarkeit = aus (Wahrheitswert-Prüfung in stacking.js),
	// Anzahl = 1 (Last-/Behälter-Summen behandeln fehlende Anzahl als 1).
	// Die Anzahl am Artefakt-Typ ist Voraussetzung für stapelbare Artefakte:
	// Der Merge erhöht system.number, das Artefakt-Blatt zeigt/bearbeitet sie.
	// AP2 v2 (Uniform-Regel): KEIN Default mehr für Ausrüstung - undefined
	// bedeutet "Typ-Default" (Ausrüstung ohne Artefakt-Flag = stapelbar).
	// Ein hier gesetztes false würde genau dieses Default-Merging abschalten
	// und Rationen & Co. beim Ablegen plötzlich als Einzel-Items anlegen.
	// Waffen/Rüstungen bekommen bewusst KEINEN Default: undefined = nicht
	// stapelbar, Opt-in passiert beim ersten Speichern des Blatts (Checkbox).
	if (doc.type === 'artifact') {
		if (doc.system.stackable === undefined) {
			doc.updateSource({ 'system.stackable': false });
		}
		if (doc.system.number === undefined) {
			doc.updateSource({ 'system.number': 1 });
		}
	}
	// Ressourcen v1: system.resourceCategory (String, leer = keine Ressource)
	// bei NEUANLAGE von Ausrüstung setzen - gleicher A38-Schutz wie Preis/
	// Gewicht/Stapelbarkeit oben: NICHT per template.json (Laufzeit-Mischung
	// in alle Bestände), nur wenn das Feld fehlt, damit Importe und
	// Makro-Taggings ihren Wert mitbringen. Alt-Items behalten undefined und
	// werden per GM-Makro „Ressourcen-Tagging v1" kategorisiert; undefined
	// und '' bedeuten beide „keine" (alle Helfer in resources.js prüfen
	// (item.system?.resourceCategory ?? '')).
	if (doc.type === 'equipment') {
		if (doc.system.resourceCategory === undefined) {
			doc.updateSource({ 'system.resourceCategory': '' });
		}
	}
	// Munitionsverbrauch v1: waffenseitige Munitions-Konfiguration
	// (category leer = kein Verbrauch, amount = Menge je Angriff) und
	// Ressourcen-Kategorie (Wurfspeer-Waffen als Speerschleuder-Munition)
	// bei NEUANLAGE von Waffen - gleicher A38-Schutz wie oben: NICHT per
	// template.json (Laufzeit-Mischung), nur wenn das Feld fehlt, damit
	// Importe und Makro-Taggings ihren Wert mitbringen. Alt-Items behalten
	// undefined (alle Helfer in ammo.js pruefen ?? '' bzw. ?? {}).
	if (doc.type === 'weapon') {
		if (doc.system.ammunition === undefined) {
			doc.updateSource({ 'system.ammunition': { category: '', amount: 1 } });
		}
		if (doc.system.resourceCategory === undefined) {
			doc.updateSource({ 'system.resourceCategory': '' });
		}
	}
	// Munitionsverbrauch v1: system.ammoQuality ('' / 'quality' / 'mystical')
	// bei NEUANLAGE von Ausruestung - steuert NUR die Bergungs-Schwelle
	// (10/15/17), hat KEINE Kampfwirkung und KEIN UI-Feld; wird ausschliess-
	// lich vom GM-Makro „Ressourcen-Tagging v3" gesetzt (Spezialpfeile).
	if (doc.type === 'equipment') {
		if (doc.system.ammoQuality === undefined) {
			doc.updateSource({ 'system.ammoQuality': '' });
		}
	}
	// Elixier-Automatisierung v1 (Rudolfs Freigabe 01.11.): Elixier-Felder bei
	// NEUANLAGE von Ausruestung - gleicher A38-Schutz wie Preis/Gewicht/
	// Ressourcen-Kategorie: NICHT per template.json (Laufzeit-Mischung in
	// alle Bestaende), nur wenn das Feld fehlt, damit Importe und Makro-
	// Taggings ihren Wert mitbringen. Alt-Items behalten undefined (alle
	// Helfer in elixirs.js pruefen ?? '' bzw. ?? {}). Felder:
	//   alchemyLevel  Alchemie-Stufe (''/novice/adept/master)
	//   elixirUsage   Verwendungsform (''/self/thrown/combatAbility/candle/
	//                 coating/ammo/special) - steuert den Router useElixir
	//   elixirEffect  maschinenlesbare Wirkungsangaben ({}, GM-only)
	//   ammoEffect    alchemistische Munitionswirkung (''/stunBolt/
	//                 seekingArrow, nur Munitions-Items)
	//   alchemical    „Ist alchemistisch?“ (''/'true', Status-Tab v1) -
	//                 alleinige Auswertungs-Kanonik; Alt-Items ohne Flag
	//                 leiten sich aus gefüllten Wirkungsfeldern ab
	//                 (isAlchemical in elixirs.js)
	if (doc.type === 'equipment') {
		if (doc.system.alchemyLevel === undefined) {
			doc.updateSource({ 'system.alchemyLevel': '' });
		}
		if (doc.system.elixirUsage === undefined) {
			doc.updateSource({ 'system.elixirUsage': '' });
		}
		if (doc.system.elixirEffect === undefined) {
			doc.updateSource({ 'system.elixirEffect': {} });
		}
		if (doc.system.ammoEffect === undefined) {
			doc.updateSource({ 'system.ammoEffect': '' });
		}
		if (doc.system.alchemical === undefined) {
			doc.updateSource({ 'system.alchemical': '' });
		}
		// Brauen v1 (Rudolfs Freigabe 02.11.): Labor-Qualität des Items
		// (facilityCategory, '' = kein Labor) - gleicher A38-Schutz wie
		// die Elixier-Felder: nur wenn das Feld fehlt, damit Importe und
		// GM-Taggings ihren Wert mitbringen; Alt-Items behalten undefined
		// (alle Helfer in brewing.js pruefen ?? ''). Auswertung: bestes
		// Labor des Inventars gibt den Bonus auf die Scharfsinn-Probe des
		// Brau-Dialogs, ohne Labor ist Brauen gesperrt.
		if (doc.system.facilityCategory === undefined) {
			doc.updateSource({ 'system.facilityCategory': '' });
		}
	}
});

// Hooks.on('createOwnedItem', (actor, item) => {});
Hooks.on('changeSidebarTabA', (app) => {
	game.symbaroum.log('In changeSidebarTab - sorting out available compendiums', app, app.rendered);
});

Hooks.on('preDeleteActiveEffect', async (ae) => {
	game.symbaroum.log('preDeleteActiveEffect', ae);
	let holyShield = false;
	/* Hymnen-Paket 1.5 (Dornenmantel): Spiegel des holyShield-Blocks -
	   mit dem Thorncloak-Symbol endet auch das Rüstungs-Item (1.5-
	   Aktivierung, A29-Nein, Konzentration, Abbruch-Dialog, manuelle
	   Symbol-Entfernung; alle Räumpfade laufen über deleteCondition).
	   Gleiche Version-Weiche wie beim holyShield-Vorbild. */
	let thornCloak = false;
	if (foundry.utils.isNewerVersion('11', game.version)) {
		holyShield = ae.getFlag('core', 'statusId') == 'holyShield';
		thornCloak = ae.getFlag('core', 'statusId') == 'thorncloak';
	} else {
		holyShield = ae.statuses.find((e) => e == 'holyShield');
		thornCloak = ae.statuses.find((e) => e == 'thorncloak');
	}
	let actor = ae.parent;
	if (actor) {
		if (holyShield) {
			const ids = actor.items.filter((i) => i.getFlag(game.system.id, 'blessedshield')).map((i) => i.id);
			if (ids.length > 0) {
				actor.deleteEmbeddedDocuments('Item', ids);
			}
		}
		if (thornCloak) {
			const ids = actor.items.filter((i) => i.getFlag(game.system.id, 'thorncloakarmor')).map((i) => i.id);
			if (ids.length > 0) {
				actor.deleteEmbeddedDocuments('Item', ids);
			}
			/* Hymnen v1.2 (F7, Rudolfs Freigabe 20.11.): Endet das EIGENE
			   (Caster-)Symbol des Akteurs, raeumt die Dornenmantel-Flaeche
			   der Szene mit ab - Verbundeten-Marker (fd.caster zeigt auf
			   einen ANDEREN Akteur) beruehren die Flaeche des Mystikers
			   nicht. Deckt alle Raeumpfade: A29-Nein, Konzentration,
			   Abbruch-Dialog, manuelle Symbol-Entfernung. */
			const tcFlagData = ae.getFlag(game.system.id, 'flagData');
			if (tcFlagData?.caster === actor.id) {
				await removeThornCloakZones(actor.id);
			}
		}
	}
});

Hooks.once('diceSoNiceReady', (dice3d) => {
	// DSN-Schnittstelle v1 (Zwischenthema vor MM-4): Registrierung ohne
	// den unter DSN 6.x nur noch als Legacy markierten 'preferred'-Modus.
	// Feature-Gate statt Versionsvergleich: Die Rollen-API existiert nur
	// in der reinen V14-Linie (6.x); die 13er-Linie (5.x, laeuft vereinzelt
	// noch auf Foundry 14) kennt nur 'preferred'.
	if (typeof dice3d.addRole === 'function') {
		// Dice So Nice 6.x: System-Default als 'basic'-Rollen-Default via
		// roleDefaults, Farbthema via addRole - beide je 1:1 zum internen
		// Legacy-Uebersetzungspfad ab v6, aber ohne den Legacy-Aufruf.
		dice3d.addSystem({
			id: 'symbaroum',
			name: 'Symbaroum',
			roleDefaults: { basic: { global: { system: 'symbaroum' } } }
		});
		dice3d.addColorset({
			name: 'Symbaroum',
			description: 'Symbaroum',
			category: 'Symbaroum',
			foreground: '#e9e7c5',
			background: '#d6b076',
			outline: '#3b3832',
			texture: 'stars',
			edge: '#211f19'
		});
		dice3d.addRole(
			{ id: 'basic', defaults: { global: { colorset: 'Symbaroum' } } },
			{ package: 'symbaroum' }
		);
		// Eigene Symbaroum-Presets gibt es bislang nicht; der Aufruf
		// haelt den Erstwurf lagfrei, sobald welche registriert sind.
		dice3d.preloadPresets('symbaroum');
	} else {
		// Dice So Nice 5.x: 'preferred' ist dort der native Modus.
		dice3d.addSystem({ id: 'symbaroum', name: 'Symbaroum' }, 'preferred');
		dice3d.addColorset(
			{
				name: 'Symbaroum',
				description: 'Symbaroum',
				category: 'Symbaroum',
				foreground: '#e9e7c5',
				background: '#d6b076',
				outline: '#3b3832',
				texture: 'stars',
				edge: '#211f19'
			},
			'preferred'
		);
	}
});

Hooks.on('combatStart', async (combat, ...args) => {
	// let isFirstRound = combat.active && combat.current.round == 1 && combat.current.turn == 0 && combat.previous.turn == null;
	if (game.user.isActiveGM && game.settings.get('symbaroum', 'autoRollInitiative')) {
		await combat.rollAll();
	}
});

/* A28 Stufe 1 - round/DoT engine. At the START of a combatant's turn the GM
   client collects every engine-managed condition on that combatant's actor
   (an ActiveEffect whose flags.symbaroum.flagData carries durationRounds or a
   dot block): each damage-over-time source rolls its per-round damage, all
   changes are applied in ONE batched actor update and ONE aggregated chat card
   is posted (per-source lines + total, maintain-chain card optics).
   Afterwards the round counters are decremented and finished conditions are
   deleted - tick first, then expiry, so a duration of N rounds produces
   exactly N damage ticks (G1/G4).
   The tick at the start of the victim's own turn also implements the Vault
   timing "damage starting the round after the hit" without special cases: a
   hit can never deal its round damage in the same instant, the first tick is
   always the victim's next turn.
   G6/K6 precedent: legacy conditions without durationRounds/dot data are
   strictly ignored - they neither tick nor expire; applying them once anew
   brings them into the engine. Outside of a combat nothing ticks (rounds only
   exist in the combat tracker), and no render or movement path is touched
   (A28-2 performance rules). */
/* v2.14: der Tick-Kern des A28 ist eine EIGENE Funktion - der Kampfpfad
   (updateCombat, Zugbeginn des aktiven Kampfteilnehmers) und die
   Weltzeit-Engine (updateWorldTime, außerhalb des Kampfs) rufen denselben
   Kern auf: gleiche DOT-Bearbeitung (Resist-Wurf je Runde, fixedDamage-
   Modell, A33Fix2/Fix3-Unterdrückungen, Korruptionsschwellen-Karte, EIN
   batched Actor-Update, EINE aggregierte Karte, Sterbefall-Feedback) - nur
   der WIRKUNGS-ABLAUF (durationRounds-Rundenzähler) bleibt kampfgebunden
   und läuft weiter NUR im updateCombat-Hook (dokumentierte Grenze der
   Weltzeit-Engine: sie tickt Rundenwirkungen, keine Abläufe). Rückgabe:
   die erfassten DOT-Effekte für den kampfgebundenen Ablaufteil. */
async function a28TickActorDotEffects(actor, victimName, passesFor = null) {
	/* WELTZEITABLAUF v1.1 (Rudolfs Freigabe 11.12.2026, Testpunkt 4a): Der
	   Weltzeit-Pfad uebergibt passesFor(effect) = Anzahl Durchlaeufe je
	   Effekt (worldTimeTickPasses, travel.js: min(vergangene Runden,
	   Restlaufzeit), ohne Laufzeit 1 = Rudolfs F1a). Jeder Durchlauf ist
	   eine volle Runde des Tick-Kerns (eigener Resist-Wurf, Festwert,
	   Feuerseele, Heil-Sperre gegen die LAUFENDE Zaehigkeit). Rudolfs F2a:
	   alles landet auf EINER Sammelkarte je Aktor (Zeile "Weltzeit-Runde n"
	   je Durchlauf). Rudolfs F3a: faellt die Zaehigkeit auf 0, enden die
	   weiteren Durchlaeufe (auch Korruptions-Ticks), die Todesproben
	   uebernehmen. Ohne passesFor (Kampfpfad) genau EIN Durchlauf wie
	   bisher - Kampfpfad unveraendert. */
	const passCount = (e) => (typeof passesFor === 'function' ? passesFor(e) : 1);
	const dotEffects = actor.effects.filter((e) => {
		const fd = e.getFlag(game.system.id, 'flagData');
		return fd && (fd.durationRounds != null || fd.dot);
	});
	if (dotEffects.length === 0) return dotEffects;
	const maxPasses = Math.max(1, ...dotEffects.map(passCount));

	// A33Fix2 (Rudolf's test round, Befund 7): heal ticks (Regeneration) are
	// suppressed when the victim's toughness is already at max and no
	// toughness-damage source runs in the same tick - no roll, no line, and
	// with nothing else on the card the whole card is skipped below; parallel
	// damage brings the actor below max, so those heal ticks flow into the
	// net rule as before
	// A33Fix3 (Rudolf's rule, A33Fix2 test round): a DYING victim (toughness
	// 0) gets NO healing tick at all, even with parallel damage - otherwise
	// Regeneration would keep a downed character alive forever and death
	// rolls would never apply; Regeneration only ticks again once toughness
	// is at least 1
	const toughMax = actor.system.health.toughness.max;
	let runningToughness = actor.system.health.toughness.value;

	const rolls = [];
	const lines = [];
	let toughnessDamage = 0;
	let corruptionDamage = 0;
	// A35: per-turn healing total of the heal-resource dots
	let healAmount = 0;
	for (let pass = 1; pass <= maxPasses; pass++) {
		// WELTZEITABLAUF v1.1 (Rudolfs F3a): Zaehigkeit 0 beendet die Folge
		if (pass > 1 && runningToughness <= 0) break;
		const passEffects = dotEffects.filter((e) => pass <= passCount(e));
		const hasToughnessDamageSource = passEffects.some((e) => {
			const dot = e.getFlag(game.system.id, 'flagData')?.dot;
			return dot && dot.resource !== 'heal' && dot.resource !== 'corruption';
		});
		const suppressHeal = runningToughness <= 0 || (runningToughness >= toughMax && !hasToughnessDamageSource);
		const passDamageBefore = toughnessDamage;
		const passHealBefore = healAmount;
		const passLineIdx = lines.length;
		if (maxPasses > 1) lines.push(game.i18n.format('COMBAT.DOT_WORLDTIME_PASS', { count: pass }));
		for (const e of passEffects) {
			const fd = e.getFlag(game.system.id, 'flagData');
			if (!fd.dot) continue; // duration-only conditions just expire below
			const dot = fd.dot;
			// A33Fix2 (Befund 7) + A33Fix3: regeneration at full toughness or
			// while dying (toughness 0) ticks nothing
			if (dot.resource === 'heal' && suppressHeal) continue;
			// Objekt-Schutz Teil 2 (Rudolfs Entscheidung 08.12.): Heil-DoTs
			// (Regeneration, Lebenselixier-Träger) ticken NICHT auf Objekt-
			// Combatanten - sonst driften Zähigkeits-Buchung und Ruinen-Overlay
			// auseinander (Overlay-Drift); Karte und Rundenablauf laufen
			// unangetastet weiter, das Symbol verwaist nur sichtbar (SL-Handhabung
			// wie bei allen Objekt-Manuals).
			if (dot.resource === 'heal' && objectEffectBlocked(actor, { heal: true })) continue;
			// A36V test round (Rudolf, 25.10. - Heilige Aura): a dot with a
			// resist block is opposed EVERY round - the victim rolls 1d20
			// against its attribute value + 10 - the caster's snapshotted value
			// (the system's one-roll opposed model, exactly like the immediate
			// damage resistance on the aura summary card). A successful
			// resistance cancels THIS round's tick: resistance line on the
			// card, no amount, no actor update - the symbol stays, the next
			// round gets its own attempt. Damage-dots only (heal and corruption
			// resources never resist).
			if (dot.resist && dot.resource !== 'heal' && dot.resource !== 'corruption') {
				const resistTarget = getAttributeValue(actor, dot.resist.attribute) + 10 - Number(dot.resist.value ?? 10);
				const resistRoll = await new Roll('1d20').evaluate();
				rolls.push(resistRoll);
				const resistLabel = dot.label ? game.i18n.localize(dot.label) : e.name;
				if (resistRoll.total <= resistTarget) {
					lines.push(game.i18n.format('COMBAT.DOT_RESIST_SUCCESS', { label: resistLabel, roll: resistRoll.total, target: resistTarget }));
					continue;
				}
				lines.push(game.i18n.format('COMBAT.DOT_RESIST_FAILED', { label: resistLabel, roll: resistRoll.total, target: resistTarget }));
			}
			// Elixiere v1.6 (Rudolfs Antidot-Modell): Gifte tragen ihren Rundenschaden
			// als FESTWERT (dot.fixedDamage) - die Formel wird bei der Anwendung
			// EINMAL gewuerfelt und bleibt ueber die Rundenlaufzeit konstant; das
			// Antidot senkt genau diesen Wert um 2 Punkte je Stufe. Nur Legacy-DoTs
			// ohne Festwert wuerfeln wie bisher je Runde.
			let amount;
			if (dot.fixedDamage != null) {
				amount = Math.max(0, Math.round(Number(dot.fixedDamage) || 0)) * (dot.stacks ?? 1);
			} else {
				const roll = await new Roll(dot.formula).evaluate();
				rolls.push(roll);
				amount = roll.total * (dot.stacks ?? 1);
			}
			// Kraefte-Paket 1 (Rudolfs Baufreigabe 21.11., Baustein A Feuerseele):
			// Feuerschaden-DoTs (Brand) laufen durch DIESE Runden-Engine - die
			// Feuerseele greift je Tick: Novize +1W6 / Adept +1W10 Feuerruestung
			// (Charaktere wuerfeln, NSC-Fixwert 3/5 wie die NSC-Boni der
			// Schutzrunen), MEISTER nimmt gar keinen Feuerschaden und heilt
			// stattdessen die Haelfte des Zugriffs als Zaehigkeit zurueck.
			let firesoulConvertHeal = 0;
			if (dot.resource === 'toughness' && dot.damageType === 'fire' && amount > 0) {
				// Kraefte-Paket 1 v1.3 (Rudolfs Baufreigabe 22.11.): Feuerschutz je Tick
				// nur im AKTIVEN Zustand (firesoulActiveLevel liest den Marker -
				// Legacy-Zahlen-flagData und Objekt-flagData mit .level)
				const fireSoulLevel = firesoulActiveLevel(actor);
				if (fireSoulLevel > 0) {
					if (fireSoulLevel >= 3) {
						firesoulConvertHeal = Math.floor(amount / 2);
						amount = 0;
					} else if (actor.type === 'player') {
						const fireProtRoll = await new Roll(fireSoulLevel >= 2 ? '1d10' : '1d6').evaluate();
						rolls.push(fireProtRoll);
						amount = Math.max(0, amount - fireProtRoll.total);
					} else {
						amount = Math.max(0, amount - (fireSoulLevel >= 2 ? 5 : 3));
					}
				}
			}
			if (dot.resource === 'corruption') corruptionDamage += amount;
			// A35: the heal resource turns a dot into a healing tick (Regeneration
			// trait) - the amount is ADDED to toughness in the batched update below
			else if (dot.resource === 'heal') healAmount += amount;
			else toughnessDamage += amount;
			const label = dot.label ? game.i18n.localize(dot.label) : e.name;
			// A35: heal ticks get their own line wording (healing, not damage)
			let line = dot.resource === 'heal'
				? game.i18n.format('COMBAT.HEAL_SOURCE_LINE', { label, damage: amount })
				: game.i18n.format('COMBAT.DOT_SOURCE_LINE', { label, damage: amount });
			if (dot.separateRoll) line += game.i18n.localize('COMBAT.DOT_SEPARATE');
			// v1.2 (elixirs): dot effects on the A34 turn-end clock (dot + turnEnd,
			// no durationRounds) show the same remaining-rounds suffix - their
			// counter is fd.turnEndRounds; the deletion itself stays with A34.
			const displayRounds = fd.durationRounds ?? fd.turnEndRounds;
			if (displayRounds != null) {
				// this very tick is running: one round of the duration is consumed
				// (WELTZEITABLAUF v1.1: Durchlauf n verbraucht n Runden)
				const remaining = Number(displayRounds) - pass;
				line += remaining > 0 ? game.i18n.format('COMBAT.DOT_ROUNDS_LEFT', { count: remaining }) : game.i18n.localize('COMBAT.DOT_EXPIRED');
			}
			// Kraefte-Paket 1 (Feuerseele): Meister-Umleitung separat dokumentieren
			if (firesoulConvertHeal > 0) {
				line += ' ' + game.i18n.format('POWER_FIRESOUL.CHAT_MASTER_HEAL', { count: firesoulConvertHeal });
				healAmount += firesoulConvertHeal;
			}
			lines.push(line);
		}
		// Durchlauf ohne eigene Zeile: Kopfzeile wieder entfernen
		if (maxPasses > 1 && lines.length === passLineIdx + 1) lines.pop();
		const passDamage = toughnessDamage - passDamageBefore;
		const passHeal = healAmount - passHealBefore;
		runningToughness = Math.max(0, Math.min(toughMax, runningToughness - passDamage + passHeal));
	}
	// A35-Fix (Rudolf's test round, Befund 8): bleeding and healing in the
	// SAME turn net into ONE total line - the separate "total healed" used
	// to print the full regeneration roll even when the net result was
	// damage; the per-source lines above stay unchanged
	if (toughnessDamage > 0 && healAmount > 0) {
		const net = toughnessDamage - healAmount;
		lines.push(game.i18n.format(net > 0 ? 'COMBAT.DOT_TOTAL_NET_DAMAGE' : net === 0 ? 'COMBAT.DOT_TOTAL_NET_ZERO' : 'COMBAT.DOT_TOTAL_NET_HEAL', { damage: Math.abs(net) }));
	} else {
		if (toughnessDamage > 0) lines.push(game.i18n.format('COMBAT.DOT_TOTAL', { damage: toughnessDamage }));
		if (healAmount > 0) lines.push(game.i18n.format('COMBAT.DOT_TOTAL_HEAL', { damage: healAmount }));
	}
	if (corruptionDamage > 0) lines.push(game.i18n.format('COMBAT.DOT_TOTAL_CORRUPTION', { damage: corruptionDamage }));

	// Elixiere v1.5 (Korruptionsschwellen-Karte): der A28-Tick ist einer der
	// ZWEI generischen Auslieferungspunkte fuer Korruption - Lebenselixier
	// 1 Korr./Runde (elixirregress) und jede kuenftige Korruptions-DoT feuern
	// die Karte beim Ueberschreiten der Schwelle bzw. des Max (Vorwarnung bei
	// Schwelle-1/Max-1), exakt wie der Faehigkeitspfad (ehem. Rollzeit-Aufruf
	// in item.js, entfernt). Der Check liest den VOR-Stand (value + Zuwachs
	// gegen die Schwelle) - deshalb VOR dem batched Update.
	if (corruptionDamage > 0) await checkCorruptionThreshold(actor, corruptionDamage);

	// ONE batched actor update for all sources (A28-2 performance rule)
	const updateData = {};
	let oldToughness;
	// A35: heal ticks net against the same turn's damage - ONE batched update,
	// clamped to [0, max]; a regeneration that outweighs a bleeding keeps the
	// actor at max, and the dying check below sees the NET result
	if (toughnessDamage > 0 || healAmount > 0) {
		oldToughness = actor.system.health.toughness.value;
		// WELTZEITABLAUF v1.1: Ergebnis der Durchlaeufe (bei EINEM Durchlauf
		// identisch zu clamp(old - damage + heal) wie bisher)
		updateData['system.health.toughness.value'] = runningToughness;
	}
	if (corruptionDamage > 0) {
		updateData['system.health.corruption.temporary'] = actor.system.health.corruption.temporary + corruptionDamage;
	}
	if (!foundry.utils.isEmpty(updateData)) {
		await actor.update(updateData);
	}

	// A25 F9/F11: the round damage brought the actor down to 0 toughness - the
	// same transition gate and consistent big skull overlay as on the GM apply
	// path; an actor already at 0 does not re-trigger (no spam)
	if (updateData['system.health.toughness.value'] === 0 && oldToughness > 0) {
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${victimName}${game.i18n.localize('COMBAT.CHAT_DAMAGE_DYING')}</p></div></div></div>`,
		}, { actor }));
		/* Geistform-Paket v1.2.1 (Rudolfs Sterbend-Freigabe 02.12. plus R2-
	   Freigabe aus der v1.2-Testrunde, Vault-RAW "Sterbende Charaktere",
	   gilt fuer BEIDE Todespfade): Der Zugende-/Rundenschaden (Blutung,
	   DoT-Ticks) zaehlt als Zaehigkeits-Todespfad - SPIELERCHARAKTERE
	   werden sterbend (Bedingung "dying", keine Bedingung "Tot", kein
	   Overlay; die Todesprobe fordert der updateCombat-Takt je Zug an),
	   NPCs/Monster sterben unveraendert sofort (A25 F11 Overlay). */
		if (actor.type === 'player') {
			await actor.addCondition('dying');
		} else {
			await applyDeadOverlay(actor);
		}
	}

	// A33Fix2 (Befund 7) + A33Fix3: everything on this card was suppressed
	// (regeneration at full toughness or dying, no damage, nothing expiring)
	// - no card at all
	const anyExpiry = dotEffects.some((e) => e.getFlag(game.system.id, 'flagData')?.durationRounds != null);
	if (lines.length === 0 && foundry.utils.isEmpty(updateData) && !anyExpiry) return dotEffects;

	// EINE aggregated tick card per victim per turn, dice attached as rolls
	// A35: a card with ONLY healing (the regeneration case) gets its own title
	const dotTitleKey = healAmount > 0 && toughnessDamage === 0 && corruptionDamage === 0 ? 'COMBAT.REGEN_TITLE' : 'COMBAT.DOT_TITLE';
	const title = `<h4>${victimName}${game.i18n.localize(dotTitleKey)}</h4>`;
	const html = `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.map((line) => `<div class="finalTxt">${line}</div>`).join('')}</div></div>`;
	const chatData = {
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
		rollMode: game.settings.get('core', 'messageMode'),
		content: html,
	};
	if (rolls.length > 0) chatData.rolls = [createRollData(rolls)];
	/* Karten-Sichtbarkeit Schritt 2: Wurfmodus ueber Core (kein festes
	   "public" mehr), sonst SL + Besitzer + Reisegruppe. */
	applyCardAudience(chatData, { actor });
	await ChatMessage.create(chatData);
	return dotEffects;
}

/* A28 Kampfpfad: Zugbeginn des aktiven Kampfteilnehmers - der Tick-Kern
   läuft, danach (kampfgebunden) der Wirkungs-Ablauf. */
Hooks.on('updateCombat', async (combat, changed) => {
	if (!game.user.isActiveGM) return;
	if (!('turn' in changed) && !('round' in changed)) return;
	const combatant = combat.combatant;
	const actor = combatant?.actor;
	if (!actor) return;
	const dotEffects = await a28TickActorDotEffects(actor, combatant.token?.name ?? actor.token?.name ?? actor.name);
	if (dotEffects.length === 0) return;

	// tick-then-expiry: decrement the round counters (batched) and remove
	// finished conditions; the effect's duration display follows the counter
	const effectUpdates = [];
	const expireIds = [];
	for (const e of dotEffects) {
		const fd = e.getFlag(game.system.id, 'flagData');
		if (fd.durationRounds == null) continue;
		const remaining = Math.max(0, Number(fd.durationRounds) - 1);
		if (remaining <= 0) expireIds.push(e.id);
		// Elixiere v1.4.1: kein 'duration.value'-Rueckschreibweg mehr - seit
		// Foundry 14.368 (#14725) wuerde jede duration-Schreiberei die Core-Uhr
		// neu aufziehen (Doppel-Countdown, Suppression nach ~N/2). Der flagData-
		// Zaehler ist allein autoritativ.
		else effectUpdates.push({ _id: e.id, [`flags.${game.system.id}.flagData.durationRounds`]: remaining });
	}
	if (effectUpdates.length > 0) await actor.updateEmbeddedDocuments('ActiveEffect', effectUpdates);
	if (expireIds.length > 0) await actor.deleteEmbeddedDocuments('ActiveEffect', expireIds);
});

/* WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12., Baustein 1): Wirkungs-
   DAUERN laufen auch AUSSERHALB des Kampfs weiter und ab - proportional
   zu den verstrichenen Weltzeit-Takten (Rudolfs Entscheidung: ein
   Zeitsprung von +8 h bei Dauer 3 Runden = sofort abgelaufen, Muster
   Korruptions-Abbau-Points, KEIN DOT-Deckel hier). Deckt BEIDE Zaehler
   (Rudolfs Entscheidung): durationRounds (Runden-Uhr) und turnEndRounds
   (A34-Zugende-Uhr, z. B. Elixier-DOTs), je -points. Batched wie der
   Kampfpfad oben (Muster tick-then-expiry), KEIN Rueckschreibweg auf
   die Core-Dauer (Foundry 14.368-Lernweis: duration-Schreiberei zieht
   die Core-Uhr neu auf), stiller Ablauf ohne eigene Karte (Muster
   Kampfpfad). Bestandsschutz: der Kampfpfad bleibt unveraendert
   Autoritaet im Kampf. */
async function a28WorldTimeExpiry(actor, points) {
	if (!actor || !Number.isFinite(points) || points <= 0) return;
	const effectUpdates = [];
	const expireIds = [];
	for (const e of actor.effects ?? []) {
		const fd = e.getFlag(game.system.id, 'flagData');
		if (!fd) continue;
		for (const counter of ['durationRounds', 'turnEndRounds']) {
			if (fd[counter] == null) continue;
			const remaining = Math.max(0, Number(fd[counter]) - points);
			if (remaining <= 0) {
				if (!expireIds.includes(e.id)) expireIds.push(e.id);
			} else {
				effectUpdates.push({ _id: e.id, [`flags.${game.system.id}.flagData.${counter}`]: remaining });
			}
			break; // je Effekt GENAU EIN Zaehler fortschreiben (kein Doppelabtrag)
		}
	}
	if (effectUpdates.length > 0) await actor.updateEmbeddedDocuments('ActiveEffect', effectUpdates);
	if (expireIds.length > 0) await actor.deleteEmbeddedDocuments('ActiveEffect', expireIds);
}

/* Geistform-Paket v1.2 (Rudolfs Sterbend-Freigabe 02.12., Vault-RAW
   "Sterbende Charaktere"): Takt am Zugbeginn - fuer jeden SPIELER-
   CHARAKTER mit Bedingung "Sterbend" (Condition "dying", beide
   Todespfade) postet der aktive GM zum Start seines Kampftakts
   Chat EINE Aufforderungs-Karte mit Button (CHAT.DEATH_REQUEST_BUTTON)
   - der Klick oeffnet den normalen Todesprobe-Dialog (prepareRollDeathTest,
   Zaeh/Kraenklich-Vorauswahl inklusive). Dedup: Der Takt-Key
   (combat/round/turn) haelt die Karte je Takt EINMAL, egal wie oft
   der Hook feuert; nur der aktive GM postet. Ausserhalb eines Kampfs
   gibt es keinen Takt (dokumentierte Grenze): Karte und Icon bleiben,
   der Wurf laeuft manuell ueber den Schaedel-Knopf im Blattkopf.
   Bestandsschutz: Ohne Condition "Sterbend" (manuelle Todeswuerfe,
   NPCs, unberuehrte Altlasten) greift nichts. */
/* Geistform-Paket v1.3 (Rudolfs 5c-Freigabe 02.12., Testrunde v1.2.1):
   Gemeinsame Karten-Factory der Todesproben-Aufforderung - der Kampf-
   Zug-Takt unten und der Weltzeit-Takt darunter posten dieselbe Karte
   (GLEICHER Text, Rudolfs Entscheidung: kein eigener i18n-Key fuer den
   Weltzeit-Modus). Nur EINE Quelle, damit Karte und Button nie
   auseinanderdriften. */
async function sterbendPostDeathRequestCard(actor, deathName) {
	/* Karten-Sichtbarkeit Schritt 2: Aufforderung an den Besitzer (SL + Besitzer). */
	await ChatMessage.create(applyCardAudience({
		speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
		content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('CHAT.DEATH_REQUEST', {
			name: deathName,
		})}</p><p><button class="death-test-request" data-actor-id="${actor.id}">${game.i18n.localize('CHAT.DEATH_REQUEST_BUTTON')}</button></p></div></div></div>`,
	}, { kind: CARD_KIND.HINT, actor }));
}

const sterbendDeathRequestSeen = new Set();
Hooks.on('updateCombat', async (combat, changed) => {
	if (!game.user.isActiveGM) return;
	if (!('turn' in changed) && !('round' in changed)) return;
	const combatant = combat.combatant;
	const actor = combatant?.actor;
	if (!actor || actor.type !== 'player' || !actor.hasCondition?.('dying')) return;
	const seenKey = `${combat.id}:${combat.round}:${combat.turn}`;
	if (sterbendDeathRequestSeen.has(seenKey)) return;
	sterbendDeathRequestSeen.add(seenKey);
	const deathName = combatant.token?.name ?? actor.token?.name ?? actor.name ?? '';
	await sterbendPostDeathRequestCard(actor, deathName);
});

/* Geistform-Paket v1.3 (Rudolfs 5c-Freigabe 02.12., Testrunde v1.2.1):
   Todesproben-Aufforderung im WELTZEIT-Rundenmodus. Rudolfs Entscheidungen:
   GLEICHER Kartentext (kein neuer i18n-Key) und Scope ALLE Spieler-
   Charaktere des Akteure-Ordners (nicht nur die aktive Szene). Modell
   wie die A28-Weltzeit-Engine: Takt-Nummer aus dem EINHEITS-TAKT
   worldTimeRoundIndex (Mitternachts-Raster, Setting in Minuten, 0 = aus).
   Je Marken-
   voranschritt postet der aktive GM EINE Karte je sterbendem SC
   (Dedup Marke+Actor, In-Memory wie der Kampf-Takt; nach F5 stoesst
   erst der naechste Markenvoranschritt erneut an). Im aktiven Kampf
   gewinnt der Zug-Takt des Kampftrackers (Frueh-Return, "ein Takt,
   keine zweite Uhr" - die Karte kommt dann zum Zugbeginn, s.o.). Bei
   Setting 0 bleibt alles beim manuellen Schaedel-Knopf im Blattkopf. */
const sterbendWorldTimeRequestSeen = new Set();
Hooks.on('updateWorldTime', async (worldTime) => {
	if (!game.user.isActiveGM) return;
	if (game.combat?.active) return;
	/* EINHEITS-TAKT (Rudolfs Freigabe 12.12.): Takt-Nummer aus dem
	   gemeinsamen Mitternachts-Raster; null = Takt aus (Setting 0). */
	const mark = worldTimeRoundIndex(worldTime);
	if (mark === null) return;
	for (const actor of game.actors ?? []) {
		if (!actor || actor.type !== 'player' || !actor.hasCondition?.('dying')) continue;
		const seenKey = `weltzeit:${mark}:${actor.id}`;
		if (sterbendWorldTimeRequestSeen.has(seenKey)) continue;
		sterbendWorldTimeRequestSeen.add(seenKey);
		const deathName = actor.token?.name ?? actor.name ?? '';
		await sterbendPostDeathRequestCard(actor, deathName);
	}
});

/* v2.14 — WELTZEIT-ENGINE (Rudolfs Festlegung, Testrunde 13: „alle Kräfte
   außerhalb von Kämpfen lassen ihre Rundenwirkung über Weltzeit laufen";
   eine Runde Weltzeit = 15 Minuten - einstellbar über das Setting
   dotWorldTimeRoundMinutes in Minuten, 0 = aus, max. 60; EINHEITS-TAKT
   (Rudolfs Freigabe 12.12.): gemeinsames Mitternachts-Raster auch fuer
   den Korruptionsabbau). Außerhalb eines aktiven Kampfs treibt
   dieser Haken den GEMEINSAMEN A28-Tick-Kern (a28TickActorDotEffects)
   über ALLE Token der aktiven Szene mit DOT-Effekten. Markmodell wie der
   A29-Weltzeit-Reminder und der Zonen-Rundentakt (aoe.js): Takt-Nummer
   aus worldTimeRoundIndex (Mitternachts-Raster), ein Sweep je Marken-Voranschritt - auch
   ein großer Zeitsprung tickte bis v1 jeden DOT genau EINMAL (alte
   Deckel-Entscheidung v2.14); seit WELTZEITABLAUF v1.1 (Rudolfs Freigabe
   11.12.2026) tickt ein DOT je vergangener Runde, gedeckelt durch seine
   Restlaufzeit, DOTs ohne Laufzeit weiter genau EINMAL.
   Im Kampf gewinnt der Zug-Tick des Kampftrackers (Früh-Return - „ein
   Takt, keine zweite Uhr", Muster aoeRoundTick); nur die aktive Szene
   tickt (Muster A29-Sweep). WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12.,
   loest die v2.14-Grenze ab): Wirkungs-DAUERN (durationRounds UND
   turnEndRounds) laufen ausserhalb des Kampfs PROPORTIONAL zu den
   verstrichenen Weltzeit-Takten ab (a28WorldTimeExpiry je Aktor nach
   dem Tick-Kern; eigene Marke a28ExpiryWorldTimeMark, im Kampf still
   mitgefuehrt, damit Kampfzeit nicht doppelt belastet wird). */
/* v2.15 (Rudolfs Testrunde 14, Entscheidung): In-Memory-Guard für den
   Kampf-Pausen-Hinweis des Weltzeit-Hooks - je 15-Min-Marke höchstens
   EIN Hinweis je Session (verhindert Spam bei laufender Echtzeituhr);
   begrenzt auf 64 Einträge, danach einmalig geleert. */
const dotWorldTimePausedNotice = new Set();
Hooks.on('updateWorldTime', async (worldTime) => {
	if (!game.user.isActiveGM) return;
	/* EINHEITS-TAKT (Rudolfs Freigabe 12.12.): Marke aus dem gemeinsamen
	   Mitternachts-Raster (worldTimeRoundIndex, travel.js). Achtung (v2.14-
	   Lernweis bleibt): aendert die SL das Setting, verschieben sich die
	   Markengrenzen (einmalig ein Tick mehr oder weniger, danach wieder
	   stabil; bewusste Grenze); null = Takt aus (Setting 0). */
	const mark = worldTimeRoundIndex(worldTime);
	if (mark === null) return;
	const last = Number(game.settings.get('symbaroum', 'a28DotLastWorldTimeMark')) || 0;
	/* WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12.): eigene Ablauf-Marke -
	   unabhaengig von der DOT-Tick-Marke, im Kampf STILL mitgefuehrt. */
	const expiryLast = Number(game.settings.get('symbaroum', 'a28ExpiryWorldTimeMark')) || 0;
	/* v2.15 (Rudolfs Testrunde 14, Rückwärts-Klemme): läuft die Weltzeit
	   ZURÜCK (Zeit-Reset, Kalender-Resync eines Zeitmoduls), folgt die
	   Marke still dem neuen Stand - sonst bliebe sie als Hochwasserstand
	   vor der Uhr liegen und der Sweep schwiege dauerhaft (realer Fall aus
	   Rudolfs Testrunde 14: Marke 29 Slots vor der Uhr, alle drei
	   Weltzeit-Mechaniken still). */
	if (mark < last) {
		game.settings.set('symbaroum', 'a28DotLastWorldTimeMark', mark);
		return;
	}
	if (mark === last) return;
	/* v2.15 (Rudolfs Testrunde 14, Entscheidung Kampf-Hinweis): im Kampf
	   übernimmt der Zug-Tick des Kampftrackers ("ein Takt, keine zweite
	   Uhr"); statt STILL zu schweigen zeigt der Hook jetzt einen Hinweis,
	   je Marken-Voranschritt höchstens einmal je Session. Die Marke wird
	   bewusst NICHT gespeichert - nach Kampfende tickt der erste Schub. */
	if (game.combat?.active) {
		/* WELTZEITABLAUF v1: Ablauf-Marke STILL mitfuehren (ohne Ablauf) -
		   Kampfrunden haben die Dauern bereits abgebaut, die Weltzeit darf
		   die Kampfzeit nicht doppelt belasten (Muster Korruptions-Abbau). */
		if (expiryLast !== mark) game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', mark);
		const noticeKey = `paused:${mark}`;
		if (dotWorldTimePausedNotice.has(noticeKey)) return;
		if (dotWorldTimePausedNotice.size > 64) dotWorldTimePausedNotice.clear();
		dotWorldTimePausedNotice.add(noticeKey);
		ui.notifications.info(game.i18n.localize('COMBAT.DOT_WORLDTIME_PAUSED'));
		return;
	}
	game.settings.set('symbaroum', 'a28DotLastWorldTimeMark', mark);
	/* WELTZEITABLAUF v1 (Rudolfs Entscheidung: PROPORTIONAL): verstrichene
	   Weltzeit-Takte = Ablauf-Punkte (+8 h bei Dauer 3 Runden = sofort
	   abgelaufen, KEIN DOT-Deckel). Erstabgleich ohne Sofort-Ablauf,
	   Rueckwaerts-Klemme still (Muster v2.15). */
	let expiryPoints = 0;
	if (expiryLast <= 0) {
		// Erstabgleich: Ablauf-Referenz setzen, noch nichts ablaufen lassen
		game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', mark);
	} else if (mark < expiryLast) {
		// Rueckwaerts-Klemme: still folgen, nichts ablaufen lassen
		game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', mark);
	} else if (mark > expiryLast) {
		expiryPoints = mark - expiryLast;
		game.settings.set('symbaroum', 'a28ExpiryWorldTimeMark', mark);
	}
	/* WELTZEITABLAUF v1.1 (Rudolfs Freigabe 11.12.2026, Testpunkt 4a): Ein
	   DOT tickt so oft, wie Weltzeit-Runden vergangen sind, hoechstens so
	   oft, wie er noch Laufzeit hat (worldTimeTickPasses, travel.js).
	   Grundlage sind die ABLAUF-Punkte, nicht die DOT-Marke: die DOT-Marke
	   wird im Kampf bewusst nicht fortgeschrieben und wuerde die Kampfzeit
	   nach Kampfende doppelt als Ticks zaehlen. Erstabgleich, Klemme und
	   "erster Schub nach Kampfende" (Punkte 0) behalten genau 1 Tick. */
	const tickPassesFor = (e) => {
		const fd = e.getFlag(game.system.id, 'flagData') ?? {};
		return worldTimeTickPasses(fd.durationRounds ?? fd.turnEndRounds, expiryPoints);
	};
	const seen = new Set();
	for (const token of canvas.tokens?.placeables ?? []) {
		const actor = token?.actor;
		if (!actor || seen.has(actor.id)) continue;
		seen.add(actor.id);
		try {
			await a28TickActorDotEffects(actor, token.name ?? actor.token?.name ?? actor.name ?? '', tickPassesFor);
			/* WELTZEITABLAUF v1: Dauern je Aktor nach dem Tick-Kern
			   proportional ablaufen lassen (beide Zaehler). */
			if (expiryPoints > 0) await a28WorldTimeExpiry(actor, expiryPoints);
		} catch (err) {
			console.warn('Symbaroum: world-time DOT tick failed', err);
		}
	}
});

/* A35 - Regeneration Auto-Tick (GO erteilt 23.10.). The regeneration trait
   becomes engine-managed: when a combatant with the trait enters a combat,
   the GM client equips them with the regeneration condition whose dot block
   carries the new 'heal' resource - 1d4/1d6/1d8 per trait level (GRW) for
   player characters - and NO durationRounds, so the A28 round/DoT engine
   ticks the healing at the START of the carrier's own turn forever (outside
   a combat nothing ticks, K6 precedent; the symbol itself is permanent
   like the trait). Double application is guarded (hasCondition),
   re-entering a combat re-equips. The trait's manual click stays available
   for ad-hoc healing OUTSIDE the automation - in combat the symbol ticks,
   no manual rolls needed. Aborting mid-fight (e.g. a troll set on fire):
   the GM removes the symbol (drag off) or runs the A35 abort macro from
   the delivery doc.
   Monstermerkmale-Baustein 0 (Rudolfs Entscheidung 24.11.): die zentrale
   SC/NSC-Konvention gilt ab hier auch fuer die Regeneration - SC wuerfeln
   die Wuerfelwerte (1d4/1d6/1d8) je Runde, NSC erhalten den festen
   Spiegelwert 2/3/4 (halbe Wuerfelseiten, DE-RAW) als dot.fixedDamage,
   der Tick uebernimmt ihn ohne Wurf. Vorher wuerfelten auch NSC. */
Hooks.on('createCombatant', async (combatant) => {
	if (!game.user.isActiveGM) return;
	const actor = combatant.actor;
	if (!actor || actor.hasCondition('regeneration')) return;
	const traitItem = actor.items.find((item) => item.system?.reference === 'regeneration');
	if (!traitItem) return;
	// A35-Fix (Rudolf's test round, Befund 6): traits have NO system.level -
	// the tier checkboxes (novice/adept/master isActive) ARE the level, read
	// the same way as the sheet's getLevel(); an unlearned trait falls back
	// to tier 1 so the symbol still ticks
	const ts = traitItem.system;
	const level = ts?.master?.isActive ? 3 : ts?.adept?.isActive ? 2 : 1;
	const regenFormula = level >= 3 ? '1d8' : level === 2 ? '1d6' : '1d4';
	const dotCfg = game.symbaroum.config.dotDiceOrNpcFixed(!!actor.system.isPlayer, regenFormula);
	await actor.addCondition('regeneration', {
		dot: { label: 'TRAIT_LABEL.REGENERATION', resource: 'heal', separateRoll: false, ...dotCfg },
	});
	const regenName = combatant.token?.name ?? actor.token?.name ?? actor.name;
	/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
	await ChatMessage.create(applyCardAudience({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
		content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('COMBAT.REGEN_APPLIED', { name: regenName })}</p></div></div></div>`,
	}, { actor }));
});

/* A34 - turn-end expiry engine ("verlorene Runde" conditions). Conditions
   that opt in via the turnEnd marker (Dominance-Adept fear, Battlesymbol-
   Novice berserker, Prios' Burning-Glass-Master stun) do not run the round
   clock of the A28 engine: their "one round" is the victim's own turn - the
   effect stays active for the whole turn and is removed at its END. At
   every turn change the GM client looks at the combatant whose turn has
   just ended (combat.previous - the round wrap is included) and decrements
   that combatant's turnEndRounds counters; finished conditions are deleted
   in ONE batched update and ONE small chat card names them (DOT card
   optics). Marker safety exactly as with A28: conditions without
   turnEndRounds data are strictly ignored - hand-set stun/fear/berserker
   symbols and every legacy condition keep their exact current (permanent)
   behaviour. Outside of a combat nothing expires (rounds only exist in the
   combat tracker), and no render or movement path is touched. */
Hooks.on('updateCombat', async (combat, changed) => {
	if (!game.user.isActiveGM) return;
	if (!('turn' in changed) && !('round' in changed)) return;
	const prevIndex = combat.previous?.turn;
	if (prevIndex == null) return;
	const prevCombatant = combat.turns[prevIndex];
	const actor = prevCombatant?.actor;
	if (!actor) return;
	const turnEndEffects = actor.effects.filter((e) => {
		const fd = e.getFlag(game.system.id, 'flagData');
		return fd && fd.turnEndRounds != null;
	});
	if (turnEndEffects.length === 0) return;
	const effectUpdates = [];
	const expireIds = [];
	for (const e of turnEndEffects) {
		const fd = e.getFlag(game.system.id, 'flagData');
		// v1.3 (Rudolfs Nachtest, Restbefund A): Elixier-Zugende-Effekte, die
		// WAHREND DES EIGENEN ZUGS des Empfaengers angewendet wurden, tragen
		// den Einmal-Marker skipFirstTurnEnd - das Ende des Anwendungszugs
		// dekrementiert NICHT (das war der Off-by-One, der den Status eine
		// Runde zu frueh entfernte). Der Marker wird geloescht, danach laeuft
		// der Countdown ganz normal - insgesamt wieder GENAU N Ticks/Runden.
		if (fd.skipFirstTurnEnd === true) {
			// unsetFlag loescht den Blatt-Key wirklich (ein batched Update
			// wuerde das Objekt nur MERGEN und der Marker bliebe liegen)
			await e.unsetFlag(game.system.id, 'flagData.skipFirstTurnEnd');
			continue;
		}
		const remaining = Math.max(0, Number(fd.turnEndRounds) - 1);
		if (remaining <= 0) expireIds.push(e.id);
		// Elixiere v1.4.1: kein 'duration.value'-Rueckschreibweg mehr (Core-Uhr
		// seit 14.368/#14725 sonst wieder scharf) - flagData allein autoritativ.
		else effectUpdates.push({ _id: e.id, [`flags.${game.system.id}.flagData.turnEndRounds`]: remaining });
	}
	if (effectUpdates.length > 0) {
		await actor.updateEmbeddedDocuments('ActiveEffect', effectUpdates);
		/* MM-Paket 1 v1.1 (Rudolfs Testrunde-Notizen P4/P5): Restdauer-
		   Karte - das Zugende dekrementiert weiterhin lautlos im
		   flagData und die Ablauf-Karte bleibt unverändert; NEU ist
		   diese Karte für die WEITERLAUFENDEN Bedingungen (je Zeile
		   Name + Restrunden, COMBAT.DOT_ROUNDS_LEFT-Reuse; Optik nach
		   der Ablauf-Karte). Nur auf dem aktiven GM-Client, nur wenn
		   tatsächlich dekrementiert wurde, nur im Kampf. */
		const remainingRounds = new Map(effectUpdates.map((u) => [u._id, Number(u[`flags.${game.system.id}.flagData.turnEndRounds`])]));
		const lines = turnEndEffects
			.filter((e) => remainingRounds.has(e.id))
			.map((e) => `${e.name}${game.i18n.format('COMBAT.DOT_ROUNDS_LEFT', { count: remainingRounds.get(e.id) })}`)
			.join(', ');
		const remainingTitle = `<h4>${prevCombatant.token?.name ?? actor.token?.name ?? actor.name}${game.i18n.localize('COMBAT.TURNEND_TITLE')}</h4>`;
		const remainingHtml = `<div class="symbaroum chat ability"><div class="foreground">${remainingTitle}<div class="finalTxt"><p>${game.i18n.format('COMBAT.TURNEND_REMAINING_LINE', { lines })}</p></div></div></div>`;
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: remainingHtml,
		}, { actor }));
	}
	if (expireIds.length > 0) {
		const names = turnEndEffects.filter((e) => expireIds.includes(e.id)).map((e) => e.name).join(', ');
		await actor.deleteEmbeddedDocuments('ActiveEffect', expireIds);
		const title = `<h4>${prevCombatant.token?.name ?? actor.token?.name ?? actor.name}${game.i18n.localize('COMBAT.TURNEND_TITLE')}</h4>`;
		const html = `<div class="symbaroum chat ability"><div class="foreground">${title}<div class="finalTxt"><p>${game.i18n.format('COMBAT.TURNEND_LINE', { names })}</p></div></div></div>`;
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: html,
		}, { actor }));
	}
});

/* Elixier-Automatisierung v1.2 (Rudolfs Beschluss „alle anhaltenden
   Effekte bekommen ein löschbares Statussymbol, beim Löschen werden die
   Boni automatisch zurückgesetzt"): Attributsverschiebungen
   (Kriegsbemalung, Wildpfriem) laufen über die Condition 'elixirattr',
   deren flagData die Verschiebungen als attributeChanges-Liste mitführt.
   Der SL beendet die Wirkung, indem er das Symbol entfernt - dieser Haken
   zieht jeden Eintrag vom jeweiligen temporaryMod ab. Re-Anwendung legt
   ein weiteres Symbol (bzw. erweitert ein bestehendes, siehe addCondition),
   jedes Symbol reverts nur SEINE eigenen Verschiebungen. */
Hooks.on('deleteActiveEffect', async (effect) => {
	const fd = effect?.getFlag?.(game.system.id, 'flagData');
	if (!fd?.attrSymbol || !Array.isArray(fd.attributeChanges)) return;
	const actor = effect.parent;
	if (!actor?.system?.attributes) return;
	/* Ausfuehrer-Wache (Befund Hymnenende 11.12.2026): nur EIN Client schreibt. */
	if (!isPrimaryClient(actor)) return;
	const updateData = {};
	/* Effekte-Tab v1.5.1 (Rudolfs Hymnen-Befund, Fix 2): Bei MEHREREN
	   Eintraegen auf demselben Attribut (Doppel-Anwendung einer Karte
	   oder legale Elixier-Stapelung) ueberschrieben sich die Abzuege
	   bisher gegenseitig - nur EIN Eintrag wurde zurueckgebucht, der
	   Rest blieb unsichtbar im temporaryMod liegen. Die Deltas werden
	   deshalb jetzt je Attribut aufsummiert (sumAttributeChangeEntries,
	   actor.js) und der Gesamtwert EINMAL abgezogen. */
	for (const [name, total] of sumAttributeChangeEntries(fd.attributeChanges)) {
		const attr = actor.system.attributes?.[name];
		if (!attr) continue;
		updateData[`system.attributes.${name}.temporaryMod`] = attr.temporaryMod - total;
	}
	if (!foundry.utils.isEmpty(updateData)) {
		await actor.update(updateData);
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('ELIXIR.CHAT_ATTR_REVERTED', { name: actor.name })}</p></div></div></div>`,
		}, { actor }));
	}
});

/* Kräfte-Paket 2 v2 (Rudolfs Testrunde v1, Freigabe 23.11.2026): Wird das
   Sturmpfeil-Kraftsymbol vom Token entfernt - A29-"Abbrechen" (Marker trägt
   maintained/caster/ability und läuft deshalb durch a29AbortMaintainPower) ODER
   die SL zieht das Icon händisch ab - endet die Kraft sauber: das Bestands-
   flag am Aktor wird geräumt und die gleiche Ende-Karte wie beim Button
   "Kraft beenden" erscheint (restliche Pfeile bleiben als gewöhnliche
   Munition im Vorrat, nichts zurückzubuchen). Die eigenen Endpfade in
   item.js räumen das Flag IMMER zuerst und löschen den Marker danach -
   hier steht dann kein Flag mehr, der Hook bleibt still (Reihenfolge-
   Konvention, weiter unten im Kommentar in item.js). */
Hooks.on('deleteActiveEffect', async (effect) => {
	const fd = effect?.getFlag?.(game.system.id, 'flagData');
	if (!fd?.stormArrow) return;
	const actor = effect.parent;
	if (!actor) return;
	/* Ausfuehrer-Wache (Befund Hymnenende 11.12.2026): nur EIN Client schreibt. */
	if (!isPrimaryClient(actor)) return;
	if (!actor.getFlag?.(game.system.id, 'stormArrow')) return;
	await actor.unsetFlag(game.system.id, 'stormArrow');
	/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
	await ChatMessage.create(applyCardAudience({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
		content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.symbaroum.htmlEscape(game.i18n.localize('POWER_LABEL.STORM_ARROW'))}</h4><div class="finalTxt"><p>${game.i18n.localize('POWER_STORMARROW.CHAT_END')}</p></div></div></div>`,
	}, { actor }));
});

/* ==================================================================
   MM-2a Commit 3 = 13a (Rudolfs Bau-Freigabe 05.12.2026): Gestaltwandel
   mit ECHTEN Form-Items + Form-Token-Bildtausch. Der Form-Marker
   (Condition 'shapeshift', flagData {level, maintained, caster,
   ability: 'shapeshift'}) steuert beides:
   - createActiveEffect (Verwandeln): je Form-Qualitaet der Stufe, die
     der Mystiker NICHT selbst gelernt hat, wird automatisch ein
     Trait-Item Stufe I mit Herkunfts-Flag angelegt (item.js
     shapeshiftGrantFormItems; die virtuelle Engine skippt diese
     Referenzen, getItemModifierShapeshift); ist am Gestaltwandel-Item
     ein Form-Token-Bild gepflegt, tauscht jedes aktive Token das
     Bild (Original liegt im Token-Flag, Restore unten).
   - deleteActiveEffect (Rueckverwandlung, Marker-Abbruch, Icon von
     Hand entfernt): Form-Items raeumen sich selbst, das Token-Bild
     wird zurueckgetauscht.
   Der Marker-DoT (Regeneration), die Robust-Schwelle (robustBonus)
   und die Sichtbarkeit (virtuelle Kacheln) bleiben unangetastet. */
Hooks.on('createActiveEffect', async (effect) => {
	const fd = effect?.getFlag?.(game.system.id, 'flagData');
	if (fd?.ability !== 'shapeshift' || !effect.parent) return;
	const actor = effect.parent;
	/* Ausfuehrer-Wache (Befund Hymnenende 11.12.2026): nur EIN Client schreibt. */
	if (!isPrimaryClient(actor)) return;
	const powerItem = actor.items?.find((it) => it.system?.reference === 'shapeshift') ?? null;
	if (!powerItem) return;
	try {
		const granted = await shapeshiftGrantFormItems(actor, powerItem, Number(fd.level ?? 1));
		if (granted.length > 0) {
			ui.notifications.info(
				game.i18n.format('POWER_SHAPESHIFT.NOTIFY_FORM_ITEMS', { count: granted.length })
			);
		}
		const swapped = await shapeshiftSwapTokenImage(actor, powerItem);
		if (swapped > 0) {
			ui.notifications.info(game.i18n.format('POWER_SHAPESHIFT.NOTIFY_TOKEN_IMAGE', { count: swapped }));
		}
	} catch (formError) {
		game.symbaroum.log('MM-2a 13a: Form-Item-Anlage fehlgeschlagen', formError);
	}
});

Hooks.on('deleteActiveEffect', async (effect) => {
	const fd = effect?.getFlag?.(game.system.id, 'flagData');
	if (fd?.ability !== 'shapeshift' || !effect.parent) return;
	const actor = effect.parent;
	/* Ausfuehrer-Wache (Befund Hymnenende 11.12.2026): nur EIN Client schreibt. */
	if (!isPrimaryClient(actor)) return;
	try {
		const removed = await shapeshiftRemoveFormItems(actor);
		if (removed > 0) {
			ui.notifications.info(
				game.i18n.format('POWER_SHAPESHIFT.NOTIFY_FORM_ITEMS_REMOVED', { count: removed })
			);
		}
		await shapeshiftRestoreTokenImage(actor);
	} catch (formError) {
		game.symbaroum.log('MM-2a 13a: Form-Item-Raeumung fehlgeschlagen', formError);
	}
});

/* MM-2a 13a Aufraeumdurchgang (Marker verloren - Import, Icon-Reset,
   Actor-Loeschung zwischen den Sitzungen): Tokens mit gespeichertem
   Original-Bild, deren Akteur KEINEN aktiven Gestaltwandel-Marker
   mehr traegt, bekommen das Original zurueck (einmalig je Start). */
Hooks.on('ready', async () => {
	try {
		for (const scene of game.scenes ?? []) {
			for (const tokenDoc of scene.tokens ?? []) {
				const original = await tokenDoc.getFlag?.('symbaroum', 'shapeshiftImg');
				if (original === undefined || original === null) continue;
				const actor = tokenDoc.actor;
				if (actor?.hasCondition?.('shapeshift')) continue;
				await tokenDoc.update({ 'texture.src': original });
				await tokenDoc.unsetFlag('symbaroum', 'shapeshiftImg');
			}
		}
	} catch (cleanupError) {
		game.symbaroum.log('MM-2a 13a: Bild-Aufraeumdurchgang fehlgeschlagen', cleanupError);
	}
});

/* ==================================================================
   A29 - Zug-Start-Maintain-Erinnerung (Rudolfs Idee; GO G1-G4, 23.10.)
   At the start of a combatant's turn the GM client scans the scene tokens
   for maintain symbols carrying this actor's author marker (A23
   flagData.caster + flagData.ability) and asks PER POWER via a small
   dialog (NOT a chat card):
     - "Ja" (G2b): opens the actor's regular power roll dialog preset to
       "Aufrechterhalten" (the F12 maintain radio) - the acting player
       keeps full control over target/favour/modifiers exactly as before.
     - "Nein" (K5): the power is aborted - every marker-tagged effect of
       this caster+ability on the scene tokens is deleted (A24-Anathema
       mechanic, erprobt) and the power's configured caster-side maintain
       symbol (activelyMaintaninedCasterEffect) is removed.
   G1: the dialog goes to the owning player via socket; the GM gets the
   fallback dialog if no active player owns the actor.
   G3 (Rudolf's stricter choice): a dialog closed or dismissed without an
   answer counts as "Nein" and aborts the power - except when it is
   disarmed at combat end.
   G4: every maintain power (all actively maintained marker symbols).
   Guards (K6): max ONE reminder per power and turn (combat:round:turn
   key), reminders expire silently at combat end, conditions without an
   author marker are never touched, the scan runs once per turn change
   (O(tokens), same scale as the A23 symbol scan). */

const a29ReminderGuard = new Set();
const a29OpenReminders = new Set();

function a29FindAbilityItem(actor, abilityRef) {
	return actor.items.find((it) => it.system?.reference === abilityRef) ?? null;
}

/* every marker-tagged effect of this caster on the scene, grouped per
   power - the A23 author markers make the scan exact: symbols of other
   casters, of the same caster via a different power and legacy untagged
   conditions are never touched (K6 precedent) */
function a29ScanMaintainedPowers(actor) {
	const groups = new Map();
	if (!actor) return groups;
	for (const token of canvas.tokens.placeables) {
		const tokenActor = token.actor;
		if (!tokenActor) continue;
		for (const effect of tokenActor.effects) {
			const flagData = effect.getFlag(game.system.id, 'flagData');
			// A34-Fix (Rudolf's test round, Befunde 2+3): only genuine maintain
			// symbols raise the reminder - the maintained marker is set at the
			// standardPowerResult push sites for maintain-capable powers only
			// (Dominance/Battlesymbol-Novice/Prios stun/Anfuehrer/Bannsiegel are out)
			if (flagData?.maintained !== true || flagData.caster !== actor.id || !flagData.ability) continue;
			let group = groups.get(flagData.ability);
			if (!group) {
				group = { abilityRef: flagData.ability, targets: 0 };
				groups.set(flagData.ability, group);
			}
			group.targets++;
		}
	}
	return groups;
}

/* K5 "Nein": abort the power - delete every marker-tagged effect on the
   scene tokens (A24-Anathema mechanic) plus the power's configured
   caster-side maintain symbol (activelyMaintaninedCasterEffect) */
async function a29AbortMaintainPower(actor, abilityRef) {
	/* v2.8.1 G7 (Rudolfs Anmerkung zur v2.8-Testrunde): Blendendes
	   Symbol ab Adept haelt seine blind-Marker BIS HEILUNG - das
	   A29-"Nein" beendet die ZONE (Symbolzonen-Zweig unten), die
	   Symbole dieses Casts bleiben stehen; ihr maintained-Flag wird
	   abgeraeumt (die Erinnerung endet damit, Heilung oder SL
	   entfernt die Marker). */
	const blindingKeep =
		abilityRef === 'blindingsymbol' && Number(actor.getFlag(game.system.id, 'symbolzone.blindingsymbol')?.symbolLevel ?? 1) >= 2;
	const doomed = [];
	for (const token of canvas.tokens.placeables) {
		const tokenActor = token.actor;
		if (!tokenActor) continue;
		for (const effect of tokenActor.effects) {
			const flagData = effect.getFlag(game.system.id, 'flagData');
			if (blindingKeep) continue;
			if (flagData?.caster === actor.id && flagData?.ability === abilityRef) doomed.push([tokenActor, effect]);
		}
	}
	for (const [tokenActor, effect] of doomed) {
		await tokenActor.deleteEmbeddedDocuments('ActiveEffect', [effect._id]);
	}
	const abilityItem = a29FindAbilityItem(actor, abilityRef);
	const casterEffects = actor.system.combat.combatMods.abilities?.[abilityItem?.id]?.activelyMaintaninedCasterEffect ?? [];
	for (const effect of casterEffects) {
		await actor.removeCondition(effect);
	}
	/* v2 F9/F10 (Rudolfs Freigabe 20.11.): Der A29-Abbruch beendet auch
	   die Auren-Region am Wirker bzw. den Glyphen-Kreis am Platzierungs-
	   ort (Region loeschen, Akteur-Flag entfernen - die Symbole raeumt
	   die generische Schleife oben schon ab). Läuft wie der Hymnen-Zweig
	   immer auf dem GM-Client. */
	if ((game.symbaroum.config.AURA_REFERENCES ?? []).includes(abilityRef)) {
		await removeAuraZoneRegions(actor.id, [abilityRef]);
		try {
			await actor.unsetFlag(game.system.id, `aurazone.${abilityRef}`);
		} catch (auraFlagError) {
			console.warn('Symbaroum Hymnen: Auren-Flag konnte nicht entfernt werden', auraFlagError);
		}
	}
	/* v2.1 F22 (Rudolfs G4-Fund der Testrunde v2, Freigabe 21.11. -
	   "keine Haertung, sondern denselben Ablauf wie bei den Hymnen"):
	   Der Glyphen-Zweig laeuft ueber die Hymnen-Ende-Maschine endActive-
	   Glyph: Die Symbole hat die generische doomed-Schleife oben bereits
	   geraeumt, der Helper raeumt zusaetzlich den Glyphen-Kreis am
	   BODEN (kein Anhang) und das Akteur-Flag; die kleine Ende-Karte
	   (Titel Kraftname, Abbruch-Zeile, Gesangs-Zweig-Muster) dokumentiert
	   das Ende fuer die SL. */
	if ((game.symbaroum.config.GLYPH_ZONE_REFERENCES ?? []).includes(abilityRef)) {
		await endActiveGlyph(actor, abilityRef);
		if (abilityRef === 'drainingglyph') {
			const powerLabel = game.i18n.localize('POWER_LABEL.DRAINING_GLYPH');
			/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
			await ChatMessage.create(applyCardAudience({
				user: game.user.id,
				speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
				content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_HYMN.CHAT_END_ABORTED', { actorname: actor.name, powername: powerLabel })}</p></div></div></div>`,
			}, { actor }));
		}
	}
	/* v2.8.1 G7 (Rudolfs v2.8-Testrunde, Befund 3): Fuer die vier
	   Symbolkraefte beendet das A29-"Nein" die Zone KOMPLETT -
	   Region und Akteur-Flag raeumt endActiveSymbolZone (die Marker
	   lief die generische Schleife oben, mit der Blendend-ab-Adept-
	   Ausnahme samt abgeraeumtem maintained-Flag), die kleine Ende-
	   Karte dokumentiert (Hymnen-/Glyphen-Muster). */
	if ((game.symbaroum.config.SYMBOL_ZONE_POWERS ?? []).includes(abilityRef)) {
		if (blindingKeep) {
			await setSymbolMarkersUnmaintained(actor.id, abilityRef);
		}
		const powerLabel = symbolZonePowerLabel(abilityRef);
		await endActiveSymbolZone(actor, abilityRef);
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_HYMN.CHAT_END_ABORTED', { actorname: actor.name, powername: powerLabel })}</p></div></div></div>`,
		}, { actor }));
		return;
	}
	/* Kraefte-Paket 1 v1.5 (Rudolfs Entscheidung 23.11., "wie Feuerseele"):
	   Die Sphaere nimmt am Maintain-Reminder teil - A29-"Nein" und
	   "Alle beenden" raeumen ihre Marker ueber die generische Schleife
	   oben ab (Maintain-/Caster-Tags); die kleine Ende-Karte dokumentiert
	   das Ende fuer die SL (Dornenmantel-Muster, Titel mit Kraftnamen). */
	if (abilityRef === 'sphere') {
		const powerLabel = game.i18n.localize('POWER_LABEL.SPHERE');
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_HYMN.CHAT_END_ABORTED', { actorname: actor.name, powername: powerLabel })}</p></div></div></div>`,
		}, { actor }));
	}
	/* Hymnen-Paket 1.3 (Rudolfs Testrunde v1.2, P5 - Root-Cause): Für
	   Hymnen räumt der A29-"Nein"-Abbruch jetzt AUCH die Gesangsfläche
	   (Region) und das Actor-Flag hymnZone.{ref}. Die 1.2-Version
	   entfernte nur die Symbole - Region und Flag blieben stehen;
	   endActiveHymns wurde auf diesem Pfad nie erreicht (erst "andere
	   Kraft"/"Neuaufnahme" räumten). Rudolfs Entscheidung: MIT kleiner
	   Ende-Karte (gleicher Kartensatz wie die anderen Ende-Fälle,
	   postHymnEndCard-Muster). Läuft immer auf dem GM-Client (direkt
	   oder via a29MaintainReminderAnswer-Socket), die Flächen-Löschung
	   braucht ohnehin GM-Rechte. */
	if (game.symbaroum.config.HYMN_REFERENCES.includes(abilityRef)) {
		await removeHymnZoneRegions(actor.id, [abilityRef]);
		await actor.unsetFlag(game.system.id, `hymnZone.${abilityRef}`);
		const powerLabel = hymnPowerLabel(abilityRef);
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			/* Hymnen 1.7 (P7): Titel mit Kraftnamen statt des generischen
			   "Gesang beendet" */
			content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_HYMN.CHAT_END_ABORTED', { actorname: actor.name, powername: powerLabel })}</p></div></div></div>`,
		}, { actor }));
	}
	/* Hymnen-Paket 1.5 (Dornenmantel): A29-"Nein" und "Alle beenden"
	   räumen auch das Toggle ab - das Caster-Symbol (die Verbündeten-
	   Marker lief der generische Schleifen-Löscher oben schon ab),
	   das Bewegungs-Flag und die Ende-Karte (derselbe Kartensatz wie
	   die Hymnen; die Rüstungs-Items folgen den Symbolen über den
	   preDeleteActiveEffect-Hook). */
	if (abilityRef === 'thorncloak') {
		await actor.removeCondition('thorncloak');
		await actor.unsetFlag(game.system.id, 'thornCloakMoved');
		const powerLabel = game.i18n.localize('POWER_LABEL.THORN_CLOAK');
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			/* v1.3 F13 (Rudolfs Freigabe 20.11.): Die Ende-Karte trägt die
			   Dornenmantel-Verwelk-Formel statt des Hymnen-Abbruch-Texts
			   (der Titel behält den Kraftnamen, Hymnen-1.7-Muster). */
			content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_THORN_CLOAK.CHAT_RESULT_DEACTIVATE', { actorname: actor.name })}</p></div></div></div>`,
		}, { actor }));
	}

	/* Master-Bind v1.6 (Rudolfs Freigabe 30.11., Fragezeile der v1.5.1-
	   Testrunde): generische kleine Ende-Karte fuer ALLE "stillen"
	   Maintain-Abbrueche - jede Kraft OHNE eigenen Ende-Karten-Zweig
	   dokumentiert ihr Ende jetzt wie Sphaere/Glyph/Dornenmantel (Titel
	   = Kraftname, Hymnen-Abbruch-Zeile, bestehende i18n-Keys, keine
	   neuen). Deckt Schlingranken/Erdfessel (Anlass der Frage) ebenso
	   ab wie Fluch, Willen beugen, Verwirrung, Leiden, Auren und jede
	   kuenftige Maintain-Kraft; der Konzentrations-Abbruch (verfehlte
	   Probe oder "Alle beenden" in endAllMaintainedPowers) ruft dieselbe
	   Maschine und postet die Karte damit automatisch. Kraefte mit
	   EIGENER Karte bleiben ausgeschlossen (KEINE Doppelkarten):
	   Sturmpfeil (sein deleteActiveEffect-Hook postet bereits),
	   Druidenglyphe, die Symbolzonen-Kraefte, die Hymnen, Sphaere und
	   Dornenmantel. Der Kraftname kommt wie im A29-Erinnerungs-Dialog
	   aus dem Ability-Item (item.name mit Referenz-Fallback). */
	const hasOwnEndCard =
		abilityRef === 'stormarrow' ||
		abilityRef === 'drainingglyph' ||
		abilityRef === 'sphere' ||
		abilityRef === 'thorncloak' ||
		(game.symbaroum.config.HYMN_REFERENCES ?? []).includes(abilityRef) ||
		(game.symbaroum.config.SYMBOL_ZONE_POWERS ?? []).includes(abilityRef);
	if (!hasOwnEndCard) {
		const powerLabel = game.symbaroum.htmlEscape(abilityItem?.name ?? abilityRef);
		/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
		await ChatMessage.create(applyCardAudience({
			user: game.user.id,
			speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
			content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.format('POWER_HYMN.CHAT_END_POWER', { powername: powerLabel })}</h4><div class="finalTxt"><p>${game.i18n.format('POWER_HYMN.CHAT_END_ABORTED', { actorname: actor.name, powername: powerLabel })}</p></div></div></div>`,
		}, { actor }));
	}
}

/* Hymnen-Paket 1.5 (Konzentration, GRW Vault-Karte "Konzentration",
   Rudolfs Startsignal 17.11.2026): Halbautomatik für ALLE andauernden
   Kräfte, generisch. Auto-Erkennung im preUpdateActor: Sinkt die
   Zähigkeit (Zähigkeitsverlust = Schaden nach Rüstung), postet der
   AKTIVE GM-Client JE TREFFER (kein Debounce) eine geflüsterte SL-
   Karte mit je andauernder Kraft einem Probe-Button (W20 <= Willens-
   kraft - Schaden) plus "Alle beenden"-Button; EINE verfehlte Probe
   beendet ALLE andauernden Effekte (Rudolfs Entscheidung). Hymnen-
   Flächen und Dornenmantel-Rüstungen räumt der a29AbortMaintainPower-
   Pfad mit ab. Willenskraft-Schaden als Hymnen-Abbruchgrund ist damit
   SL-seitig automatisiert (die v1.4-Grenze entfällt an dieser Stelle). */
Hooks.on('preUpdateActor', (actor, change) => {
	try {
		if (!game.user.isActiveGM) return;
		if (change?.system?.health?.toughness?.value === undefined) return;
		const oldValue = Number(actor.system?.health?.toughness?.value ?? 0);
		const newValue = Number(change.system.health.toughness.value ?? 0);
		const damage = oldValue - newValue;
		if (!(damage > 0)) return;
		postConcentrationCard(actor, damage);
	} catch (concentrationError) {
		game.symbaroum.log('Hymnen 1.5: Konzentrationserkennung', concentrationError);
	}
});

async function postConcentrationCard(actor, damage) {
	const groups = a29ScanMaintainedPowers(actor);
	/* Dornenmantel-Fallback: Ein Novize trägt KEINE Verbündeten-Marker,
	   nur die eigene Condition ohne Maintained-Group (Adept+-Marker
	   findet der Scan oben) - die Kraft ist trotzdem andauernd. */
	if (!groups.has('thorncloak') && actor.hasCondition('thorncloak')) {
		groups.set('thorncloak', { abilityRef: 'thorncloak', targets: 1 });
	}
	if (groups.size === 0) return;
	const resolute = getAttributeValue(actor, 'resolute');
	const target = Math.max(1, resolute - damage);
	const buttonHtml = [];
	const concRefs = [];
	for (const group of groups.values()) {
		const abilityItem = a29FindAbilityItem(actor, group.abilityRef);
		const label = game.symbaroum.htmlEscape(abilityItem?.name ?? group.abilityRef);
		concRefs.push({ ref: group.abilityRef, label: label });
		buttonHtml.push(`<button class="conc-probe" data-ref="${group.abilityRef}"><i class="fas fa-dice-d20"></i> ${game.i18n.format('CONCENTRATION.BUTTON_PROBE', { powername: label })}</button>`);
	}
	buttonHtml.push(`<button class="conc-probe" data-mode="end"><i class="fas fa-times"></i> ${game.i18n.localize('CONCENTRATION.BUTTON_END_ALL')}</button>`);
	/* Hymnen-Paket 1.6 (Rudolfs Testrunde v1.5, "Resist-Karte fuer
	   Spieler"): Der Spieler-Besitzer erhaelt ZUSAETZLICH zur GM-
	   Karte eine eigene gefluesterte Karte (Muster ResistRoll/
	   TravelHungerProbe, symbcomms.js-Zweig ConcentrationCard) und
	   wuerfelt die Probe selbst - die GM-Karte bleibt unberuehrt
	   (GM behaelt Probe- und "Alle beenden"-Tasten als Fallback),
	   die GM-Info-Zeile weist auf die Spieler-Karte hin. */
	const owners = await getOwnerPlayer(actor);
	const ownerUser = (owners ?? []).find((u) => u && !u.isGM) ?? null;
	const gmInfoLine = ownerUser ? `<p>${game.i18n.format('CONCENTRATION.GM_INFO', { actorname: actor.name })}</p>` : '';
	const content = `<div class="symbaroum chat ability"><div class="foreground"><h4>${game.i18n.localize('CONCENTRATION.CARD_TITLE')}</h4><div class="finalTxt"><p>${game.i18n.format('CONCENTRATION.CARD_LINE', { actorname: actor.name, count: damage })}</p><p>${game.i18n.format('CONCENTRATION.CARD_TARGET', { resolute: resolute, damage: damage, target: target })}</p></div><div class="finalTxt">${buttonHtml.join(' ')}${gmInfoLine}</div></div></div>`;
	await ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
		whisper: ChatMessage.getWhisperRecipients('GM'),
		content: content,
		[`flags.${game.system.id}.concentrationCard`]: { actorId: actor.id, damage: damage, refs: [...groups.keys()] },
	});
	if (ownerUser) {
		game.symbaroum.emit({
			type: 'ConcentrationCard',
			data: { targetUserId: ownerUser.id, actorId: actor.id, actorName: actor.name, damage: damage, resolute: resolute, target: target, refs: concRefs },
		});
	}
}

/* Rudolfs Entscheidung "eine verfehlte Probe beendet ALLE": Abräumen
   über den etablierten A29-Abbruch-Pfad (Symbole, Caster-Effekte,
   Hymnen-Flächen/Flags, Dornenmantel-Rüstungs-Items über den
   preDeleteActiveEffect-Hook, Ende-Karten je Kraft). */
async function endAllMaintainedPowers(actor) {
	const groups = a29ScanMaintainedPowers(actor);
	if (!groups.has('thorncloak') && actor.hasCondition('thorncloak')) {
		groups.set('thorncloak', { abilityRef: 'thorncloak', targets: 1 });
	}
	for (const group of groups.values()) {
		await a29AbortMaintainPower(actor, group.abilityRef);
	}
}

/* Hymnen-Paket 1.5 (Dornenmantel, Rudolfs Entscheidungen "automati-
   sches Flag" und "Bewegungs-Hook stuft sofort ab"): Bewegt sich ein
   Dornenmantel-Träger, setzt das thornCloakMoved-Flag und stuft dessen
   Rüstungs-Items sofort auf +1W4 ab; der A29-Rescan liest das Flag je
   eigene Runde (+1W6 nur ohne Bewegung seit dem letzten eigenen Zug)
   und stellt es danach neu. Feuer-tolerant (jeder Client). */
Hooks.on('updateToken', async (tokenDoc, change) => {
	try {
		if (change?.x === undefined && change?.y === undefined) return;
		const actor = tokenDoc?.actor;
		if (!actor || !actor.hasCondition('thorncloak')) return;
		if (!(game.user.isGM || actor.isOwner)) return;
		await actor.setFlag(game.system.id, 'thornCloakMoved', true);
		for (const item of actor.items) {
			if (item.getFlag(game.system.id, 'thorncloakarmor') && item.system?.bonusProtection !== '1d4') {
				await item.update({ 'system.bonusProtection': '1d4' });
			}
		}
	} catch (thornMoveError) {
		game.symbaroum.log('Hymnen 1.5: Dornenmantel-Bewegungsabgleich', thornMoveError);
	}
});

/* K3: one small dialog per power (NO chat card) */
function a29ShowReminderDialog(actor, abilityRef, targetCount) {
	const abilityItem = a29FindAbilityItem(actor, abilityRef);
	const abilityName = game.symbaroum.htmlEscape(abilityItem?.name ?? abilityRef);
	const reminder = { answered: false, disarmed: false, dialog: null };
	const answerNo = async () => {
		if (game.user.isActiveGM) {
			await a29AbortMaintainPower(actor, abilityRef);
		} else {
			// player client: the GM executes the abort (effects on foreign tokens)
			game.socket.emit('system.symbaroum', { type: 'a29MaintainReminderAnswer', data: { actorId: actor.id, abilityRef: abilityRef, answer: 'no' } });
		}
	};
	const answerYes = async () => {
		if (!abilityItem) {
			ui.notifications.warn(game.i18n.localize('A29.REMINDER_NO_ITEM'));
			return;
		}
		/* AoE v2.4 (Rudolfs Testrunde 4, Entscheidung c): Ist der Wirker
		   über DIESE Kraft der Ursprung einer aktiven ZONE, läuft statt
		   des normalen presetMaintain-Flows die ZONEN-Maintain-Runde:
		   ALLE Zonen-Token widerstehen (Zonen-Scan statt A23-Symbol-
		   Scan, auch bisher widerstandene Token werden neu geprüft),
		   kostenlos, gegen den Aktivierungs-Snapshot. Deren Ausführung
		   braucht GM-Rechte an fremden Token - ein Spieler-Client
		   (Reminder via Socket, G1) schickt die Antwort an den GM, wie
		   beim Abort-Weg. */
		/* v2.2 F25/F27 (Rudolfs Testrunde v2.1, R2 - Doppelfeuer bei
		   A29-"Ja", zwei Rescan-Karten je Joiner/Leaver; A5-Blockade):
		   Kraefte mit EIGENER Zonen-Maschine (OWN_ZONE_REFERENCES +
		   Hymnen) laufen NIE ueber die generische Zonen-Maintain-Runde -
		   A29-"Ja" fuehrt IMMER den normalen presetMaintain-Flow
		   (usePower), der die eigene Maschine triggert. Bis v2.1 griff
		   hier aoeFindZoneRegionFor bei generischen REST-Zonen (Alt-
		   Regionen mit aoe-Flag), aoeMaintainZoneRound lief false -
		   der Fallback feuerte usePower ZUSAETZLICH: zwei Karten im
		   selben Ereignis (Heldenhafte Hymne, R2); fuer Auren landete
		   der A29-"Ja" nie im Maintain-Wurf-Dialog (A5). */
		const ownZoneRef =
			(game.symbaroum.config.OWN_ZONE_REFERENCES ?? []).includes(String(abilityItem.system?.reference ?? '')) ||
			(game.symbaroum.config.HYMN_REFERENCES ?? []).includes(String(abilityItem.system?.reference ?? ''));
		if (!ownZoneRef && aoeFindZoneRegionFor(actor.id, abilityItem.system?.reference)) {
			if (game.user.isGM) {
				/* v2.10 (Rudolfs Testrunde 9, P6-Root-Cause): aoeMaintain-
				   ZoneRound liefert false, wenn die gefundene Region KEINE
				   lauffähige Zonen-Runde ist (Zone nicht aktiviert, Kraft-
				   Item gelöscht, AoE deaktiviert). Der Rückgabewert war im
				   GM-Pfad UNBEACHTET - das A29-"Ja" lief dann ins Leere
				   (keine Zonen-Runde, kein Würfeldialog, kein Fehler), was
				   als "Nach 'Ja' geschieht nichts" durch den Blendend-
				   Altzonen-Fall sichtbar wurde. Jetzt: false = Fallback auf
				   den normalen presetMaintain-Flow. Der dokumentierte
				   @returns-Kontrakt (true = Zone gefunden und Runde
				   ausgeführt, normaler Flow entfällt) wird damit erstmals
				   im GM-Pfad ausgewertet; der Spieler-Socket-Pfad bleibt
				   unverändert (Rudolfs Fix-Scope-Entscheidung v2.10). */
				const ran = await aoeMaintainZoneRound(actor, abilityItem.system?.reference);
				if (!ran) actor.usePower(abilityItem, { presetMaintain: true });
			} else {
				game.socket.emit('system.symbaroum', {
					type: 'a29MaintainZoneRound',
					data: { actorId: actor.id, abilityRef: abilityItem.system?.reference },
				});
			}
			return;
		}
		// G2 (b): the regular roll dialog, preset to maintaining (F12 radio)
		actor.usePower(abilityItem, { presetMaintain: true });
	};
	const dialog = symbDialog({
		title: game.i18n.localize('A29.REMINDER_TITLE'),
		content: `<div class="symbaroum dialog"><p>${game.i18n.format('A29.REMINDER_TEXT', { name: abilityName, count: targetCount })}</p></div>`,
		// P26 (Dialog-Audit): Modern-Chrome bei modernen Blättern (die
		// Erinnerung ist kein Würfeldialog - bewusst OHNE symb-roll-Marker)
		classes: isModernDialogActive() ? modernDialogClasses('modern-a29-reminder-dialog') : [],
		buttons: {
			yes: {
				icon: '<i class="fas fa-check"></i>',
				label: game.i18n.localize('A29.REMINDER_YES'),
				callback: () => {
					reminder.answered = true;
					answerYes();
				},
			},
			no: {
				icon: '<i class="fas fa-times"></i>',
				label: game.i18n.localize('A29.REMINDER_NO'),
				callback: () => {
					reminder.answered = true;
					answerNo();
				},
			},
		},
		default: 'yes',
		width: 360,
	});
	reminder.dialog = dialog;
	a29OpenReminders.add(reminder);
	// G3 (Rudolf's choice): window closed / dismissed without an answer counts
	// as "Nein" (abort); a dialog disarmed at combat end stays silent. If the
	// ApplicationV2 close event is unavailable on this platform version, the
	// dialog simply stays silent when Xed (conservative fallback)
	try {
		dialog.addEventListener('close', () => {
			a29OpenReminders.delete(reminder);
			if (!reminder.answered && !reminder.disarmed) answerNo();
		});
	} catch (err) {
		game.symbaroum.log('A29: close event not available on this platform');
	}
}

/* A29 socket: GM -> player reminder (G1) and player -> GM abort answer */
/* Hymnen-Paket 1.6.1 (Crash-Fix): async - der concentrationFail-Zweig
   ruft endAllMaintainedPowers mit await; die nicht-async-Deklaration
   war ein ESM-Syntaxfehler (Unexpected reserved word, node --check
   prueft .js als CJS/Sloppy und fand ihn nicht) und brach beim
   Foundry-Start den GESAMTEN System-Import ab (Sheets zeigten nur
   die Titelzeile, game.symbaroum blieb uninitialisiert). */
async function a29SocketHandler(message) {
	if (!message?.type) return;
	if (message.type === 'a29MaintainReminder' && message.data?.userId === game.user.id) {
		const actor = game.actors.get(message.data.actorId);
		if (actor) a29ShowReminderDialog(actor, message.data.abilityRef, message.data.targetCount);
	} else if (message.type === 'a29MaintainReminderAnswer' && game.user.isActiveGM && message.data?.answer === 'no') {
		const actor = game.actors.get(message.data.actorId);
		if (actor) a29AbortMaintainPower(actor, message.data.abilityRef);
	} else if (message.type === 'concentrationFail' && game.user.isActiveGM) {
		/* Hymnen-Paket 1.6: Der Spieler hat die Konzentrationsprobe auf
		   der eigenen Resist-Karte verfehlt - der aktive GM-Client
		   raeumt ALLE andauernden Kraefte des Actors (die Ende-Karten
		   je Kraft postet a29AbortMaintainPower, die Wurf-/Misserfolgs-
		   Zeile hat der Spieler-Client bereits gepostet). */
		const failActor = game.actors.get(message.data?.actorId) ?? canvas.tokens?.objects?.children?.find((t) => t.actor?.id === message.data?.actorId)?.actor;
		if (failActor) {
			await endAllMaintainedPowers(failActor);
		}
	} else if (message.type === 'a29MaintainZoneRound' && game.user.isActiveGM) {
		/* AoE v2.4 (Entscheidung c): Spieler hat im Reminder „Ja" gewählt,
		   der Wirker ist Zonen-Ursprung - der GM-Client führt die ZONEN-
		   Maintain-Runde aus (alle Zonen-Token widerstehen, gegen den
		   Aktivierungs-Snapshot). Item-Suche im Zonen-Instanz-Muster
		   (system.reference statt id), so wie im Reminder-Pfad. */
		const actor = game.actors.get(message.data.actorId);
		if (actor) {
			const abilityItem = a29FindAbilityItem(actor, message.data.abilityRef);
			if (abilityItem) aoeMaintainZoneRound(actor, message.data.abilityRef);
		}
	} else if (message.type === 'a29SphereRescan' && game.user.isActiveGM) {
		/* Kräfte-Paket 1 v1.6 (Rudolfs Freigabe 24.11.2026, Nahbereichs-
		   Ergänzung): Spieler hat im A29-Reminder „Ja“ gewählt, die Sphäre
		   läuft formlos (MAINTAIN_NOT, formloser Behalten-Zweig in
		   actor.js) - der GM-Client führt den Sphären-Rescan aus (Verbün-
		   deten-Marker jenseits der 1,5-Zellen-Nähe zum Wirker räumen +
		   kleine Ende-Karte), Delegations-Muster wie die a29Maintain-
		   ZoneRound-Antwort. Der Kraftname für die Karte läuft über
		   a29FindAbilityItem (Zonen-Instanz-Muster). */
		const actor = game.actors.get(message.data.actorId);
		if (actor) {
			await sphereRescanMaintain(actor, a29FindAbilityItem(actor, 'sphere')?.name);
		}
	}
}

/* AoE v2.4 (Rudolfs Testrunde 4, Entscheidung e): Die AoE-Hooks (Zonen-
   Tick inkl.) registrieren sich TOP-LEVEL VOR dem A29-Reminder - Foundry
   führt updateCombat-Listener in Registrierungsreihenfolge aus, der
   Zonen-Tick beendet abgelaufene Zonen (inkl. Symbol-Räumung) also
   RECHTZEITIG, bevor der Reminder-Scan hier die Maintain-Symbole sieht. */
registerAoeHooks();
/* MM-2a Commit 2: Wurzelwand-Hooks (Karten-Tasten + Regions-Raeumung,
   Muster registerAoeHooks - alle Listener an einem Ort). */
registerRootwallHooks();
/* MM-Paket 3 „Flaechen & Auren“: Karten-Tasten + Kampf-Takt
   (Region-Anlage je Kampfstart/Combatant, Sweeps je Zugbeginn,
   Raeumung bei Kampfende - alle Listener an einem Ort). */
/* MM-Paket 4 „Tod & Reaktion“ VOR MM-3 registrieren (Rudolfs Bau-
   Freigabe 10.12.2026, F4): Der mm4-updateActor-Handler setzt das
   Hold (game.symbaroum.mm4DeathHold) synchron vor seinem ersten
   Await und muss deshalb ERSTER in der Handler-Kette stehen, damit
   das Hold-Gate im mm3-Dead-Hook die Raeumung bis zum Ende des
   Todeskampfs anhaelt - ERST Angriff, DANN Raeumung. */
registerMm4Hooks();
registerMm3Hooks();
/* MM-Paket 5 "Mental" v1 (Rudolfs Bau-Freigabe 11.12.2026): Zonen-
   karte, Zugbeginn-/Weltzeit-Takt, Bann-Bruch durch Verletzung und
   Abschuettel-Taste - alle Listener in traitMental.js. */
registerTraitMentalHooks();
/* MM-5 v1.1: SL loescht Anfragekarten nach Spieler-Klick (Query). */
registerRequestCardQuery();
registerCardVisibilityHooks();

Hooks.on('updateCombat', async (combat, changed) => {
	if (!game.user.isActiveGM) return;
	/* Hymnen v1.2 (F3, Rudolfs v1.1-Testrunde P3): Das 'turn'-Only-
	   Gate feuerte bei SOLO-Kaempfern nie - "Naechste Runde" aendert
	   bei einem einzelnen Kaempfer nur round (turn bleibt 0), der
	   A29-Reminder der Gesaenge stand still. Zusaetzlicher 'round'-
	   Check; die Guard-Keys duellieren Doppel-Feuerungen (turn UND
	   round im selben Rundenwechsel) ueber die turn-Komponente - bei
	   reinem Rundenwechsel ist turn unverändert 0, der Guard-Key
	   bleibt pro Runde eindeutig. */
	if (!('turn' in changed) && !('round' in changed)) return;
	const actor = combat.combatant?.actor;
	if (!actor) return;
	const groups = a29ScanMaintainedPowers(actor);
	if (groups.size === 0) return;
	for (const group of groups.values()) {
		const guardKey = `${combat.id}:${combat.round}:${combat.turn}:${actor.id}:${group.abilityRef}`;
		if (a29ReminderGuard.has(guardKey)) continue;
		a29ReminderGuard.add(guardKey);
		// G1: the owning player decides; the GM is the fallback
		const owner = game.users?.find((user) => user.active && !user.isGM && actor.testUserPermission(user, 'OWNER'));
		if (owner) {
			game.socket.emit('system.symbaroum', { type: 'a29MaintainReminder', data: { userId: owner.id, actorId: actor.id, abilityRef: group.abilityRef, targetCount: group.targets } });
		} else {
			a29ShowReminderDialog(actor, group.abilityRef, group.targets);
		}
	}
});

/* AoE v2.5 (Baustein h - Weltzeit-Maintain-Reminder, Rudolfs Entschei-
   dung 4): Der A29-Reminder lief bisher NUR im Kampftracker (update-
   Combat). Ohne aktiven Kampf aber altert die Welt weiter (Szene-/
   Weltzeit-Takt, Amboss-Modul & Co. feuern updateWorldTime), gehaltene
   Kräfte altern aber mit - der Spieler erfuhr es erst beim nächsten
   Kampf. Dieser Sweep läuft daher im WELTZEIT-TAKT (WeltzeitAblauf v1:
   EINHEITS-TAKT worldTimeRoundIndex, Setting dotWorldTimeRoundMinutes),
   sobald KEIN Kampf aktiv ist (im Kampf gewinnt der Kampftracker-Takt,
   hier steht ein Frueh-Return). Reminder-basiert wie der Kampftracker:
   der eigen tuemliche Spieler entscheidet (Socket a29MaintainReminder),
   der GM ist Fallback. Guard-Key je Takt-Nummer + Akteur + Kraft
   verhindert Doppelausloesungen. */
Hooks.on('updateWorldTime', async (worldTime) => {
	if (!game.user.isActiveGM) return;
	if (game.combat?.active) return;
	/* WELTZEITABLAUF v1 (Rudolfs Freigabe 12.12., Baustein 2): Maintain-
	   Reminder am EINHEITS-TAKT (worldTimeRoundIndex, Setting dotWorld-
	   TimeRoundMinutes). Bei Standard-Setting 15 identische Nummerierung
	   zum alten festen 15-Min-Modell (floor(Weltzeit/900)), KEINE
	   Migration noetig; bei abweichendem Setting heilt die Rueckwaerts-
	   Klemme still oder es gibt EINMAL einen Nachhol-Reminder (ver-
	   schmerzbar). Bewusste Folge: Setting 0 = kein Maintain-Reminder
	   ausserhalb des Kampfs. */
	const mark = worldTimeRoundIndex(worldTime);
	if (mark === null) return;
	const last = Number(game.settings.get('symbaroum', 'a29LastWorldtimeReminder') ?? 0);
	/* v2.15 (Rudolfs Testrunde 14, Rückwärts-Klemme): läuft die Weltzeit
	   ZURÜCK, folgt die Marke still dem neuen Stand, sonst läge sie als
	   Hochwasserstand vor der Uhr und der Reminder schwiege dauerhaft
	   (realer Fall aus Rudolfs Testrunde 14). */
	if (mark < last) {
		game.settings.set('symbaroum', 'a29LastWorldtimeReminder', mark);
		return;
	}
	if (mark === last) return;
	game.settings.set('symbaroum', 'a29LastWorldtimeReminder', mark);
	const seen = new Set();
	for (const token of canvas.tokens?.placeables ?? []) {
		const actor = token?.actor;
		if (!actor || seen.has(actor.id)) continue;
		seen.add(actor.id);
		const groups = a29ScanMaintainedPowers(actor);
		for (const group of groups.values()) {
			const guardKey = `worldtime:${mark}:${actor.id}:${group.abilityRef}`;
			if (a29ReminderGuard.has(guardKey)) continue;
			a29ReminderGuard.add(guardKey);
			const owner = game.users?.find((user) => user.active && !user.isGM && actor.testUserPermission(user, 'OWNER'));
			if (owner) {
				game.socket.emit('system.symbaroum', { type: 'a29MaintainReminder', data: { userId: owner.id, actorId: actor.id, abilityRef: group.abilityRef, targetCount: group.targets } });
			} else {
				a29ShowReminderDialog(actor, group.abilityRef, group.targets);
			}
		}
	}
});

Hooks.on('deleteCombat', () => {
	// K6: no zombie dialogs - open reminders expire SILENTLY at combat end
	for (const reminder of a29OpenReminders) {
		reminder.disarmed = true;
		try {
			reminder.dialog?.close();
		} catch (err) {}
	}
	a29OpenReminders.clear();
	a29ReminderGuard.clear();
});

// Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Reise-Condition-
// Chips (Hungern/Duersten) nachziehen: bei jedem Actor-Update (Zaehler-
// Aenderungen im Reisetag-Dialog, Heilung, Flag-Reset) und beim Anlegen
// (Import-Kante). Nur der aktive GM sync-t (Conditions sind Welt-
// Dokumente, Einmal-Ausfuehrung); die Sync selbst ist idempotent und
// entfernt verwaiste Chips auch bei abgeschalteten Reise-Regeln
// (travel.js syncTravelConditionChips).
Hooks.on('updateActor', (actor) => {
	if (!game.user.isActiveGM) return;
	if (actor?.type !== 'player' && actor?.type !== 'monster') return;
	syncTravelConditionChips(actor);
});
Hooks.on('createActor', (actor) => {
	if (!game.user.isActiveGM) return;
	if (actor?.type !== 'player' && actor?.type !== 'monster') return;
	syncTravelConditionChips(actor);
});

/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.): Effekt-CHIP
   „Nagende Korruption“ - Waechter auf longterm-Aenderung (deckt die
   Probe-Buchung der Gebiets-Mechanik, die Abbau-Drain und die manuelle
   SL-Erhoehung ueber den Korruptions-Dialog ab; SC- UND Monster-Aktoren,
   beide Sheets laufen ueber denselben Kontext-Builder). Foundry meldet
   gepunktete Updates als FLACHE Schluessel im Diff - beide Schreibweisen
   pruefen (gepunktet und verschachtelt). KEIN retroaktives Anlegen
   bestehender Werte (Konzept-Entscheidung): Bestands-Aktoren ohne long-
   term-Aenderung bekommen den Chip nicht. */
Hooks.on('updateActor', (actor, changed) => {
	if (!game.user.isActiveGM) return;
	if (actor?.type !== 'player' && actor?.type !== 'monster') return;
	const flatNagend = changed?.['system.health.corruption.longterm'];
	const nestedNagend = foundry.utils.getProperty(changed ?? {}, 'system.health.corruption.longterm');
	if (flatNagend === undefined && nestedNagend === undefined) return;
	syncNagendConditionChip(actor);
});

/* NAGENDE KORRUPTION v1: Hard-Guard - der Chip ist NUR durch die SL
   loeschbar (X-Button-Gate siehe effectsTab.js); jeder Nicht-GM-Loesch-
   versuch (Effekte-Panel, API, Makro) wird geblockt und verwarnt. Die
   eigene Sync (aktiver GM) laeuft frei. */
Hooks.on('preDeleteActiveEffect', (ae) => {
	/* NAGENDE KORRUPTION v1.1 (Punkt 1): Der Chip traegt keine Status-Id
	   mehr (statuslos, KEIN Token-Symbol) - der Guard erkennt ihn zu-
	   saetzlich ueber das flagData-Snapshot; LEGACY-Chips der v1 mit
	   statuses 'nagend' bleiben abgedeckt. */
	const nagendFlagData = ae?.getFlag?.('symbaroum', 'flagData') ?? ae?.flagData ?? null;
	if (!ae?.statuses?.has?.('nagend') && !nagendFlagData?.nagend) {
		/* MM-PAKET 3 „FLAECHEN & AUREN“ (Rudolfs Entscheidung 09.12.2026):
		   Der Grabeskaelte-IMMUN-Chip ist von SL UND Besitzer-Spieler
		   manuell loeschbar (X-Gate effectsTab.js) - jeder ANDERE
		   Loeschversuch wird geblockt und verwarnt. */
		if (nagendFlagData?.gravelycoldImmune) {
			const parentActor = ae?.parent;
			if (game.user.isGM || (parentActor?.isOwner === true && game.user.isGM !== true)) return;
			ui.notifications.warn(game.i18n.localize('TRAIT_GRAVELYCOLD.DELETE_BLOCKED'));
			return false;
		}
		return;
	}
	if (game.user.isGM) return;
	ui.notifications.warn(game.i18n.localize('NAGEND.DELETE_GM_ONLY'));
	return false;
});

Hooks.on('preCreateChatMessage', (doc, message, options, userid) => {
	if (message.flags !== undefined) {
		if (foundry.utils.getProperty(message.flags, 'core.initiativeRoll') && game.settings.get('symbaroum', 'hideIniativeRolls')) {
			return false;
		}
	}
});

/* MM-4 v1.2 (6a, Rudolfs Testrunde v1.1 Idee + Freigabe 12.12.):
   DsN-Skip-Kanal fuer Sequenz-Angriffe. Solange die Meister-
   Todeskampf-Sequenz laeuft, setzt mm4.js die Marke
   game.symbaroum.mm4DsnSequenceSkip - HIER bekommt jede Wurfkarte
   derselben Sequenz das Message-Flag 'dice-so-nice.skip' (DsN 6.4.x
   liest es beim Animationsentscheid und ueberspringt die 3D-Wuerfel,
   am installierten Modul verifiziert; Muster des DsN-eigenen
   preCreate-Hooks, der 'interactiveThrow' auf demselben Weg setzt).
   Gates: Setting aus (client) / DsN nicht installiert / Karte ohne
   Wuerfe => stiller Ruecksprung auf Normalverhalten. */
Hooks.on('preCreateChatMessage', (doc, message, options, userid) => {
	if (game.symbaroum?.mm4DsnSequenceSkip !== true) return;
	if (!game.settings.get('symbaroum', 'diceSoNiceSkipSequences')) return;
	if (!game.dice3d) return;
	const hasRolls = (doc?.rolls?.length ?? 0) > 0 || (message?.rolls?.length ?? 0) > 0;
	if (!hasRolls) return;
	try {
		doc.updateSource({ 'flags.dice-so-nice.skip': true });
	} catch (dsnSkipError) {
		game.symbaroum.log('MM-4 v1.2: DsN-Skip-Flag setzen', dsnSkipError);
	}
});

/* MM-Paket 4 „Tod & Reaktion“ (Rudolfs Bau-Freigabe 10.12.2026,
   F2/F3): Modul-Kontext des Angriffs, auf den die naechste GM-
   Anwenden-Runde laeuft. Der GM-Anwenden-Klick setzt ihn syn-
   chron aus chatItem.speaker (Angreifer), applyDeadOverlay friert
   ihn ein, sobald der Treffer toetlich ist - der mm4-updateActor-
   Handler liest und verbraucht game.symbaroum.mm4KillerContext,
   damit die Todeskampf-Karte den Angreifer als bevorzugtes Ziel
   des Novizen-Freien-Angriffs kennt (kein passiver Mitleser, der
   Kontext verfaellt beim naechsten Verbrauch). */
let mm4ApplyKiller = null;

/* A25 F11: consistent death marking - every path that kills a target now
   applies the big skull overlay (Foundry V14: an ActiveEffect with
   flags.core.overlay, created via Actor#toggleStatusEffect). A leftover
   non-overlay dead condition from an earlier application (the A25 F9
   small skull, e.g. from a pre-F11 session) is removed first so the
   overlay is really what is shown on the token. */
async function applyDeadOverlay(actor) {
	/* MM-Paket 4: Killer-Kontext einfrieren, solange der Modul-
	   Kontext noch steht (Todeskampf: Angreifer bevorzugt, sonst
	   Zufall). */
	if (mm4ApplyKiller && actor?.type !== 'player') {
		game.symbaroum.mm4KillerContext = {
			victimActorId: String(actor.id),
			killer: mm4ApplyKiller,
		};
	}
	const existingDead = actor.effects.find((e) => e.statuses.has('dead') && e.getFlag('core', 'overlay') !== true);
	if (existingDead) await existingDead.delete();
	await actor.toggleStatusEffect('dead', { active: true, overlay: true });
}

/* Geistform-Paket v1.2 (Rudolfs C.2-Freigabe 02.12.): loescht ALLE
   "Tot"-Effekte eines Akteurs - das grosse Overlay (toggleStatusEffect
   dead) wie auch die kleine Bedingung (addCondition dead), damit die
   Stabilisierung den Zustand vollstaendig aufloest (Spiegel zu
   applyDeadOverlay, fuer den Heilungs-Revert beider Todespfade). */
async function removeDeadOverlay(actor) {
	const deadEffects = actor.effects.filter((e) => e.statuses.has('dead'));
	for (const effect of deadEffects) {
		await effect.delete();
	}
}

/* Effekte-Tab v1.5.1 (Rudolfs Hymnen-Befund, Fix 1): Verbrauchs-Guard
   fuer GM-Anwenden-Karten. Bis v1.5 liess sich die Karte im Chat-Log
   beliebig oft ausfuehren: Der Klick-Handler lief komplett async, das
   Loeschen der Karte stand erst am ENDE - ein Doppelklick im Async-
   Fenster (oder ein Klick waehrend der Loesch-Roundtrip laeuft)
   fuehrte die AKTIONEN der Karte ein zweites Mal aus. Bei Hymnen
   verdoppelte das den Saenger-Bonus (attrSymbol-Merge in addCondition
   + zweite temporaryMod-Buchung). Der Guard folgt dem decided-Muster
   der Freigabe-Karte (v1.3): erster Klick setzt das Verbrauchs-Flag
   gmApplyConsumed an der Chat-Nachricht (Datenbank, gilt damit auch
   auf weiteren GM-Clients), jeder weitere Klick laeuft ins Leere,
   und beim Rendern einer verbrauchten Karte erscheint der Button
   deaktiviert. Der lokale in-flight-Marker schliesst zusaetzlich das
   sub-Sekunden-Fenster zwischen zwei Klicks desselben Clients, bevor
   das Datenbank-Flag zurueckgeschrieben ist. Bewusst NICHT erfasst:
   die Widerstands-Karte (resistRoll) ist eine eigene Karten-Klasse
   ohne Effekt-Anwendung und bleibt unberuehrt. */
const gmApplyInFlight = new Set();

/* Geistform-Paket v1.2 (Rudolfs Sterbend-Freigabe 02.12.): Klick-Handler
   fuer die Todesproben-Aufforderung der Sterbend-Karte (updateCombat-
   Zugbeginn-Takt oben). Spieler ODER SL duerfen klicken - der Dialog ist
   derselbe wie der Schaedel-Knopf im Blattkopf (prepareRollDeathTest,
   Zaeh/Kraenklich-Vorauswahl inklusive). Bewusst KEIN Verbrauchs-Flag
   (Muster gm-apply-guard): Die Probe ist je Zug angesagt, die Karte
   bleibt klickbar, bis sie aus dem Chat scrollt - die Buchung und der
   Marker-Zaehler uebernimmt rollDeathTest. */
Hooks.on('renderChatMessageHTML', async (chatItem, html) => {
	const requestButtons = html.querySelectorAll('button.death-test-request');
	for (const btn of requestButtons) {
		btn.addEventListener('click', async () => {
			const actor = game.actors?.get(btn.dataset.actorId);
			if (!actor) return;
			await prepareRollDeathTest(actor);
		});
	}
});

/*Hook for the chatMessage that contain a button for the GM to apply status icons or damage to a token.*/
Hooks.on('renderChatMessageHTML', async (chatItem, html, data) => {
	const flagDataArray = await chatItem.getFlag(game.system.id, 'applyEffects');

	if (flagDataArray && game.user.isGM) {
		const gmApplyConsumed = await chatItem.getFlag(game.system.id, 'gmApplyConsumed');
		const listenArea = html.querySelectorAll('#applyEffect');
		for (const s of listenArea) {
			/* v1.5.1: verbrauchte Karte ohne Listener rendern (Button
			   deaktiviert), der Klick waere ein No-Op */
			if (gmApplyConsumed === true) {
				s.setAttribute('disabled', '');
				continue;
			}
			s.addEventListener('click', async () => {
				/* v1.5.1 Verbrauchs-Guard: synchroner in-flight-Gate
				   gegen den Doppelklick im Async-Fenster, danach das
				   decided-Muster (v1.3): Flag frisch holen, setzen,
				   dann erst die Aktionen ausfuehren */
				if (gmApplyInFlight.has(chatItem.id)) return;
				gmApplyInFlight.add(chatItem.id);
				if ((await chatItem.getFlag(game.system.id, 'gmApplyConsumed')) === true) {
					gmApplyInFlight.delete(chatItem.id);
					return;
				}
				await chatItem.setFlag(game.system.id, 'gmApplyConsumed', true);
				console.log('Applying effects');
				/* MM-Paket 4 „Tod & Reaktion“: Angreifer-Kontext aus
				   dem Sprecher der Angriffs-Karte einfrieren, BEVOR die
				   Aktionen der Karte laufen - applyDeadOverlay ueber-
                   nimmt ihn beim toedlichen Treffer an mm4KillerContext. */
				mm4ApplyKiller = chatItem?.speaker?.actor ? { actorId: String(chatItem.speaker.actor), name: String(chatItem.speaker.alias ?? '') } : null;
				for (let flagData of flagDataArray) {
					if (!flagData.tokenId && !flagData.actorId) {
						continue;
					}
					let token = flagData.tokenId ? canvas.tokens.objects.children.find((token) => token.id === flagData.tokenId) : null;
					// v1.2 (Rudolfs Weihwasser-Fund, bestätigt an unverknüpfter
					// SL-Test-Puppe): game.actors.get findet synthetische Token-
					// Actor NICHT - dritter Fallback sucht das Canvas-Token
					// über dessen Actor-Id, damit GM-Karten mit actorId an
					// verknüpften wie unverknüpften Token wirken.
					let actor = token?.actor ?? game.actors.get(flagData.actorId) ?? canvas.tokens?.objects?.children?.find((t) => t.actor?.id === flagData.actorId)?.actor;
					if (!actor) {
						continue;
					}
					if (flagData.addEffect) {
						// Ziel-Typ-Engine Pruefpunkt (c) (Rudolfs Freigabe 08.12., Konzept
						// 'Target type engine'): Der Eintrag traegt seine Effect-Id selbst -
						// objectEffectBlocked bewertet sie gegen die Whitelist (v1 nur
						// ruins/dead) und deckt damit auch KUENFTIGE Kraefte automatisch ab.
						// Geblockte Eintraege bekommen EINE Skip-Zeile als Chat-Zeile
						// (OBJECT.EFFECT_SKIP_LINE), danach laeuft die Karte weiter:
						// toughnessChange/defeated-Buchungen (Schaden/Zerstoerung auf
						// Objekten) muessen ungefiltert weiterlaufen - deshalb KEIN
						// continue, sondern die Neutralisierung des Condition-Antrags.
						const effectGateBlocked = objectEffectBlocked(actor, flagData.addEffect.id);
						if (effectGateBlocked) {
							const effectSkipName = token?.name ?? actor.name ?? '';
							/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
							await ChatMessage.create(applyCardAudience({
								user: game.user.id,
								speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
								content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('OBJECT.EFFECT_SKIP_LINE', { targetname: effectSkipName })}</p></div></div></div>`,
							}, { actor }));
						}
						// A25 F11: the standard paths' death entries carry the dead status
						// with overlay:true - the big skull overlay is applied consistently
						// instead of a small dead condition
						if (!effectGateBlocked && flagData.addEffect.id === 'dead' && flagData.overlay) {
							await applyDeadOverlay(actor);
						} else if (!effectGateBlocked) {
							// A23: pass the author marker so the maintain chain only maintains own symbols
							// A24: also pass the originator's snapshotted resolute and name (Anathema probes)
							// A28 Stufe 1: a dot block opts the application into the round/DoT engine -
							// duration (the effectDuration field that used to be discarded) and dot ride
							// along on the condition. The dot gate is deliberate: effectDuration is also
							// used as a plain marker on non-DoT paths (A23/A24 maintain symbols with
							// casterId, holyShield, dead/prone), which must keep their exact current
							// permanent behaviour - only the weapon-quality DoTs (and the inherit-wound
							// condition transfers, which carry a dot now too) become engine-managed
							let conditionData;
							if (flagData.casterId) {
								conditionData = { caster: flagData.casterId, ability: flagData.abilityRef, resolute: flagData.casterResolute, casterName: flagData.casterName };
							}
							// MASTER-BIND v1.5: Quellen-Daten der angedockten Maintain-
							// Fessel (Schlingranken/Erdfessel) reiten wie dot/turnEnd/
							// maintained mit - die Suffix-Mechanik in actor.js
							// addCondition liest flagData.mm2Bind (Zauberername).
							if (flagData.mm2Bind) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, { mm2Bind: flagData.mm2Bind });
							}
							if (flagData.dot) {
								const engineData = { dot: flagData.dot };
								// v1.2: dot + turnEnd (elixir path) runs on the A34 turn-end clock -
								// durationRounds would pull deletion to turn start (A28). Without
									// turnEnd the old behaviour (weapon-quality DoTs, wound transfer)
									// stays exactly as is.
									if (flagData.effectDuration != null && !flagData.turnEnd) engineData.durationRounds = flagData.effectDuration;
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, engineData);
							}
							// A34: turn-end conditions - a second, separate opt-in marker with
							// the same marker protection as the dot gate above: effectDuration
							// alone still never opts into an engine (A23/A24 maintain symbols,
							// holyShield, dead/prone keep their exact current behaviour);
							// turnEndRounds drives the A34 turn-end hook's countdown
							if (flagData.turnEnd) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, { turnEndRounds: flagData.effectDuration ?? 1 });
							}
							// A34-Fix (Rudolf's test round, Befunde 2+3): ONLY true maintain
							// symbols may raise the A29 "maintain?" reminder - the author markers
							// (caster/ability) alone are not enough, because Dominance fear,
							// Battlesymbol-Novice berserker and the Prios stun carry them for
							// the maintain CHAIN without being maintain powers. The flag rides
							// along from the push sites in standardPowerResult like turnEnd
							if (flagData.maintained === true) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, { maintained: true });
							}
							// A33 (Zeichen der Pein, Adept+): the standing attacker-favour
							// flag rides along like turnEnd/maintained - the dialog's target
							// scan grants every attacker of the victim automatic favour
							// while the marked stun lasts
							if (flagData.attackerFavour === true) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, { attackerFavour: true });
							}
							// Hymnen-Paket 1.5 (Dornenmantel): Der Verbündeten-Marker
							// reitet sein Rüstungs-Schlüsselwort wie turnEnd/maintained/
							// attackerFavour mit (ohne diese Durchreiche landet das
							// Feld NICHT im Effekt-Flag, Rescan und Räumung würden den
							// Ursprung dann nicht mehr erkennen).
							if (flagData.thorncloakArmor === true) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, { thorncloakArmor: true });
							}
							// Elixier-Automatisierung v1: generischer conditionData-
							// Block - Wurf-/Selbst-Elixiere reiten ihre Zusatzdaten
							// (durationRounds fuer den A28-Rundenlauf, dazedPenalty
							// fuer den Nebelball-Malus) in EINEM vorstrukturierten Feld
							// mit, statt dass jede Wirkung ein eigenes Flag braucht
							// (selbes Marker-Prinzip wie dot/turnEnd/attackerFavour;
							// bestehende Pfade setzen das Feld nicht und bleiben
							// unberuehrt).
							if (flagData.conditionData) {
								conditionData = foundry.utils.mergeObject(conditionData ?? {}, flagData.conditionData);
								// v1.3 (Rudolfs Nachtest, Restbefund A - Status wurde
								// eine Runde zu frueh entfernt): Ein Zugende-Elixier,
								// das WAHREND DES EIGENEN ZUGS des Empfaengers angewendet
								// wird, verlor sofort eine Runde - das Ende des
								// Anwendungszugs dekrementierte ohne vergangene Runde
								// (N-Runden-Elixiere tickten nur N-1 mal). Der Einmal-
								// Marker laesst die A34-Engine genau dieses erste Zugende
								// aussetzen; alle anderen Zeitpunkte (Anwendung im Zug
								// eines anderen, ausserhalb des Kampfes) bleiben exakt
								// wie zuvor - genau N Ticks/Runden. Bewusst NUR im
								// Elixier-Pfad (conditionData vorhanden): die A34-Kampf-
								// kraefte (Dominanz-Angst, Battlesymbol, Prios-
								// Betaubung) behalten ihr Verhalten unveraendert.
								if (flagData.turnEnd) {
									const activeActor = game.combat?.combatant?.actor;
									if (activeActor && (activeActor.id === actor.id || activeActor.uuid === actor.uuid)) {
										conditionData.skipFirstTurnEnd = true;
									}
								}
							}
							await actor.addCondition(flagData.addEffect, conditionData);
						}
					} else if (flagData.removeEffect) {
						await actor.removeCondition(flagData.removeEffect);
					}
					if (flagData.defeated && ui.combat.viewed && token) {
						// A25 F11: consistent big skull overlay via the shared helper
						await applyDeadOverlay(actor);
					}

					if (flagData.toughnessChange && isObjectActor(actor)) {
						/* MM-2a Commit 1 (Rudolfs Bau-Freigabe 05.12.2026):
						   Objekt-Buchungspfad (RAW "Schaden an Gebaeuden"):
						   Rundensumme je Kampfrunde, Bruchpunkt-Ueberschrei-
						   tung = sofort zerstoert, Zaehigkeit 0 = Bresche
						   (1W4 Angreifer je Runde), KEIN Tot-Overlay, keine
						   Sterbend-Mechanik; Wurzelwand-Raeumung laeuft ueber
						   rootwall.js (item.js applyObjectToughnessChange).
						   Der Standard-Block darunter bleibt Objekten
						   verschlossen (Guard isObjectActor). */
						await applyObjectToughnessChange(actor, token, flagData.toughnessChange);
					}
					if (flagData.toughnessChange && !isObjectActor(actor)) {
						// A25 F9: capture the value BEFORE the update - every
						// automated action that brings an actor DOWN to 0
						// toughness now marks it heavily wounded like the
						// standard combat damage path: chat line + skull
						// overlay (defeated in the combat tracker, dead
						// condition otherwise). Chain powers like the
						// Master-level Entangling Vines / Earthbinding round
						// damage previously just clamped the value without
						// any feedback; an actor that already sits at 0 does
						// not re-trigger the message on further damage
						let oldToughness = actor.system.health.toughness.value;
						let newToughness = Math.max(0, Math.min(actor.system.health.toughness.max, oldToughness + flagData.toughnessChange));
						/* Geistform-Paket v1.4 (Rudolfs Heilprobe-Entscheid aus der v1.3-
						   Testrunde, max-Regel): Bei STERBENDEN Charakteren mit
						   Zaehigkeit <= 0 setzt eine angewandte Heilung den Wert auf
						   MINDESTENS 1 - max(1, alter Wert + Heilbetrag) - statt den
						   Charakter mit kleinem Heilbetrag weiter auf 0 sitzen zu
						   lassen. Die Zaehigkeit laeuft heute dank 0-Klemme nie
						   negativ (die Regel ist dort ein Sicherungs-Minimum), die
						   Stabilisierung unten greift wie gehabt, weil der neue Wert
						   immer ueber 0 liegt. Werte ueber 0 heilen normal weiter,
						   nicht Sterbende bleiben unberuehrt. */
						if (actor.hasCondition?.('dying') && oldToughness <= 0) {
							newToughness = Math.max(1, newToughness);
						}
						await actor.update({ 'system.health.toughness.value': newToughness });
						if (newToughness === 0 && oldToughness > 0) {
							let dyingName = token?.name ?? actor.name ?? '';
							/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
							await ChatMessage.create(applyCardAudience({
								speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
								content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${dyingName}${game.i18n.localize('COMBAT.CHAT_DAMAGE_DYING')}</p></div></div></div>`,
							}, { actor }));
							/* Geistform-Paket v1.2 (Rudolfs Sterbend-Freigabe 02.12., Vault-RAW
							   "Sterbende Charaktere", gilt fuer BEIDE Todespfade):
							   SPIELERCHARAKTERE bekommen bei Zaehigkeit 0 die Bedingung
							   "Sterbend" statt des Sofort-Totenschaedels (kein Overlay,
							   keine Bedingung "Tot", kein defeated) - die Todesprobe
							   wird je Zug zum Zugbeginn angefordert (updateCombat-Takt),
							   bis eine Heilung ueber 0 stabilisiert oder der Wurf
							   entscheidet (rollDeathTest-Ausgaenge). NPCs/Monster
							   sterben unveraendert sofort (A25 F11 Overlay unten). */
							if (actor.type !== "player") {
								// A25 F11 (Rudolf's test round): the skull form is now consistent -
								// ALWAYS the big overlay skull via the shared helper, no more small
								// dead condition outside the combat tracker; this also drops the
								// deprecated V14 Combat#getCombatantByToken call
								await applyDeadOverlay(actor);
							} else {
								await actor.addCondition("dying");
							}
						}
						// Ressourcen v1.4 (Rudolfs Entscheidung, 31.10.): Eine tatsaechlich
						// angewandte Heilung (toughnessChange > 0) stabilisiert sterbende
						// Charaktere GENERISCH - die Todesproben-Marker
						// (nbrOfFailedDeathRoll) werden auf 0 zurueckgesetzt, egal welcher
						// Heilungspfad (Medicus, Handauflegen, Erholung) die Heilung
						// ausgeliefert hat. Duplikat-Schutz: nur wenn Marker ueberhaupt
						// gesetzt sind; die Notification nennt den Namen. (Hymnen-Paket
						// 1.1: der direkte confirmDialog-Pfad in item.js ist entfallen,
						// dieser Handler ist seit 1.1 der EINZIGE Heilungspfad.)
						/* Geistform-Paket v1.2 (Rudolfs C.2-Freigabe 02.12.): Heilung ueber
						   0 hebt die Sterbend-Bedingung auf (beide Todespfade); die
						   Info-Zeile kommt EINMAL, egal ob Sterbend endete, der Marker
						   zurueckgesetzt wurde oder beides. */
						let sterbendStabilized = false;
						if (flagData.toughnessChange > 0 && newToughness > 0 && actor.hasCondition?.("dying")) {
							await actor.removeCondition("dying");
							sterbendStabilized = true;
						}
						if (flagData.toughnessChange > 0 && actor.system.nbrOfFailedDeathRoll > 0) {
							await actor.update({ 'system.nbrOfFailedDeathRoll': 0 });
							sterbendStabilized = true;
						}
						if (sterbendStabilized) {
							ui.notifications.info(game.i18n.format('CHAT.STABILIZED', { name: token?.name ?? actor.name ?? '' }));
						}
					}
					if (flagData.attributeChange) {
						let newMod = actor.system.attributes[flagData.attributeName].temporaryMod + flagData.attributeChange;
						/* Geistform-Paket v1.4 (Rudolfs Heilprobe-Entscheid aus der v1.3-
						   Testrunde, max-Regel, Eigenschafts-Pfad): Eigenschafts-Totals
						   duerfen unter 0 liegen (negative temporaryMod) - eine kleine
						   Heilung verschoeb z. B. -3 nur auf -1, der Charakter blieb
						   trotz Erfolgs sterbend, weil der Stabilisierungs-Revert
						   (total > 0) nicht griff. Bei STERBENDEN Charakteren springt
						   das Total darum auf MINDESTENS 1, wenn die Heilung es
						   weiter auf <= 0 lassen wuerde: temporaryMod wird um die
						   Differenz auf 1 angepasst (max(1, total + Heilbetrag)),
						   dann greift die bestehende Stabilisierung unten. */
						if (actor.hasCondition?.('dying')) {
							const beforeAttrTotal = Number(actor.system.attributes[flagData.attributeName]?.total ?? 0);
							const afterAttrTotal = beforeAttrTotal + flagData.attributeChange;
							if (afterAttrTotal <= 0) {
								newMod += 1 - afterAttrTotal;
							}
						}
						let linkMod = 'system.attributes.' + flagData.attributeName + '.temporaryMod';
						await actor.update({ [linkMod]: newMod });
						/* Geistform-Paket v1, A1 (RAW Alternativer Schaden): Erreicht
						   die Eigenschaft 0, wird die Lebenskraft des Opfers ver-
						   schlungen - Tod-Karte (Muster des toughnessChange-Tod-
						   Pfads). Nur bei Schadens-Buchung; die Heil-Ausrichtung
						   (Geistform v1 A3) laeuft Richtung 0 und triggert nie.
						   v1.1 (Rudolfs Auswahl 5a Option A): SPIELERCHARAKTERE
						   bekommen NUR die Tod-Karte - KEIN Overlay, KEINE Bedin-
						   gung "Tot"; der SL startet die Todesproben bewusst
						   (RAW "stirbt am Ende der Runde" gilt erst, wenn sie
						   ausfallen). NPCs/Monster sterben sofort wie bisher.
						   v1.2 (Rudolfs Sterbend-Freigabe 02.12., Vault-RAW
						   "Sterbende Charaktere"): SPIELERCHARAKTERE gelten bei
						   Eigenschaft 0 als STERBEND - Bedingung "Sterbend"
						   (Condition "dying", KEIN Overlay, KEINE Bedingung
						   "Tot"), Karte mit Sterbend-Text; die Todesprobe wird
						   je Zug zum Zugbeginn angefordert (updateCombat-Takt),
						   eine Heilung ueber 0 stabilisiert (Revert-Zweig
						   unten). NPCs/Monster sterben sofort wie bisher. */
						if (
							flagData.attributeChange < 0 &&
							(Number(actor.system.attributes[flagData.attributeName]?.total ?? 0) <= 0)
						) {
							const deathName = token?.name ?? actor.name ?? '';
							if (actor.type !== "player") {
								/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
								await ChatMessage.create(applyCardAudience({
									speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
									content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('COMBAT.CHAT_ATTRIBUTE_DRAINED', {
										name: deathName,
										attribute: game.i18n.localize(actor.system.attributes[flagData.attributeName].label),
									})}</p></div></div></div>`,
								}, { actor }));
								await applyDeadOverlay(actor);
							} else {
								/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
								await ChatMessage.create(applyCardAudience({
									speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
									content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('COMBAT.CHAT_ATTRIBUTE_DYING', {
										name: deathName,
										attribute: game.i18n.localize(actor.system.attributes[flagData.attributeName].label),
									})}</p></div></div></div>`,
								}, { actor }));
								await actor.addCondition("dying");
							}
						}
						/* Geistform-Paket v1.2 (Rudolfs C.2-Freigabe 02.12.): Heilungs-
						   Revert - steigt das Eigenschafts-Total durch die Heilung
						   wieder ueber 0, endet der Sterbend-/Tot-Zustand: Bedingung
						   "Sterbend" bzw. "Tot" samt Overlay entfernen, Info-Zeile
						   (CHAT.STABILIZED), Todesproben-Marker zuruecksetzen
						   (Muster des toughnessChange-Heilpfads). Die Mechanik
						   folgt der Heilung fuer SC UND NPC; die SL entscheidet
						   weiterhin erzaehlerisch. */
						if (
							flagData.attributeChange > 0 &&
							(Number(actor.system.attributes[flagData.attributeName]?.total ?? 0) > 0)
						) {
							const healedName = token?.name ?? actor.name ?? '';
							if (actor.hasCondition?.("dying")) {
								await actor.removeCondition("dying");
								if (Number(actor.system.nbrOfFailedDeathRoll ?? 0) > 0) {
									await actor.update({ "system.nbrOfFailedDeathRoll": 0 });
								}
								ui.notifications.info(game.i18n.format("CHAT.STABILIZED", { name: healedName }));
							} else if (actor.hasCondition?.("dead")) {
								await removeDeadOverlay(actor);
								ui.notifications.info(game.i18n.format("CHAT.STABILIZED", { name: healedName }));
							}
						}
					}
					if (flagData.corruptionChange) {
						// Elixier-Automatisierung v1: Klemmung auf 0 - Purpursaft
						// (und jede andere Korruptions-HEILUNG) darf die temporaere
						// Korruption nie negativ machen; bestehende Pfade klemmen
						// ihre Werte bereits an der Quelle (Blackbreath: min mit
						// temporary), das generische Klemmen hier ist damit reine
						// Absicherung ohne Verhaltensaenderung.
						// Elixiere v1.5 (Korruptionsschwellen-Karte): der GM-Apply-
						// Pfad ist der ZWEITE generische Auslieferungspunkt - bei
						// ANSTIEG (nicht bei Heilung) feuert die Karte hier, beim
						// tatsaechlichen Klick (nicht zur Wurfzeit). Deckt
						// Faehigkeiten (freigegebene Kosten), verseuchte Angriffe
						// (Ziel), Heiliges Feld (Mystiker-Kosten), Schwarzatem
						// (Ziel), Selbst-Elixiere und alle kuenftigen flagData-
						// Pfade ab.
						if (flagData.corruptionChange > 0) await checkCorruptionThreshold(actor, flagData.corruptionChange);
						// v2.12 (Gruppe C, Rudolfs Freigabe 15.11.): Meister-Reaktionen
						// (Fegefeuer-Spiegelschaden / Lebensspender-Reduktion) laufen VOR
						// der Buchung - mechanische Näherung für RAW "Korruption durch
						// Kräfte/Artefakte" = jede System-Korruptionsbuchung; außerhalb
						// des Systems bleibt SL-Urteil (siehe applyCorruptionMaster-
						// Reactions, item.js - Rückgabewert = reduzierter Betrag).
						if (flagData.corruptionChange > 0) flagData.corruptionChange = await applyCorruptionMasterReactions(actor, token?.id ?? flagData.tokenId ?? null, flagData.corruptionChange);
						/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.,
						   Fahrtenbuch „NAGENDE-KORRUPTION-KONZEPT FESTGEZIEGT“):
						   Negative Korruptions-Aenderungen senken ZUERST die
						   NAGENDE Korruption (longterm), Ueberhang temporaer,
						   Klemmung 0 (deckt Purpursaft/Elixiere und Meister-
						   Reaktionen ab). Positive Buchungen bleiben unveraendert
						   temporaer. Der von der Nagend-Aenderung nicht aufge-
						   schluckte Rest wandert zurueck in flagData.corruption-
						   Change, damit der Buchungs-Opener unten (Geistform-Spec-
						   Anker) unberuehrt bleibt. */
						if (flagData.corruptionChange < 0) {
							const nagendBefore = Math.max(0, Number(actor.system.health.corruption.longterm ?? 0) || 0);
							if (nagendBefore > 0) {
								const nagendAbsorbed = Math.min(nagendBefore, -flagData.corruptionChange);
								await actor.update({ 'system.health.corruption.longterm': nagendBefore - nagendAbsorbed });
								flagData.corruptionChange += nagendAbsorbed;
							}
						}
						let newCorruption = Math.max(0, actor.system.health.corruption.temporary + flagData.corruptionChange);
						await actor.update({ 'system.health.corruption.temporary': newCorruption });
					}
					// Elixiere v1.5 (Antidot-Regraduierung, Rudolfs Modell "neu
					// wuerfeln fuer niedrigere Stufe - verstrichene Runden"):
					// Elixiere v1.6 (Rudolfs Antidot-Modell, ersetzt das v1.5-
					// Regraduierungs-Geruest): der Rundenschaden eines Gifts ist
					// ein KONSTANTER Wert ueber die Rundenlaufzeit (bei der
					// Anwendung einmal gewuerfelt, dot.fixedDamage). Das Antidot
					// senkt diesen Festwert um 2 Punkte je Antidotstufe
					// (flagData.antidotGrade aus dem Stufen-Select am Item;
					// v1.5-Altbestand antidot 'true' wirkt als Stufe 1); faellt
					// er auf <= 0, ist das Gift gestoppt (Effekt + Symbol weg).
					// Restdauer UNVERAENDERT. Altbestand ohne Festwert
					// (v1.5-Giftstufen oderaeltere Effekte): Festwert hier
					// einmal aus der DoT-Formel festlegen, dann senken. Kein
					// proaktiver Einsatz: ohne liegendes Gift nur Notification.
					if (flagData.poisonAntidot) {
						const poisonEffect = actor.effects.find((e) => e.statuses.has('poison'));
						if (!poisonEffect) {
							ui.notifications.info(game.i18n.format('POISON.ANTIDOT_NO_POISON', { name: token?.name ?? actor.name ?? '' }));
						} else {
							const fd = poisonEffect.getFlag(game.system.id, 'flagData') ?? {};
							const meta = fd.conditionData?.poison ?? {};
							let damage = Number(meta.damage);
							if (!Number.isFinite(damage)) {
								const legacyRoll = await new Roll(String(fd.dot?.formula ?? '').trim() || '1d4').evaluate();
								damage = legacyRoll.total;
							}
							const antidotGrade = Math.max(1, Math.round(Number(flagData.antidotGrade) || 1));
							const reduced = damage - 2 * antidotGrade;
							if (reduced <= 0) {
								await poisonEffect.delete();
								/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
								await ChatMessage.create(applyCardAudience({
									speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
									content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('POISON.ANTIDOT_CURED', { name: token?.name ?? actor.name ?? '' })}</p></div></div></div>`,
								}, { actor }));
							} else {
								await poisonEffect.update({
									[`flags.${game.system.id}.flagData.conditionData.poison`]: {
										damage: reduced,
										formula: String(meta.formula ?? fd.dot?.formula ?? ''),
										rounds: meta.rounds,
										roundsFormula: meta.roundsFormula,
									},
									[`flags.${game.system.id}.flagData.dot.fixedDamage`]: reduced,
								});
								const remainingRounds = Number(fd.durationRounds);
								/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
								await ChatMessage.create(applyCardAudience({
									speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
									content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('POISON.ANTIDOT_REDUCED', { name: token?.name ?? actor.name ?? '', damage: reduced, rounds: Number.isFinite(remainingRounds) ? remainingRounds : 0 })}</p></div></div></div>`,
								}, { actor }));
							}
						}
					}
					if (flagData.addObject == 'blessedshield') {
						await createBlessedShield(actor, flagData.protection);
					}
					// Hymnen-Paket 1.5 (Dornenmantel): Rüstungs-Item des
					// Dornenmantels (createBlessedShield-Precedenz, 1W6 am
					// Mystiker ohne Bewegung, 1W4 bei Bewegung/Verbündete)
					if (flagData.addObject == 'thorncloakarmor') {
						await createThornCloakArmor(actor, flagData.protection);
					}
				}
				await chatItem.unsetFlag(game.system.id, 'applyEffects');
				await chatItem.delete();
				gmApplyInFlight.delete(chatItem.id);
				return;
			});
		}
	}
	const functionStuff = await chatItem.getFlag(game.system.id, 'resistRoll');
	if (functionStuff) {
		const listenArea = html.querySelectorAll('#applyEffect');
		for (const s of listenArea) {
			s.addEventListener('click', async () => {
				let tok = canvas.tokens.objects.children.find((token) => token.id === functionStuff.tokenId);
				let targetToken = canvas.tokens.objects.children.find((token) => token.id === functionStuff.targetData.tokenId);
				if (tok === undefined || targetToken === undefined) {
					ui.notifications.error("Can't find token.");
					return;
				}
				functionStuff.token = tok;
				functionStuff.actor = tok.actor;
				functionStuff.targetData.token = targetToken;
				functionStuff.targetData.actor = targetToken.actor;
				// game.symbaroum.log("from hook: ", functionStuff);
				buildRolls(functionStuff);
				await chatItem.unsetFlag(game.system.id, 'resistRoll');
				return;
			});
		}
	}
	/* Trollsingen-Reroll (Hymnen-Paket v1, Rudolfs Entscheidungen 8+10,
	   Erstbau - Variante a): Taste auf der eigenen Ergebniskarte. Der
	   Klick prueft das Eigentum (GM oder Besitzer des Wirkers), haengt
	   die Token-Referenzen wieder an (resistRoll-Muster) und ruft den
	   item.js-Export trollRerollInvoke - der Konsum der Frequenz (Novize
	   1x/Szene, Adept 1x/Runde, Meister beliebig) erfolgt ERST DORT,
	   dann laeuft der reguläre buildRolls. Das Flag faellt nach dem Klick
	   weg (eine Karte = eine Wiederholung). */
	const trollRerollPayload = await chatItem.getFlag(game.system.id, 'trollReroll');
	if (trollRerollPayload) {
		const listenArea = html.querySelectorAll('#trollRerollButton');
		for (const s of listenArea) {
			s.addEventListener('click', async () => {
				let tok = canvas.tokens.objects.children.find((token) => token.id === trollRerollPayload.tokenId);
				let targetToken = canvas.tokens.objects.children.find((token) => token.id === trollRerollPayload.targetData?.tokenId);
				if (!tok || !targetToken) {
					ui.notifications.error(game.i18n.localize('ERROR.NO_TARGET_SELECTED'));
					return;
				}
				if (!game.user.isGM && !tok.actor?.isOwner) {
					ui.notifications.warn(game.i18n.localize('ERROR.NOT_OWNER'));
					return;
				}
				trollRerollPayload.token = tok;
				trollRerollPayload.actor = tok.actor;
				trollRerollPayload.targetData.token = targetToken;
				trollRerollPayload.targetData.actor = targetToken.actor;
				await chatItem.unsetFlag(game.system.id, 'trollReroll');
				await trollRerollInvoke(trollRerollPayload);
				return;
			});
		}
	}
	/* Kraefte-Paket 1 v1.3: Der v1-Handler zur Illusorischen Korrektur
	   (Reroll-TASTE auf der Ergebniskarte) ist ENTFERNT - die Aktivierung
	   laeuft ab v1.3 direkt nach der Karte ueber den in-process Dialog
	   (openIllusoryCorrectionDialog in item.js, Rudolfs Entscheidung 3);
	   das Karten-Flag 'illusoryReroll' und der Button existieren nicht
	   mehr (combat.hbs-Block ebenfalls entfernt). */
	/* Hymnen-Paket v1: SL-Reset-Karte der 1x/Szene-Verwaltung (dokumen-
	   tierte Szenen-Grenze). GM-only: der Klick loescht hymnMasterScene
	   UND trollRerollScene des Saengers und entfernt die Karte. */
	const trollSceneReset = await chatItem.getFlag(game.system.id, 'trollSceneReset');
	if (trollSceneReset) {
		const listenArea = html.querySelectorAll('#trollSceneResetButton');
		for (const s of listenArea) {
			s.addEventListener('click', async () => {
				if (!game.user.isGM) {
					ui.notifications.warn(game.i18n.localize('ERROR.GM_ONLY'));
					return;
				}
				const resetActor = game.actors.get(trollSceneReset.actorId) ?? canvas.tokens?.objects?.children?.find((t) => t.actor?.id === trollSceneReset.actorId)?.actor;
				if (resetActor) {
					await resetActor.unsetFlag(game.system.id, 'hymnMasterScene');
					await resetActor.unsetFlag(game.system.id, 'trollRerollScene');
					ui.notifications.info(game.i18n.format('POWER_HYMN.SCENE_RESET_DONE', { actorname: resetActor.name }));
				}
				await chatItem.unsetFlag(game.system.id, 'trollSceneReset');
				await chatItem.delete();
				return;
			});
		}
	}
	/* Hymnen-Paket 1.5: Konzentrations-Karte (geflüstert an die SL,
	   Erzeugung im preUpdateActor-Hook) - Probe-Button je andauernder
	   Kraft, "Alle beenden"-Button; EINE verfehlte Probe beendet ALLE
	   andauernden Effekte (Rudolfs Entscheidung). */
	const concentrationCard = await chatItem.getFlag(game.system.id, 'concentrationCard');
	if (concentrationCard) {
		const listenArea = html.querySelectorAll('.conc-probe');
		for (const s of listenArea) {
			s.addEventListener('click', async () => {
				if (!game.user.isGM) {
					ui.notifications.warn(game.i18n.localize('ERROR.GM_ONLY'));
					return;
				}
				const actor = game.actors.get(concentrationCard.actorId) ?? canvas.tokens?.objects?.children?.find((t) => t.actor?.id === concentrationCard.actorId)?.actor;
				if (!actor) {
						return;
				}
				if (s.dataset.mode === 'end') {
					await endAllMaintainedPowers(actor);
					/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
					await ChatMessage.create(applyCardAudience({
						user: game.user.id,
						speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
						content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('CONCENTRATION.ENDED_ALL', { actorname: actor.name })}</p></div></div></div>`,
					}, { actor }));
					await chatItem.delete();
					return;
				}
				const abilityItem = a29FindAbilityItem(actor, s.dataset.ref);
				const label = game.symbaroum.htmlEscape(abilityItem?.name ?? s.dataset.ref);
				const target = Math.max(1, getAttributeValue(actor, 'resolute') - concentrationCard.damage);
				const probe = await new Roll('1d20').evaluate();
				const success = probe.total <= target;
				/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
				await ChatMessage.create(applyCardAudience({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
					rolls: [createRollData([probe])],
					content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${success ? game.i18n.format('CONCENTRATION.PROBE_SUCCESS', { actorname: actor.name, total: probe.total, target: target }) : game.i18n.format('CONCENTRATION.PROBE_FAIL', { actorname: actor.name, total: probe.total, target: target })}</p></div></div></div>`,
				}, { actor }));
				if (!success) {
					await endAllMaintainedPowers(actor);
					await chatItem.delete();
				}
			});
		}
	}
	/* Hymnen-Paket 1.6 (Rudolfs Testrunde v1.5, "Resist-Karte fuer
	   Spieler"): Die Spieler-Karte der Konzentration (Flag concen-
	   trationRequest, Erzeugung postConcentrationCard -> symbcomms.js
	   ConcentrationCard) - der Klick wuerfelt die W20-Probe im Namen
	   des Spielers (W20 <= max(1, Willenskraft - Schaden)), Erfolg
	   laesst die Karte fuer die Proben der uebrigen Kraefte stehen,
	   EIN Misserfolg sendet concentrationFail an den GM-Socket (der
	   aktive GM raeumt endAllMaintainedPowers, Ende-ALLES-Zeile postet
	   der Spieler-Wurf selbst). "Alle beenden" bleibt der GM-Karte
	   vorbehalten (Rudolfs Freigabe 17.11.2026). */
	const concentrationRequest = await chatItem.getFlag(game.system.id, 'concentrationRequest');
	if (concentrationRequest) {
		const listenArea = html.querySelectorAll('.conc-probe');
		for (const s of listenArea) {
			s.addEventListener('click', async () => {
				if (game.user.isGM) return; /* GM nutzt die eigene Fluesterkarte */
				const actor = game.actors.get(concentrationRequest.actorId) ?? canvas.tokens?.objects?.children?.find((t) => t.actor?.id === concentrationRequest.actorId)?.actor;
				if (!actor) {
					return;
				}
				const target = Math.max(1, getAttributeValue(actor, 'resolute') - concentrationRequest.damage);
				const probe = await new Roll('1d20').evaluate();
				const success = probe.total <= target;
				/* Karten-Sichtbarkeit Schritt 2: Zustands-/Ablaufmeldung (SL + Besitzer + Reisegruppe). */
				await ChatMessage.create(applyCardAudience({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name, actor: actor.id }),
					rolls: [createRollData([probe])],
					content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${success ? game.i18n.format('CONCENTRATION.PROBE_SUCCESS', { actorname: actor.name, total: probe.total, target: target }) : game.i18n.format('CONCENTRATION.PROBE_FAIL', { actorname: actor.name, total: probe.total, target: target })}</p></div></div></div>`,
				}, { actor }));
				if (!success) {
					game.socket.emit('system.symbaroum', { type: 'concentrationFail', data: { actorId: actor.id } });
					await chatItem.delete();
				}
			});
		}
	}
	/* MM-Paket 1 v1.1 (Rudolfs Wunsch 1, SC-Widerstandsproben): Anfrage-
	   karte aus mm1SendResistProbe (item.js) bzw. dem symbcomms-MM1-
	   ResistProbe-Branch - der OPFER-BESITZER würfelt die Widerstands-
	   probe je Merkmal SELBST (Klassen-Handler auf .mm1-resist-probe,
	   data-kind; Muster concentrationRequest). Das Ergebnis erscheint
	   als öffentliche Karte mit Wurf-Titel „Wirkung von {Merkmal}" und
	   den bestehenden CHAT_*-Wirkungszeilen des Merkmals; Zustands-
	   Anwendungen (Missgunst, vollständige Lähmung, Säure-DoT) laufen
	   als GM-Anwenden-Karte (createModifyTokenChatButton = emit
	   GMMessage, wird beim GM bearbeitet - auch vom Spieler-Client
	   aufrufbar), reine SL-Hinweise (reaktive Aktionen, Krankheit)
	   als GM-Whisper. Danach gilt die Probe als erledigt: Taste
	   deaktiviert und versteckt, Karte gelöscht, sobald keine offene
	   Probe mehr übrig ist. NSC-Opfer nehmen diesen Fluss bewusst NICHT
	   (kein Besitzer: v1.0-Vollautomatik in item.js). */
	const mm1ResistRequest = await chatItem.getFlag(game.system.id, 'mm1ResistRequest');
	if (mm1ResistRequest) {
		const mm1ProbeButtons = html.querySelectorAll('.mm1-resist-probe');
		for (const s of mm1ProbeButtons) {
			s.addEventListener('click', async () => {
				const probe = (mm1ResistRequest.probes ?? []).find((p) => p.kind === s.dataset?.kind);
				if (!probe) return;
				const victimName = mm1ResistRequest.victimName;
				const target = Number(probe.target);
				const probeRoll = await new Roll('1d20').evaluate();
				const rolls = [probeRoll];
				const lines = [];
				const gmActions = [];
				const gmWhisperLines = [];
				/* Werte-Richtungen bewusst wie in der v1.0-Vollautomatik:
				   Lähmendes Gift: W20 <= Ziel = Missgunst, Meister>Fehl-
				   schlag = 1W8 gelähmt, sonst nur reaktive Aktionen;
				   Infektiös: W20 <= Stärke = widerstanden, sonst
				   Krankheit; Säureblut: W20 <= Verteidigung = wider-
				   standen, sonst Säure-DoT auf dem Angreifer. */
				if (probe.kind === 'paralyzingvenom') {
					if (probeRoll.total <= target) {
						const effectLine = game.i18n.format('TRAIT_PARALYZINGVENOM.CHAT_MISSGUNST', { targetname: victimName, roll: probeRoll.total, target: target });
						lines.push(effectLine);
						gmActions.push({
							tokenId: mm1ResistRequest.tokenId,
							addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'missgunst')),
							turnEnd: true,
							effectDuration: 1,
							conditionData: {},
							label: `${probe.label}: ${effectLine}`,
						});
					} else if (Number(probe.level) >= 3) {
						const roundsRoll = await new Roll('1d8').evaluate();
						rolls.push(roundsRoll);
						const effectLine = game.i18n.format('TRAIT_PARALYZINGVENOM.CHAT_PARALYZED', { targetname: victimName, roll: probeRoll.total, target: target, rounds: roundsRoll.total });
						lines.push(effectLine);
						gmActions.push({
							tokenId: mm1ResistRequest.tokenId,
							addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'paralysis')),
							turnEnd: true,
							effectDuration: roundsRoll.total,
							conditionData: {},
							label: `${probe.label}: ${effectLine}`,
						});
					} else {
						gmWhisperLines.push(game.i18n.format('TRAIT_PARALYZINGVENOM.CHAT_REACTIVE', { targetname: victimName, roll: probeRoll.total, target: target }));
					}
				} else if (probe.kind === 'infectious') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_INFECTIOUS.CHAT_RESISTED', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else {
						const severity = game.i18n.localize('TRAIT_INFECTIOUS.SEVERITY_' + Number(probe.level));
						gmWhisperLines.push(game.i18n.format('TRAIT_INFECTIOUS.CHAT_DISEASE', { targetname: victimName, roll: probeRoll.total, target: target, severity: severity }));
					}
				} else if (probe.kind === 'acidicblood') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_ACIDICBLOOD.CHAT_RESISTED', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else if (probe.alreadyAcid) {
						lines.push(game.i18n.format('TRAIT_ACIDICBLOOD.CHAT_NOTEXTEND', { targetname: victimName }));
					} else {
						const effectLine = game.i18n.format('TRAIT_ACIDICBLOOD.CHAT_APPLIED', { targetname: victimName, damage: probe.dmgText, rounds: probe.rounds });
						lines.push(effectLine);
						gmActions.push({
							tokenId: mm1ResistRequest.tokenId,
							addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'acid')),
							effectDuration: probe.rounds,
							label: `${probe.label}: ${effectLine}`,
							dot: {
								label: 'CONDITION.ACID',
								formula: probe.formula,
								fixedDamage: probe.fixedDamage,
								resource: 'toughness',
								damageType: 'acid',
								stackable: false,
								separateRoll: false,
							},
						});
					}
				}
				/* MM-Paket 2 v1 (Erdrueckende Umarmung, Konzept §3.4): SC-Opfer
				   wuerfelt die Verfangens-Escape-Probe [GW<-PR] selbst - Erfolg
				   = entkommen, Fehlschlag = bind + Griff-Festwert-DoT (ignoriert
				   Ruestung nativ) + Hinweis-Zeile zu den bewussten Grenzen +
				   Befreiungskarte [ST<-ST] (1x pro Runde, SL/Player-Buchung). */
				else if (probe.kind === 'mm2embrace') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_CRUSHINGEMBRACE.CHAT_RESISTED', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else {
						const effectLine = game.i18n.format('TRAIT_CRUSHINGEMBRACE.CHAT_APPLIED', { targetname: victimName, damage: probe.griffDamage });
						lines.push(effectLine);
						gmActions.push({
							tokenId: mm1ResistRequest.tokenId,
							addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'bind')),
							/* MM2 v1.1 (Nachtest 4a): Befreiungsdaten reiten in der
							   bind-Condition mit - die Karte erscheint ERST AM OPFER-
							   ZUGBEGINN (updateCombat-Hook am Dateiende), solange gebunden */
							conditionData: {
								mm2Bind: { source: 'embrace' },
								mm2Liberate: {
									target: probe.liberateTarget,
									source: 'embrace',
									attr: game.i18n.localize('TRAIT_MM2.LIBERATE_ATTR_STRONG'),
								},
								/* Effekte-Tab v1.6 (Paket 2, B7): Widerstands-
								   Snapshot (Staerke des Angreifers, reist seit
								   v1.6 in der Anfrage mit) auf dem bind. */
								probe: { ref: 'strong', value: probe.attackerStrong },
							},
							dot: {
								label: 'TRAIT_CRUSHINGEMBRACE.CHAT_DOT_LABEL',
								fixedDamage: probe.griffDamage,
								resource: 'toughness',
								separateRoll: false,
								stackable: false,
							},
							label: `${probe.label}: ${effectLine}`,
						});
						gmWhisperLines.push(game.i18n.localize('TRAIT_CRUSHINGEMBRACE.CHAT_NOACTION_HINT'));
					}
				}
				/* Konzept Runde 3 Teil A (Greifzunge-Cross-Waffe): SC-Opfer
				   wuerfelt die Zug-Probe [ST<-ST] selbst (Anfragekarte) -
				   Gelingen = herangezogen (adjacent zur Kreatur, Token-
				   Verschiebung wie beim NSC-Pfad), Misslingen = widerstanden.
				   SL-Hinweis bei fehlgeschlagener Automatik-Verschiebung. */
				else if (probe.kind === 'mm2tongue') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_GRAPPLINGTONGUE.CHAT_PULL_RESISTED', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else {
						const victimToken = canvas.tokens?.get(mm1ResistRequest.tokenId) ?? canvas.tokens?.placeables?.find((t) => t.id === mm1ResistRequest.tokenId) ?? null;
						const anchorToken = canvas.tokens?.get(probe.pullerTokenId) ?? canvas.tokens?.placeables?.find((t) => t.id === probe.pullerTokenId) ?? null;
						const moveOk = await mm2PullTokenAdjacent(victimToken, anchorToken);
						/* B1.1: Kreaturname in den Karten (Rudolfs Testrunde,
					   Punkt 14) - Token-Name zuerst, Fallback probe.creatureName
					   (reist seit B1.1 in der Anfrage mit). */
						const pullerName = anchorToken?.name ?? probe.creatureName ?? '';
						lines.push(game.i18n.format(moveOk ? 'TRAIT_GRAPPLINGTONGUE.CHAT_PULLED' : 'TRAIT_GRAPPLINGTONGUE.CHAT_MOVE_MANUAL', { targetname: victimName, creaturename: pullerName }));
					}
				}
				/* Konzept Runde 3 Teil B (Netz-Dualmodell, Commit 2): SC-Opfer
				   wuerfeln die Verfangen-Probe [GW<-SF] der NETZZONE selbst
				   (Betreten oder Rundenbeginn im Netz) - Erfolg = entwischt,
				   Fehlschlag = bind + Verfangen-Missgunst (in Zonen mit
				   conditionData.mm2WebZone: die Missgunst endet automatisch
				   beim Verlassen der Region). Das GM-Paket baut
				   mm2WebEntangleGmActions identisch zum NSC-Pfad (item.js). */
				else if (probe.kind === 'mm2web') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_WEB.CHAT_ESCAPED', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else {
						const caughtLine = game.i18n.format('TRAIT_WEB.CHAT_CAUGHT', { targetname: victimName, roll: probeRoll.total, target: target });
						lines.push(caughtLine);
						const webVictimToken = canvas.tokens?.placeables?.find((t) => t.id === mm1ResistRequest.tokenId);
						const webVictimDoc = webVictimToken?.document ?? null;
						gmActions.push(...mm2WebEntangleGmActions(webVictimDoc ?? { id: mm1ResistRequest.tokenId, name: victimName }, { creatureSF: probe.webSF, creatureName: probe.creatureName ?? '' }, probe.regionId ?? null));
					}
				}
				/* MASTER-BIND v1.2 (Fangend-Weiche, Rudolfs 3a-Freigabe):
				   SC-Opfer wuerfeln die Fessel-Gegenprobe [GW<-PR] selbst
				   (Anfragekarte); Zielwert im OPFER-Modell quick + (10 -
				   accurate), Wurf <= Zielwert = widerstanden, darueber =
				   gefesselt - mathematisch aequivalent zur INLINE-Probe.
				   GM-Paket identisch zum Inline-Pfad (Quellen-Klammer =
				   Waffenname, Befreiungsdaten am Opfer-Zugbeginn); Nah-
				   kampf zusaetzlich die Zu-Boden-Wurf-Karte. */
				else if (probe.kind === 'fangend') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('QUALITY_FANGEND.RESIST_FREE_LINE', { targetname: victimName, roll: probeRoll.total, target: target }));
					} else {
						const boundLine = game.i18n.format('QUALITY_FANGEND.RESIST_BOUND_LINE', { targetname: victimName, weaponname: probe.weaponName ?? '', roll: probeRoll.total, target: target });
						lines.push(boundLine);
						gmActions.push(
							...bindFrameGmActions({
								tokenId: mm1ResistRequest.tokenId,
								victimName,
								source: 'fangend',
								sourceLabel: probe.weaponName ?? '',
								liberate: {
									target: probe.holdTarget,
									source: 'fangend',
									attr: game.i18n.localize('QUALITY_FANGEND.LIBERATE_ATTR'),
									attackerName: probe.attackerName,
									attackerActorId: probe.attackerActorId,
								},
								/* Effekte-Tab v1.6 (Paket 2, B7): Widerstands-
								   Snapshot (Praezision des Angreifers, reist
								   seit v1.6 in der Anfrage mit) auf dem bind. */
								extraBindData: { probe: { ref: 'accurate', value: probe.attackerAccurate } },
								missgunstLine: `${probe.label}: ${game.i18n.format('QUALITY_FANGEND.CHAT_MISSGUNST_LINE', { targetname: victimName })}`,
								labelLine: `${probe.label}: ${boundLine}`,
							})
						);
						/* Nahkampf-Fangend: Zu-Boden-Wurf-Karte wie im Inline-
						   Pfad (Empfaenger SL + Angreifer-Besitzer, Wurf auf
						   dem Klick-Client) */
						if (probe.isMelee) {
							const wurfVictimToken = canvas.tokens?.placeables?.find((t) => t.id === mm1ResistRequest.tokenId) ?? null;
							const wurfVictimActor = wurfVictimToken?.actor ?? null;
							const wurfAttacker = game.actors.get(probe.attackerActorId) ?? canvas.tokens?.placeables?.find((t) => t.actor?.id === probe.attackerActorId)?.actor ?? null;
							if (wurfVictimActor && wurfAttacker) {
								await bindFramePostWurfCard(wurfAttacker, { name: victimName, actor: wurfVictimActor, tokenId: mm1ResistRequest.tokenId }, probe.weaponName ?? '');
							}
						}
					}
				}
				/* MM-Paket 2 v1 (Zerstörer, Konzept §3.7): SC-Opfer wuerfelt die
				   Niedergerungen-Probe [ST<-ST, Robust ±2 je Stufe beidseitig]
				   selbst - Fehlschlag = prone, Adept zusaetzlich 1W6 Meter
				   Rueckschleuderung + Fallschaden (applyFallDamage, Ruestung
				   schuetzt normal) + SL-Verschiebe-Hinweis. */
				else if (probe.kind === 'mm2wrecker') {
					if (probeRoll.total <= target) {
						lines.push(game.i18n.format('TRAIT_WRECKER.CHAT_STOOD', { targetname: victimName, roll: probeRoll.total, target }));
					} else {
						const proneLine = game.i18n.format('TRAIT_WRECKER.CHAT_PRONE_LINE', { targetname: victimName, roll: probeRoll.total, target: target });
						lines.push(proneLine);
						gmActions.push({
							tokenId: mm1ResistRequest.tokenId,
							addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'prone')),
							label: `${probe.label}: ${proneLine}`,
						});
						if (Number(probe.level) >= 2) {
							const distRoll = await new Roll('1d6').evaluate();
							rolls.push(distRoll);
							lines.push(game.i18n.format('TRAIT_WRECKER.CHAT_THROWN', { targetname: victimName, count: distRoll.total }));
							/* MM2 v1.1 (Nachtest 11b/14): kein stiller Fallschaden
							   mehr - gefluesterte SL-Karte mit Dialog-Oeffnen-Taste
							   (Opfer + Fallhoehe vorbefuellt); Zugrichtung zieht der
							   SL manuell am Token (bewusste Grenze) */
							await mm2FallPromptCard(mm1ResistRequest.tokenId, victimName, distRoll.total);
						}
					}
				}
				const title = `<h4>${game.i18n.format('TRAIT_MM1.CHAT_REACTION_TITLE_ONE', { name: probe.label })}</h4>`;
				await ChatMessage.create({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
					rolls: [createRollData(rolls)],
					content: `<div class="symbaroum chat ability"><div class="foreground">${title}<div class="finalTxt">${lines.length > 0 ? lines.map((l) => `<p>${probe.label}: ${l}</p>`).join('') : `<p>${probe.label}: ${game.i18n.format('TRAIT_MM1.PROBE_ROLL_LINE', { targetname: victimName, roll: probeRoll.total, target: target })}</p>`}</div></div></div>`,
				});
				if (gmWhisperLines.length > 0) {
					await ChatMessage.create({
						user: game.user.id,
						speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
						whisper: ChatMessage.getWhisperRecipients('GM'),
						content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt">${gmWhisperLines.map((l) => `<p>${probe.label}: ${l}</p>`).join('')}</div></div></div>`,
					});
				}
				if (gmActions.length > 0) {
					await createModifyTokenChatButton(gmActions);
				}
				/* Probe erledigt: Taste raus, Karte weg, wenn keine offene
				   Probe mehr übrig ist */
				s.disabled = true;
				s.style.display = 'none';
				if (Array.from(mm1ProbeButtons).every((b) => b.disabled)) await chatItem.delete();
			});
		}
	}
	/* ================================================================
	 * EFFEKTE-TAB v1.3 (Rudolfs Testrunde 1, Punkt 3, Freigabe
	 * 30.11.2026): Freigabe-Karte fuer Spieler-Entfernen. Ein Spieler
	 * ohne SL-Recht darf einen Effekt nur abraeumen, wenn er den
	 * Urheber-Aktor besitzt (Ausnahme im player.js-Listener) - sonst
	 * erzeugt sein Entfernen-Klick diese Karte (Whisper an alle GMs,
	 * Flag effectsRemoveRequest). Der GM entscheidet HIER am GM-
	 * Client: Ja = removeCondition am Aktor (deleteActiveEffect-Haken
	 * raeumt Begleitdaten), Nein = Whisper-Absage an den Antragsteller;
	 * danach verschwindet die Karte. Doppelklick-Schutz: decided-Flag
	 * (frisch geholt, nicht aus dem Render-Kontext - zwei GMs koennen
	 * dieselbe Karte offen haben).
	 * ================================================================ */
	const effectsRemoveRequest = await chatItem.getFlag(game.system.id, 'effectsRemoveRequest');
	if (effectsRemoveRequest) {
		const decide = async (approved) => {
			if (!game.user.isGM) return;
			const fresh = await chatItem.getFlag(game.system.id, 'effectsRemoveRequest');
			if (!fresh || fresh.decided) return;
			await chatItem.setFlag(game.system.id, 'effectsRemoveRequest', { ...fresh, decided: true });
			if (approved) {
				const actor = game.actors.get(fresh.actorId) ?? canvas.tokens?.placeables?.find((t) => t.actor?.id === fresh.actorId)?.actor ?? null;
				if (actor) await actor.removeCondition(fresh.statusId);
			} else {
				await ChatMessage.create({
					speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize('DIALOG.SYSTEM_MESSAGE') }),
					whisper: [fresh.requesterUserId],
					content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.format('MODERN.EFFECTS_REMOVE_DENIED', { effectname: fresh.effectName ?? fresh.statusId })}</p></div></div></div>`,
				});
			}
			await chatItem.delete();
		};
		/* MM-5 v1.2: Der Antragsteller sieht die Karte jetzt mit; ohne
		 * SL-Recht ersetzt ein Warte-Hinweis die Entscheidungstasten. */
		if (!game.user.isGM) {
			const buttonRow = html.querySelector('.eff-remove-approve')?.closest('p');
			if (buttonRow) buttonRow.innerHTML = `<i>${game.i18n.localize('MODERN.EFFECTS_REMOVE_WAITING')}</i>`;
		}
		for (const s of html.querySelectorAll('.eff-remove-approve')) {
			s.addEventListener('click', async () => {
				await decide(true);
			});
		}
		for (const s of html.querySelectorAll('.eff-remove-deny')) {
			s.addEventListener('click', async () => {
				await decide(false);
			});
		}
	}
	/* ================================================================
	 * MM-Paket 2 v1 (Rudolfs Baufreigabe 24.11.2026, Konzept Rev. 2):
	 * Karten-Button-Handler der klickbaren Kampfkontroll-Merkmale.
	 * Alle Proben laufen als lokale 1W20-Vergleichswuerfe auf dem
	 * Klick-Client (Opfer-Besitzer oder SL); Zustands-Buchungen
	 * laufen ausnahmslos ueber die GM-Anwenden-Karte (createModify-
	 * TokenChatButton = emit GMMessage, GM wendet an - auch vom
	 * Spieler-Client aufrufbar). 1x pro Runde = SL/Player-Buchung.
	 * ================================================================ */
	/* B1 „Kampftab & Netz" (R4-13/§11.6, M1-Probenmodell): Der Karten-
	 * Handler zum Flag mm2WebShots (je-Token-Geschoss-Buttons) ist
	 * ENTFERNT - die Netz-GESCHOSSE feuern seit B1 ueber die WAFFEN-
	 * ZEILE der Cross-Waffe web (actor.js rollWeapon -> item.js
	 * mm2WebShotsFlow; Munitions-Zaehler bleibt mm2WebThreads am
	 * Kreatur-Token, jetzt MIT counter.round-Pflege beim Runden-Reset,
	 * Fix der v2.0-Befunde 10+11). Alte v2.0-Geschoss-Karten im Chat-
	 * Archiv feuern nichts mehr (ihre Buttons bleiben still). */
	/* Befreiungs-Karte (Netz/Umarmung/Greifklauen): Erfolg entfernt das
	 * bind-Symbol (bei Netz zusaetzlich die Verfangen-Missgunst)
	 * automatisch, Fehlschlag verbleibt im Zustand; ein Klick ver-
	 * braucht die Probe (Taste deaktiviert, 1x pro Runde SL-Buchung). */
	const mm2Liberate = await chatItem.getFlag(game.system.id, 'mm2Liberate');
	if (mm2Liberate) {
		for (const s of html.querySelectorAll('.mm2-liberate-probe')) {
			s.addEventListener('click', async () => {
				if (s.disabled) return;
				const liberateTarget = Number(mm2Liberate.target);
				if (liberateTarget == null || Number.isNaN(liberateTarget)) return;
				s.disabled = true;
				s.style.display = 'none';
				const probeRoll = await new Roll('1d20').evaluate();
				const rolls = [probeRoll];
				const lines = [];
				const gmActions = [];
					const libAttr = mm2Liberate.attr ?? '';
				if (probeRoll.total <= liberateTarget) {
					/* MASTER-BIND Runde 1 (Fangend, liberateRoller "attacker"):
					   Gelingt die ANGREIFER-Halte-Probe [Praezision<-
					   Gewandtheit], haelt die Fessel (KEINE Entfernung);
					   Opfer-Quellen (web/embrace/claws) behalten ihre
					   Semantik: Erfolg = Befreiung. */
					if (mm2Liberate.source === 'fangend') {
						lines.push(game.i18n.format('QUALITY_FANGEND.LIBERATE_HELD', { attackername: mm2Liberate.attackerName ?? '', targetname: mm2Liberate.victimName, roll: probeRoll.total, target: liberateTarget, attr: libAttr }));
					} else {
						lines.push(game.i18n.format('TRAIT_MM2.LIBERATE_SUCCESS', { targetname: mm2Liberate.victimName, roll: probeRoll.total, target: liberateTarget, attr: libAttr }));
						gmActions.push({
							tokenId: mm2Liberate.tokenId,
							removeEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'bind')),
						});
						if (mm2Liberate.source === 'web') {
							gmActions.push({
								tokenId: mm2Liberate.tokenId,
								removeEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'missgunst')),
							});
						}
					}
				} else {
					/* Fangend: Die Halte-Probe scheitert - das Opfer
					   reisst sich frei, bind UND Quellen-Missgunst
					   werden entfernt (RAW: Befreiung durch Kampfaktion). */
					if (mm2Liberate.source === 'fangend') {
						lines.push(game.i18n.format('QUALITY_FANGEND.LIBERATE_FREE', { targetname: mm2Liberate.victimName, roll: probeRoll.total, target: liberateTarget, attr: libAttr }));
						gmActions.push({
							tokenId: mm2Liberate.tokenId,
							removeEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'bind')),
						});
						gmActions.push({
							tokenId: mm2Liberate.tokenId,
							removeEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'missgunst')),
						});
					} else {
						lines.push(game.i18n.format('TRAIT_MM2.LIBERATE_FAIL', { targetname: mm2Liberate.victimName, roll: probeRoll.total, target: liberateTarget, attr: libAttr }));
					}
				}
				const cardTitle = `<h4>${game.i18n.localize('TRAIT_MM2.LIBERATE_CARD_TITLE')}</h4>`;
				await ChatMessage.create({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
					rolls: [createRollData(rolls)],
					content: `<div class="symbaroum chat ability"><div class="foreground">${cardTitle}<div class="finalTxt">${lines.map((l) => `<p>${l}</p>`).join('')}</div></div></div>`,
				});
				if (gmActions.length > 0) {
					await createModifyTokenChatButton(gmActions);
				}
			});
		}
	}
	/* MASTER-BIND-MODELL Runde 1 (Rudolfs Baufreigabe 29.11.2026, Fangend):
	 * Zu-Boden-Wurf-Karte - der Button loest den [ST<-ST]-Wurf des
	 * ANGREIFERS aus (lokaler 1W20-Vergleichswurf auf dem Klick-Client,
	 * MM-Konvention; die Karte geht an GMs + Angreifer-Besitzer).
	 * Erfolg = prone SYMBOL-ONLY via GM-Anwenden-Karte (keine Auswertung
	 * vor der prone-Grundlagen-Runde; kein Aufsteh-Gate, SL-Verant-
	 * wortung); 1 Klick verbraucht die Karte, Kampfaktions-Buchung
	 * SL/Player (RAW: eigene Kampfaktion des Angreifers). */
	const bindFrameWurf = await chatItem.getFlag(game.system.id, 'bindFrameWurf');
	if (bindFrameWurf) {
		for (const s of html.querySelectorAll('.bindframe-wurf-probe')) {
			s.addEventListener('click', async () => {
				if (s.disabled) return;
				const wurfTarget = Number(bindFrameWurf.target);
				if (wurfTarget == null || Number.isNaN(wurfTarget)) return;
				s.disabled = true;
				s.style.display = 'none';
				const probeRoll = await new Roll('1d20').evaluate();
				const lines = [];
				const gmActions = [];
				const qualityLabel = game.i18n.localize('QUALITY.ENSNARING');
				if (probeRoll.total <= wurfTarget) {
					const proneLine = game.i18n.format('QUALITY_FANGEND.WURF_SUCCESS', { targetname: bindFrameWurf.victimName, roll: probeRoll.total, target: wurfTarget });
					lines.push(proneLine);
					gmActions.push({
						tokenId: bindFrameWurf.tokenId,
						addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'prone')),
						label: `${qualityLabel}: ${proneLine}`,
					});
				} else {
					lines.push(game.i18n.format('QUALITY_FANGEND.WURF_FAIL', { targetname: bindFrameWurf.victimName, roll: probeRoll.total, target: wurfTarget }));
				}
				const cardTitle = `<h4>${qualityLabel}: ${game.i18n.localize('QUALITY_FANGEND.WURF_TITLE')}</h4>`;
				await ChatMessage.create({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
					rolls: [createRollData([probeRoll])],
					content: `<div class="symbaroum chat ability"><div class="foreground">${cardTitle}<div class="finalTxt">${lines.map((l) => `<p>${qualityLabel}: ${l}</p>`).join('')}</div></div></div>`,
				});
				if (gmActions.length > 0) {
					await createModifyTokenChatButton(gmActions);
				}
			});
		}
	}
	/* MM2 v1.1 (Rudolfs Nachtest 9b): Die Ausspucken-CHAT-KARTE ist ENTFERNT -
	 * Verschlingens-Opfer (bind source devoured) werden zu Beginn JEDES Zugs
	 * der Kreatur per GM-Rundendialog (updateCombat-Hook am Dateiende)
	 * abgefragt; "Ausspucken" entfernt das Bauch-bind mitsamt des Bauch-DoTs
	 * automatisch, "Im Bauch behalten" fragt in der Folgerunde erneut.
	 */
	/* Rammen (§3.6): SL-Kettendialog - je Ziel-Taste wuerfelt die
	 * Kreatur [ST<-ST, Robust ±2 je Stufe beidseitig]; Fehlschlag des
	 * Opfers = Rammen-Schaden je Stufe (Ruestung schuetzt wie immer,
	 * Feuerseele-Konvention) + prone; ERSTE bestandene Opfer-Probe
	 * stoppt den Amoklauf (Karte + restliche Tasten deaktiviert). */
	const mm2Rampage = await chatItem.getFlag(game.system.id, 'mm2Rampage');
	if (mm2Rampage) {
		const traitsLabel = game.i18n.localize('TRAIT_LABEL.RAMPAGE');
		const rampageButtons = html.querySelectorAll('.mm2-rampage-probe');
		for (const s of rampageButtons) {
			s.addEventListener('click', async () => {
				if (mm2Rampage.stopped || s.disabled) return;
				const victimEntry = (mm2Rampage.victims ?? []).find((v) => v.tokenId === s.dataset?.victim);
				if (!victimEntry) return;
				s.disabled = true;
				s.style.display = 'none';
				const victimToken = canvas.tokens?.placeables?.find((t) => t.id === victimEntry.tokenId);
				const victimActor = victimToken?.actor ?? null;
				if (!victimActor) return;
				/* Ruestung schuetzt wie immer: Charaktere wuerfeln die
				 * Ruestungsformel, NSC ziehen den Festwert ab */
				let armorValue = 0;
				let armorText = '0';
				let armorRoll = null;
				if (victimActor.type === 'player') {
					const protPc = String(victimActor.system?.combat?.protectionPc ?? '0') || '0';
					try {
						armorRoll = await new Roll(protPc).evaluate();
						armorValue = armorRoll.total;
						armorText = protPc;
					} catch (armorError) {
						game.symbaroum.log('MM-Paket 2: Rammen-Ruestungsformel', armorError);
						armorValue = 0;
						armorText = protPc;
					}
				} else {
					armorValue = Number(victimActor.system?.combat?.protectionNpc ?? 0) || 0;
					armorText = String(armorValue);
				}
				const probeRoll = await new Roll('1d20').evaluate();
				const rolls = [probeRoll];
				if (armorRoll) rolls.push(armorRoll);
				const lines = [];
				const gmActions = [];
				if (probeRoll.total > victimEntry.target) {
					/* Opfer besteht die Probe: Amoklauf endet hier */
					lines.push(game.i18n.format('TRAIT_RAMPAGE.CHAT_STOOD', { targetname: victimEntry.name, roll: probeRoll.total, target: victimEntry.target }));
					mm2Rampage.stopped = true;
					for (const other of rampageButtons) {
						other.disabled = true;
						other.style.display = 'none';
					}
					await ChatMessage.create({
						user: game.user.id,
						speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
						whisper: ChatMessage.getWhisperRecipients('GM'),
						content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.i18n.localize('TRAIT_RAMPAGE.STOP_CARD')}</p></div></div></div>`,
					});
				} else {
					const damage = Math.max(0, Number(mm2Rampage.damage) - armorValue);
					lines.push(game.i18n.format('TRAIT_RAMPAGE.CHAT_KNOCKED', { targetname: victimEntry.name, roll: probeRoll.total, target: victimEntry.target }));
					lines.push(game.i18n.format('TRAIT_RAMPAGE.CHAT_DAMAGE_LINE', { targetname: victimEntry.name, damage, armor: armorText }));
					/* MM2 v1.1 (Rudolfs Nachtest 10a): EIN GM-Karten-Eintrag je Opfer
					 * (prone + Schadensbuchung zusammen) statt zwei getrennter Bullets */
					gmActions.push({
						tokenId: victimEntry.tokenId,
						addEffect: foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'prone')),
						...(damage > 0 ? { toughnessChange: -damage } : {}),
						label: `${traitsLabel}: ${game.i18n.format('TRAIT_RAMPAGE.CHAT_DAMAGE_LINE', { targetname: victimEntry.name, damage, armor: armorText })}`,
					});
				}
				const cardTitle = `<h4>${game.i18n.format('TRAIT_MM2.CHAT_REACTION_TITLE_ONE', { name: traitsLabel })}</h4>`;
				await ChatMessage.create({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.user.name }),
					rolls: [createRollData(rolls)],
					content: `<div class="symbaroum chat ability"><div class="foreground">${cardTitle}<div class="finalTxt">${lines.map((l) => `<p>${traitsLabel}: ${l}</p>`).join('')}</div></div></div>`,
				});
				if (gmActions.length > 0) {
					await createModifyTokenChatButton(gmActions);
				}
			});
		}
	}
	/* Blitzschnell (§3.8): Taste der Angriffs-Ergebniskarte oeffnet den
	 * Waffendialog des Angreifers MIT vorangehakter Freier-Angriff-Box
	 * (dialog.js liest ecData.mm2SwiftFA) - aktive Pakete bleiben wie
	 * immer beim Freien Angriff unterdrueckt (RAW "Zusatzangriffe ohne
	 * aktive Faehigkeiten"); keine Rekursion (isSwiftFreeAttack). */
	const mm2SwiftAttack = await chatItem.getFlag(game.system.id, 'mm2SwiftAttack');
	if (mm2SwiftAttack) {
		for (const s of html.querySelectorAll('.mm2-swift-freeattack')) {
			s.addEventListener('click', async () => {
				const token = canvas.tokens?.placeables?.find((t) => t.id === mm2SwiftAttack.tokenId);
				const actor = token?.actor ?? game.actors?.get(mm2SwiftAttack.actorId) ?? null;
				if (!actor) return;
				/* MM2 v1.1 (Nachtest 7/12, TypeError D1): VORBEREITETE Waffe aus
				 * actor.system.weapons - die Flag speichert die Document-Id, das
				 * prepared Objekt traegt dieselbe .id; raw Documents crashen
				 * enhancedAttackRoll */
				let weapon = null;
				const preparedWeapons = actor.system?.weapons ?? [];
				if (mm2SwiftAttack.weaponId) weapon = preparedWeapons.find((w) => w.id === mm2SwiftAttack.weaponId) ?? null;
				if (!weapon) weapon = preparedWeapons.find((w) => w.reference === 'unarmed') ?? null;
				if (!weapon) weapon = preparedWeapons[0] ?? null;
if (!weapon) {
					ui.notifications?.warn(game.i18n.localize('TRAIT_MM2.ERROR_NO_NATURAL_WEAPON'));
					return;
				}
				await actor.enhancedAttackRoll(weapon, { mm2SwiftFA: true, isSwiftFreeAttack: true });
			});
		}
	}
	/* MM2 v1.1 (Rudolfs Nachtest 11b/14): Zerstoerer-Adept-Schleuderung -
	 * gefluesterte SL-Karte mit Oeffnen-Taste fuer den Fallschaden-Dialog
	 * (Opfer + 1W6-Meter vorbefuellt); der Klick oeffnet den Dialog am
	 * GM-Client, die Karte funktioniert deshalb auch dann, wenn sie vom
	 * Spieler-Client ausgeloest wird. */
	const mm2FallPrompt = await chatItem.getFlag(game.system.id, 'mm2FallPrompt');
	if (mm2FallPrompt) {
		for (const s of html.querySelectorAll('.mm2-fall-dialog')) {
			s.addEventListener('click', async () => {
				if (s.disabled) return;
				s.disabled = true;
				await openFallDamageDialog({ tokenId: mm2FallPrompt.tokenId, meter: mm2FallPrompt.meter });
			});
		}
	}
});

// V12 code
Hooks.on('renderPause', (_app, html, options) => {
	html.find('img[src="icons/svg/clockwork.svg"]').attr('src', 'systems/symbaroum/asset/image/head.webp');
});
//V13 Code
Hooks.on('renderGamePause', (_app, html, options) => {
	document.getElementById('pause').innerHTML = `<img src=\"systems/symbaroum/asset/image/head.webp\" class=\"fa-spin\"><figcaption>Davokar Sleeps</figcaption>`;
});

function setup3PartySettings() {
	game.symbaroum.info('In setup3PartySettings');
	if (!game.user.isGM) {
		// Only make changes to system and 3rd party if it is a GM
		return;
	}
	if (game.settings.settings.has('dice-so-nice.enabledSimultaneousRollForMessage')) {
		game.settings.set('dice-so-nice', 'enabledSimultaneousRollForMessage', false);
	}
}
// This sets the css DOM objects we will change with the registered settings
async function setupConfigOptions() {
	// 7.1.9: rewritten for Foundry V14 robustness:
	// - the setting values store image paths relative to the system css
	//   ("url(../asset/...)"), but applied as an INLINE style on :root they
	//   resolve against the page URL, not against the stylesheet, and break.
	//   They are rewritten to root-relative "/systems/symbaroum/asset/..."
	//   which resolves correctly from any base URL.
	// - each setting is applied in its own try/catch, so one broken value
	//   cannot abort the whole loop (which previously left :root with the
	//   flat static fallbacks: black label bars, white inputs).
	const cssVarMap = [
		['--color-charBG', 'switchCharBGColour'],
		['--color-npcBG', 'switchNpcBGColour'],
		['--title-image', 'titleBGChoice'],
		['--title-color', 'switchTitleColour'],
		['--box-editable', 'switchEditableColour'],
		['--box-non-editable', 'switchNoNEditableColour'],
		['--chat-background', 'chatBGChoice'],
	];
	const r = document.querySelector(':root');
	for (const [cssVar, settingKey] of cssVarMap) {
		try {
			let value = game.settings.get('symbaroum', settingKey);
			if (typeof value === 'string') {
				value = value.replace(/url\(\s*['"]?\.\.\/asset\//gi, 'url(/systems/symbaroum/asset/');
				// 7.1.12: the 7.1.10 remap (title.webp -> /ui/denim075.png) is removed.
				// Rudolf verified that the repo's title.webp IS the wanted V13 banner
				// texture - stored settings with title.webp now pass through unchanged.
			}
			r.style.setProperty(cssVar, value);
		} catch (error) {
			game.symbaroum.error(`Could not apply setting "${settingKey}" to css variable "${cssVar}"`, error);
		}
	}
}

// this add new status effect to the foundry list
async function setupStatusEffects() {
	// V14: CONFIG.statusEffects is id-indexed (the old .push() is deprecated) and icon/label are
	// deprecated aliases for img/name - register the custom conditions with their canonical fields
	// so the token HUD status palette picks up their graphics (the V14 palette reads src from img)
	for (const status of game.symbaroum.config.systemConditionEffects) {
		CONFIG.statusEffects[status.id] = {
			...status,
			name: status.name ?? status.label,
			img: status.img ?? status.icon,
		};
	}
	// A35 (Rudolf's test round 2, Befund 10): the core-name Germanization now
	// lives in setupStatusEffectNames() at READY - see the comment there for
	// why this init-time patch of A34-Fix1 could never take effect
}

/* A35 (Rudolf's test round 2, Befund 10): German display names for the CORE
   statuses. The A34-Fix1 attempt ran inside the init hook, where the system's
   de.json translations are NOT loaded yet - localize() returned the raw key,
   the comparison failed and NOTHING was renamed (silently, no error). Now:
   - runs at ready, when all system translations are guaranteed loaded
   - replaces the whole entry object instead of mutating it (some CONFIG
     entries may be immutable), with a per-entry guard - a failed rename
     must never break the status palette
   - the addCondition name belt (actor.js) additionally guarantees German
     names on newly applied conditions even if this patch cannot run at all
   Only the display name changes - ids, icons, hasCondition and both engines
   are untouched; unmapped ids keep the core default, English clients resolve
   the en.json entries to the same English words, and the system's own
   conditions carry their i18n label keys and are skipped. */
async function setupStatusEffectNames() {
	const systemIds = new Set(game.symbaroum.config.systemConditionEffects.map((s) => s.id));
	// A35-Fix (Rudolf's test round, Befund 1): collect every core status that
	// still has no German name key - one console line at ready turns any
	// remaining English palette entry into a pure de/en data addition
	const unmapped = [];
	for (const [id, status] of Object.entries(CONFIG.statusEffects)) {
		if (systemIds.has(id)) continue;
		const key = `SYMBAROUM.STATUS_${id.toUpperCase()}`;
		try {
			const localized = game.i18n.localize(key);
			if (localized && localized !== key) {
				try {
					status.name = localized;
				} catch (err) {
					CONFIG.statusEffects[id] = { ...status, name: localized };
				}
			} else {
				unmapped.push(id);
			}
		} catch (err) {
			game.symbaroum.log(`A35: status name patch failed for '${id}'`, err);
		}
	}
	if (unmapped.length > 0) {
		game.symbaroum.log(`A35-Fix: core statuses without SYMBAROUM.STATUS_* name key (add de/en entries to translate them): ${unmapped.join(', ')}`);
	}
}

async function createBlessedShield(actor, protection = '1d4') {
	let blessedShield = {};
	blessedShield.system = foundry.utils.deepClone(game.model.Item.armor);

	blessedShield.name = game.i18n.localize('POWER_LABEL.BLESSED_SHIELD');
	blessedShield.type = 'armor';
	(blessedShield.img = 'icons/svg/holy-shield.svg'),
		(blessedShield.system.baseProtection = '0'),
		(blessedShield.system.bonusProtection = protection),
		(blessedShield.system.state = 'active');
	blessedShield.flags = {};
	blessedShield.flags[game.system.id] = { blessedshield: true };
	await Item.create(blessedShield, { parent: actor }, { renderSheet: false });
}

/* Hymnen-Paket 1.5 (Dornenmantel): Rüstungs-Item des Dornenmantels
   (Bonusgeschütz-Precedenz): bonusProtection 1W6 (Mystiker, unbewegt)
   bzw. 1W4 (Verbündete / nach Bewegung), Basis 0, aktiv; das Flag
   thorncloakarmor identifiziert das Item für Bewegungs-Abgleich
   (updateToken), A29-Rescan, Meister-Rückschlag-Erkennung und die
   Symbol-Löschung (preDeleteActiveEffect-Hook, Spiegel oben). */
async function createThornCloakArmor(actor, protection = '1d4') {
	let thornCloakArmor = {};
	thornCloakArmor.system = foundry.utils.deepClone(game.model.Item.armor);
	thornCloakArmor.name = game.i18n.localize('POWER_LABEL.THORN_CLOAK');
	thornCloakArmor.type = 'armor';
	thornCloakArmor.img = 'systems/symbaroum/asset/image/powers/thorncloak.svg';
	thornCloakArmor.system.baseProtection = '0';
	thornCloakArmor.system.bonusProtection = protection;
	thornCloakArmor.system.state = 'active';
	thornCloakArmor.flags = {};
	thornCloakArmor.flags[game.system.id] = { thorncloakarmor: true };
	await Item.create(thornCloakArmor, { parent: actor }, { renderSheet: false });
}

async function showReleaseNotes(originalVersion) {
	if (!game.user.isGM) {
		return;
	}
	try {
		const newVer = game.system.version;
		const releaseNoteName = 'Symbaroum System guide EN';
		const releasePackLabel = 'Symbaroum for FVTT system user guides';

		let currentVer = '0';
		let oldReleaseNotes = game.journal.getName(releaseNoteName);
		if (oldReleaseNotes !== undefined && oldReleaseNotes !== null && oldReleaseNotes.getFlag('symbaroum', 'ver') !== undefined) {
			currentVer = oldReleaseNotes.getFlag('symbaroum', 'ver');
		}
		if (newVer === currentVer) {
			// Up to date
			return;
		}

		let newReleasePack = game.packs.find((p) => p.metadata.label === releasePackLabel);
		if (newReleasePack === null || newReleasePack === undefined) {
			let err = 'No pack found for the system guide in this release';
			game.symbaroum.error(err);
			ui.notifications.error(err);
			// This is bad - the symbaroum pack does not exist in the system packages
			return;
		}
		await newReleasePack.getIndex();

		// Foundry VTT V14: the compendium index is not guaranteed to expose entry names,
		// so load the pack documents directly and search there (index stays as fallback).
		let newReleaseNotes;
		try {
			const documents = await newReleasePack.getDocuments();
			newReleaseNotes = documents.find((j) => j.name === releaseNoteName) ?? null;
		} catch (e) {
			game.symbaroum.error('Could not load the system guide pack contents', e);
			newReleaseNotes = null;
		}
		if (newReleaseNotes === null && Array.isArray(newReleasePack.index)) {
			newReleaseNotes = newReleasePack.index.find((j) => j.name === releaseNoteName) ?? null;
		}
		// game.symbaroum.log("Found new release notes in the compendium pack");
		if (newReleaseNotes === undefined || newReleaseNotes === null) {
			// The guide import is optional: log it, but do not spam the user with an error toast
			game.symbaroum.error('No system guide found in this release');
			return;
		}
		const newReleaseNotesId = newReleaseNotes.id ?? newReleaseNotes._id;

		// Don't delete until we have new release Pack
		if (oldReleaseNotes !== null && oldReleaseNotes !== undefined) {
			await oldReleaseNotes.delete();
		}

		await game.journal.importFromCompendium(newReleasePack, newReleaseNotesId, {}, { keepId: true });
		let newReleaseJournal = game.journal.getName(newReleaseNotes.name);

		await newReleaseJournal.setFlag('symbaroum', 'ver', newVer);

		// Show journal
		return newReleaseJournal.sheet.render(true, { sheetMode: 'text' });
		if (originalVersion === '0') {
			// TODO - move to hbs templat or other means for translating
			const message = `<h1>Welcome to your new Symbaroum world</h1>
      If you are new to the system, recommend that you check out the @UUID[JournalEntry.sSZzEbMgSLEclyBL]{system guide} in the journals.
      <br/>We also have a set of tours to help you get started, for @Tour[settings-tour]{settings} and @Tour[acompendium-tour]{compendiums}. `;
			ChatMessage.create({
				speaker: ChatMessage.getSpeaker({ alias: 'Symbaroum' }),
				content: message,
			});
		}
	} catch (error) {
		game.symbaroum.error(error);
	} // end of try
} // end of function

async function setupEmit() {
	game.symbaroum.info('Setting up Symbaroum emit system');
	SymbaroumCommsListener.ready();
}

Hooks.once('i18nInit', function () {
	// Prlocalization of system objects
	preLocalizeConfig();
});

function preLocalizeConfig() {
	const localizeConfigObject = (obj, keys) => {
		for (let o of Object.values(obj)) {
			for (let k of keys) {
				o[k] = game.i18n.localize(o[k]);
				console.log(o[k]);
			}
		}
	};
	localizeConfigObject(game.symbaroum.config.ACTION_TYPES, ['label']);
	localizeConfigObject(game.symbaroum.config.ARMOR_PROTECTION_SELECTION, ['label']);
	localizeConfigObject(game.symbaroum.config.ATTRIBUTE_SELECTION, ['label']);
	localizeConfigObject(game.symbaroum.config.WEAPON_TYPE_SELECTION, ['label']);
}

/* MM-Paket 2 v1 (Rudolfs Baufreigabe 24.11.2026, Konzept Rev. 2):
   Verzoegerte Auflösung am ZUGBEGINN der KREATUR (A34-Nachbarschaft
   zum A28-Tick): scannt alle Szenen-Token auf bind-Conditions, deren
   flagData die ausstehende Verschlingens- (mm2DevourPending) bzw.
   Greifklauen-Zug-Marke (mm2ClawPending) der JETZT aktiven Kreatur
   traegt, und loest die zugehoerige Probe auf (item.js
   mm2ResolveDevourPending / mm2ResolveClawPull - Verschlingen:
   [ST<-ST, Robust ±2 je Stufe beidseitig], Greifklauen: [ST<-ST]).
   Ausserhalb eines Kampfes loest nichts auf (SL manuell via Makro/
   Karte - dokumentierte Grenze, kein Weltzeit-Pendant). */
/* MM2 v1.1 (Rudolfs Nachtest 4a): Bewegungs-Gate - gebundene Tokens
 * duerfen von SPIELERN nicht verschoben werden; der SL bleibt frei
 * (SL-Tokenschieben fuer Zugrichtung/Rueckschleuderung unveraendert
 * moeglich, bewusste Grenze). */
Hooks.on('preUpdateToken', (tokenDoc, changed) => {
	try {
		if (changed?.x === undefined && changed?.y === undefined) return true;
		const actor = tokenDoc?.actor;
		if (!actor?.hasCondition?.('bind')) return true;
		if (game.user.isGM) return true;
		ui.notifications?.warn(game.i18n.format('TRAIT_MM2.BIND_MOVE_BLOCKED', { name: tokenDoc?.name ?? actor.name ?? '' }));
		return false;
	} catch (mm2MoveError) {
		game.symbaroum.log('MM-Paket 2: Bewegungs-Gate', mm2MoveError);
		return true;
	}
});

/* MM2 v1.1 (Rudolfs Nachtest 4a/9b) -> v1.2: ZUGBEGINN-SWEEP - gemeinsamer
   Kern fuer den Kampf-Zugbeginn (updateCombat) und den Weltzeit-Takt
   (updateWorldTime, Punkt 4). creatureActor == null = WELTZEIT-Modus:
   ohne aktiven Kaempfer bedient der Sweep pauschal ALLE betroffenen
   Token der aktiven Szene (dokumentierte Grenze: keine "aktiver
   Kaempfer"-Semantik, Dialogflut moeglich):
   (a) ist der AKTIVE Kampfteilnehmer (Kampf) bzw. JEDES gebundene
       Token (Weltzeit) an Netz/Umarmung/Greifklauen gefesselt (Daten
       in der bind-Condition-FlagData mm2Liberate), erscheint seine
       Befreiungskarte am Zugbeginn;
   (b) verschluckte Opfer (bind source devoured) werden je Runde per
       GM-Dialog ausgespuckt oder im Bauch behalten (Weltzeit: Kreatur
       aus mm2Bind.creatureActorId aufgeloest);
   dazu die v1-Pending-Aufloesungen (Verschlingen-Zug/Greifklauen-Zug;
   Weltzeit: ALLE Marken, Actor-Aufloesung ueber die hinterlegte Id,
   fehlt der Actor still ueberspringen). */
const mm2FindActorById = (actorId) => {
	if (actorId == null) return null;
	return game.actors.get(actorId) ?? canvas.tokens?.placeables?.find((t) => t.actor?.id === actorId)?.actor ?? null;
};

async function mm2TurnStartSweep(creatureActor, combatantTokenId = null) {
	const inCombat = creatureActor != null;
	/* MASTER-BIND Runde 1 (Rudolfs Baufreigabe 29.11.2026): Quelle
	 * „fangend" (Qualitaet Fangend, APG) in beide Sweeps aufgenommen -
	 * liberateRoller "attacker": die Befreiungskarte erreicht zusaetz-
	 * lich die Besitzer des ANGREIFERS (Halte-Probe [Praezision<-
	 * Gewandtheit] laeuft beim Angreifer, Zielwert aus mm2Liberate;
	 * Angreifer-Aufloesung via mm2FindActorById - fehlt der Angreifer,
	 * bleibt es bei GM-Empfaengern, der Kartentext nennt den Namen). */
	/* Wurzelwand v2.3 (roter Testpunkt 7): Quelle „rootwall" aufgenommen -
	 * die Befreiungskarte erscheint je Zugbeginn, solange das Opfer an
	 * der Wand festhaelt (RAW Meister: [Staerke<-Staerke]-Probe, bis sie
	 * gelingt oder die Wand zerstoert oder bewegt wird); Titel aus dem
	 * neuen Rootwall-Schluessel, Hint und Button bleiben die generischen
	 * MM2-Keys, der Karten-Klick-Handler ist quellen-generisch. */
	const mm2LiberateSources = ['web', 'embrace', 'claws', 'fangend', 'rootwall'];
	const mm2LiberateTitleKeys = { web: 'TRAIT_WEB.LIBERATE_TITLE', embrace: 'TRAIT_CRUSHINGEMBRACE.LIBERATE_TITLE', claws: 'TRAIT_PREHENSILECLAWS.LIBERATE_TITLE', fangend: 'QUALITY_FANGEND.LIBERATE_TITLE', rootwall: 'TRAIT_ROOTWALL.LIBERATE_TITLE' };
	const postLiberateCardFor = async (tokenId, actorName, libData) => {
		const isFangend = libData.source === 'fangend';
		const attackerActor = isFangend ? mm2FindActorById(libData.attackerActorId ?? null) : null;
		await mm2PostLiberateCard(tokenId, actorName, {
			target: libData.target,
			source: libData.source,
			attr: libData.attr,
			titleHtml: `<h4>${game.i18n.localize(mm2LiberateTitleKeys[libData.source])}</h4>`,
			hintKey: isFangend ? 'QUALITY_FANGEND.LIBERATE_HINT' : undefined,
			buttonKey: isFangend ? 'QUALITY_FANGEND.LIBERATE_BUTTON' : undefined,
			buttonTarget: isFangend ? libData.target : undefined,
			attackerName: isFangend ? libData.attackerName ?? attackerActor?.name ?? '' : null,
			extraRecipientsActor: attackerActor,
		});
	};
	/* (a) Befreiungskarte(n): Kampf = nur die aktive Kreatur selbst,
	 * Weltzeit = jedes bind-Opfer mit gueltigen mm2Liberate-Daten. */
	try {
		if (inCombat) {
			const creatureBind = creatureActor.hasCondition?.('bind');
			if (creatureBind) {
				const libData = creatureBind.getFlag(game.system.id, 'flagData')?.mm2Liberate;
				if (libData && mm2LiberateSources.includes(libData.source) && libData.target != null) {
					const liberateTokenId = combatantTokenId ?? canvas.tokens?.placeables?.find((t) => t.actor?.id === creatureActor.id)?.id ?? null;
					if (liberateTokenId) {
						await postLiberateCardFor(liberateTokenId, creatureActor.name, libData);
					}
				}
			}
		} else {
			for (const token of canvas.tokens?.placeables ?? []) {
				const tokenActor = token?.actor;
				if (!tokenActor) continue;
				const bind = tokenActor.hasCondition?.('bind');
				if (!bind) continue;
				const libData = bind.getFlag(game.system.id, 'flagData')?.mm2Liberate;
				if (libData && mm2LiberateSources.includes(libData.source) && libData.target != null) {
					await postLiberateCardFor(token.id, tokenActor.name, libData);
				}
			}
		}
	} catch (mm2LiberateError) {
		game.symbaroum.log('MM-Paket 2: Befreiungskarte am Zugbeginn', mm2LiberateError);
	}
	/* (a2) Netzzone-RUNDENTICK (Konzept Runde 3 Teil B, Commit 2): Kampf
	 * = die Zonen der aktiven Kreatur, Weltzeit = alle Netzonen der
	 * angesehenen Szene - je im Netz stehendes Token ohne aktiven
	 * Netz-bind bekommt die Verfangen-Probe erneut. */
	try {
		await mm2WebZoneRoundProbes(inCombat ? creatureActor : null);
	} catch (mm2ZoneError) {
		game.symbaroum.log('MM-Paket 2: Netzzone-Rundentick am Zugbeginn', mm2ZoneError);
	}
	const devouredVictims = [];
	for (const token of canvas.tokens?.placeables ?? []) {
		const tokenActor = token?.actor;
		if (!tokenActor) continue;
		const bind = tokenActor.hasCondition?.('bind');
		if (!bind) continue;
		try {
			const fd = bind.getFlag(game.system.id, 'flagData');
			if (!fd) continue;
			const devourPending = fd.mm2DevourPending;
			if (devourPending && (!inCombat || devourPending.devourerActorId === creatureActor.id)) {
				const devourer = inCombat ? creatureActor : mm2FindActorById(devourPending.devourerActorId);
				if (devourer) await mm2ResolveDevourPending(token, devourer);
			}
			const clawPending = fd.mm2ClawPending;
			if (clawPending && (!inCombat || clawPending.pullerActorId === creatureActor.id)) {
				const puller = inCombat ? creatureActor : mm2FindActorById(clawPending.pullerActorId);
				if (puller) await mm2ResolveClawPull(token, puller);
			}
			/* (b) verschluckte Opfer: Kampf = der aktiven Kreatur, Weltzeit =
			 * JEDES devoured-Opfer (Kreatur aus mm2Bind.creatureActorId). */
			if (fd.mm2Bind?.source === 'devoured') {
				const bindCreatureId = fd.mm2Bind.creatureActorId;
				if (bindCreatureId && (!inCombat || bindCreatureId === creatureActor.id)) {
					const spitCreature = inCombat ? creatureActor : mm2FindActorById(bindCreatureId);
					if (spitCreature) devouredVictims.push({ token, creature: spitCreature });
				}
			}
		} catch (mm2PendingError) {
			game.symbaroum.log('MM-Paket 2: Zugbeginn-Aufloesung', mm2PendingError);
		}
	}
	/* (b) Ausspucken-GM-Rundendialog: je verschlucktem Opfer EIN Dialog;
	 * "Ausspucken" entfernt das Bauch-bind mitsamt des Bauch-DoTs,
	 * "Im Bauch behalten" fragt zu Beginn der naechsten Runde erneut. */
	for (const victim of devouredVictims) {
		const victimToken = victim.token;
		const spitCreature = victim.creature;
		try {
			const victimName = victimToken.name ?? victimToken.actor?.name ?? '';
			const spitAction = await foundry.applications.api.DialogV2.wait({
				window: { title: game.i18n.format('TRAIT_DEVOUR.SPIT_DIALOG_TITLE', { creaturename: spitCreature.name }) },
				classes: ['symb-dialog', 'modern-dialog', 'modern-theme-dark'],
				position: { width: 440 },
				content: `<div class="finalTxt"><p>${game.i18n.format('TRAIT_DEVOUR.SPIT_DIALOG_TEXT', { creaturename: spitCreature.name, targetname: victimName })}</p></div>`,
				buttons: [
					{ action: 'spit', icon: 'fas fa-check', label: game.i18n.localize('TRAIT_DEVOUR.SPIT_DIALOG_YES'), default: true },
					{ action: 'keep', icon: 'fas fa-times', label: game.i18n.localize('TRAIT_DEVOUR.SPIT_DIALOG_NO') },
				],
			});
			if (spitAction === 'spit') {
				await victimToken.actor?.removeCondition('bind');
				await ChatMessage.create({
					user: game.user.id,
					speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize('DIALOG.SYSTEM_MESSAGE') }),
					content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${spitCreature.name}</h4><div class="finalTxt"><p>${game.i18n.format('TRAIT_DEVOUR.SPIT_DONE', { targetname: victimName })}</p></div></div></div>`,
				});
			}
		} catch (mm2SpitError) {
			game.symbaroum.log('MM-Paket 2: Ausspucken-Rundendialog', mm2SpitError);
		}
	}
}

/* MM2 v1.1 (Rudolfs Nachtest 4a/9b): Kampf-Zugbeginn - duenner Wrapper
 * um den gemeinsamen Zugbeginn-Sweep (GM-gated, turn/round-Gate). */
Hooks.on('updateCombat', async (combat, changed) => {
	if (!game.user.isActiveGM) return;
	if (!('turn' in changed) && !('round' in changed)) return;
	const combatant = combat.combatant;
	const creatureActor = combatant?.actor;
	if (!creatureActor) return;
	await mm2TurnStartSweep(creatureActor, combatant?.token?.id ?? null);
});

/* MM2 v1.2 (Rudolfs Freigabe, Punkt 4): WELTZEIT-Anbindung - Befreiungs-
 * karte und Ausspucken-Dialog auch AUSSERHALB des Kampfs, getaktet wie
 * die A28-Weltzeit-Engine (v2.14) ueber dotWorldTimeRoundMinutes (eine
 * Runde Weltzeit = X Minuten, 0 = aus). EINHEITS-TAKT (Rudolfs Freigabe
 * 12.12.): Takt-Nummer aus dem gemeinsamen Mitternachts-Raster
 * (worldTimeRoundIndex, travel.js) im a28DotLastWorldTimeMark-Muster:
 * ein Sweep je Marken-Voranschritt, Rueckwaerts-Klemme wie v2.15.
 * Im aktiven Kampf gewinnt der Zug-Tick des Kampftrackers ("ein Takt,
 * keine zweite Uhr") - stiller Ruecktritt OHNE Markensetzung (erster
 * Schub nach Kampfende); das Kampf-Pendant bedient die aktive Kreatur
 * bereits am Zugbeginn. */
Hooks.on('updateWorldTime', async (worldTime) => {
	if (!game.user.isActiveGM) return;
	/* EINHEITS-TAKT (Rudolfs Freigabe 12.12.): Takt-Nummer aus dem
	   gemeinsamen Mitternachts-Raster; null = Takt aus (Setting 0). */
	const mark = worldTimeRoundIndex(worldTime);
	if (mark === null) return;
	const last = Number(game.settings.get('symbaroum', 'mm2TurnWorldTimeMark')) || 0;
	if (mark < last) {
		game.settings.set('symbaroum', 'mm2TurnWorldTimeMark', mark);
		return;
	}
	if (mark === last) return;
	if (game.combat?.active) return;
	game.settings.set('symbaroum', 'mm2TurnWorldTimeMark', mark);
	try {
		await mm2TurnStartSweep(null);
	} catch (mm2WorldTimeError) {
		game.symbaroum.log('MM-Paket 2: Weltzeit-Zugbeginn-Sweep', mm2WorldTimeError);
	}
});
