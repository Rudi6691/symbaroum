/**
 * ==================================================================
 * S4-Paket „Tag/Reise/Ressourcen" — Reise-Engine, Reisetag-Dialog,
 * Tageskarte & Selbstversorgung (Rudolfs Freigabe „Baue es", 07.11.2026).
 *
 * Konzept: Symbaroum-V14-SegenLasten-S4-Reise-v1-Konzept.md (Drive-ID
 * 1jFKCm4cPtnSMnsFt-Xqeb9-OZvyuHMmv), Basis v14 @ 5489d37. Alle Regeln
 * aus GMG „02.07 Fortbewegung im Davokar": Reisestrecke und -zeit
 * (Tabelle 3.03a), Hunger, Durst. Belastung (A39) wird nur verzahnt.
 *
 * Architektur-Entscheidungen (Kap. 2–5 des Konzepts):
 *  - EIN Master-Setting „Reiseregeln" (Default AUS) + separates Setting
 *    „Rationsverfolgung" (Default AUS = „Endlose Ressourcen", Rudolfs
 *    Runde-1-Wunsch), zur Laufzeit über das GM-Utility-Makro umschaltbar.
 *  - Tageszähler als Actor-Flags flags.symbaroum.travel (kein
 *    template.json, A38-Lernweis), Mitgliedschaft über Aktor-Flag
 *    isMember per Kontextmenü der Akteure-Sidebar (Runde 3: KEIN Ordner).
 *  - Tag-Schlüssel-Vergleich statt Delta-Analyse im updateWorldTime-Hook
 *    (31.10.-Analyse): Rückwärtssprung still, Vorwärtssprung → SL-Dialog
 *    „N Reisetage abschließen?", NIEMALS automatische Abbuchung.
 *  - getTravelGroup() ist die EINZIGE Mitglieder-Quelle (S5-Extension-
 *    Point); die Buchung iteriert über eine abstrakte Verbraucherliste
 *    (Extension Point 2); Buchung bleibt Item-basiert über die
 *    Ressourcen-Registry essensration/wasserration (Extension Point 3).
 *  - Kalender: Core-Zeit-API (game.time.calendar) immer; Mini Calendar
 *    NUR als Feature-Check (api.setTime(1, "dawn") für den
 *    Tagesabschluss, sonst Core-Fallback mit kalenderkonformem
 *    sPerDay — NICHT blind 86400).
 *
 * Die Tag-Helfer (dayKeyOf, secondsPerDay, currentComponents) sind
 * bewusst sauber exportiert — das dokumentierte Folgeprojekt „Ticks
 * außerhalb des Kampftrackers" (Elixier-DoT/Symbol-Dauer) baut auf
 * derselben updateWorldTime/Tag-Schlüssel-Basis auf (Kap. 3).
 */

import { symbDialog } from './symbDialog.js';
import { isModernDialogActive, modernDialogClasses } from './modernSheetConfig.js';
import {
	consumeResource,
	consumeResourceFromItem,
	getItemCount,
	getResourceTotal,
	findResourceItems,
	// S4 v1.3 (Kapazitätsmodell): zentrale Rations-Konstante + Kapazitäts-
	// Helfer aus resources.js (keine zweite Kopie der Kategorien-Liste).
	RATION_CATEGORIES,
	isCapacityRationItem,
	getRationCount,
	getAvailableRations,
} from './resources.js';
import { getEncumbranceData, getWeightCategory, formatGE } from './encumbrance.js';
import { openGiveDialog } from './transfer.js';
import { hasEnduringMarch, hasNightmaresBurden } from './boon.js';
import { prepareRollAttribute } from './dialog.js';
import { createRollData, getOwnerPlayer } from './roll.js';
import { applyCardAudience } from './cardVisibility.js';

const L = (key) => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);
const FLAG_SCOPE = 'symbaroum';

/* ----------------------------------------------------------------
 *  Settings (Registrierung im init-Hook, hooks.js — Reihenfolge dort
 *  direkt unter registerBrewSettings, gleiche Foundry-Einstellungs-
 *  liste wie Ressourcen/Munition/Brauen; Rudolfs Runde-1-Entscheidung
 *  „symbaroumConfig-GM-Seite" = config:true + restricted:true)
 * ---------------------------------------------------------------- */

export function registerTravelSettings() {
	// Master-Schalter der Reiseregeln: schaltet Tageswechsel-Engine,
	// Reisetag-Dialog, Etappenrechner und das Hunger/Durst-Framework
	// frei (die Rations-ABBUCHUNG läuft zusätzlich unter dem eigenen
	// Schalter rationTracking unten).
	game.settings.register('symbaroum', 'travelEnabled', {
		name: 'TRAVEL.SETTING_ENABLED',
		hint: 'TRAVEL.SETTING_ENABLED_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
		restricted: true,
		/* v1.2 (Rudolfs Freigabe 02.12., Baustein b - Punkt 12: Chips bei
		 * ausgeschalteten Reise-Regeln): Setting-Wechsel ziehen die
		 * Reise-Condition-Chips sofort nach (nur aktiver GM) - der
		 * Schalter feuert selbst KEINEN Actor-Update. */
		onChange: syncAllTravelConditionChips,
	});
	// v1.1 (Rudolfs Testrunde P3): „Essensrationen" und „Wasserrationen"
	// GETRENNT verfolgbar — RAW-Nähe 02.07 (frisches Wasser ist meist
	// frei verfügbar, nur Essen muss mitgetragen werden; der separate
	// Wasser-Schalter deckt den SL-Fall „Wasser wird knapp" ab). Das
	// GM-Makro schaltet beide GEMEINSAM um, Feinsteuerung hier.
	game.settings.register('symbaroum', 'foodTrackingEnabled', {
		name: 'TRAVEL.SETTING_FOOD_TRACKING',
		hint: 'TRAVEL.SETTING_FOOD_TRACKING_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
		restricted: true,
		/* v1.2 (Baustein b, Punkt 12): sofortiger Chip-Nachzug. */
		onChange: syncAllTravelConditionChips,
	});
	game.settings.register('symbaroum', 'waterTrackingEnabled', {
		name: 'TRAVEL.SETTING_WATER_TRACKING',
		hint: 'TRAVEL.SETTING_WATER_TRACKING_HINT',
		scope: 'world',
		type: Boolean,
		default: false,
		config: true,
		restricted: true,
		/* v1.2 (Baustein b, Punkt 12): sofortiger Chip-Nachzug. */
		onChange: syncAllTravelConditionChips,
	});
	// S4-v1-Sammelschalter: bleibt als interner Wert registriert
	// (config:false) und wird in setupTravelRuntime EINMALIG auf die
	// beiden neuen Schalter migriert — Bestehende Welten verlieren
	// ihren Zustand nicht.
	game.settings.register('symbaroum', 'rationTracking', {
		scope: 'world',
		type: Boolean,
		default: false,
		config: false,
	});
	game.settings.register('symbaroum', 'travelSplitMigrated', {
		scope: 'world',
		type: Boolean,
		default: false,
		config: false,
	});
	// S4-Sammel-Fix (Rudolfs Freigabe 09.11. „Leg los."): Natürliche
	// Heilung + temporärer Korruptions-Abbau als WELT-Schalter,
	// Default AN (Rudolfs Auswahlrunden-Entscheidung „Beide an"),
	// wirksam nur zusammen mit dem Reise-Master-Schalter.
	game.settings.register('symbaroum', 'naturalHealingEnabled', {
		name: 'TRAVEL.SETTING_NATURAL_HEALING',
		hint: 'TRAVEL.SETTING_NATURAL_HEALING_HINT',
		scope: 'world',
		type: Boolean,
		default: true,
		config: true,
		restricted: true,
	});
	game.settings.register('symbaroum', 'corruptionDecayEnabled', {
		name: 'TRAVEL.SETTING_CORRUPTION_DECAY',
		hint: 'TRAVEL.SETTING_CORRUPTION_DECAY_HINT',
		scope: 'world',
		type: Boolean,
		default: true,
		config: true,
		restricted: true,
	});
	// Interne Zustandswerte (KEINE Foundry-Einstellungsliste, config:false)
	game.settings.register('symbaroum', 'travelLastDayKey', {
		scope: 'world',
		type: String,
		default: '',
		config: false,
	});
	game.settings.register('symbaroum', 'travelLastDayTime', {
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	// S4-Sammel-Fix: LEGACY-Zeitstempel des Korruptions-Abbaus (bis zum
	// Einheits-Takt 12.12.); wird nur noch EINMALIG von der Migration in
	// setupTravelRuntime gelesen, danach fueert corruptionDecayMark.
	game.settings.register('symbaroum', 'travelLastCorruptionTime', {
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	// EINHEITS-TAKT (Rudolfs Freigabe 12.12.): letzte verarbeitete Takt-
	// Nummer (worldTimeRoundIndex) des Korruptions-Abbaus; 0 = noch nie
	// initialisiert (Erstabgleich ohne Sofort-Abbau).
	game.settings.register('symbaroum', 'corruptionDecayMark', {
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	// Letzte Auswahl des Reisetag-Dialogs (JSON-Array von Aktor-Ids)
	game.settings.register('symbaroum', 'travelLastSelection', {
		scope: 'world',
		type: String,
		default: '',
		config: false,
	});
	// Letzte generelle Anwahl Volle/halbe Ration (Kap. 4.2, persistiert)
	game.settings.register('symbaroum', 'travelRationMode', {
		scope: 'world',
		type: String,
		default: 'full',
		choices: { full: 'TRAVEL.RATION_FULL', half: 'TRAVEL.RATION_HALF' },
		config: false,
	});
	// NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12., Fahrtenbuch
	// „NAGENDE-KORRUPTION-KONZEPT FESTGEZIEGT“): interne Zustandswerte der
	// Gebiets-Mechanik (KEINE Foundry-Einstellungsliste, config:false) -
	// Konfiguration und Abbruch laufen EXKLUSIV ueber das GM-Utility-Makro
	// (macro.js nagendCorruption, Dialog-Muster Fallschaden). Anker =
	// Weltzeit bei Aktivierung, erste Probe erst nach vollem Intervall.
	game.settings.register('symbaroum', 'nagendActive', {
		scope: 'world',
		type: Boolean,
		default: false,
		config: false,
	});
	game.settings.register('symbaroum', 'nagendAmount', {
		scope: 'world',
		type: Number,
		default: 1,
		config: false,
	});
	game.settings.register('symbaroum', 'nagendUnit', {
		scope: 'world',
		type: String,
		default: 'day',
		config: false,
	});
	game.settings.register('symbaroum', 'nagendAttribute', {
		scope: 'world',
		type: String,
		default: 'strong',
		config: false,
	});
	// NAGENDE KORRUPTION v1.1 (Punkt 4, Rudolfs Freigabe "Zwei Eigen-
	// schaften zum Widerstehen"): optionale ZWEITE gepruefte Eigen-
	// schaft. RAW-Anker APG A9-1: Wahlmuster "Scharfsinn oder Aufmerk-
	// samkeit - der Charakter entscheidet" (steht im selben Anhang beim
	// Nachbar-Effekt "Verseuchtes Land"). Leer = heutiges Verhalten
	// (eine Eigenschaft); gesetzt = die Karte zeigt beide Zielwerte
	// mit je einer Wuerfel-Taste, gewaehlt wird je Probe-Ausloesung.
	game.settings.register('symbaroum', 'nagendAttribute2', {
		scope: 'world',
		type: String,
		default: '',
		config: false,
	});
	game.settings.register('symbaroum', 'nagendAnchor', {
		scope: 'world',
		type: Number,
		default: 0,
		config: false,
	});
	// Faellige, noch nicht gewuerfelte Proben je SC (Objekt Aktor-Id ->
	// Anzahl; der Abbruch-Dialog zeigt sie als Live-Stand, Abbruch leert
	// sie, die Ausloese-Taste konsumiert sie je SC).
	game.settings.register('symbaroum', 'nagendPending', {
		scope: 'world',
		type: Object,
		default: {},
		config: false,
	});
}

/** Effektiver Master-Schalter der Reiseregeln. */
export function isTravelEnabled() {
	try {
		return !!game.settings.get('symbaroum', 'travelEnabled');
	} catch (err) {
		return false;
	}
}

/** Effektiver Schalter: Essensrationen verfolgen. */
export function isFoodTrackingEnabled() {
	try {
		return isTravelEnabled() && !!game.settings.get('symbaroum', 'foodTrackingEnabled');
	} catch (err) {
		return false;
	}
}

/** Effektiver Schalter: Wasserrationen verfolgen. */
export function isWaterTrackingEnabled() {
	try {
		return isTravelEnabled() && !!game.settings.get('symbaroum', 'waterTrackingEnabled');
	} catch (err) {
		return false;
	}
}

/** S4-Sammel-Fix: Effektiver Schalter „Natürliche Heilung". */
export function isNaturalHealingEnabled() {
	try {
		return isTravelEnabled() && !!game.settings.get('symbaroum', 'naturalHealingEnabled');
	} catch (err) {
		return false;
	}
}

/** S4-Sammel-Fix: Effektiver Schalter „Korruptions-Abbau". */
export function isCorruptionDecayEnabled() {
	try {
		return isTravelEnabled() && !!game.settings.get('symbaroum', 'corruptionDecayEnabled');
	} catch (err) {
		return false;
	}
}

/** Effektiver Schalter der Rationsverfolgung (v1.1: Essen ODER Wasser
 *  aktiv — Schwellen/Gates greifen je Kategorie einzeln). */
export function isRationTrackingEnabled() {
	return isFoodTrackingEnabled() || isWaterTrackingEnabled();
}

/** Kategoriespezifisches Gate (v1.1, P3): Essensration bucht nur bei
 *  aktivem Essen-Schalter, Wasserration nur bei aktivem Wasser-
 *  Schalter; andere Kategorien fallen auf „irgendeine Verfolgung“. */
export function isRationTrackingFor(category) {
	const c = String(category ?? '');
	if (c === 'essensration') return isFoodTrackingEnabled();
	if (c === 'wasserration') return isWaterTrackingEnabled();
	return isRationTrackingEnabled();
}

/* ----------------------------------------------------------------
 *  Tag-Helfer (Kalender, wiederverwendbar für das Folgeprojekt
 *  „Ticks außerhalb des Kampftrackers", Kap. 3 Synergie)
 * ---------------------------------------------------------------- */

/** Aktive Welt-Kalender-Instanz (Core-Zeit-API, kalenderagnostisch). */
export function getWorldCalendar() {
	return game.time?.calendar ?? null;
}

/**
 * Länge eines Tages in Sekunden laut aktivem Kalender — bewusst NICHT
 * blind 86400 (Mini Calendar erlaubt Custom-Kalender; Core-Gregorian
 * liefert hier ebenfalls 86400). Fallback nur bei kaputtem Kalender.
 */
export function secondsPerDay() {
	try {
		const n = getWorldCalendar()?.componentsToTime?.({ day: 1 });
		if (Number.isFinite(n) && n > 0) return n;
	} catch (err) {}
	return 86400;
}

/** Komponenten eines Weltzeit-Stempels (year/month 0-basiert, day =
 *  Tag des Jahres, dayOfMonth — Mini-Calendar-Konvention, identisch
 *  beim Core-Gregorian). null, wenn kein Kalender verfügbar. */
export function currentComponents(worldTime) {
	try {
		const c = getWorldCalendar();
		if (c?.timeToComponents) return c.timeToComponents(Number.isFinite(worldTime) ? worldTime : game.time.worldTime);
	} catch (err) {}
	return null;
}

/** Tag-Schlüssel (Muster Mini-Calendar-Makro: year-month-dayOfMonth). */
export function dayKeyOf(components) {
	if (!components) return null;
	return `${components.year ?? 0}-${components.month ?? 0}-${components.dayOfMonth ?? components.day ?? 0}`;
}

/** Tagesanfang (Mitternacht) in Weltsekunden — modulo sPerDay, robust
 *  für Kalender mit konstanter Tageslänge (Gregorian UND Custom). */
export function dayStartOf(worldTime) {
	const spd = secondsPerDay();
	const t = Number(worldTime) || 0;
	return t - (((t % spd) + spd) % spd);
}

/** EINHEITS-TAKT WELTZEIT (Rudolfs Freigabe 12.12.): verbindliche
 *  Rundenlaenge fuer ALLE Weltzeit-Runden-Verbraucher (Korruptions-
 *  Abbau, A28-DOTs, MM2-Weltzeit, Sterbend-Todesproben, Troll-/
 *  Sturmpfeil-/Objekt-Rundenschluessel). Der Takt startet je
 *  Kalendertag um MITTERNACHT (dayStartOf) und schreitet mit dem
 *  Setting-Intervall dotWorldTimeRoundMinutes (Minuten); das ERSTE
 *  Intervall nach Aktivierung/Setting-Wechsel kann dadurch kuerzer
 *  ausfallen (Rudolf: verschmerzbar), bei Nicht-Teilern von 24 h ist
 *  am Tagesrand entsprechend der letzte Slot kuerzer. Absolute,
 *  monoton steigende Takt-Nummer: TagIndex x Slots je Tag + Tages-
 *  Slot. Rueckwaertssprung (Zeit-Reset) verkleinert die Nummer, die
 *  Verbraucher folgen ihr mit ihrer stillen Klemme (Muster v2.15).
 *  null = Takt aus (Setting 0). */
export function worldTimeRoundIndex(worldTime) {
	const minutes = Math.max(0, Math.round(Number(game.settings.get('symbaroum', 'dotWorldTimeRoundMinutes')) || 0));
	if (minutes <= 0) return null;
	const interval = minutes * 60;
	const t = Math.max(0, Math.floor(Number(worldTime) || 0));
	const spd = secondsPerDay();
	const dayStart = dayStartOf(t);
	const slotsPerDay = Math.max(1, Math.ceil(spd / interval));
	const slot = Math.min(slotsPerDay - 1, Math.floor((t - dayStart) / interval));
	return Math.floor(dayStart / spd) * slotsPerDay + slot;
}

/** WELTZEITABLAUF v1.1 (Rudolfs Freigabe 11.12.2026, Testpunkt 4a):
 *  Wie oft ein Rundeneffekt bei einem Weltzeit-Sprung tickt.
 *  points = verstrichene Weltzeit-Runden am Einheits-Takt (Ablauf-
 *  Punkte, Kampfzeit bereits herausgerechnet); counter = Restlaufzeit
 *  des Effekts (durationRounds bzw. turnEndRounds, null = ohne
 *  Laufzeit). Regeln: mit Laufzeit min(points, counter), damit ein
 *  DOT nie oefter tickt, als er noch Runden hat; OHNE Laufzeit genau
 *  1 (Rudolfs F1a: sonst rechnet ein Reisetag ein Ziel tot). Immer
 *  mindestens 1 Durchlauf je Sweep (Bestandsverhalten bis v1:
 *  Erstabgleich, "erster Schub nach Kampfende", Randfall Zaehler 0). */
export function worldTimeTickPasses(counter, points) {
	const n = Math.max(1, Math.floor(Number(points) || 0));
	if (counter == null) return 1;
	const remaining = Math.floor(Number(counter));
	if (!Number.isFinite(remaining)) return 1;
	return Math.max(1, Math.min(n, remaining));
}

/**
 * Zeitsprung um N Tage: mit Mini Calendar auf Morgengrauen des Zieltags
 * (Lager → Morgengrauen, Rudolfs 31.10.-Wunsch), OHNE Modul Core-
 * Fallback game.time.advance(N × sPerDay) mit kalenderkonformem sPerDay.
 */
export async function advanceTravelDays(days) {
	const n = Math.max(1, Math.round(Number(days) || 1));
	const mc = game.modules.get('wgtgm-mini-calendar');
	if (mc?.active && mc.api?.setTime) {
		try {
			await mc.api.setTime(n, 'dawn');
			return;
		} catch (err) {
			// bewusst weiterfallen: defekte Modul-API darf den
			// Tagesabschluss nicht blockieren
		}
	}
	await game.time.advance(n * secondsPerDay());
}

/* ----------------------------------------------------------------
 *  Actor-Flags: flags.symbaroum.travel (Kap. 2; kein template.json,
 *  A38-Lernweis — Foundry ergänzt fehlende Flags mit undefined, alle
 *  Lesezugriffe laufen über getIntFlag mit 0-Default)
 *
 *  isMember      — Mitgliedschafts-Flag der Reisegruppe (Runde 3)
 *  foodDays      — Reisetage in Folge ohne verzehrte Nahrung (Schwelle 5)
 *  rationDays    — Reisetage in Folge nur auf halber Ration (Schwelle 10)
 *  waterDays     — Reisetage in Folge ohne Wasser (Schwelle 3)
 *  fedToday      — verbleibende Nahrungs-Versorgungstage (Selbst-
 *                  versorgung/Buschwissen; 0 = nichts gebucht)
 *  wateredToday  — verbleibende Wasser-Versorgungstage (analog)
 *  foragedKey    — Tag-Schlüssel des letzten Versorgungswurfs (v1.1,
 *                  P13: 1× je Reisetag je Aktor; Tag-Schlüssel-Vergleich
 *                  statt Reset-Flag, Selbstheilung beim Tageswechsel)
 *  strengthLoss  — akkumulierte Stärke-Verluste scheiternder Hunger-
 *                  Proben (RAW: täglich Stärke-Probe, Fehlschlag −1;
 *                  Stärke 0 = Tod, SL entscheidet — kein Auto-Tod)
 * ---------------------------------------------------------------- */

function getIntFlag(actor, key) {
	const v = actor?.getFlag(FLAG_SCOPE, `travel.${key}`);
	const n = Number(v);
	return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/** Gesamtes Reise-Flag-Objekt eines Aktors (frisch, 0-Defaults). */
export function getTravelFlags(actor) {
	return {
		isMember: !!actor?.getFlag(FLAG_SCOPE, 'travel.isMember'),
		foodDays: getIntFlag(actor, 'foodDays'),
		rationDays: getIntFlag(actor, 'rationDays'),
		waterDays: getIntFlag(actor, 'waterDays'),
		fedToday: getIntFlag(actor, 'fedToday'),
		wateredToday: getIntFlag(actor, 'wateredToday'),
		strengthLoss: getIntFlag(actor, 'strengthLoss'),
		foragedKey: String(actor?.getFlag(FLAG_SCOPE, 'travel.foragedKey') ?? ''),
	};
}

/** Hat der Aktor IRGEND einen Reise-Zähler/Fähnchen stehen? */
export function hasTravelState(actor) {
	const f = getTravelFlags(actor);
	return !!(f.isMember || f.foodDays || f.rationDays || f.waterDays || f.fedToday || f.wateredToday || f.strengthLoss);
}

/** Reisegruppe-Mitgliedschaft umschalten (Kontextmenü Akteure-Sidebar). */
export async function toggleTravelMembership(actor) {
	if (!actor) return;
	const isMember = !!actor.getFlag(FLAG_SCOPE, 'travel.isMember');
	if (isMember) {
		await actor.unsetFlag(FLAG_SCOPE, 'travel.isMember');
		ui.notifications.info(F('TRAVEL.MEMBER_REMOVED', { name: actor.name }));
	} else {
		await actor.setFlag(FLAG_SCOPE, 'travel.isMember', true);
		ui.notifications.info(F('TRAVEL.MEMBER_ADDED', { name: actor.name }));
	}
}

/**
 * EINZIGE Mitglieder-Quelle der Reisegruppe (S5-Extension-Point 1,
 * Kap. 12): v1 = alle Aktoren mit dem isMember-Flag; ohne Flag-Träger
 * greift der Fallback „alle Aktoren mit Spielerbesitz" (31.10.-
 * Analyse, V14-Core hat keine Parties). S5 ergänzt hier nur weitere
 * Quellen (virtuelle Gruppe, optional Campaign-Codex-Gruppen-Journal).
 */
export function getTravelGroup() {
	const members = game.actors.filter((a) => !!a.getFlag(FLAG_SCOPE, 'travel.isMember'));
	if (members.length > 0) return members;
	return game.actors.filter((a) => a.hasPlayerOwner === true);
}

/** Gibt es ÜBERHAUPT Flag-Mitglieder? (für die Vorbelegung im Dialog) */
export function hasFlaggedMembers() {
	return game.actors.some((a) => !!a.getFlag(FLAG_SCOPE, 'travel.isMember'));
}

/**
 * v1.5 (Rudolfs Option A „Token-First“, Testrunde v1.4 Punkt 4): Findet
 * den Spielstein eines Welt-Aktors in der AKTIVEN Szene. Der synthetische
 * Aktor eines unverknüpften Spielsteins meldet dieselbe ID wie der Welt-
 * Aktor (deshalb lief die v1.4-Warnprüfung ins Leere) — verlässlicher
 * Diskriminator ist token.document.actorLink (Muster migration.js).
 */
function findSceneToken(actor) {
	if (!canvas?.tokens?.placeables) return null;
	return canvas.tokens.placeables.find((t) => t.actor?.id === actor.id) ?? null;
}

/**
 * v1.5 (Option A): Löst den Szenen-Vertreter eines Welt-Aktors auf —
 * Spielstein vorhanden: dessen Aktor (verknüpft = identische Daten mit
 * dem Welt-Aktor; unverknüpft = der token-lokale Aktor mit dem SICHT-
 * BAREN Inventar und dem token-lokalen Reise-Status der Einzelaktionen,
 * v1.2 Variante A). Ohne Spielstein: der Welt-Aktor selbst.
 */
function resolveSceneRepresentative(actor) {
	if (!actor) return null;
	return findSceneToken(actor)?.actor ?? actor;
}

/* ----------------------------------------------------------------
 *  Hunger-/Durst-Zustände (Kap. 5.1: nur wenn Master + Rations-
 *  verfolgung aktiv — mit „Endlosen Ressourcen" laufen die Zähler
 *  bewusst nicht)
 * ---------------------------------------------------------------- */

/** Zustands-Berechnung aus den Zählern. */
export function getTravelState(actor) {
	const f = getTravelFlags(actor);
	return {
		foodDays: f.foodDays,
		rationDays: f.rationDays,
		waterDays: f.waterDays,
		strengthLoss: f.strengthLoss,
		// v1.1 (P3): Hunger läuft nur über den Essen-Schalter, Durst nur
		// über den Wasser-Schalter — die Zähler der anderen Art bleiben
		// bewusst stumm („Wasser wird knapp“ ohne Essens-Verfolgung)
		hunger: isFoodTrackingEnabled() && (f.foodDays >= game.symbaroum.config.TRAVEL_HUNGER_DAYS || f.rationDays >= game.symbaroum.config.TRAVEL_RATION_DAYS),
		thirst: isWaterTrackingEnabled() && f.waterDays >= game.symbaroum.config.TRAVEL_THIRST_DAYS,
	};
}

/**
 * Missgunst-Vorbelegung bei Hunger/Durst (Kap. 5.2: „alle Proben mit
 * zwei Chancen zu scheitern" = automatische Missgunst-VORBELEGUNG in
 * JEDEM Würfeldialog, Muster getDeathTestFavour S3: Vorauswahl des
 * Gunst-Radios, manuell änderbar — Rudolf-Präzedenz „nicht verriegeln"
 * — PLUS Hinweiszeile über dem Radio in den Templates). Die Todesprobe
 * ist bewusst NICHT betroffen (eigener Wurfpfad, S3-Entscheid).
 */
export function getTravelTestFavour(actor) {
	if (!isTravelEnabled() || !actor) return { favour: 0, forced: false, labelKey: null };
	const st = getTravelState(actor);
	if (st.hunger && st.thirst) return { favour: -1, forced: true, labelKey: 'TRAVEL.FAVOUR_HINT_BOTH' };
	if (st.hunger) return { favour: -1, forced: true, labelKey: 'TRAVEL.FAVOUR_HINT_HUNGER' };
	if (st.thirst) return { favour: -1, forced: true, labelKey: 'TRAVEL.FAVOUR_HINT_THIRST' };
	return { favour: 0, forced: false, labelKey: null };
}

/**
 * Stärke-Malus des Hungers (Kap. 5.2 Bestätigungspunkt 2: Flag-Helfer
 * statt Attribut-Mutation, Muster getEpilepsyPenalty): −X auf Stärke-
 * Proben/Würfe, angezeigt als Kontextzeile (autoParams). X = akkumulierte
 * Fehlschläge der täglichen Hunger-Proben. Rücksetzung über den
 * Reisetag-Dialog (Zählerzeile) bzw. den Kontextmenü-Eintrag.
 */
export function getHungerPenalty(actor) {
	if (!isTravelEnabled() || !actor) return 0;
	return getIntFlag(actor, 'strengthLoss');
}

/**
 * Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Hunger und Durst
 * zusaetzlich als Condition-Chips im Effekte-Tab und am Token (Muster
 * Sterbend/Gelaehmt, config.js-Registry ids "hungern"/"duersten"). Quelle
 * der Wahrheit bleiben die Reise-Zaehler (getTravelState); diese Sync ist
 * idempotent und NACHZIEHEND: Sie legt fehlende Conditions an und entfernt
 * verwaiste, auch bei abgeschalteten Reise-Regeln bzw. Zaehler-Reset,
 * damit keine Chips uebrig bleiben (kein Early-Return auf isTravelEnabled).
 * Der X-Button im Effekte-Tab ist fuer beide gesperrt (effectsTab.js
 * NON_REMOVABLE_STATUSES); Rueckweg nur ueber die Zaehler bzw. den
 * Regel-Schalter. Aufgerufene Hooks: updateActor/createActor (hooks.js,
 * nur aktiver GM) und seit v1.2 die Setting-Rueckrufe der drei Reise-
 * Schalter (syncAllTravelConditionChips, Baustein b).
 *
 * v1.2 (Rudolfs Freigabe 02.12., Baustein a - Befund 1a: Doppelte
 * Duersten-Chips): Der Hook feuert die Sync OHNE await, und der Tages-
 * abschluss schreibt je Aktor MEHRERE actor.update/unsetFlag in Milli-
 * sekunden-Folge (Reise-Flags, foragedKey, Heilung, Korruptionsabbau).
 * Zwei ueberlappende v1-Laefe sahen beide "keine Condition" (hasCondition),
 * solange createEmbeddedDocuments des ersten Laufs noch nicht angewendet
 * war -> DOPPELTE Effekte mit je Token-Icon. Gegenmittel:
 * (1) REENTRANCY-LOCK je Aktor - waehrend eines Laufs laufen ueber-
 * lappende Aufrufe NUR als Nachlauf-Markierung mit und ziehen GENAU
 * EINMAL nach (jeder Nachlauf liest die Zaehler neu);
 * (2) SELBSTHEILENDE ENTFERNUNG - statt des ERSTEN Treffers werden ALLE
 * Effekte je Condition eingesammelt: bei inaktiv werden ALLE geloescht,
 * bei aktiv bleibt GENAU EINER. Bestands-Duplikate aus der v1-Race raeumt
 * der naechste Sync ab, und Durst-Stillen entfernt alles auf einmal (die
 * Loeschung eines ActiveEffect feuert KEIN updateActor, deshalb darf die
 * Entfernung nie im Einzeltreffer-Muster laufen, Befund 1a).
 *
 * v1.2 (Rudolfs Freigabe 02.12., Baustein c - Wuensche: Tageszahl und
 * Staerke-Abzug im Effekt-Chip): Die Sync haelt einen ZAEHLER-SNAPSHOT
 * im flagData der Conditions aktuell (hungern: travelDays = ROHZAEHLER
 * der schwelle-treibenden Reihe, Muster Sidebar-Chip - Verhungern zaehlt
 * foodDays, Rationierung rationDays - plus travelStrengthLoss = Hunger-
 * Staerke-Malus; duersten: travelDays = waterDays). Rudolfs Entscheidung
 * 02.12.: ROHZAEHLER statt Tage-seit-Schwelle (konsistent mit Reisetag-
 * Dialog und Sidebar). Der Effekte-Tab zeigt den Snapshot als "Tage"/
 * "Staerke"-Chips (effectsTab.js buildEffectKv); das Update ist idempotent
 * - nur bei Abweichung wird geschrieben.
 */
const travelSyncInFlight = new Map();

/** Alle Effekte des Aktors mit der Status-Id (v1.2: ganze Treffermenge
 *  statt hasCondition - das liefert nur den ERSTEN Treffer, Befund 1a). */
function collectStatusEffects(actor, id) {
	const effects = actor?.effects;
	if (!effects || typeof effects.filter !== 'function') return [];
	const filtered = effects.filter((e) => e?.statuses?.has?.(id) === true);
	return Array.isArray(filtered) ? filtered : [...filtered];
}

/** Ein Sync-Durchlauf (Lock/Nachlauf in syncTravelConditionChips). */
async function runTravelConditionSync(actor) {
	const st = getTravelState(actor);
	const cfg = game.symbaroum.config;
	const hungerDays = st.foodDays >= cfg.TRAVEL_HUNGER_DAYS ? st.foodDays : st.rationDays;
	const pairs = [
		['hungern', st.hunger, { travelDays: hungerDays, travelStrengthLoss: st.strengthLoss }],
		['duersten', st.thirst, { travelDays: st.waterDays }],
	];
	for (const [id, active, snapshot] of pairs) {
		const matches = collectStatusEffects(actor, id);
		if (active) {
			/* Genau EINEN behalten: Bestands-Duplikate abraeumen (Befund 1a). */
			for (let i = 1; i < matches.length; i++) await matches[i]?.delete?.();
			const kept = matches[0] ?? null;
			if (!kept) {
				await actor.addCondition?.(id, snapshot);
			} else {
				/* Zaehler-Snapshot idempotent aktuell halten (Baustein c):
				 * Nur bei Abweichung schreiben - kein Schreib-Sturm auf
				 * jedem Actor-Update. */
				const current = kept.getFlag?.('symbaroum', 'flagData') ?? kept?.flagData ?? null;
				if (
					!current ||
					current.travelDays !== snapshot.travelDays ||
					current.travelStrengthLoss !== snapshot.travelStrengthLoss
				) {
					await kept.update?.({ 'flags.symbaroum.flagData': snapshot });
				}
			}
		} else {
			for (const eff of matches) await eff?.delete?.();
		}
	}
}

export async function syncTravelConditionChips(actor) {
	if (!actor) return;
	const key = actor.id ?? actor.uuid ?? 'unknown';
	/* v1.2 Lock je Aktor: Lauf aktiv -> NUR Nachlauf merken; der aktuelle
	 * Lauf zieht nach dem Abschluss GENAU EINMAL nach (Befund 1a-Race). */
	if (travelSyncInFlight.has(key)) {
		travelSyncInFlight.get(key).rerun = true;
		return;
	}
	const entry = { rerun: false };
	travelSyncInFlight.set(key, entry);
	try {
		await runTravelConditionSync(actor);
		if (entry.rerun) {
			entry.rerun = false;
			await runTravelConditionSync(actor);
		}
	} catch (err) {
		console.warn('Symbaroum | Travel: Condition-Chip-Sync fehlgeschlagen:', err);
	} finally {
		travelSyncInFlight.delete(key);
	}
}

/**
 * v1.2 (Rudolfs Freigabe 02.12., Baustein b - Punkt 12: Chips bei aus-
 * geschalteten Reise-Regeln): Ein Welt-Setting-Schalter feuert KEINEN
 * Actor-Update, die Sync blieb uninformiert, bis irgendein Actor-Update
 * lief (Rudolfs v1-Testrunde Punkt 12: Chips verschwanden erst nach
 * "Reise-Status zuruecksetzen"). Foundry ruft Setting-Rueckrufe auf
 * JEDEM Client: Nur der aktive GM zieht nach (Einmal-Ausfuehrung,
 * Muster hooks.js); die Sync selbst bleibt idempotent.
 */
export function syncAllTravelConditionChips() {
	if (!game.user?.isActiveGM) return;
	for (const actor of game.actors ?? []) {
		if (actor?.type === 'player' || actor?.type === 'monster') {
			syncTravelConditionChips(actor);
		}
	}
}

/**
 * Status-Chip-Kontext für die Stammleiste des modernen Aktorblatts
 * (Runde-4-Entscheidung: in v1). v1.2 (Rudolfs Testrunde 2, „Bestand
 * schlägt Zähler“): Die Chips zählen NEUTRAL ab Tag 1 (kein
 * Verschwinden mehr ohne aktiven Zustand) und sitzen zwischen
 * Eigenschaften und Geld. Zeigt der Aktor RATIONS-BESTAND im Inventar,
 * schlägt der Bestands-Chip die Tageszählung — als Button, dessen Klick
 * 1 Ration für den Reisetag abbucht (consumeRationFromCategory, nur
 * Besitzer/GM). Erst ab den Schwellwerten greift das Warn-Styling
 * (active => m-travel-hunger/-thirst). null nur, wenn die Reiseregeln
 * aus sind oder keine Kategorie verfolgt wird (klassische Ansicht
 * bleibt unverändert).
 */
export function getTravelStatusContext(actor) {
	if (!isTravelEnabled() || !actor) return null;
	const st = getTravelState(actor);
	// v1.3 (Rudolfs Meldung A): Versorgt-Zustand am Chip sichtbar —
	// Badge im Template, Marker-Anzahl im Tooltip; ein Klick im
	// Versorgt-Zustand warnt statt zu buchen (consumeRationFromCategory).
	const fl = getTravelFlags(actor);
	const bookable = !!actor.isOwner;
	const foodStock = isFoodTrackingEnabled() ? getResourceTotal(actor, 'essensration') : 0;
	const waterStock = isWaterTrackingEnabled() ? getResourceTotal(actor, 'wasserration') : 0;
	const foodTooltip = F('TRAVEL.CHIP_HUNGER_TOOLTIP', {
		food: st.foodDays,
		ration: st.rationDays,
		loss: st.strengthLoss,
	});
	const waterTooltip = F('TRAVEL.CHIP_THIRST_TOOLTIP', { days: st.waterDays });
	let food = null;
	if (isFoodTrackingEnabled()) {
		const supplied = fl.fedToday > 0;
		const label =
			foodStock > 0
				? F('TRAVEL.CHIP_FOOD_STOCK', { count: foodStock })
				: st.hunger && st.foodDays >= game.symbaroum.config.TRAVEL_HUNGER_DAYS
					? F('TRAVEL.CHIP_HUNGER_STARVING', { days: st.foodDays })
					: st.rationDays > 0
						? F('TRAVEL.CHIP_HUNGER_RATION', { days: st.rationDays })
						: F('TRAVEL.CHIP_FOOD_COUNTING', { days: st.foodDays });
		food = {
			active: st.hunger,
			bookable: bookable && foodStock > 0,
			supplied,
			label,
			tooltip:
				(supplied
					? `${foodTooltip} · ${F('TRAVEL.CHIP_SUPPLIED_TOOLTIP', { count: fl.fedToday })}`
					: foodStock > 0 && bookable
						? `${foodTooltip} · ${L('TRAVEL.CHIP_CONSUME_HINT')}`
						: foodTooltip),
		};
	}
	let water = null;
	if (isWaterTrackingEnabled()) {
		const supplied = fl.wateredToday > 0;
		water = {
			active: st.thirst,
			bookable: bookable && waterStock > 0,
			supplied,
			label:
				waterStock > 0
					? F('TRAVEL.CHIP_WATER_STOCK', { count: waterStock })
					: st.thirst
						? F('TRAVEL.CHIP_THIRST', { days: st.waterDays })
						: F('TRAVEL.CHIP_WATER_COUNTING', { days: st.waterDays }),
			tooltip:
				(supplied
					? `${waterTooltip} · ${F('TRAVEL.CHIP_SUPPLIED_TOOLTIP', { count: fl.wateredToday })}`
					: waterStock > 0 && bookable
						? `${waterTooltip} · ${L('TRAVEL.CHIP_CONSUME_HINT')}`
						: waterTooltip),
		};
	}
	if (!food && !water) return null;
	return { food, water };
}

/* ----------------------------------------------------------------
 *  Versorgungs-Gate (v1.1, P13): 1× je Reisetag je Aktor
 * ---------------------------------------------------------------- */

/** Aktueller Tag-Schlüssel des Versorgungs-Gates (gleiche Konvention
 *  wie die Tageswechsel-Engine; boon.js trägt den Schlüssel selbst —
 *  KEIN Import boon.js → travel.js, nur umgekehrt). */
export function currentTravelDayKey() {
	const comps = currentComponents();
	return comps ? dayKeyOf(comps) : null;
}

/** Hat der Aktor heute bereits einen Versorgungswurf abgelegt? */
export function isForagedToday(actor) {
	const key = currentTravelDayKey();
	return !!key && String(actor?.getFlag(FLAG_SCOPE, 'travel.foragedKey') ?? '') === key;
}

/* ----------------------------------------------------------------
 *  Selbstversorgung der SC (Kap. 5.3, Rudolfs Runde-2-Vorgabe)
 * ---------------------------------------------------------------- */

/* RATION_CATEGORIES kommt seit v1.3 aus resources.js (Import oben) —
 * eine zentrale Definition für Konsum-Pfade und Blatt-Gating. */

/** Kontextmenü-Gate: ist das Item eine Ration? */
export function isRationItem(item) {
	return item?.type === 'equipment' && RATION_CATEGORIES.includes(String(item.system?.resourceCategory ?? ''));
}

/**
 * Kontextmenü „Verzehren — für den Reisetag versorgt": bucht 1 vom
 * eigenen Stapel (consumeResourceFromItem, Behälter/Stapel wie immer),
 * setzt den Tagesvermerk (Versorgungstage ≥ 1) und resettet die
 * eigenen Zähler entsprechend. Wasserration setzt wateredToday/
 * waterDays, Essensration fedToday + foodDays UND rationDays (eine
 * verzehrte Ration zählt als volle Verpflegung).
 */
/** v1.2 (P4, Rudolfs Testrunde 2, Variante A): Reise-Aktionen an
 *  UNVERKNÜPFTEN Spielsteinen (actor.isToken) wirken nur lokal — der
 *  Reisetag bucht den Welt-Aktor. Warn-Toast, die Aktion läuft
 *  trotzdem (bewusst, damit SL/Ad-hoc-NSC nicht blockiert werden). */
function warnUnlinkedToken(actor) {
	if (actor?.isToken) ui.notifications.warn(L('TRAVEL.TOKEN_UNLINKED_WARN'));
}

/** v1.2: Tagesvermerk + Zähler-Reset nach einer verzehrten Ration
 *  (gemeinsame Basis von Kontextmenü „Verzehren“ und Bestands-Chip).
 *  v1.3 (Rudolfs Entscheidung, Meldung B): Der Hunger-Stärke-Malus
 *  (strengthLoss) wird bei einer verzehrten VOLLLEN Essensration
 *  zurückgesetzt — Chip und Kontextmenü buchen immer ganze Rationen.
 *  Wasserration resettet NICHT (Malus ist eine Hunger-Folge); halbe
 *  Ration (nur Tag-Buchung, rationMode half) resettet ebenfalls
 *  nicht (Rudolfs Entscheidung zu v1.3: „bei halber Ration wird der
 *  Stärke-Malus nicht zurückgesetzt“). */
async function applySelfSupply(actor, category, itemName) {
	const flags = getTravelFlags(actor);
	let restored = false;
	if (category === 'wasserration') {
		flags.wateredToday = Math.max(1, flags.wateredToday + 1);
		flags.waterDays = 0;
	} else {
		flags.fedToday = Math.max(1, flags.fedToday + 1);
		flags.foodDays = 0;
		flags.rationDays = 0;
		// v1.3: volle Mahlzeit behebt den Hunger-Malus (RAW schweigt
		// zur Erholung — Rudolfs Auslegung; nur Essen, nicht Wasser)
		if (flags.strengthLoss > 0) {
			flags.strengthLoss = 0;
			restored = true;
		}
	}
	// Flags schreiben (isMember steckt unverändert in flags — Foundry
	// merged Objekt-Keys unter flags.symbaroum.travel, kein Replace;
	// foragedKey bleibt bewusst unangetastet)
	await actor.update({ 'flags.symbaroum.travel': flags });
	ui.notifications.info(F('TRAVEL.SELF_CONSUMED', { name: itemName, actor: actor.name }));
	if (restored) {
		ui.notifications.info(F('TRAVEL.STRENGTH_RESTORED', { name: actor.name }));
	}
}

export async function consumeRationSelfSupply(actor, item) {
	if (!actor || !isRationItem(item)) return;
	// v1.2 (P4): Warnung an unverknüpften Spielsteinen — buchen trotzdem
	warnUnlinkedToken(actor);
	const category = String(item.system.resourceCategory);
	const taken = await consumeResourceFromItem(item, 1);
	if (taken <= 0) {
		ui.notifications.warn(L('TRAVEL.SELF_NO_STOCK'));
		return;
	}
	await applySelfSupply(actor, category, item.name);
}

/**
 * v1.2 („Bestand schlägt Zähler“): Bestands-Chip-Klick am modernen
 * Blatt — bucht 1 Ration der Kategorie vom ERSTEN Stapel mit Bestand
 * ab (Verzehren-Fluss wie das Kontextmenü: consumeResourceFromItem,
 * Tagesvermerk, Zähler-Reset, Toast). Der Chip-Button wird nur bei
 * Besitz + Bestand gerendert (getTravelStatusContext.bookable); das
 * Owner-Gate hier ist die zweite Verteidigungslinie.
 */
export async function consumeRationFromCategory(actor, category) {
	const cat = String(category ?? '');
	if (!actor || !actor.isOwner || !RATION_CATEGORIES.includes(cat)) return;
	// v1.2 (P4): Warnung an unverknüpften Spielsteinen — buchen trotzdem
	warnUnlinkedToken(actor);
	// v1.3 (Rudolfs Meldung A, „Versorgt-Transparenz“): Ist der Akteur
	// für den Reisetag bereits versorgt (Marker aus Chip-Klick oder
	// Kontextmenü „Verzehren“), bucht der Chip-Klick NICHT nochmal —
	// Warn-Toast statt weiterem Marker (kein Marker-Stau mehr, der
	// die Tagesbuchung unsichtbar blockiert).
	const flagsNow = getTravelFlags(actor);
	const alreadySupplied = cat === 'wasserration' ? flagsNow.wateredToday > 0 : flagsNow.fedToday > 0;
	if (alreadySupplied) {
		ui.notifications.warn(F('TRAVEL.SUPPLY_SUPPLIED_WARN', { name: actor.name }));
		return;
	}
	const stock = getResourceTotal(actor, cat);
	if (stock <= 0) {
		ui.notifications.warn(L('TRAVEL.SELF_NO_STOCK'));
		return;
	}
	// v1.3: „Stapel mit Bestand“ = verfügbare Rationen (Kapazitäts-
	// Item: rationCount, einfacher Stapel: Anzahl)
	const stacks = findResourceItems(actor, cat);
	const item = stacks.find((s) => getAvailableRations(s) > 0) ?? null;
	if (!item) {
		ui.notifications.warn(L('TRAVEL.SELF_NO_STOCK'));
		return;
	}
	const taken = await consumeResourceFromItem(item, 1);
	if (taken <= 0) {
		ui.notifications.warn(L('TRAVEL.SELF_NO_STOCK'));
		return;
	}
	await applySelfSupply(actor, cat, item.name);
}

/** Kontextmenü „Reise-Status zurücksetzen": eigene Zähler/Vermerke
 *  OHNE Buchung auf 0 (SL-Vertrauen: Rollenspiel-Mahlzeiten, Gruppen-
 *  vorräte außerhalb des Inventars). isMember bleibt stehen. */
export async function resetTravelStatus(actor) {
	if (!actor) return;
	// v1.2 (P4): Warnung an unverknüpften Spielsteinen — Reset läuft trotzdem
	warnUnlinkedToken(actor);
	await actor.update({
		'flags.symbaroum.travel': {
			isMember: !!actor.getFlag(FLAG_SCOPE, 'travel.isMember'),
			foodDays: 0,
			rationDays: 0,
			waterDays: 0,
			fedToday: 0,
			wateredToday: 0,
			strengthLoss: 0,
		},
	});
	ui.notifications.info(F('TRAVEL.SELF_RESET', { name: actor.name }));
}

/* ----------------------------------------------------------------
 *  Tageswechsel-Engine (updateWorldTime-Hook, Kap. 3)
 * ---------------------------------------------------------------- */

/**
 * S4-Sammel-Fix (Teil 3): Temporäre Korruption abbauen — je 15 Minuten
 *  Weltzeit −1 Punkt temporäre Korruption bei allen Reisegruppen-
 * Mitgliedern, AUSSERHALB von Kämpfen. Aktiver Kampf pausiert den
 * Abbau OHNE Nachholung (Rudolfs Entscheidung). Große Zeitsprünge
 * (z. B. Reisetag-Schub auf Morgengrauen) sammeln automatisch alle
 * vergangenen Intervalle — temporäre Korruption erreicht dabei
 * vollständig 0 (Komplettabbau). Geflüsterte Infokarte je Mitglied
 * erst, wenn die temporäre Korruption AUF 0 fällt (an Spieler-Besitzer
 * + GM; NSC ohne Besitzer nur GM). corr.value wird in actor.js
 * _getCorruptionValues aus temporary + longterm + permanent abgeleitet.
 */
async function handleCorruptionDecay(worldTime) {
	if (!isCorruptionDecayEnabled()) return;
	/* EINHEITS-TAKT WELTZEIT (Rudolfs Freigabe 12.12.): Der Abbau tickt
	   auf dem GEMEINSAMEN Weltzeit-Raster (worldTimeRoundIndex: Takt
	   startet je Kalendertag um Mitternacht, Schrittweite = Setting
	   dotWorldTimeRoundMinutes in Minuten) statt der festen 900 s.
	   Bewusste Folge der Einheitstack-Entscheidung: Setting 0 (Takt
	   aus) = KEIN Korruptions-Abbau ueber Weltzeit; der An/Aus-
	   Schalter corruptionDecayEnabled bleibt davon unberuehrt. */
	const index = worldTimeRoundIndex(worldTime);
	if (index === null) return;
	const lastMark = Number(game.settings.get('symbaroum', 'corruptionDecayMark')) || 0;
	if (game.combat?.active) {
		// Kampf: Abbau pausieren, verstrichene Takte NICHT nachholen
		if (index !== lastMark) game.settings.set('symbaroum', 'corruptionDecayMark', index);
		return;
	}
	if (lastMark <= 0) {
		// Erstabgleich: Referenztakt setzen, noch nichts abbauen
		game.settings.set('symbaroum', 'corruptionDecayMark', index);
		return;
	}
	if (index < lastMark) {
		// Rückwärtssprung: Referenz still nachführen, nichts zurückbuchen
		game.settings.set('symbaroum', 'corruptionDecayMark', index);
		return;
	}
	// Nur volle Takte zählen: das Raster selbst erhält das Restintervall
	const points = index - lastMark;
	if (points <= 0) return;
	game.settings.set('symbaroum', 'corruptionDecayMark', index);
	for (const actor of getTravelGroup()) {
		const temporary = Number(actor.system?.health?.corruption?.temporary);
		if (!Number.isFinite(temporary)) continue;
		const longterm = Math.max(0, Number(actor.system?.health?.corruption?.longterm ?? 0) || 0);
		/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.):
		 * waehrend AKTIV heilt unveraendert nur die TEMPORAERE Korruption
		 * (die Punkte verbleiben im Gebiet im Koerper, RAW). NACH Ab-
		 * schaltung („Gebiet verlassen“) drainen die 15-Minuten-Intervalle
		 * ZUERST Nagend, Ueberhang temporaer - der Drain haengt am Setting
		 * „Korruptions-Abbau“ (corruptionDecayEnabled), Klartext-Karte
		 * (Muster TRAVEL.CARD_CORRUPTION_CLEAR), wenn der Nagend-Anteil
		 * auf 0 faellt. */
		if (!isNagendActive() && longterm > 0) {
			const pool = Math.max(0, temporary) + longterm;
			const reduction = Math.min(points, pool);
			if (reduction <= 0) continue;
			const fromLongterm = Math.min(longterm, reduction);
			const newLongterm = longterm - fromLongterm;
			const newTemporary = Math.max(0, temporary) - (reduction - fromLongterm);
			await actor.update({
				'system.health.corruption.longterm': newLongterm,
				'system.health.corruption.temporary': newTemporary,
			});
			if (newLongterm === 0) {
				await postWhisperSystemCard(F('TRAVEL.CARD_NAGEND_CLEAR', { name: actor.name }), actor);
			}
			if (temporary > 0 && newTemporary === 0) {
				await postWhisperSystemCard(F('TRAVEL.CARD_CORRUPTION_CLEAR', { name: actor.name }), actor);
			}
			continue;
		}
		if (temporary <= 0) continue;
		const reduction = Math.min(points, temporary);
		if (reduction <= 0) continue;
		const newTemporary = temporary - reduction;
		await actor.update({ 'system.health.corruption.temporary': newTemporary });
		if (newTemporary === 0) {
			await postWhisperSystemCard(F('TRAVEL.CARD_CORRUPTION_CLEAR', { name: actor.name }), actor);
		}
	}
}

/** Geflüsterte Systemkarte (S4-Sammel-Fix): an Spieler-Besitzer des
 *  Aktors UND alle aktiven GMs (dedupliziert); ohne Besitzer nur GM.
 *  Muster postSystemCard, aber rollMode-unabhängig immer geflüstert. */
async function postWhisperSystemCard(text, actor) {
	const content = `<div class="symbaroum chat roll">
		<div class="foreground">
			<h3>${L('TRAVEL.SYSTEM_ALIAS')}</h3>
			${actor ? `<img class="portrait" src="${actor.img}"/>` : ''}
			<p>${text}</p>
		</div>
	</div>`;
	const targets = new Map();
	for (const user of game.users) {
		if (user.active && user.isGM) targets.set(user.id, user.id);
	}
	if (actor) {
		const owners = await getOwnerPlayer(actor);
		for (const user of owners) targets.set(user.id, user.id);
	}
	if (targets.size === 0) targets.set(game.user.id, game.user.id);
	await ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: L('TRAVEL.SYSTEM_ALIAS') }),
		content,
		whisper: [...targets.values()],
	});
}

/* ----------------------------------------------------------------
 *  NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12., Fahrten-
 *  buch „NAGENDE-KORRUPTION-KONZEPT FESTGEZIEGT“)
 * ---------------------------------------------------------------- */

/* Einheiten in Sekunden Weltzeit (Deutung im Auslieferungsdoc: kalender-
 * unabhaengig fix, Monat = 30 Tage, Jahr = 365 Tage). */
const NAGEND_UNIT_SECONDS = { hour: 3600, day: 86400, week: 604800, month: 2592000, year: 31536000 };

/** Effektiver Schalter der Gebiets-Mechanik (GM-Makro setzt ihn). */
export function isNagendActive() {
	try {
		return !!game.settings.get('symbaroum', 'nagendActive');
	} catch (err) {
		return false;
	}
}

/** Formatierter Konfigurations-Stand „{amount} {unit} · {attribute}“
 *  (Makro-Name im AKTIV-Zustand, Abbruch-Dialog, Session-Reminder). */
export function nagendConfigLabel() {
	const amount = Math.max(1, Math.round(Number(game.settings.get('symbaroum', 'nagendAmount')) || 1));
	const unit = game.settings.get('symbaroum', 'nagendUnit') ?? 'day';
	const attribute = game.settings.get('symbaroum', 'nagendAttribute') ?? 'strong';
	const unitKey = {
		hour: 'NAGEND.UNIT_HOUR',
		day: 'NAGEND.UNIT_DAY',
		week: 'NAGEND.UNIT_WEEK',
		month: 'NAGEND.UNIT_MONTH',
		year: 'NAGEND.UNIT_YEAR',
	}[unit] ?? 'NAGEND.UNIT_DAY';
	const attrKey = game.symbaroum.config?.attributeLabels?.[attribute] ?? null;
	const attrLabel = attrKey ? L(attrKey) : attribute;
	/* v1.1 (Punkt 4): zweite Eigenschaft im Label ("A oder B"), nur wenn
	 * gesetzt (leer = heutiges Verhalten mit einer Eigenschaft). */
	const attribute2 = game.settings.get('symbaroum', 'nagendAttribute2') ?? '';
	if (attribute2) {
		const attr2Key = game.symbaroum.config?.attributeLabels?.[attribute2] ?? null;
		const attr2Label = attr2Key ? L(attr2Key) : attribute2;
		return `${amount} ${L(unitKey)} · ${attrLabel} oder ${attr2Label}`;
	}
	return `${amount} ${L(unitKey)} · ${attrLabel}`;
}

/** Lokalisiertes Eigenschafts-Label (v1.1: optionale Ref-Parameterin,
 *  Default die erste gepruefte Eigenschaft). */
function nagendAttributeLabel(ref) {
	const attribute = ref || (game.settings.get('symbaroum', 'nagendAttribute') ?? 'strong');
	const attrKey = game.symbaroum.config?.attributeLabels?.[attribute] ?? null;
	return attrKey ? L(attrKey) : attribute;
}

/** Faellige Proben je SC (Kopie - nie die Setting-Referenz selbst mutieren). */
export function getNagendPending() {
	const raw = game.settings.get('symbaroum', 'nagendPending');
	return raw && typeof raw === 'object' ? raw : {};
}

/** Geflüsterte Karte „Nagende Korruption“: an Spieler-Besitzer des Aktors
 *  UND alle aktiven GMs (Muster postWhisperSystemCard-Zielgruppe). */
async function nagendWhisperTargets(actor) {
	const targets = new Map();
	for (const user of game.users) {
		if (user.active && user.isGM) targets.set(user.id, user.id);
	}
	if (actor) {
		for (const user of await getOwnerPlayer(actor)) targets.set(user.id, user.id);
	}
	if (targets.size === 0) targets.set(game.user.id, game.user.id);
	return [...targets.values()];
}

/** Probe-Aufforderungs-Karte je SC je Sweep (Muster Befreiungs-/Sterbend-
 *  Karte): Eigenschaft + Zielwert + Ausloese-Taste; die Karte bleibt
 *  klickbar, die faelligen Proben zaehlt zentral die nagendPending-Map. */
async function postNagendProbeCard(actor, pendingTotal) {
	const attribute = game.settings.get('symbaroum', 'nagendAttribute') ?? 'strong';
	const attrTotal = Number(actor.system?.attributes?.[attribute]?.total ?? 0) || 0;
	/* v1.1 (Punkt 4): zweite Eigenschaft gesetzt = Karte mit BEIDEN
	 * Zielwerten, je Zeile eine eigene Wuerfel-Taste (Wahl je Probe-
	 * Ausloesung, RAW "der Charakter entscheidet"); leer = heutige
	 * Ein-Eigenschaften-Karte. Gleiche Eigenschaft doppelt gewaehlt =
	 * still die Ein-Eigenschaften-Karte (keine sinnlose Doppel-Taste). */
	const attribute2 = game.settings.get('symbaroum', 'nagendAttribute2') ?? '';
	const attr2Total = attribute2 ? Number(actor.system?.attributes?.[attribute2]?.total ?? 0) || 0 : 0;
	const dual = !!attribute2 && attribute2 !== attribute;
	const content = dual
		? `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${F('NAGEND.CARD_REQUEST_CHOOSE', { name: actor.name, count: pendingTotal })}</p><p>${F('NAGEND.CARD_TARGET_LINE', { attribute: nagendAttributeLabel(), target: attrTotal })} <button class="nagend-probe" data-nagend-probe="${actor.id}" data-nagend-attr="${attribute}">${L('NAGEND.CARD_BUTTON')}</button></p><p>${F('NAGEND.CARD_TARGET_LINE', { attribute: nagendAttributeLabel(attribute2), target: attr2Total })} <button class="nagend-probe" data-nagend-probe="${actor.id}" data-nagend-attr="${attribute2}">${L('NAGEND.CARD_BUTTON')}</button></p></div></div></div>`
		: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${F('NAGEND.CARD_REQUEST', {
				name: actor.name,
				count: pendingTotal,
				attribute: nagendAttributeLabel(),
				target: attrTotal,
			})}</p><p><button class="nagend-probe" data-nagend-probe="${actor.id}">${L('NAGEND.CARD_BUTTON')}</button></p></div></div></div>`;
	await ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: L('NAGEND.CARD_ALIAS'), actor: actor.id }),
		content,
		whisper: await nagendWhisperTargets(actor),
		flags: { [FLAG_SCOPE]: { nagendCard: true } },
	});
}

/** Ausloese-Taste der Probe-Karte: wuerfelt je faelligem Intervall EINE
 *  eigene Probe 1W20 <= Eigenschafts-Total (inkl. Modifikatoren, d. h.
 *  attributes[x].total); INTERVALLSDECKEL: max 1 Punkt je vollendetem
 *  Intervall (eine Probe je Intervall, RAW-Verallgemeinerung). Misserfolg
 *  = +1 NAGEND (longterm), SCHWELLEN-KARTE feuert (checkCorruption-
 *  Threshold, Muster GM-Apply-Pfad). Besitzer ODER GM duerfen wuerfeln. */
export async function rollNagendProbes(actor, attributeRef) {
	if (!actor) return;
	const pending = { ...getNagendPending() };
	const count = Number(pending[actor.id]) || 0;
	if (count <= 0) {
		ui.notifications.info(L('NAGEND.NOTIFY_NO_PENDING'));
		return;
	}
	/* Sofort konsumieren (Doppelklick-Guard, Muster gm-apply-guard): die
	 * Karte bleibt klickbar, ein Zweitklick findet keine faelligen
	 * Proben mehr und meldet still ueber die Notification. */
	pending[actor.id] = 0;
	await game.settings.set('symbaroum', 'nagendPending', pending);
	/* v1.1 (Punkt 4): gewaehlte Eigenschaft (data-nagend-attr der Karte),
	 * Rueckfall die erste gepruefte Eigenschaft; der Wurf-Schwarm nutzt
	 * EINheitlich die gewaehlte Eigenschaft (Wahl je Ausloesung). */
	const attribute = attributeRef || (game.settings.get('symbaroum', 'nagendAttribute') ?? 'strong');
	const attrTotal = Number(actor.system?.attributes?.[attribute]?.total ?? 0) || 0;
	const lines = [];
	let failures = 0;
	for (let i = 0; i < count; i++) {
		const roll = await new Roll('1d20').evaluate();
		const success = roll.total <= attrTotal;
		if (!success) failures++;
		lines.push(
			F(success ? 'NAGEND.CARD_RESULT_SUCCESS' : 'NAGEND.CARD_RESULT_FAILURE', {
				roll: roll.total,
				target: attrTotal,
			})
		);
	}
	if (failures > 0) {
		const longterm = Math.max(0, Number(actor.system?.health?.corruption?.longterm ?? 0) || 0);
		await actor.update({ 'system.health.corruption.longterm': longterm + failures });
		/* SCHWELLEN-KARTE feuert (dynamischer Import: kein Zykel zu
		 * item.js, Muster aoe.js checkCorruptionThreshold-Abruf). */
		const { checkCorruptionThreshold } = await import('./item.js');
		await checkCorruptionThreshold(actor, failures);
	}
	/* NAGENDE KORRUPTION v1.4 (Rudolfs v1.3-Testrunde: "GM-Ergebnis-
	 * karte: Namen des SC in Titel der Karte einblenden, fuer den
	 * das Ergebnis gilt"): Der Alias (Kartentitel) der ERGEBNIS-
	 * Karte nennt jetzt den SC - der Koerper enthaelt nur die Wurf-
	 * zeilen, bei mehreren SC sah der GM sonst nicht, wessen Er-
	 * gebnis die Karte zeigt. Die ANFRAGE-Karte bleibt unveraendert
	 * (nennt den SC bereits im Kartentext, Rudolfs Auswahlrunden-
	 * Antwort "nur Ergebnis-Karte"). */
	await ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: F('NAGEND.RESULT_ALIAS', { name: actor.name }), actor: actor.id }),
		content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${lines.join('<br>')}</p></div></div></div>`,
		whisper: await nagendWhisperTargets(actor),
		flags: { [FLAG_SCOPE]: { nagendCard: true } },
	});
}

/** Intervall-Sweep an der Weltzeit-Engine (Muster handleCorruptionDecay):
 *  N = vollstaendige verstrichene Intervalle je Sweep, NACHHOLUNG wie der
 *  Korruptions-Abbau (alle N zaehlen, EINE Karte je SC je Sweep); KAMPF
 *  pausiert (Anker still nachgefuehrt, KEINE Nachholung, nur die laufende
 *  Weltzeit zaehlt weiter); ZIELGRUPPE Reisegruppe via getTravelGroup()
 *  (isMember-Flag, Fallback Spielerbesitz), gefiltert auf SC - NSC
 *  bleiben SL-Verwaltung, bewusst ignoriert (v1.2, Rudolfs v1.1-Test-
 *  runden-Wunsch „Auswahl der SC auf Reisegruppe beschraenken“; bis
 *  v1.1 ALLE player-typisierten Welt-Aktoren mit Spielerbesitz).
 *  Bewusst EIGENER updateWorldTime-Hook (Registrierung in
 *  setupTravelRuntime): die Gebiets-Mechanik haengt NICHT an den Reise-
 *  Regeln, nur der Abbau-Drain ans Setting „Korruptions-Abbau“. */
export async function handleNagendSweep(worldTime) {
	if (!game.user.isActiveGM) return;
	if (!isNagendActive()) return;
	const currentTime = Number(worldTime) || 0;
	if (game.combat?.active) {
		game.settings.set('symbaroum', 'nagendAnchor', currentTime);
		return;
	}
	const anchor = Number(game.settings.get('symbaroum', 'nagendAnchor')) || 0;
	if (anchor <= 0) return;
	const amount = Math.max(1, Math.round(Number(game.settings.get('symbaroum', 'nagendAmount')) || 1));
	const unit = game.settings.get('symbaroum', 'nagendUnit') ?? 'day';
	const interval = Math.max(60, (NAGEND_UNIT_SECONDS[unit] ?? 86400) * amount);
	if (currentTime < anchor) {
		/* Rueckwaertssprung: Anker still nachfuehren (Muster decay), keine
		 * Proben zurueckbuchen. */
		game.settings.set('symbaroum', 'nagendAnchor', currentTime);
		return;
	}
	const due = Math.floor((currentTime - anchor) / interval);
	if (due <= 0) return;
	/* Restintervall erhalten (Muster decay): nur vollstaendige Intervalle
	 * fortschreiben. */
	game.settings.set('symbaroum', 'nagendAnchor', anchor + due * interval);
	const pending = { ...getNagendPending() };
	/* NAGENDE KORRUPTION v1.2: ZIELGRUPPE = Reisegruppe (getTravelGroup:
	 * isMember-Flag, Fallback Spielerbesitz) statt aller player-
	 * typisierten Welt-Aktoren - konsistent mit Tagesabschluss, Ver-
	 * sorgungssuche und Weltzeit-Abbau. Nur SC (type 'player'): NSC-
	 * Gefaehrten bleiben auch mit isMember-Flag SL-Verwaltung, bewusst
	 * ohne Probenkarten (Rudolfs Auswahlrunden-Antwort). Geflaggte SC
	 * zaehlen OHNE Spielerbesitz (die Karte geht an die GMs, der SL
	 * wuerfelt); im Fallback liefert getTravelGroup() ohnehin nur
	 * Spielerbesitz-Aktoren. */
	for (const actor of getTravelGroup()) {
		if (!actor || actor.type !== 'player') continue;
		pending[actor.id] = (Number(pending[actor.id]) || 0) + due;
		await postNagendProbeCard(actor, pending[actor.id]);
	}
	await game.settings.set('symbaroum', 'nagendPending', pending);
}

const nagendChipSyncInFlight = new Map();

/* NAGENDE KORRUPTION v1.1 (Punkt 1, Rudolfs Entscheidung: kein Token-
 * Symbol, der Effekt-Tab-Chip genuegt): Matcher auf das flagData-
 * Snapshot statt auf die Status-Id - der Chip traegt KEINE statuses
 * mehr, Foundry zeigt damit KEIN Symbol am Token. LEGACY-Chips der v1
 * (statuses 'nagend', mit Token-Symbol) laufen im Matcher weiter mit
 * und werden beim Sync-Durchlauf ersetzt (Loeschung + statuslose
 * Neuanlage im selben Lauf, Migration im Flug). */
function collectNagendChips(actor) {
	return (actor.effects ?? []).filter((eff) => {
		if (eff?.statuses?.has?.('nagend') === true) return true;
		const flagData = eff?.getFlag?.('symbaroum', 'flagData') ?? eff?.flagData ?? null;
		return !!flagData?.nagend;
	});
}

/** Ein Chip-Sync-Durchlauf (Lock/Nachlauf, Muster syncTravelConditionChips). */
async function runNagendChipSync(actor) {
	const longterm = Math.max(0, Number(actor.system?.health?.corruption?.longterm ?? 0) || 0);
	const active = isNagendActive();
	const attribute = active ? game.settings.get('symbaroum', 'nagendAttribute') ?? 'strong' : null;
	/* v1.1 (Punkt 4): zweite Eigenschaft nur bei AKTIVER Mechanik im
	 * Snapshot (Unterzeile "A oder B"), sonst null wie attribute. */
	const attribute2 = active ? game.settings.get('symbaroum', 'nagendAttribute2') ?? '' : null;
	const matches = collectNagendChips(actor);
	if (longterm >= 1) {
		/* LEGACY-Abraum (v1-Chips mit statuses 'nagend') haben ein Token-
		 * Symbol - loeschen; der statuslose Nachfolger entsteht im selben
		 * Durchlauf. Genau EINEN statuslosen behalten: Bestands-Duplikate
		 * abraeumen (Befund-1a-Muster der Reise-Chips). */
		for (const eff of matches) {
			if (eff?.statuses?.has?.('nagend') === true) await eff?.delete?.();
		}
		const flagMatches = matches.filter((eff) => eff?.statuses?.has?.('nagend') !== true);
		for (let i = 1; i < flagMatches.length; i++) await flagMatches[i]?.delete?.();
		const kept = flagMatches[0] ?? null;
		const snapshot = { nagend: { attribute, attribute2: attribute2 || null, points: longterm } };
		if (!kept) {
			/* Anlage OHNE Status (kein Token-Symbol): direkt anlegen,
			 * NICHT ueber addCondition - das wuerde statuses = ['nagend']
			 * setzen und das Token-Symbol zurueckbringen. Name/Icon aus
			 * CONDITION.NAGEND lokalisiert (Grossbuchstaben-Guertel wie
			 * addCondition), KEINE duration (engine-managed, Elixiere-
			 * v1.4-Muster), flagData-Snapshot wie bisher. */
			const chipLabel = L('CONDITION.NAGEND')?.replace(/(^\w{1})|(\s+\w{1})/g, (letter) => letter.toUpperCase());
			await actor.createEmbeddedDocuments?.('ActiveEffect', [
				{
					name: chipLabel || 'Nagend',
					img: 'icons/svg/ice-aura.svg',
					flags: { [game.system.id ?? 'symbaroum']: { flagData: snapshot } },
				},
			]);
		} else {
			/* Punktzahl/Eigenschaften idempotent aktuell halten - nur bei
			 * Abweichung schreiben (kein Schreib-Sturm). */
			const current = kept.getFlag?.('symbaroum', 'flagData') ?? kept?.flagData ?? null;
			const cur = current?.nagend ?? null;
			if (
				!cur ||
				cur.attribute !== snapshot.nagend.attribute ||
				cur.attribute2 !== snapshot.nagend.attribute2 ||
				Number(cur.points) !== longterm
			) {
				await kept.update?.({ 'flags.symbaroum.flagData': snapshot });
			}
		}
	} else {
		for (const eff of matches) await eff?.delete?.();
	}
}

/** Effekt-CHIP „Nagende Korruption“ im Effekte-Tab (SC UND NSC, beide
 *  Sheets laufen ueber denselben Kontext-Builder): Waechter auf longterm-
 *  Aenderung (hooks.js updateActor-Hook), entsteht sobald Nagend >= 1,
 *  kuratierte Unterzeile gepruefte Eigenschaft + Punktzahl (effectsTab.js
 *  buildEffectRow), bei jeder Aenderung aktualisiert, bei 0 entfernt.
 *  KEIN retroaktives Anlegen bestehender Werte (Konzept-Entscheidung):
 *  Der Chip entsteht erst mit der ERSTEN longterm-Aenderung nach Update.
 *  Feld bleibt die Quelle der Wahrheit; NUR die SL darf ihn loeschen
 *  (X-Gate effectsTab.js + preDeleteActiveEffect-Hard-Guard hooks.js). */
export async function syncNagendConditionChip(actor) {
	if (!actor) return;
	const key = actor.id ?? actor.uuid ?? 'unknown';
	if (nagendChipSyncInFlight.has(key)) {
		nagendChipSyncInFlight.get(key).rerun = true;
		return;
	}
	const entry = { rerun: false };
	nagendChipSyncInFlight.set(key, entry);
	try {
		await runNagendChipSync(actor);
		if (entry.rerun) {
			entry.rerun = false;
			await runNagendChipSync(actor);
		}
	} catch (err) {
		console.warn('Symbaroum | Nagende Korruption: Chip-Sync fehlgeschlagen:', err);
	} finally {
		nagendChipSyncInFlight.delete(key);
	}
}

/**
 * Tag-Schlüssel-Vergleich statt Delta-Analyse (31.10.-Analyse):
 *  gleich → nichts; Rückwärtssprung → Key still nachführen, kein
 *  Dialog, keine Abbuchung; Vorwärtssprung (auch mehrägig) → SL-Dialog
 *  mit Tageszahl. NIEMALS automatische Abbuchung — der Dialog ist der
 *  einzige Buchungsweg (Rudolfs Design).
 */
export function handleWorldTimeUpdate(worldTime) {
	if (!game.user.isGM || !isTravelEnabled()) return;
	/* S4-Sammel-Fix (Teil 3): Korruptions-Abbau läuft kontinuierlich
	 * mit der Weltzeit (je 15 Minuten −1 temporäre Korruption), VOR
	 * den Tageswechsel-Früh-Returns und unabhängig vom Tag-Dialog. */
	handleCorruptionDecay(worldTime);
	const comps = currentComponents(worldTime);
	if (!comps) return;
	const key = dayKeyOf(comps);
	const spd = secondsPerDay();
	const midnight = dayStartOf(worldTime);
	const lastKey = game.settings.get('symbaroum', 'travelLastDayKey') ?? '';
	if (!lastKey) {
		// Erstverarbeitung: heutigen Tag als verarbeitet markieren
		game.settings.set('symbaroum', 'travelLastDayKey', key);
		game.settings.set('symbaroum', 'travelLastDayTime', midnight);
		return;
	}
	if (key === lastKey) return;
	const lastTime = Number(game.settings.get('symbaroum', 'travelLastDayTime')) || 0;
	// Key wird in BEIDEN Fällen (Bestätigen UND Ablehnen) als verarbeitet
	// markiert (Konzept Kap. 3) — deshalb VOR dem Dialog schreiben.
	game.settings.set('symbaroum', 'travelLastDayKey', key);
	game.settings.set('symbaroum', 'travelLastDayTime', midnight);
	if (midnight < lastTime) {
		// Rückwärtssprung: still nachführen (keine Rationen zurück)
		return;
	}
	const days = Math.max(1, Math.round((midnight - lastTime) / spd));
	// Dialog unabhängig von der Rationsverfolgung anbieten (Master ist das
	// Gate oben): der Reisetag-Dialog bucht nur bei aktiver Verfolgung,
	// bietet aber immer Etappenrechner und Tempo-Konsequenzen.
	promptTravelDayBreak(days);
}

/** SL-Bestätigungsdialog „N Reisetage abschließen?" (kein Buchungszwang). */
function promptTravelDayBreak(days) {
	symbDialog({
		title: L('TRAVEL.DAY_BREAK_TITLE'),
		content: `<div class="symbaroum travel-dialog${isModernDialogActive() ? ' modern-travel-dialog' : ' dialog'}">
			<p>${F('TRAVEL.DAY_BREAK_TEXT', { days })}</p>
			<p class="m-travel-note">${L('TRAVEL.DAY_BREAK_HINT')}</p>
		</div>`,
		classes: [...(isModernDialogActive() ? modernDialogClasses('modern-travel-dialog') : [])],
		width: 440,
		buttons: {
			complete: {
				icon: '<i class="fas fa-sun"></i>',
				label: L('TRAVEL.DAY_BREAK_CONFIRM'),
				callback: () => {
					openTravelDayDialog({ days, advanceAfter: false });
				},
			},
			cancel: {
				icon: '<i class="fas fa-times"></i>',
				label: L('BUTTON.CANCEL'),
			},
		},
		default: 'complete',
	});
}

/* ----------------------------------------------------------------
 *  Etappenrechner (Tabelle 3.03a, Kap. 4.3) — reine Berechnung
 * ---------------------------------------------------------------- */

/** Effektives Tempo je Aktor nach A39-Verzahnung (RAW Belastung.md):
 *  Belastete/Überlastete (A39 state loaded/over) verschlechtern die
 *  Kategorie um eine Stufe (Tages → Gewalt, Gewalt → Todes);
 *  Überlastete (über harter Grenze, state 'over') ist der ECHTE
 *  Todesmarsch unmöglich (blockiert). */
function effectivePaceFor(actor, pace) {
	const enc = getEncumbranceData(actor);
	if (!enc.enabled || (enc.state !== 'loaded' && enc.state !== 'over')) {
		return { pace, worsened: false, blocked: false, probeMalus: 0, encState: enc.state };
	}
	const order = game.symbaroum.config.TRAVEL_PACE_ORDER;
	const idx = order.indexOf(pace);
	const blocked = enc.state === 'over' && pace === 'death';
	if (idx < 0) return { pace, worsened: false, blocked, probeMalus: enc.defenseMalus, encState: enc.state };
	return {
		pace: idx >= order.length - 1 ? pace : order[idx + 1],
		worsened: true,
		blocked,
		probeMalus: enc.defenseMalus,
		encState: enc.state,
	};
}

/** km/Tag laut Tabelle 3.03a (Wilde Davokar = Werte des Hellen). */
function distanceFor(mode, pace, terrain, river) {
	const cfg = game.symbaroum.config;
	// v1.1 „Lager/Aufenthalt": 0 km, keine Etappenrechnung
	if (mode === 'camp') return 0;
	let t = cfg.TRAVEL_TERRAIN_DISTANCE_KEY[terrain] ?? 'ambria';
	if (river) t = cfg.TRAVEL_RIVER_EASIER[t] ?? t;
	return cfg.TRAVEL_DISTANCE[mode]?.[pace]?.[t] ?? 0;
}

/* ----------------------------------------------------------------
 *  Reisetag-Dialog (Kap. 4, Kernstück — SL-Verwaltung)
 * ---------------------------------------------------------------- */

let travelDialogData = null; // wird beim Öffnen gesetzt (für den Abschließen-Submit)

/**
 * Reisetag-Dialog öffnen: Auslöser Tageswechsel (advanceAfter=false,
 * die Zeit ist bereits gesprungen) ODER GM-Makro „Reisetag abschließen"
 * (advanceAfter=true — Abschluss stellt die Zeit auf Morgengrauen).
 */
export function openTravelDayDialog({ days = 1, advanceAfter = true } = {}) {
	if (!game.user.isGM) {
		ui.notifications.warn(L('TRAVEL.GM_ONLY'));
		return;
	}
	const cfg = game.symbaroum.config;
	const daysN = Math.max(1, Math.round(Number(days) || 1));
	const foodTracking = isFoodTrackingEnabled();
	const waterTracking = isWaterTrackingEnabled();
	const anyTracking = foodTracking || waterTracking;

	// Vorbelegung (Kap. 4.1): Flag-Mitglieder vorabgehakt; ohne Flag-
	// Träger Fallback alle Aktoren mit Spielerbesitz; darüber liegt die
	// persistierte letzte Auswahl (world setting).
	let preselect = [];
	try {
		const saved = JSON.parse(game.settings.get('symbaroum', 'travelLastSelection') || '""');
		if (Array.isArray(saved)) preselect = saved;
	} catch (err) {}
	// v1.1 (P6, Rudolfs Testrunde): nur noch die AUSGEWÄHLTEN Mitglieder
	// der Reisegruppe (isMember-Flag; Fallback Spielerbesitz über
	// getTravelGroup). NSC-Gefährten kommen per Kontextmenü-Flag in die
	// Gruppe; Träger/Lasttiere ohne Aktorblatt = S5-Paket.
	const candidates = getTravelGroup();
	if (preselect.length === 0) {
		preselect = candidates.map((a) => a.id);
	}
	const rationMode = game.settings.get('symbaroum', 'travelRationMode') === 'half' ? 'half' : 'full';

	const actorRows = candidates
		.map((actor) => {
			/* v1.5 (Rudolfs Option A „Token-First“): Anzeige und Buchung
			 * lesen denselben SZENEN-VERTRETER — bei unverknüpften
			 * Spielsteinen laufen Chip-/Kontextzustand token-lokal
			 * (v1.2 Variante A); Zähler/Vermerke/Last aus dem Welt-
			 * Aktor würden gegen die Buchung prellen. Das isMember-
			 * Flag bleibt am Welt-Aktor (Sidebar-Kontextmenü). */
			const rep = resolveSceneRepresentative(actor);
			const f = getTravelFlags(rep);
			const enc = getEncumbranceData(rep);
			const isMember = !!actor.getFlag(FLAG_SCOPE, 'travel.isMember');
			const checked = preselect.includes(actor.id) || isMember;
			return { actor, rep, f, enc, isMember, checked };
		})
		.filter((r) => r.actor);

	const memberRows = actorRows
		.map((r) => {
			// v1.3 (Rudolfs Meldung A): Die Versorgungs-Vermerke sind das
			// Buchungs-Gate des Tagesabschlusses (Chip-Klick/Kontextmenü
			// buchen vorab, der Abschluss konsumiert den Marker, statt
			// nochmal zu buchen) — ab v1.3 als read-only Spalte sichtbar,
			// damit das Gate nie wieder unsichtbar blockiert.
			const markerParts = [];
			if (r.f.fedToday > 0) markerParts.push(`<i class="fa-solid fa-utensils"></i> ${r.f.fedToday}`);
			if (r.f.wateredToday > 0) markerParts.push(`<i class="fa-solid fa-droplet"></i> ${r.f.wateredToday}`);
			const markersHtml = markerParts.length > 0
				? `<span class="m-travel-markers" title="${F('TRAVEL.MARKER_CELL', { food: r.f.fedToday, water: r.f.wateredToday })}">${markerParts.join(' · ')}</span>`
				: `<span class="m-travel-dim">–</span>`;
			// v1.1 (P3): Zähler-Spalten je Schalter — Essen (ohne Essen,
			// halbe Ration) nur bei Essens-Verfolgung, Wasser nur bei
			// Wasser-Verfolgung; Stärke-Verlust bei beidem.
			const counterCells = anyTracking
				? `${foodTracking ? `<td class="m-travel-count"><input type="number" min="0" step="1" data-travel-counter="${r.actor.id}-foodDays" value="${r.f.foodDays}"></td>
				<td class="m-travel-count"><input type="number" min="0" step="1" data-travel-counter="${r.actor.id}-rationDays" value="${r.f.rationDays}"></td>` : ''}${waterTracking ? `<td class="m-travel-count"><input type="number" min="0" step="1" data-travel-counter="${r.actor.id}-waterDays" value="${r.f.waterDays}"></td>` : ''}<td class="m-travel-count"><input type="number" min="0" step="1" data-travel-counter="${r.actor.id}-strengthLoss" value="${r.f.strengthLoss}"></td><td class="m-travel-count">${markersHtml}</td>`
				: '';
			return `<tr>
				<td class="m-travel-name"><label class="m-travel-member"><input type="checkbox" data-travel-member="${r.actor.id}"${r.checked ? ' checked' : ''}> ${foundry.utils.escapeHTML(r.actor.name)}</label>${r.isMember ? ` <i class="fas fa-person-hiking" title="${L('TRAVEL.MEMBER_BADGE')}"></i>` : ''}</td>
				${counterCells}
			</tr>`;
		})
		.join('');

	const counterHeads = anyTracking
		? `${foodTracking ? `<th class="m-travel-count">${L('TRAVEL.COUNTER_FOOD')}</th>
			<th class="m-travel-count">${L('TRAVEL.COUNTER_RATION')}</th>` : ''}${waterTracking ? `<th class="m-travel-count">${L('TRAVEL.COUNTER_WATER')}</th>` : ''}<th class="m-travel-count">${L('TRAVEL.COUNTER_STRENGTH')}</th><th class="m-travel-count">${L('TRAVEL.COUNTER_MARKERS')}</th>`
		: '';

	const modeRadios = Object.entries(cfg.TRAVEL_MODE)
		.map(([id, def]) => `<label class="m-travel-radio"><input type="radio" name="travelMode" value="${id}"${id === 'march' ? ' checked' : ''}> ${L(def.label)}</label>`)
		.join('');
	const paceOptions = cfg.TRAVEL_PACE_ORDER.map((id) => `<option value="${id}"${id === 'day' ? ' selected' : ''}>${L(cfg.TRAVEL_PACE[id].label)}</option>`).join('');
	const ridePaceOptions = cfg.TRAVEL_PACE_ORDER.map((id) => `<option value="${id}"${id === 'day' ? ' selected' : ''}>${L(cfg.TRAVEL_PACE[id].rideLabel)}</option>`).join('');
	const terrainOptions = Object.entries(cfg.TRAVEL_TERRAIN)
		.map(([id, def]) => `<option value="${id}"${id === 'davokar' ? ' selected' : ''}>${L(def.label)}</option>`)
		.join('');

	const modern = isModernDialogActive();
	const rootClass = `symbaroum travel-dialog${modern ? ' modern-travel-dialog' : ' dialog'}`;
	const html = `<div class="${rootClass}">
		<div class="m-travel-sec">${L('TRAVEL.SECTION_GROUP')}</div>
		<div class="m-travel-scroll">
			<table class="m-travel-table">
				<tr><th>${L('TRAVEL.SECTION_GROUP')}</th>${counterHeads}</tr>
				${memberRows}
			</table>
		</div>
		${foodTracking ? `<div class="m-travel-sec">${L('TRAVEL.SECTION_RATIONS')}</div>
		<div class="m-travel-radios">
			<label class="m-travel-radio"><input type="radio" name="travelRation" value="full"${rationMode === 'full' ? ' checked' : ''}> ${L('TRAVEL.RATION_FULL')}</label>
			<label class="m-travel-radio"><input type="radio" name="travelRation" value="half"${rationMode === 'half' ? ' checked' : ''}> ${L('TRAVEL.RATION_HALF')}</label>
		</div>
		<p class="m-travel-note">${L('TRAVEL.RATION_HINT')}</p>` : waterTracking ? `<p class="m-travel-note">${L('TRAVEL.WATER_ONLY_HINT')}</p>` : `<p class="m-travel-note">${L('TRAVEL.RATION_OFF_HINT')}</p>`}
		<div class="m-travel-sec">${L('TRAVEL.SECTION_ROUTE')}</div>
		<div class="m-travel-radios">${modeRadios}</div>
		<div class="m-travel-row">
			<label for="travelPace">${L('TRAVEL.PACE_LABEL')}</label>
			<select id="travelPace">${paceOptions}</select>
			<select id="travelPaceRide" style="display:none;">${ridePaceOptions}</select>
			<span id="travelPaceCamp" style="display:none;">${L('TRAVEL.PACE_CAMP')}</span>
		</div>
		<div class="m-travel-row">
			<label for="travelTerrain">${L('TRAVEL.TERRAIN_LABEL')}</label>
			<select id="travelTerrain">${terrainOptions}</select>
		</div>
		<label class="m-travel-radio m-travel-river"><input type="checkbox" id="travelRiver"> ${L('TRAVEL.RIVER_OPTION')}</label>
		<div class="m-travel-km"><i class="fas fa-route"></i> <b id="travelKm">0</b> ${L('TRAVEL.KM_PER_DAY')}</div>
		<p class="m-travel-note">${L('TRAVEL.PACE_HINT')}</p>
		<label class="m-travel-radio"><input type="checkbox" id="travelAdvance"${advanceAfter ? ' checked' : ''}> ${F('TRAVEL.ADVANCE_OPTION', { days: daysN })}</label>
		<p class="m-travel-note">${L('TRAVEL.ADVANCE_HINT')}</p>
	</div>`;

	travelDialogData = { days: daysN, candidates, actorRows };

	symbDialog({
		title: F('TRAVEL.DIALOG_TITLE', { days: daysN }),
		content: html,
		classes: [...(modern ? modernDialogClasses('modern-travel-dialog') : [])],
		width: 560,
		// Listener NACH Render am Live-DOM (DialogV2-Lernweis): km-Ausgabe
		// live nachführen + Ritt-Wechsel zwischen den Tempo-Selects.
		onRender: (element) => {
			const updateKm = () => {
				const mode = element?.querySelector?.("input[name='travelMode']:checked")?.value ?? 'march';
				const paceSel = mode === 'ride' ? element?.querySelector?.('#travelPaceRide') : element?.querySelector?.('#travelPace');
				const pace = paceSel?.value ?? 'day';
				const terrain = element?.querySelector?.('#travelTerrain')?.value ?? 'davokar';
				const river = !!element?.querySelector?.('#travelRiver')?.checked;
				const km = distanceFor(mode, pace, terrain, river);
				const out = element?.querySelector?.('#travelKm');
				if (out) out.textContent = String(km * daysN);
			};
			for (const id of ['travelPace', 'travelPaceRide', 'travelTerrain', 'travelRiver']) {
				element?.querySelector?.(`#${id}`)?.addEventListener('change', updateKm);
			}
			element?.querySelectorAll?.("input[name='travelMode']").forEach((r) => r.addEventListener('change', () => {
				const mode = element.querySelector("input[name='travelMode']:checked")?.value ?? 'march';
				const march = element.querySelector('#travelPace');
				const ride = element.querySelector('#travelPaceRide');
				const camp = element.querySelector('#travelPaceCamp');
				if (march && ride) {
					// v1.1 „Lager": Tempo-Anzeige statt Selects (Rudolfs
					// Testrunde: „beim Tempo 'Lager' anzeigen")
					march.style.display = mode === 'ride' || mode === 'camp' ? 'none' : '';
					ride.style.display = mode === 'ride' ? '' : 'none';
					if (camp) camp.style.display = mode === 'camp' ? '' : 'none';
				}
				updateKm();
			}));
			updateKm();
		},
		buttons: {
			complete: {
				icon: '<i class="fas fa-sun"></i>',
				label: F('TRAVEL.COMPLETE_BUTTON', { days: daysN }),
				callback: (html) => submitTravelDay(html),
			},
			bushcraft: {
				icon: '<i class="fas fa-leaf"></i>',
				label: L('TRAVEL.SUPPLY_BUTTON'),
				callback: (html) => {
					// v1.1 (Rudolfs Testrunde): Auswahldialog, WELCHES
					// Reisegruppe-Mitglied sucht — SC erhalten eine
					// öffentliche Aufforderungs-Karte (der Spieler würfelt
					// selbst), NSC würfelt die SL direkt. Der Ertrag wird
					// nach dem Wurf als Rations-Items auf den Sucher
					// gebucht (RAW: Gesamtmenge 1W6/1W10).
					openSupplyRollRequest(readCheckedMembers(html));
				},
			},
			cancel: {
				icon: '<i class="fas fa-times"></i>',
				label: L('BUTTON.CANCEL'),
			},
		},
		default: 'complete',
	});
}

/** Angehakte Mitglieder aus dem Dialog-HTML lesen. */
function readCheckedMembers(html) {
	const root = html?.[0] ?? null;
	if (!root) return [];
	return Array.from(root.querySelectorAll("input[data-travel-member]:checked")).map((el) => el.dataset.travelMember);
}

/** Zähler-Korrekturen aus dem Dialog-HTML lesen (Basis vor Verarbeitung). */
function readCounterEdits(html) {
	const root = html?.[0] ?? null;
	const out = {};
	if (!root) return out;
	for (const el of root.querySelectorAll('input[data-travel-counter]')) {
		const [actorId, key] = String(el.dataset.travelCounter ?? '').split('-');
		if (!actorId || !key) continue;
		// v1.2 (Rudolfs Testrunde 2, Absicherung): unveränderte Eingaben
		// überspringen (HTML-Prefill = defaultValue) — verhindert den
		// Stale-Overwrite der Zähler, wenn der Dialog länger offen war
		// und der Flag-Stand inzwischen woanders weitergelaufen ist.
		if (el.value === el.defaultValue) continue;
		const n = Number(el.value);
		if (!Number.isFinite(n) || n < 0) continue;
		if (!out[actorId]) out[actorId] = {};
		out[actorId][key] = Math.round(n);
	}
	return out;
}

/** Abschließen-Submit: Buchung + Zähler + Konsequenzen + Karte + ggf. Zeitsprung. */
async function submitTravelDay(html) {
	const data = travelDialogData;
	travelDialogData = null;
	if (!data) return;
	const checkedIds = readCheckedMembers(html);
	if (checkedIds.length === 0) {
		ui.notifications.warn(L('TRAVEL.NO_MEMBERS'));
		return;
	}
	// Letzte Auswahl persistieren (Kap. 4.1)
	game.settings.set('symbaroum', 'travelLastSelection', JSON.stringify(checkedIds));
	const rationMode = html[0].querySelector("input[name='travelRation']:checked")?.value ?? 'full';
	game.settings.set('symbaroum', 'travelRationMode', rationMode === 'half' ? 'half' : 'full');
	const mode = html[0].querySelector("input[name='travelMode']:checked")?.value ?? 'march';
	const paceSel = mode === 'ride' ? html[0].querySelector('#travelPaceRide') : html[0].querySelector('#travelPace');
	const pace = mode === 'camp' ? 'camp' : (paceSel?.value ?? 'day');
	const terrain = html[0].querySelector('#travelTerrain')?.value ?? 'davokar';
	const river = !!html[0].querySelector('#travelRiver')?.checked;
	const advance = !!html[0].querySelector('#travelAdvance')?.checked;

	await completeTravelDays({
		days: data.days,
		actorIds: checkedIds,
		rationMode,
		mode,
		pace,
		terrain,
		river,
		advance,
		counterEdits: readCounterEdits(html),
	});
}

/* ----------------------------------------------------------------
 *  Buchung: Reisetage abschließen (Kap. 4.5, Kap. 5.1)
 * ---------------------------------------------------------------- */

async function completeTravelDays({ days, actorIds, rationMode, mode, pace, terrain, river, advance, counterEdits }) {
	const foodTracking = isFoodTrackingEnabled();
	const waterTracking = isWaterTrackingEnabled();
	const cfg = game.symbaroum.config;
	const cardActors = [];

	// Ausdauernder Marsch (Kap. 6): Träger legt KEINE Strapazen-Probe
	// ab (Zäh-Verlust bleibt RAW) und heilt im Gewaltmarsch; ALLE
	// Mitreisenden erhalten eine zweite Chance auf die Strapazen-Probe
	// + Erholungs-Probe im Gewaltmarsch.
	let enduringGroup = false;

	/* v1.5 (Rudolfs Punkt 2): Hunger-Anforderungskarten sammeln — je
	 * besitzendem Spieler entsteht nach der Tageskarte eine eigene
	 * Würfeln-Karte (Resist-Muster), siehe nach der Karten-Erstellung. */
	const hungerRequests = [];

	/* S4.2 (Rudolfs Auswahlrunde 09.11.): Albträume-Anfragekarten
	 * sammeln — heilungsbedürftige Mitglieder mit der Last Albträume
	 * erhalten statt der Auto-Buchung die Karte „Albträume prüfen“
	 * (Willenskraft-Probe entscheidet über die Heilung: Erfolg =
	 * Buchung, Misserfolg = keine Heilung + Versagens-Karte). */
	const nightmaresRequests = [];

	for (const actorId of actorIds) {
		const worldActor = game.actors.get(actorId);
		if (!worldActor) continue;
		/* v1.5 (Rudolfs Option A „Token-First“, Testrunde v1.4 Punkt 4):
		 * Der Tagesabschluss bucht den SZENEN-VERTRETER — Spielstein
		 * vorhanden: dessen Aktor (verknüpft = Welt-Aktor-Daten, un-
		 * verknüpft = der token-lokale Aktor mit der sichtbaren Ration,
		 * konsistent mit den Einzelaktionen der v1.2-Variante A); ohne
		 * Spielstein: den Welt-Aktor. Korrigiert zugleich die v1.4-
		 * Warnung (der isToken-Zweig war toter Code, weil der Dialog
		 * nur Welt-Aktor-Mitglieder listet; die id-basierte Spielstein-
		 * Suche traf auch unverknüpfte Spielsteine, da der synthetische
		 * Aktor dieselbe ID meldet) — verlässlicher Diskriminator ist
		 * actorLink: unverknüpft = Buchung wirkt nur lokal am Spiel-
		 * stein, kein Spielstein = Buchung wirkt am Welt-Aktor. */
		const sceneToken = findSceneToken(worldActor);
		const actor = sceneToken?.actor ?? worldActor;
		if (sceneToken && sceneToken.document?.actorLink === false) {
			ui.notifications.warn(F('TRAVEL.DAY_TOKEN_LOCAL_WARN', { name: actor.name }));
		} else if (!sceneToken) {
			ui.notifications.warn(F('TRAVEL.DAY_TOKEN_NONE_WARN', { name: worldActor.name }));
		}
		// 1) SL-Korrekturen aus den Zählerzeilen als Basis schreiben
		const flags = getTravelFlags(actor);
		const edits = counterEdits?.[actorId] ?? null;
		if (edits) {
			for (const key of ['foodDays', 'rationDays', 'waterDays', 'strengthLoss']) {
				if (edits[key] != null) flags[key] = edits[key];
			}
		}
		const summary = {
			food: 0, water: 0, foodWarn: 0, waterWarn: 0, suppliedFood: 0, suppliedWater: 0,
		};
		// 2) N Reisetage abarbeiten (Buchung nur bei aktiver Verfolgung;
		//    halbe Ration bucht bewusst jede 2. Tag eine Ration — RAW
		//    streckt der halbe Verpflegungsplan den Vorrat, dokumentierte
		//    Auslegung des Konzepts „1 Essensration pro Reisetag")
		for (let day = 0; day < days; day++) {
			// v1.1 (P3): Essen und Wasser buchen je nach eigenem Schalter —
			// Voll/halbe Ration betrifft nur die Essensseite
			if (foodTracking) {
				if (flags.fedToday > 0) {
					flags.fedToday -= 1;
					flags.foodDays = 0;
					flags.rationDays = 0;
					summary.suppliedFood += 1;
					// v1.3 (Meldung B): Marker = vorher verzehrte VOLLE
					// Ration (Chip/Kontextmenü) → Hunger-Malus behoben
					if (flags.strengthLoss > 0) flags.strengthLoss = 0;
				} else {
					const bookNow = rationMode === 'full' || flags.rationDays % 2 === 0;
					if (bookNow) {
						const result = await consumeResource(actor, 'essensration', 1);
						if (result) {
							summary.food += 1;
							flags.foodDays = 0;
							if (rationMode === 'half') flags.rationDays += 1;
							else flags.rationDays = 0;
							// v1.3 (Meldung B): volle Ration gebucht →
							// Hunger-Malus behoben; bei halber Ration
							// bewusst NICHT (Rudolfs Entscheidung: der
							// Körper hungelt weiter, rationDays läuft
							// Richtung Hungerzustand)
							if (rationMode !== 'half' && flags.strengthLoss > 0) flags.strengthLoss = 0;
						} else {
							flags.foodDays += 1;
							summary.foodWarn += 1;
						}
					} else if (rationMode === 'half') {
						// halbe Ration ohne Buchung (Vorrat streckt)
						flags.foodDays = 0;
						flags.rationDays += 1;
					}
				}
			}
			if (waterTracking) {
				if (flags.wateredToday > 0) {
					flags.wateredToday -= 1;
					flags.waterDays = 0;
					summary.suppliedWater += 1;
				} else {
					const result = await consumeResource(actor, 'wasserration', 1);
					if (result) {
						summary.water += 1;
						flags.waterDays = 0;
					} else {
						flags.waterDays += 1;
						summary.waterWarn += 1;
					}
				}
			}
		}
		// 3) Tempo-Konsequenzen (Kap. 4.4 + A39-Verzahnung); v1.1
		// „Lager": keine Etappe, keine Proben, keine Zäh-Buchung,
		// natürliche Heilung erlaubt (summary.noHealing = false)
		const eff = pace === 'camp'
			? { pace: 'camp', worsened: false, blocked: false, probeMalus: 0, encState: null }
			: effectivePaceFor(actor, pace);
		let toughLoss = 0;
		let deathProbe = false;
		if (eff.pace === 'death' && !eff.blocked) {
			toughLoss = days; // mind. 1 Punkt Zähigkeit je Reisetag (RAW)
			deathProbe = !hasEnduringMarch(actor);
		}
		if (hasEnduringMarch(actor)) enduringGroup = true;
		if (eff.pace === 'death' && eff.blocked) {
			// Überlastet + echter Todesmarsch = unmöglich (RAW): keine
			// Probe, keine Buchung — die Folgen entscheidet die SL.
			summary.deathBlocked = true;
		}
		summary.noHealing = eff.pace === 'forced' || eff.pace === 'death';
		summary.effectivePace = eff.pace;
		summary.worsened = eff.worsened;
		summary.probeMalus = eff.pace === 'death' ? eff.probeMalus : 0;
		if (toughLoss > 0) {
			const cur = Number(actor.system?.health?.toughness?.value);
			if (Number.isFinite(cur)) {
				await actor.update({ 'system.health.toughness.value': Math.max(0, cur - toughLoss) });
			}
		}
		// 4) Flags einmalig schreiben (isMember bleibt unangetastet);
		// v1.1 (P13): Versorgungs-Gate für den neuen Reisetag freigeben
		// (Tag-Schlüssel-Vergleich heilt ohnehin, hier explizit)
		await actor.update({ 'flags.symbaroum.travel': flags });
		await actor.unsetFlag(FLAG_SCOPE, 'travel.foragedKey');
		const st = {
			foodDays: flags.foodDays,
			rationDays: flags.rationDays,
			waterDays: flags.waterDays,
			strengthLoss: flags.strengthLoss,
			hunger: foodTracking && (flags.foodDays >= cfg.TRAVEL_HUNGER_DAYS || flags.rationDays >= cfg.TRAVEL_RATION_DAYS),
			thirst: waterTracking && flags.waterDays >= cfg.TRAVEL_THIRST_DAYS,
		};
		st.hungerLabel = st.hunger
			? flags.foodDays >= cfg.TRAVEL_HUNGER_DAYS
				? F('TRAVEL.CHIP_HUNGER_STARVING', { days: st.foodDays })
				: F('TRAVEL.CHIP_HUNGER_RATION', { days: st.rationDays })
			: '';
		st.thirstLabel = st.thirst ? F('TRAVEL.CHIP_THIRST', { days: st.waterDays }) : '';
		/* S4-Sammel-Fix (Teil 2) + S4.2: Natürliche Heilung — je abge-
		 * schlossenem Reisetag +1 Zähigkeit (RAW-Grundregel), gebremst
		 * durch Gewalt-/Todesmarsch (summary.noHealing) oder Hunger-
		 * bzw. Durst-Warnschwelle. Seit S4.2 (Rudolfs Auswahlrunde)
		 * ersetzt die Last Albträume den v1-Merker-Blocker: Bei
		 * anstehender Heilung läuft der Wurf über die Anfrage-Karte
		 * „Albträume prüfen“ statt still zu blocken. Nur buchen, wenn
		 * der persistierte Istwert nicht über dem Maximum liegt
		 * (Hunger-Zähigkeits-Klemme niemals überschreiben — Daten-
		 * verlust-Schutz). Karte nur bei tatsächlicher Heilung,
		 * geflüstert an Spieler-Besitzer + GM. */
		if (isNaturalHealingEnabled()) {
			/* S4.2: Legacy-Aufräumen des v1-Merker-Systems — Rest-
			 * flags (falls aus der v1-Phase gesetzt) werden still
			 * konsumiert; sie haben keine Wirkung mehr. */
			const distinctWorldActor = worldActor && worldActor !== actor ? worldActor : null;
			if (actor.getFlag(FLAG_SCOPE, 'travel.nightmaresFailed')) {
				await actor.unsetFlag(FLAG_SCOPE, 'travel.nightmaresFailed');
			}
			if (distinctWorldActor?.getFlag(FLAG_SCOPE, 'travel.nightmaresFailed')) {
				await distinctWorldActor.unsetFlag(FLAG_SCOPE, 'travel.nightmaresFailed');
			}
			const blocked = !!summary.noHealing || !!st.hunger || !!st.thirst;
			const curValue = Number(actor.system?.health?.toughness?.value);
			const curMax = Number(actor.system?.health?.toughness?.max);
			/* Geistform-Paket v1, A4 (Rudolfs Auswahlrunden-Antwort 1:
			 * "+1 je betroffener Eigenschaft/Tag"): Neben der Zaehigkeits-
			 * Heilung heilt jeder Reisetag auch je alternativ beschaedigter
			 * Eigenschaft (temporaryMod < 0) 1 Punkt Richtung 0, Cap am
			 * Basiswert - dieselben Blocker (Marsch/Hunger/Durst) und die
			 * gleiche Albtraeume-Kette wie die Zaehigkeit. Der Plan laeuft
			 * unabhaengig von der Zaehigkeit (auch bei voller Zaehigkeit
			 * wird Eigenschafts-Schaden geheilt). */
			const attrHealPlan = !blocked ? planAttributeNaturalHealing(actor, days) : [];
			if (!blocked && Number.isFinite(curValue) && Number.isFinite(curMax) && curValue <= curMax) {
				const newValue = Math.min(curValue + days, curMax);
				const healed = newValue - curValue;
				if (healed > 0 || attrHealPlan.length > 0) {
					/* S4.2: Last Albträume — Heilung NUR nach
				 * bestandener nächtlicher Willenskraft-Probe
				 * (Karte „Albträume prüfen“, Versandschritt
				 * nach der Tageskarte); der Betrag wird im
				 * Erfolgsfall gebucht (recordNightmaresSuccess). */
					if (hasNightmaresBurden(actor)) {
						nightmaresRequests.push({ actorId, actor, healed, days, attrHeals: attrHealPlan });
					} else {
						if (healed > 0) {
							await actor.update({ 'system.health.toughness.value': newValue });
							await postWhisperSystemCard(F('TRAVEL.CARD_NATURAL_HEALING', { name: actor.name, amount: healed, days }), actor);
						}
						if (attrHealPlan.length > 0) {
							await applyAttributeNaturalHealing(actor, attrHealPlan);
							await postWhisperSystemCard(F('TRAVEL.CARD_NATURAL_HEALING_ATTR', { name: actor.name, days, attributes: formatAttributeHealList(actor, attrHealPlan) }), actor);
						}
					}
				}
			} else if (attrHealPlan.length > 0) {
				/* Volle oder ueber dem Maximum liegende Zaehigkeit bleibt
				 * unberuehrt (Datenverlust-Schutz wie im S4-Block), aber
				 * anstehende Eigenschafts-Heilung wird nicht verschluckt:
				 * gleiche Albtraeume-Kette, gleiche Karte. */
				if (hasNightmaresBurden(actor)) {
					nightmaresRequests.push({ actorId, actor, healed: 0, days, attrHeals: attrHealPlan });
				} else {
					await applyAttributeNaturalHealing(actor, attrHealPlan);
					await postWhisperSystemCard(F('TRAVEL.CARD_NATURAL_HEALING_ATTR', { name: actor.name, days, attributes: formatAttributeHealList(actor, attrHealPlan) }), actor);
				}
			}
		}
		cardActors.push({
			id: actor.id,
			name: actor.name,
			img: actor.img,
			summary,
			state: st,
			deathProbe,
			toughLoss,
			enduring: hasEnduringMarch(actor),
		});
		/* v1.5 (Punkt 2): Hunger-Betroffene sammeln — Spieler-Besitzer
		 * erhalten eine eigene Anfrage-Karte, GM-besessene Aktoren
		 * (z. B. NSC-Bestie) laufen über die GM-Fallback-Taste der
		 * Tageskarte (getOwnerPlayer filtert GM heraus). */
		if (st.hunger) {
			hungerRequests.push({ actorId, actor });
		}
	}

	// 5) EINE Chat-Karte je Abschluss (Kap. 4.7: Gruppierung bei N Tagen)
	const km = distanceFor(mode, pace, terrain, river) * days;
	const rationLabel = foodTracking
		? (rationMode === 'half' ? L('TRAVEL.RATION_HALF') : L('TRAVEL.RATION_FULL'))
		: waterTracking ? L('TRAVEL.RATION_WATER_ONLY') : L('TRAVEL.RATION_OFF');
	const cardData = {
		days,
		km,
		modeLabel: L(game.symbaroum.config.TRAVEL_MODE[mode]?.label ?? 'TRAVEL.MODE_MARCH'),
		pace,
		paceLabel: L(game.symbaroum.config.TRAVEL_PACE[pace]?.[mode === 'ride' ? 'rideLabel' : 'label'] ?? 'TRAVEL.PACE_DAY'),
		rationTracking: foodTracking || waterTracking,
		foodTracking,
		waterTracking,
		rationLabel,
		enduringGroup,
		actors: cardActors,
	};
	const content = await foundry.applications.handlebars.renderTemplate('systems/symbaroum/template/chat/travel-day.hbs', cardData);
	await postChat(content, { 'symbaroum.travelCard': cardData });

	/* v1.5 (Punkt 2, je-Besitzer-Karte im Resist-Muster): Pro hunger-
	 * betroffenem Aktor mit aktivem Spieler-Besitzer bekommt der
	 * Spieler eine EIGENE Whisper-Karte mit Würfeln-Taste — die Karte
	 * gehört dem Spieler, damit die Taste nach dem Klick verschwinden
	 * kann (die Tageskarte gehört der SL, Fremde dürfen sie nicht
	 * bearbeiten; genau deshalb ist der je-Besitzer-Weg der richtige).
	 * GM-besessene Aktoren erhalten keine Karte: Die SL nutzt die
	 * Tageskarten-Taste (GM-Fallback). */
	for (const req of hungerRequests) {
		const owners = await getOwnerPlayer(req.actor);
		if (owners.length > 0) {
			game.symbaroum.emit({
				type: 'TravelHungerProbe',
				data: {
					targetUserId: owners[0].id,
					actorId: req.actorId,
					actorName: req.actor.name,
				},
			});
		}
	}

	/* S4.2 (Rudolfs Auswahlrunde 09.11.): Albträume-Anfragekarten
	 * versenden — mit aktivem Spieler-Besitzer geflüstert per Socket
	 * an den Spieler (symbcomms TravelNightmaresProbe, Hunger-Muster);
	 * NSC ohne aktiven Besitzer erhalten eine GM-Karte (die SL würfelt
	 * selbst, gleiche Flagge/Karte). */
	for (const req of nightmaresRequests) {
		await sendNightmaresRequest(req);
	}

	// 6) Zeitsprung (nur auf Wunsch — der Tageswechsel-Hook hat die Zeit
	//    bereits bewegt, das Makro öffnet den Dialog VOR dem Sprung)
	if (advance) {
		await advanceTravelDays(days);
	}
}

/* ----------------------------------------------------------------
 *  Chat-Karten-Buttons (Tageskarte + Buschwissen-Versorgung)
 * ---------------------------------------------------------------- */

/** Strapazen-/Hunger-/Durst-Probe über die bestehende Wurf-Maschinerie. */
async function rollTravelProbe(actorRef, kind = null, healAmount = 0, healDays = 1, attrHeals = []) {
	/* v1.5: Akzeptiert Welt-Aktor-ID (Tageskarte) oder Aktor-Instanz
	 * (Anfrage-Karte); Welt-Aktoren werden auf den SZENEN-VERTRETER
	 * aufgelöst, damit Probe UND Malus-Buchung (recordHungerFailure)
	 * bei unverknüpften Spielsteinen token-lokal laufen — konsistent
	 * mit der Token-First-Tagesbuchung (Option A). */
	const actor = typeof actorRef === 'string'
		? resolveSceneRepresentative(game.actors.get(actorRef))
		: actorRef;
	if (!actor) return;
	/* v1.4 (Rudolfs Punkt 5, rekonstruiert 08.11.): Die Hungerprobe
	 * öffnet den Stärke-Würfeldialog MIT Hunger-Kontext — Titel
	 * „Stärke - Hungerprobe“, Kontextzeile vor dem Modifikator und
	 * automatische Stärke-Malus-Buchung bei Misserfolg (dialog.js);
	 * die GM-Taste „Hunger-Probe scheitert“ ist entfallen. Durst-
	 * und Todesmarsch-Proben laufen seit dem S4-Sammel-Fix über den
	 * identischen Kontext (siehe Flags unten). */
	const ecData = { targetData: { hasTarget: false, leaderTarget: false, actor: {} } };
	if (kind === 'hunger') ecData.travelHungerProbe = true;
	/* S4-Sammel-Fix (Teil 1): Strapazen- und Durst-Probe erhalten den
	 * gleichen Dialog-Kontext wie die Hungerprobe (Titel, Kontext-
	 * zeile, Karte, automatische Buchung bei Misserfolg — dialog.js);
	 * die GM-Tasten „Strapazen-Probe scheitert“ und „Durst-Probe
	 * scheitert“ sind damit entfallen (Tageskarten-Tasten entfernt). */
	if (kind === 'march') ecData.travelMarchProbe = true;
	if (kind === 'thirst') ecData.travelThirstProbe = true;
	/* S4.2 (Rudolfs Auswahlrunde 09.11.): Albträume-Probe — WILLENS-
	 * kraft-Dialog mit Albträume-Kontext; der Misserfolg verhindert
	 * die anstehende Heilung (Versagens-Karte), der Erfolg bucht sie
	 * (healAmount/healDays kommen aus der Anfrage-Karte, siehe
	 * sendNightmaresRequest → dialog.js Auswertung). */
	if (kind === 'nightmares') {
		ecData.travelNightmaresProbe = true;
		ecData.travelNightmaresHeal = Number(healAmount) || 0;
		ecData.travelNightmaresDays = Math.max(1, Number(healDays) || 1);
		/* Geistform-Paket v1, A4: Eigenschafts-Heilung reitet auf der
		 * Albtraeume-Karte mit (Buchung bei bestandener Probe, Muster
		 * heal/days - der Plan klemmt selbst am live gelesenen Schaden). */
		ecData.travelNightmaresAttrHeals = Array.isArray(attrHeals) ? attrHeals : [];
	}
	const attribute = kind === 'nightmares' ? 'resolute' : 'strong';
	await prepareRollAttribute(actor, attribute, null, null, ecData);
}

/**
 * v1.4 (Rudolfs Punkt 5): Fehlschlag der täglichen Hunger-Probe — der
 * Stärke-Malus steigt sofort um 1 (automatisch aus der Wurfauswertung
 * in dialog.js, ersetzt die entfallene GM-Taste „Hunger-Probe scheitert“).
 * Hunger-Paket v1 (Rudolfs Option A, 09.11.2026): Der Malus ist ab jetzt
 * IM Stärke-Gesamtwert gebacken (actor.js _computeSecondaryAttributes
 * zieht das Flag direkt ab) — der Tod-Check prüft daher schlicht
 * strong.total <= 0 (nach dem actor.update steht der neue Malus im
 * frisch gerechneten Total; das frühere manuelle Abziehen des Zählers
 * hier hätte doppelt abgezogen). Stärke 0 → SL-Karte „Tod durch
 * Verhungern“ (kein Auto-Tod — die SL entscheidet, Muster
 * applyTravelCardAction).
 */
export async function recordHungerFailure(actor) {
	if (!actor) return;
	const flags = getTravelFlags(actor);
	flags.strengthLoss += 1;
	await actor.update({ 'flags.symbaroum.travel': flags });
	const strongTotal = Number(actor.system?.attributes?.strong?.total) || 0;
	if (strongTotal <= 0) {
		await postSystemCard(F('TRAVEL.CARD_DEATH_HUNGER', { name: actor.name }), actor);
	} else {
		ui.notifications.info(F('TRAVEL.APPLY_STRENGTH_LOSS', { name: actor.name }));
	}
}

/**
 * S4-Sammel-Fix (Teil 1): Fehlschlag der Strapazen-Probe — automatisch
 * +1W6 Schaden (Floor 0) mit Würfel-Karte; das frühere GM-Tasten-Innere
 * ist jetzt die Funktion, der deathFail-Case delegiert hierher
 * (Altkarten-Kompatibilität). Kein Auto-Tod — die SL entscheidet.
 */
export async function recordMarchFailure(actor) {
	if (!actor) return;
	const dmgRoll = await new Roll('1d6').evaluate();
	const cur = Number(actor.system?.health?.toughness?.value);
	if (Number.isFinite(cur)) {
		await actor.update({ 'system.health.toughness.value': Math.max(0, cur - dmgRoll.total) });
	}
	await postSystemCard(F('TRAVEL.CARD_DEATH_FAIL', { name: actor.name, dmg: dmgRoll.total }), actor, dmgRoll);
}

/**
 * S4-Sammel-Fix (Teil 1): Natürliche 20 auf der Strapazen-Probe (RAW:
 * tödlicher Unfall) — Unfall-Karte, die SL entscheidet (kein Auto-Tod,
 * KEIN zusätzlicher Schadenswurf). Wird aus der Wurfauswertung in
 * dialog.js getriggert; der accident-Case der Tageskarte delegiert
 * hierher (Altkarten-Kompatibilität).
 */
export async function recordMarchAccident(actor) {
	if (!actor) return;
	await postSystemCard(F('TRAVEL.CARD_ACCIDENT', { name: actor.name }), actor);
}

/**
 * S4-Sammel-Fix (Teil 1): Fehlschlag der Durst-Probe — Durst-Todes-
 * Karte (SL entscheidet, kein Auto-Tod, S3-Philosophie); der
 * thirstFail-Case delegiert hierher (Altkarten-Kompatibilität).
 */
export async function recordThirstFailure(actor) {
	if (!actor) return;
	await postSystemCard(F('TRAVEL.CARD_DEATH_THIRST', { name: actor.name }), actor);
}

/**
 * S4.2 (Rudolfs Auswahlrunde 09.11.): Bestandene Albträume-Probe —
 * die zurückgestellte natürliche Heilung wird jetzt gebucht (Klemme
 * erneut geprüft: Istwert <= max, min(value + heal, max); Daten-
 * verlust-Schutz wie im Teil-2-Block) und mit der geflüsterten
 * Heilungs-Karte quittiert (Muster postWhisperSystemCard).
 */
/**
 * Geistform-Paket v1, A4: Heilungs-Plan je Reisetag - je alternativ
 * beschaedigter Eigenschaft (temporaryMod < 0) +1 pro Reisetag,
 * geklemmt am Schaden (Richtung 0, nie darueber hinaus). Reiner
 * Helfer, fuer die Unit-Suite exportiert.
 */
export function planAttributeNaturalHealing(actor, days) {
	const plan = [];
	const healDays = Math.max(0, Number(days) || 0);
	if (healDays <= 0) return plan;
	for (const [name, attr] of Object.entries(actor?.system?.attributes ?? {})) {
		const mod = Number(attr?.temporaryMod ?? 0) || 0;
		if (mod >= 0) continue;
		const amount = Math.min(healDays, -mod);
		if (amount > 0) plan.push({ attribute: name, amount });
	}
	return plan;
}

/**
 * Geistform-Paket v1, A4: Plan anwenden - temporaryMod je Eintrag
 * Richtung 0 buchen (Klemme erneut am live gelesenen Schaden, damit
 * Teilbuchungen oder parallele Aenderungen nie ueber das Ziel
 * hinausschiessen).
 */
export async function applyAttributeNaturalHealing(actor, plan) {
	for (const entry of plan ?? []) {
		const amount = Math.max(0, Number(entry?.amount) || 0);
		const attr = actor?.system?.attributes?.[entry.attribute];
		if (amount <= 0 || !attr) continue;
		const mod = Number(attr.temporaryMod ?? 0) || 0;
		if (mod >= 0) continue;
		const newMod = Math.min(0, mod + amount);
		if (newMod === mod) continue;
		await actor.update({ [`system.attributes.${entry.attribute}.temporaryMod`]: newMod });
	}
}

/** Geistform-Paket v1, A4: Karten-Zeile "Willenskraft +2, Staerke +1". */
function formatAttributeHealList(actor, plan) {
	return (plan ?? [])
		.map((entry) => {
			const label = actor?.system?.attributes?.[entry.attribute]?.label ?? entry.attribute;
			return `${L(label)} +${entry.amount}`;
		})
		.join(', ');
}

/**
 * S4.2 (Rudolfs Auswahlrunde 09.11.): Bestandene Albträume-Probe —
 * die zurückgestellte natürliche Heilung wird jetzt gebucht (Klemme
 * erneut geprüft: Istwert <= max, min(value + heal, max); Daten-
 * verlust-Schutz wie im Teil-2-Block) und mit der geflüsterten
 * Heilungs-Karte quittiert (Muster postWhisperSystemCard).
 * Geistform-Paket v1, A4: Die Anfrage-Karte traegt jetzt auch die
 * Eigenschafts-Heilung (attrHeals); beide Teile buchen unabhaengig
 * voneinander (Zaehigkeit kann voll sein, waehrend Eigenschafts-
 * Schaden noch heilt - und umgekehrt).
 */
export async function recordNightmaresSuccess(actor, healAmount = 0, healDays = 1, attrHeals = []) {
	if (!actor) return;
	const heal = Math.max(0, Number(healAmount) || 0);
	const days = Math.max(1, Number(healDays) || 1);
	const attrPlan = Array.isArray(attrHeals) ? attrHeals : [];
	const curValue = Number(actor.system?.health?.toughness?.value);
	const curMax = Number(actor.system?.health?.toughness?.max);
	const toughnessOk = Number.isFinite(curValue) && Number.isFinite(curMax) && curValue <= curMax && heal > 0;
	if (!toughnessOk && attrPlan.length === 0) return;
	if (toughnessOk) {
		const newValue = Math.min(curValue + heal, curMax);
		const healed = newValue - curValue;
		if (healed > 0) {
			await actor.update({ 'system.health.toughness.value': newValue });
			await postWhisperSystemCard(F('TRAVEL.CARD_NATURAL_HEALING', { name: actor.name, amount: healed, days }), actor);
		}
	}
	if (attrPlan.length > 0) {
		await applyAttributeNaturalHealing(actor, attrPlan);
		await postWhisperSystemCard(F('TRAVEL.CARD_NATURAL_HEALING_ATTR', { name: actor.name, days, attributes: formatAttributeHealList(actor, attrPlan) }), actor);
	}
}

/**
 * S4.2: Misslungene Albträume-Probe — keine Heilung an diesem Tag;
 * geflüsterte Versagens-Karte mit dem etablierten Last-Text
 * (BOON_ROLL.NIGHTMARES_FAILURE), an Spieler-Besitzer + GM.
 */
export async function recordNightmaresFailureCard(actor) {
	if (!actor) return;
	await postWhisperSystemCard(L('BOON_ROLL.NIGHTMARES_FAILURE'), actor);
}

/**
 * S4.2 (Rudolfs Auswahlrunde 09.11.): Anfrage-Karte „Albträume
 *  prüfen“ — mit aktivem Spieler-Besitzer geflüstert per Socket an
 *  den Spieler (symbcomms TravelNightmaresProbe, Hunger-Muster),
 *  sonst GM-Karte (die SL würfelt für den NSC; gleiche Flagge und
 *  Karte, travel.js renderChatMessageHTML wertet beide aus).
 *  healed = Heilungsbetrag, days = abgeschlossene Reisetage (für
 *  die Erfolgs-Buchung + Heilungs-Karte; Klick → rollTravelProbe
 *  'nightmares' → dialog.js → recordNightmaresSuccess).
 */
async function sendNightmaresRequest(req) {
	if (!req?.actor) return;
	const owners = await getOwnerPlayer(req.actor);
	if (owners.length > 0) {
		game.symbaroum.emit({
			type: 'TravelNightmaresProbe',
			data: {
				targetUserId: owners[0].id,
				actorId: req.actorId,
				actorName: req.actor.name,
				heal: req.healed,
				days: req.days,
				attrHeals: Array.isArray(req.attrHeals) ? req.attrHeals : [],
			},
		});
		return;
	}
	// NSC ohne aktiven Spieler-Besitzer: GM-Karte (SL würfelt selbst)
	const html = await foundry.applications.handlebars.renderTemplate('systems/symbaroum/template/chat/travel-probe-request.hbs', {
		introText: L('TRAVEL.NIGHTMARES_REQUEST_TITLE'),
		mainText: F('TRAVEL.NIGHTMARES_REQUEST_MAIN', { name: req.actor.name }),
		buttonText: L('TRAVEL.NIGHTMARES_REQUEST_BUTTON'),
	});
	await ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: L('TRAVEL.SYSTEM_ALIAS') }),
		whisper: ChatMessage.getWhisperRecipients('GM'),
		content: html,
		flags: { [FLAG_SCOPE]: { travelNightmaresRequest: { actorId: req.actorId, actorName: req.actor.name, heal: req.healed, days: req.days, attrHeals: Array.isArray(req.attrHeals) ? req.attrHeals : [] } } },
	});
}

/** GM-Anwendung einer Karten-Aktion (kein Auto-Tod — SL entscheidet). */
async function applyTravelCardAction(dataset) {
	const actor = game.actors.get(dataset.actorId);
	if (!actor || !game.user.isGM) return;
	switch (dataset.kind) {
		case 'hungerFail': {
			// v1.4 (Rudolfs Punkt 5): Die Taste ist aus der Tageskarte
			// ENTFALLEN (der Misserfolg bucht sich aus der Wurfaus-
			// wertung selbst, dialog.js → recordHungerFailure). Der
			// Case bleibt als Kompatibilität für Tageskarten, die
			// vor v1.4 im Chat stehen.
			await recordHungerFailure(actor);
			break;
		}
		case 'deathFail': {
			// S4-Sammel-Fix: GM-Taste entfallen, Misserfolg bucht sich aus
			// der Wurfauswertung (dialog.js → recordMarchFailure); der Case
			// delegiert für Altkarten, die vor dem Sammel-Fix im Chat stehen.
			await recordMarchFailure(actor);
			break;
		}
		case 'accident': {
			// Natürliche 20 auf der Strapazen-Probe (RAW): tödlicher
			// Unfall — Karte, SL entscheidet (kein Auto-Tod); S4-Sammel-
			// Fix delegiert an recordMarchAccident (dialog.js nutzt
			// dieselbe Funktion aus der Wurfauswertung).
			await recordMarchAccident(actor);
			break;
		}
		case 'thirstFail': {
			// S4-Sammel-Fix: GM-Taste entfallen, Misserfolg bucht sich aus
			// der Wurfauswertung (dialog.js → recordThirstFailure); der Case
			// delegiert für Altkarten (kein Auto-Tod, S3-Philosophie).
			await recordThirstFailure(actor);
			break;
		}
		default:
			break;
	}
}

/** Kleine Systemkarte (Muster chatInfoMessage/epilepsy-fit). */
async function postSystemCard(text, actor, roll = null) {
	const content = `<div class="symbaroum chat roll">
		<div class="foreground">
			<h3>${L('TRAVEL.SYSTEM_ALIAS')}</h3>
			${actor ? `<img class="portrait" src="${actor.img}"/>` : ''}
			<p>${text}</p>
			${roll ? `<div class="dice-roll dice-total" data-action="expandRoll"><div class="dice-tooltip">${roll.dice[0]?.results?.map((r) => r.result).join(' + ') ?? roll.total}</div><h4>${roll.total}</h4></div>` : ''}
		</div>
	</div>`;
	await postChat(content, {}, roll ? [createRollData([roll])] : []);
}

/** ChatMessage im Haus-Stil (roll.js-Muster): System-Alias als Sprecher,
 *  aktiver Roll-Modus inkl. Flüster-Zweige, Foundry-applyMode. */
async function postChat(content, flags = {}, rolls = []) {
	const chatData = {
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ alias: L('TRAVEL.SYSTEM_ALIAS') }),
		rolls,
		rollMode: game.settings.get('core', 'messageMode'),
		content,
		flags,
	};
	if (['gm', 'blind'].includes(chatData.rollMode)) {
		chatData.whisper = ChatMessage.getWhisperRecipients('GM');
	} else if (chatData.rollMode === 'self') {
		chatData.whisper = [game.user];
	}
	/* Karten-Sichtbarkeit Schritt 2: Wurfmodus ueber Core statt festem
	   "public"; oeffentlich = SL + ganze Reisegruppe (Reise betrifft die
	   Gruppe, getTravelGroup ist die Mitglieder-Quelle). */
	applyCardAudience(chatData, { affected: getTravelGroup() });
	await ChatMessage.create(chatData);
}

/* ----------------------------------------------------------------
 *  „Vorräte auffüllen (Buschwissen)" v1.1 (Rudolfs Testrunde): Auswahl-
 *  dialog WELCHES Mitglied würfelt, öffentliche Aufforderungs-Karte
 *  an SC (der Spieler würfelt selbst), NSC-Wurf direkt durch die SL.
 *  Der ERTRAG wird als Rations-Items auf den SUCHER gebucht (Rudolfs
 *  v1.1-Entscheidung; RAW: Gesamtmenge 1W6 unterwegs / 1W10 fokussiert,
 *  nicht je Mitglied) — Verteilung per Geben-Dialog. Ersetzt die v1-
 *  Flag-Gutschrift „Gruppe versorgen (N Tage)" komplett.
 * ---------------------------------------------------------------- */

const BUSHCRAFT_REFERENCE = 'bushcraft';

function findBushcraftBoon(actor) {
	return actor?.items.find((it) => it.type === 'boon' && String(it.system?.reference ?? '') === BUSHCRAFT_REFERENCE) ?? null;
}

/** Auswahldialog: WELCHES Reisegruppe-Mitglied sucht Vorräte. */
export function openSupplyRollRequest(actorIds) {
	if (!game.user.isGM) return;
	const pool = (Array.isArray(actorIds) && actorIds.length > 0 ? actorIds : getTravelGroup().map((a) => a.id))
		.map((id) => game.actors.get(id))
		.filter(Boolean);
	const casters = pool.filter((a) => findBushcraftBoon(a));
	if (casters.length === 0) {
		ui.notifications.info(L('TRAVEL.SUPPLY_NO_CASTER'));
		return;
	}
	if (casters.length === 1) {
		triggerSupplyRoll(casters[0]);
		return;
	}
	const modern = isModernDialogActive();
	const options = casters.map((a) => `<option value="${a.id}">${foundry.utils.escapeHTML(a.name)}</option>`).join('');
	symbDialog({
		title: L('TRAVEL.SUPPLY_SELECT_TITLE'),
		content: `<div class="symbaroum travel-dialog${modern ? ' modern-travel-dialog' : ' dialog'}">
			<p>${L('TRAVEL.SUPPLY_SELECT_TEXT')}</p>
			<div class="m-travel-row"><label for="travelSupplyCaster">${L('TRAVEL.SUPPLY_CASTER_LABEL')}</label><select id="travelSupplyCaster">${options}</select></div>
			<p class="m-travel-note">${L('TRAVEL.SUPPLY_SELECT_HINT')}</p>
		</div>`,
		classes: [...(modern ? modernDialogClasses('modern-travel-dialog') : [])],
		width: 440,
		buttons: {
			roll: {
				icon: '<i class="fas fa-leaf"></i>',
				label: L('TRAVEL.SUPPLY_ROLL_BUTTON'),
				callback: (html) => {
					const id = html?.[0]?.querySelector?.('#travelSupplyCaster')?.value;
					const actor = game.actors.get(id);
					if (actor) triggerSupplyRoll(actor);
				},
			},
			cancel: {
				icon: '<i class="fas fa-times"></i>',
				label: L('BUTTON.CANCEL'),
			},
		},
		default: 'roll',
	});
}

/** Wurf anstoßen: SC erhalten eine öffentliche Aufforderungs-Karte
 *  (klickbar nur für Besitzer/GM), NSC würfelt die SL direkt. */
function triggerSupplyRoll(actor) {
	const boonItem = findBushcraftBoon(actor);
	if (!boonItem) {
		ui.notifications.info(L('TRAVEL.SUPPLY_NO_CASTER'));
		return;
	}
	if (actor.hasPlayerOwner) {
		postSupplyRequestCard(actor, boonItem);
	} else {
		actor.usePower(boonItem);
	}
}

async function postSupplyRequestCard(actor, boonItem) {
	const content = `<div class="symbaroum chat roll travel-day-card">
		<div class="foreground">
			<h3>${L('TRAVEL.SUPPLY_REQUEST_TITLE')}</h3>
			<img class="portrait" src="${actor.img}" alt=""/>
			<p>${F('TRAVEL.SUPPLY_REQUEST_TEXT', { name: actor.name })}</p>
			<button type="button" class="travel-probe-button" data-travel-supply-request="${actor.id}"><i class="fas fa-leaf"></i> ${L('TRAVEL.SUPPLY_REQUEST_BUTTON')}</button>
			<p class="travel-day-footnote">${L('TRAVEL.SUPPLY_REQUEST_HINT')}</p>
		</div>
	</div>`;
	await postChat(content, { 'symbaroum.travelSupplyRequest': { actorId: actor.id, boonItemId: boonItem.id } });
}

/* ----------------------------------------------------------------
 *  Ertrags-Buchung (v1.1): Ziel-Item je Kategorie (Stapelerhöhung am
 *  vorhandenen Rations-Item), Anzahl editierbar, am Ziel persistierende
 *  Kapazität (0 = unbegrenzt; Rudolfs „Wasserschlauch"), Überlauf-
 *  und Belastungsvorschau live.
 * ---------------------------------------------------------------- */

/** Optionale Stapel-Kapazität am Item (system.maxNumber; S4 v1.3:
 *  gepflegt per Stepper im Status-Tab, NICHT mehr im Buchungsdialog). */
function itemCapacity(item) {
	const n = Number(item?.system?.maxNumber);
	return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/** Verbleibender Platz im Ziel (Infinity = unbegrenzt). S4 v1.3:
 *  Kapazitäts-Items zählen rationCount (nicht die Item-Anzahl). */
function capacityHeadroom(item) {
	const cap = itemCapacity(item);
	if (cap <= 0) return Infinity;
	return Math.max(0, cap - getAvailableRations(item));
}

function categoryLabel(category) {
	return category === 'wasserration'
		? L('RESOURCE_CATEGORY.WATER_RATION')
		: L('RESOURCE_CATEGORY.FOOD_RATION');
}

/** Buchungsdialog des Ertrags am Sucher. */
export function openTravelSupplyBooking(actorId, yieldTotal) {
	/* v1.4.2 (Rudolfs Freigabe 20.11., Testrunde-9-Nachfrage): Der
	   Wuerfelnde soll den Buchungsdialog SELBST sehen und bedienen
	   koennen (Geben-Dialog-Muster) - die Buchung laeuft ueber normale
	   Item-Updates, Besitzrechte am Aktor genuegen dafuer, kein GM-
	   Socket noetig. Die SL bleibt ueber den v2.11-Relay zustandig,
	   wenn der Wuerfelnde KEINE Besitzrechte hat (NSC-Sucher, fremder
	   Charakter). */
	const actor = game.actors.get(actorId);
	if (!actor || !actor.isOwner) return;
	const n = Math.max(1, Math.round(Number(yieldTotal) || 1));
	const rows = [];
	for (const category of RATION_CATEGORIES) {
		// v1.3 (Rudolfs Punkt 15 + Kategorie-Regel): Kapazitäts-ESSens-
		// rationen (Wegbrot: 1 Brot = N Teile, backt sich nicht im
		// Wald) sind KEINE Buschwissen-Ziele; einfache Essens-Stapel
		// und ALLE Wasserrationen (auch der auffüllbare Wasserschlauch)
		// bleiben buchbar.
		const items = actor.items.filter(
			(it) =>
				isRationItem(it) &&
				String(it.system.resourceCategory) === category &&
				!(category === 'essensration' && isCapacityRationItem(it))
		);
		if (items.length === 0) {
			rows.push(`<div class="m-travel-sec">${categoryLabel(category)}</div>
			<p class="m-travel-note">${F('TRAVEL.SUPPLY_NO_TARGET', { category: categoryLabel(category), name: actor.name })}</p>`);
			continue;
		}
		const options = items
			.map((it) => {
				// v1.3: Bestand = verfügbare Rationen; Kapazitäts-Ziele
				// (Wasserschlauch) zeigen „x / Kap“ statt „Bestand x“
				const cap = itemCapacity(it);
				return `<option value="${it.id}">${foundry.utils.escapeHTML(it.name)} — ${
					cap > 0 ? F('TRAVEL.SUPPLY_STOCK_CAP', { count: getAvailableRations(it), cap }) : F('TRAVEL.SUPPLY_STOCK', { count: getAvailableRations(it) })
				}</option>`;
			})
			.join('');
		rows.push(`<div class="m-travel-sec">${categoryLabel(category)}</div>
			<div class="m-travel-row">
				<label>${L('TRAVEL.SUPPLY_TARGET_LABEL')}</label>
				<select data-travel-target="${category}">${options}</select>
			</div>
			<div class="m-travel-row">
				<label>${L('TRAVEL.SUPPLY_AMOUNT_LABEL')}</label>
				<input type="number" min="0" step="1" data-travel-amount="${category}" value="${n}">
				<span class="m-travel-note" data-travel-room="${category}"></span>
			</div>`);
	}
	const modern = isModernDialogActive();
	symbDialog({
		title: F('TRAVEL.BOOKING_TITLE', { name: actor.name }),
		content: `<div class="symbaroum travel-dialog${modern ? ' modern-travel-dialog' : ' dialog'}">
			<p>${F('TRAVEL.BOOKING_TEXT', { name: actor.name, count: n })}</p>
			${rows.join('')}
			<div class="m-travel-sec">${L('TRAVEL.BOOKING_LOAD_SEC')}</div>
			<p class="m-travel-note" data-travel-load></p>
			<p class="m-travel-note">${L('TRAVEL.BOOKING_LOAD_HINT')}</p>
		</div>`,
		classes: [...(modern ? modernDialogClasses('modern-travel-dialog') : [])],
		width: 560,
		onRender: (element) => {
			const refresh = () => updateBookingPreview(element, actor);
			for (const el of element?.querySelectorAll?.('[data-travel-target], [data-travel-amount]') ?? []) {
				el.addEventListener('change', refresh);
				el.addEventListener('input', refresh);
			}
			refresh();
		},
		buttons: {
			book: {
				icon: '<i class="fas fa-basket-shopping"></i>',
				label: L('TRAVEL.BOOKING_BUTTON'),
				callback: (html) => submitTravelSupplyBooking(html, actor, n),
			},
			cancel: {
				icon: '<i class="fas fa-times"></i>',
				label: L('BUTTON.CANCEL'),
			},
		},
		default: 'book',
	});
}

/** Eingaben des Buchungsdialog lesen. */
function readBookingInputs(element) {
	const out = {};
	for (const category of RATION_CATEGORIES) {
		const targetSel = element?.querySelector?.(`[data-travel-target="${category}"]`);
		const amountEl = element?.querySelector?.(`[data-travel-amount="${category}"]`);
		if (!targetSel || !amountEl) continue;
		out[category] = {
			itemId: targetSel.value,
			amount: Math.max(0, Math.round(Number(amountEl.value) || 0)),
		};
	}
	return out;
}

/** Live-Vorschau: Platz je Kategorie + Belastungs-Projektion. */
function updateBookingPreview(element, actor) {
	const inputs = readBookingInputs(element);
	let extraGE = 0;
	for (const [category, inp] of Object.entries(inputs)) {
		const item = actor.items.get(inp.itemId);
		if (!item) continue;
		const room = capacityHeadroom(item);
		const booked = Math.min(inp.amount, Number.isFinite(room) ? room : inp.amount);
		const overflow = inp.amount - booked;
		// v1.3: Buchungen auf Kapazitäts-Items füllen rationCount und
		// ändern Item-Anzahl/Gewicht bewusst NICHT (Gewicht/Preis =
		// manuelle Buchhaltung, Rudolfs Wegbrot-Vorgabe) — die Last-
		// Vorschau zählt nur Buchungen auf einfache Stapel.
		extraGE += isCapacityRationItem(item) ? 0 : (getWeightCategory(item.system?.weight).value ?? 0) * booked;
		const roomEl = element?.querySelector?.(`[data-travel-room="${category}"]`);
		if (roomEl) {
			roomEl.textContent = overflow > 0
				? F('TRAVEL.SUPPLY_ROOM_OVERFLOW', { count: room })
				: Number.isFinite(room) ? F('TRAVEL.SUPPLY_ROOM', { count: room }) : L('TRAVEL.SUPPLY_ROOM_INF');
			roomEl.classList.toggle('travel-warn', overflow > 0);
		}
	}
	const enc = getEncumbranceData(actor);
	const loadEl = element?.querySelector?.('[data-travel-load]');
	if (loadEl) {
		if (!enc.enabled) {
			loadEl.textContent = L('TRAVEL.BOOKING_LOAD_OFF');
		} else {
			const projLoad = Math.round((enc.loadGE + extraGE) * 100) / 100;
			const projState = projLoad > enc.hardLimit ? 'over' : projLoad > enc.baseLimit ? 'loaded' : 'ok';
			const stateLabel = projState === 'over' ? L('WEIGHT.STATE_OVER') : projState === 'loaded' ? L('WEIGHT.STATE_LOADED') : L('WEIGHT.STATE_OK');
			loadEl.textContent = F('TRAVEL.BOOKING_LOAD', { now: enc.loadDisplay, after: formatGE(projLoad), extra: formatGE(extraGE), state: stateLabel });
			// Warnfarbe bei Zustands-Verschlechterung durch die Buchung
			const order = ['ok', 'loaded', 'over'];
			loadEl.classList.toggle('travel-warn', order.indexOf(projState) > order.indexOf(enc.state));
		}
	}
}

/** Buchen: Kapazität am Ziel persistieren, Stapel auffüllen, Überlauf
 *  melden, Ergebnis-Karte mit Geben-Knöpfen. */
async function submitTravelSupplyBooking(html, actor, yieldTotal) {
	const element = html?.[0] ?? null;
	if (!element) return;
	const inputs = readBookingInputs(element);
	const booked = [];
	let overflowTotal = 0;
	for (const [category, inp] of Object.entries(inputs)) {
		const item = actor.items.get(inp.itemId);
		if (!item) continue;
		// v1.3: Die Kapazität wohnt seit v1.3 im Blatt (Status-Tab-
		// Stepper) — der Dialog pflegt sie nicht mehr, klemmt aber an
		// sie (capacityHeadroom ist rationCount-bewusst).
		const room = capacityHeadroom(item);
		const take = Math.min(inp.amount, Number.isFinite(room) ? room : inp.amount);
		const overflow = Math.max(0, inp.amount - take);
		overflowTotal += overflow;
		if (take > 0) {
			// v1.3 (Kapazitätsmodell): Kapazitäts-Ziele (z. B. Wasser-
			// schlauch) füllen system.rationCount — die Item-Anzahl
			// bleibt 1 (verkauft/wiegt als 1); einfache Stapel
			// erhöhen die Anzahl wie bisher.
			if (isCapacityRationItem(item)) {
				await item.update({ 'system.rationCount': getRationCount(item) + take });
			} else {
				await item.update({ 'system.number': getItemCount(item) + take });
			}
		}
		if (take > 0 || overflow > 0) {
			booked.push({ item, category, take, overflow });
		}
	}
	if (booked.length === 0) {
		ui.notifications.info(L('TRAVEL.BOOKING_NOTHING'));
		return;
	}
	await postSupplyBookingCard(actor, yieldTotal, booked);
	if (overflowTotal > 0) {
		ui.notifications.warn(F('TRAVEL.BOOKING_OVERFLOW_TOAST', { count: overflowTotal }));
	}
}

/** Ergebnis-Karte: gebuchte Stapel + Geben-Knöpfe (SL oder Geber-Besitzer). */
async function postSupplyBookingCard(actor, yieldTotal, booked) {
	const lines = booked
		.map((b) => {
			const base = b.take > 0 ? F('TRAVEL.BOOKING_CARD_LINE', { count: b.take, item: b.item.name, stock: getAvailableRations(b.item) }) : '';
			const over = b.overflow > 0 ? ` <span class="travel-warn">${F('TRAVEL.BOOKING_CARD_OVERFLOW', { count: b.overflow })}</span>` : '';
			const give = b.take > 0
				? ` <button type="button" class="travel-probe-button" data-travel-give="${b.item.id}" data-travel-giver="${actor.id}"><i class="fas fa-hand-holding"></i> ${L('TRAVEL.BOOKING_GIVE_BUTTON')}</button>`
				: '';
			return `<p>${base}${over}${give}</p>`;
		})
		.join('');
	const content = `<div class="symbaroum chat roll travel-day-card">
		<div class="foreground">
			<h3>${L('TRAVEL.SUPPLY_CARD_TITLE')}</h3>
			<img class="portrait" src="${actor.img}" alt=""/>
			<p>${F('TRAVEL.BOOKING_CARD_TEXT', { name: actor.name, count: yieldTotal })}</p>
			${lines}
			<p class="travel-day-footnote">${L('TRAVEL.BOOKING_CARD_GIVE_HINT')}</p>
		</div>
	</div>`;
	await postChat(content, { 'symbaroum.travelSupplyBooking': { actorId: actor.id } });
}

/** Chat-Ankündigung des Makro-Flips (v1.1, P3): Zustand im Chat-Log
 *  statt nur Toast. */
export async function announceRationTracking({ on = true, masterOn = false, food, water } = {}) {
	if (!game.user.isGM) return;
	const foodOn = food ?? on;
	const waterOn = water ?? on;
	const content = `<div class="symbaroum chat roll">
		<div class="foreground">
			<h3>${L('TRAVEL.SYSTEM_ALIAS')}</h3>
			<p>${foodOn || waterOn ? L('TRAVEL.TRACKING_ON_CHAT') : L('TRAVEL.TRACKING_OFF_CHAT')}</p>
			<p class="m-travel-note">${F('TRAVEL.TRACKING_STATE', { food: foodOn ? '✓' : '✗', water: waterOn ? '✓' : '✗' })}</p>
			${masterOn ? `<p class="m-travel-note">${L('TRAVEL.MASTER_ON_NOTE')}</p>` : ''}
		</div>
	</div>`;
	await postChat(content, {});
}

/* ----------------------------------------------------------------
 *  Runtime-Registrierung (hooks.js ruft setupTravelRuntime im ready;
 *  das Reisegruppen-Kontextmenü separat in registerTravelContextMenu,
 *  das hooks.js bereits IM INIT aufruft — siehe Kommentar dort)
 * ---------------------------------------------------------------- */

/* ----------------------------------------------------------------
 *  S4-Reisegruppen-Fix v1.1 (Root Cause siehe Diagnose R1–R6):
 *  „Reisegruppe: Mitgliedschaft umschalten" erschien nie im Sidebar-
 *  Kontextmenü, weil Foundry V14 das Kontextmenü des Aktor-Verzeich-
 *  nisses EINMALIG beim ersten App-Render aufbaut (DocumentDirectory
 *  _onFirstRender → _createContextMenu → Hook-Dispatch) und die
 *  Einträge in der ContextMenu-Instanz EINGEFROREN werden. Der erste
 *  Sidebar-Render läuft aber VOR dem ready-Hook (initializeUI ruft
 *  ui.sidebar.render asynchron ohne await; ready feuert erst nach
 *  canvas.initializing) — die bisherige Registrierung auf ready kam
 *  damit IMMER zu spät. Fix: Registrierung auf INIT verlegen; L()/
 *  Settings/game.user werden ohnehin erst im Hook-Dispatch zur
 *  Laufzeit gebraucht, i18n ist da längst geladen.
 * ---------------------------------------------------------------- */
export function registerTravelContextMenu() {
	// Mitgliedschafts-Flag per Kontextmenü am Akteure-Verzeichnis
	// (Runde-3-Entscheidung statt Ordner; V13/14-Ersatz für das tote
	// getActorDirectoryEntryContext — Hook-Name verifiziert am
	// Foundry-V14-API-Doc: getDocumentContextOptions, substituiert
	// „Document" → getActorContextOptions; Callback/Condition erhalten
	// das Zeilen-Element, Aktor über dataset.documentId/entryId).
	Hooks.on('getActorContextOptions', (app, menuItems) => {
		menuItems.push({
			name: L('TRAVEL.CONTEXT_TOGGLE'),
			icon: '<i class="fa-solid fa-person-hiking"></i>',
			callback: (li) => {
				li = li instanceof HTMLElement ? li : li[0];
				const actor = game.actors.get(li?.dataset?.documentId ?? li?.dataset?.entryId);
				if (actor) toggleTravelMembership(actor);
			},
			condition: (li) => {
				if (!game.user.isGM || !isTravelEnabled()) return false;
				li = li instanceof HTMLElement ? li : li[0];
				const id = li?.dataset?.documentId ?? li?.dataset?.entryId;
				return !!game.actors.get(id);
			},
		});
	});
}

export async function setupTravelRuntime() {
	// v1.1-Migration: den S4-v1-Sammelschalter EINMALIG auf die zwei
	// getrennten Schalter überführen (rationTracking bleibt als interner
	// Wert erhalten, Bestehende Welten verlieren ihren Zustand nicht)
	try {
		if (!game.settings.get('symbaroum', 'travelSplitMigrated')) {
			if (game.settings.get('symbaroum', 'rationTracking')) {
				await game.settings.set('symbaroum', 'foodTrackingEnabled', true);
				await game.settings.set('symbaroum', 'waterTrackingEnabled', true);
			}
			await game.settings.set('symbaroum', 'travelSplitMigrated', true);
		}
	} catch (err) {}
	/* EINHEITS-TAKT-Migration (Rudolfs Freigabe 12.12.): Bestehende
	 * Welten mit LEGACY-Zeitstempel-Anker einmalig auf die neue Takt-
	 * Nummer ueberfuehren; der angefangene LEGACY-Rest verfaellt
	 * dabei (verschmerzbar, Rudolf). */
	try {
		const legacyAnchor = Number(game.settings.get('symbaroum', 'travelLastCorruptionTime')) || 0;
		const currentMark = Number(game.settings.get('symbaroum', 'corruptionDecayMark')) || 0;
		if (legacyAnchor > 0 && currentMark <= 0) {
			await game.settings.set('symbaroum', 'corruptionDecayMark', worldTimeRoundIndex(legacyAnchor) ?? 0);
		}
	} catch (taktMigrateError) {}
	// Tageswechsel-Engine: läuft auf JEDEM Client, verarbeitet nur der GM
	Hooks.on('updateWorldTime', (worldTime) => handleWorldTimeUpdate(worldTime));

	/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.): Intervall-
	 * Sweep an der Weltzeit-Engine - bewusst EIGENER updateWorldTime-Hook
	 * (NICHT innerhalb handleWorldTimeUpdate: die Gebiets-Mechanik haengt
	 * nicht an den Reise-Regeln). Verarbeitet nur der aktive GM. */
	Hooks.on('updateWorldTime', (worldTime) => handleNagendSweep(worldTime));
	/* Variante B des Konzepts: Session-Start-Erinnerung - einmalige GM-
	 * Notification bei Login/Reload, solange die Mechanik aktiv ist. */
	if (game.user.isGM && isNagendActive()) {
		ui.notifications.info(F('NAGEND.SESSION_REMINDER', { config: nagendConfigLabel() }));
	}
	/* Ausloese-Taste der Nagend-Probe-Karte (gefluesterte Karte, Muster
	 * travelCard-Buttons): Besitzer ODER GM duerfen wuerfeln. */
	Hooks.on('renderChatMessageHTML', (message, html) => {
		if (!message.getFlag(FLAG_SCOPE, 'nagendCard')) return;
		html.querySelectorAll('[data-nagend-probe]').forEach((btn) => {
			btn.addEventListener('click', async () => {
				const actor = game.actors.get(btn.dataset.nagendProbe);
				if (!actor) return;
				if (!game.user.isGM && !actor.isOwner) return;
				/* NAGENDE KORRUPTION v1.3 (Rudolfs v1.2-Testrunde: "Bei
				 * Gebieten mit zwei Eigenschaften: Beide Tasten
				 * loeschen, wenn eine angeklickt wird" + Kurskorrektur
				 * "Auch fuer GM bleibt die Karte, wenn beide Tasten
				 * verschwinden"): Ein Klick entfernt ALLE [data-
				 * nagend-probe]-Tasten dieser Karte (Dual-Karte: beide
				 * Eigenschaften, Single-Karte automatisch mit); die
				 * Karte selbst bleibt als Beleg fuer ALLE. Bewusst
				 * OHNE message.delete: Der v1.1-Zweig testete message.
				 * canDelete, die ChatMessage hat diese Eigenschaft
				 * nicht (undefined = stets falsy) - er lief NIE, beim
				 * Spieler verschwand nur DIE geklickte Taste, Karte
				 * und Zweit-Taste blieben (Rudolfs Befund). Das
				 * Loesch-Muster hungerRequest passt hier nicht: Jene
				 * Karte gehoert dem Klickenden (auf seinem Client er-
				 * zeugt), die Nagend-Karte gehoert dem GM-Client (der
				 * Sweep laeuft dort), ein Spieler duerfte sie nie
				 * loeschen. Einheitlich: Karte bleibt, Tasten weg,
				 * Wurf laeuft. */
				html.querySelectorAll('[data-nagend-probe]').forEach((b) => b.remove());
				await rollNagendProbes(actor, btn.dataset.nagendAttr || null);
			});
		});
	});

	// Chat-Karten-Buttons der Tageskarte + Versorgungskarte
	Hooks.on('renderChatMessageHTML', (message, html) => {
		// Probe-Buttons (Stärke-Proben über die bestehende Maschinerie):
		// GM und Blattbesitzer
		const cardData = message.getFlag(FLAG_SCOPE, 'travelCard');
		if (cardData) {
			html.querySelectorAll('[data-travel-probe]').forEach((btn) => {
				btn.addEventListener('click', async () => {
					const actor = game.actors.get(btn.dataset.travelProbe);
					if (!actor) return;
					if (!game.user.isGM && !actor.isOwner) return;
					// v1.4: data-kind (hunger/thirst/march) aus der Tageskarte —
					// nur die Hungerprobe öffnet den Dialog mit Hunger-Kontext.
					await rollTravelProbe(btn.dataset.travelProbe, btn.dataset.kind ?? null);
				});
			});
			// v1.5 (Rudolfs Entscheidung „Fallback nur für GM sichtbar“):
			// Die Hungerprobe-Taste der Tageskarte ist SL-Fallback —
			// Spieler würfeln über ihre EIGENE Anfrage-Karte (je-
			// Besitzer-Muster, siehe TravelHungerProbe in completeTravel-
			// Days). Nicht-GM sehen die Taste nicht (Muster data-
			// travel-apply); Durst/Todesmarsch bleiben besitzer-geget.
			if (!game.user.isGM) {
				html.querySelectorAll('[data-travel-probe][data-kind="hunger"]').forEach((btn) => btn.remove());
			}
			// GM-Anwendungsknöpfe: nur für die SL sichtbar verdrahtet
			if (game.user.isGM) {
				html.querySelectorAll('[data-travel-apply]').forEach((btn) => {
					btn.addEventListener('click', () => applyTravelCardAction(btn.dataset));
				});
			} else {
				html.querySelectorAll('[data-travel-apply]').forEach((btn) => btn.remove());
			}
		}
		// v1.5 (Punkt 2): Je-Besitzer-Anfrage-Karte „Hungerprobe" — der
		// Besitzer würfelt SELBST (Karte gehört ihm, erzeugt auf seinem
		// Client, siehe symbcomms.js TravelHungerProbe). Nach dem Klick
		// verschwindet die Karte KOMPLETT (message.delete, bewusste
		// Ausgestaltung) und der Stärke-Würfeldialog mit Hunger-Kontext
		// öffnet; der Misserfolg buchtet über den Szenen-Vertreter
		// konsistent zur Token-First-Tagesbuchung.
		const hungerRequest = message.getFlag(FLAG_SCOPE, 'travelHungerRequest');
		if (hungerRequest) {
			html.querySelectorAll('[data-travel-hunger-request]').forEach((btn) => {
				btn.addEventListener('click', async () => {
					const world = game.actors.get(hungerRequest.actorId);
					const actor = world ? resolveSceneRepresentative(world) : null;
					if (!actor) return;
					if (!game.user.isGM && !actor.isOwner) return;
					await message.delete();
					await rollTravelProbe(actor, 'hunger');
				});
			});
		}
		// v1.1: Aufforderungs-Karte „Vorräte auffüllen" — klickbar nur
		// für Blattbesitzer und GM (der Spieler würfelt SELBST)
		/* S4.2 (Rudolfs Auswahlrunde 09.11.): Anfrage-Karte Albtraeume
		 * pruefen - Spieler-Besitzer wuerfelt selbst (Karte gehoert ihm,
		 * erzeugt auf seinem Client via symbcomms TravelNightmaresProbe)
		 * oder die SL wuerfelt fuer NSC (GM-Karte aus sendNightmaresRequest,
		 * gleiche Flagge). Nach dem Klick verschwindet die Karte
		 * KOMPLETT (Muster hungerRequest) und der Willenskraft-Wurfdialog
		 * mit Albtraeume-Kontext oeffnet: Erfolg bucht die zurueckgestellte
		 * Heilung (recordNightmaresSuccess), Misserfolg verhindert sie
		 * (Versagens-Karte, dialog.js). */
		const nightmaresRequest = message.getFlag(FLAG_SCOPE, 'travelNightmaresRequest');
		if (nightmaresRequest) {
			html.querySelectorAll('[data-travel-nightmares-request]').forEach((btn) => {
				btn.addEventListener('click', async () => {
					const world = game.actors.get(nightmaresRequest.actorId);
					const actor = world ? resolveSceneRepresentative(world) : null;
					if (!actor) return;
					if (!game.user.isGM && !actor.isOwner) return;
					await message.delete();
					await rollTravelProbe(
						actor,
						'nightmares',
						Number(nightmaresRequest.heal) || 0,
						Number(nightmaresRequest.days) || 1,
						Array.isArray(nightmaresRequest.attrHeals) ? nightmaresRequest.attrHeals : []
					);
				});
			});
		}
		const request = message.getFlag(FLAG_SCOPE, 'travelSupplyRequest');
		if (request) {
			html.querySelectorAll('[data-travel-supply-request]').forEach((btn) => {
				btn.addEventListener('click', () => {
					const actor = game.actors.get(btn.dataset.travelSupplyRequest);
					const boonItem = actor?.items.get(request.boonItemId) ?? findBushcraftBoon(actor);
					if (!actor || !boonItem) return;
					if (!game.user.isGM && !actor.isOwner) return;
					actor.usePower(boonItem);
				});
				const actor = game.actors.get(btn.dataset.travelSupplyRequest);
				if (!game.user.isGM && !(actor && actor.isOwner)) btn.remove();
			});
		}
		// v1.4.2: Ertrags-Buchungskarte — Geben-Knöpfe für die SL ODER
		// den Besitzer des Geber-Aktors (Spieler buchen seit v1.4.2
		// selbst; transfer.js kuemmert sich um Rechte und Relay).
		if (message.getFlag(FLAG_SCOPE, 'travelSupplyBooking')) {
			const giveBtns = html.querySelectorAll('[data-travel-give]');
			giveBtns.forEach((btn) => {
				const actor = game.actors.get(btn.dataset.travelGiver);
				if (!actor || (!game.user.isGM && !actor.isOwner)) {
					btn.remove();
					return;
				}
				btn.addEventListener('click', () => {
					const giver = game.actors.get(btn.dataset.travelGiver);
					const item = giver?.items.get(btn.dataset.travelGive);
					if (giver && item) openGiveDialog(giver, item);
				});
			});
		}
	});

	// Buschwissen-Ertrag → Buchungsdialog (v1.1: Ertrag als Rations-
	// Items auf den Sucher statt Flag-Gutschrift; boon.js feuert den Hook
	// bei aktivem Master-Setting, bewusst lose gekoppelt — kein Import-
	// Zykel zwischen boon.js und travel.js in DIESER Richtung)
	Hooks.on('symbaroum:bushcraftYield', (data) => {
		if (!isTravelEnabled()) return;
		if (!Number.isFinite(Number(data?.days)) || Number(data?.days) <= 0) return;
		if (game.user.isGM) {
			openTravelSupplyBooking(data.actorId, data.days);
			return;
		}
		/* v1.4.2: Spieler-direkt - der Wuerfelnde mit Besitz am Aktor
		   oeffnet den Buchungsdialog selbst (kein SL-Detour mehr);
		   der Relay darunter bleibt als Fallback fuer Wuerfelnde ohne
		   Besitzrechte (Muster bleibt TravelHungerProbe). */
		const forager = game.actors.get(data.actorId);
		if (forager?.isOwner) {
			openTravelSupplyBooking(data.actorId, data.days);
			return;
		}
		/* v2.11 (Rudolfs Testrunde-10-Punkt 4): Der Ertrags-Hook feuert
		   NUR auf dem Client, der WÜRFELT — bisher mit GM-Gate: Würfelte
		   der SPIELER (Aufforderungskarte „Vorräte auffüllen“ oder Segen
		   am eigenen Blatt), ging der Ertrag auf dem Spieler-Client ver-
		   loren und die SL sah den Buchungsdialog nie; automatisches
		   Buchen lief nur, wenn die SL selbst würfelte (NSC-Sucher, Klick
		   auf Karte/Token — Rudolfs „Token auf Canvas“-Korrelation).
		   Relay an die SL (Muster TravelHungerProbe, symbcomms-Kanal):
		   Der SL-Client öffnet den Buchungsdialog, egal wer würfelt.
		   Gebucht wird weiterhin auf den WELT-AKTOR (Aktorblatt-Ebene),
		   wie das Rationsabbuchen nach „Reisetag abschließen“. */
		game.symbaroum.emit({ type: 'TravelBushcraftYield', data: { actorId: data.actorId, days: Number(data.days) } });
	});
	/* v2.11: Socket-Empfang des Buschwissen-Relays — nur der GM-Client
	   öffnet den Buchungsdialog (mehrere GM-Clients öffnen ihn je einmal,
	   wie bei TravelHungerProbe auch). */
	game.socket.on('system.symbaroum', (msg) => {
		if (msg?.type !== 'TravelBushcraftYield' || !game.user.isGM) return;
		const days = Number(msg.data?.days);
		if (!Number.isFinite(days) || days <= 0) return;
		openTravelSupplyBooking(msg.data.actorId, days);
	});
}
