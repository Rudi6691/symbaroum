/**
 * A6 Blatt-Überarbeitung: Alternative (modernisierte) Spieler- und Monsterblätter.
 *
 * Rudolfs Design-Entscheidungen (25.10.2026, Konzept-Mockup "a6-blatt-konzept"):
 *  - Welt-Settings-Block "Alternative Spieler- und Monsterblätter" (nur GM):
 *    Aktivierungs-Checkbox (Default AUS) + Taste "Designeinstellungen…".
 *  - Der Designeinstellungs-Dialog (GM, registerMenu): Farbwelt (dunkel/klassisch),
 *    Belastungsvariante (Halbrund-Gauge / Segmentring) und die Standard-
 *    Ansicht fuer alle Nutzer. Die TAB-ICONS sind seit dem 30.11.2026 FEST
 *    (Rudolfs Entscheidung: die Spieler haben sich an die Icons gewoehnt) -
 *    MODERN_TAB_ICONS unten ist die einzige Icon-Quelle, der Dialog hat kein
 *    Icon-Feld mehr, und in Welt-Designs gespeicherte Alt-Icons werden
 *    ignoriert (bleiben harmlos liegen, kein Zwangs-Cleanup noetig).
 *  - Individuelle Praeferenz pro Nutzer (klassisch/modern), welt-weit gespeichert:
 *    User-Flags (game.user.setFlag) - Foundry erlaubt Nicht-GM-Nutzern keine
 *    Schreibzugriffe auf Welt-Settings, User-Flags sind genauso welt-persistiert
 *    und pro Nutzer schreibbar (browser-unabhängig).
 *  - Umschalten über einen Icon-Button im Blattkopf (auch für Spieler), wenn die
 *    Alternative in den Welt-Settings aktiviert ist.
 *
 * Design-Werte liegen im Welt-Setting 'modernSheetDesign' (Object). Fehlende
 * Schlüssel werden mit MODERN_SHEET_DEFAULT_DESIGN aufgefüllt - alte Stände
 * bleiben damit kompatibel, wenn später Felder dazukommen.
 */
const { HandlebarsApplicationMixin, Application } = foundry.applications.api;

/** Standard-Design der alternativen Blätter (Rudolfs Mockup-Defaults). */
export const MODERN_SHEET_DEFAULT_DESIGN = {
	theme: 'dark',
	gauge: 'half',
	defaultStyle: 'classic',
};

/** FESTE Tab-Icons der modernen Rail (30.11.2026, Rudolfs Entscheidung in
 *  der Effekte-Tab-Designrunde: die konfigurierbaren Welt-Design-Icons
 *  werden stillgelegt - die Spieler haben sich an diese Icons gewoehnt).
 *  Einzige Icon-Quelle fuer player-modern.hbs; der GM-Design-Dialog hat
 *  seitdem kein Icon-Feld mehr. */
export const MODERN_TAB_ICONS = Object.freeze({
	combat: 'fas fa-hand-fist',
	effects: 'fas fa-person-rays',
	powers: 'fas fa-wand-magic-sparkles',
	gear: 'fas fa-bag-shopping',
	bio: 'fas fa-book-open',
	notes: 'fas fa-feather-pointed',
});

/**
 * Wirksamkeits-Gesamtstand des Designs (gespeichert + Defaults gemischt).
 * @returns {{theme: string, gauge: string, defaultStyle: string, icons: object}}
 */
export function getModernSheetDesign() {
	let stored = {};
	try {
		stored = game.settings.get('symbaroum', 'modernSheetDesign') ?? {};
	} catch {
		stored = {};
	}
	const design = foundry.utils.mergeObject(foundry.utils.deepClone(MODERN_SHEET_DEFAULT_DESIGN), stored);
	// Feste Icons (30.11.): ein liegender 'icons'-Schluessel aus Alt-Welt-
	// Designs wird aktiv entfernt (MODERN_TAB_ICONS ist die einzige Icon-
	// Quelle); im Welt-Setting selbst bleibt er unangetastet liegen und
	// stoert niemanden.
	delete design.icons;
	if (design.theme !== 'classic') design.theme = 'dark';
	if (design.gauge !== 'ring') design.gauge = 'half';
	if (design.defaultStyle !== 'modern') design.defaultStyle = 'classic';
	return design;
}

/**
 * Ansicht des aktuellen Nutzers (klassisch/modern). Reihenfolge:
 * User-Flag (individuell) > Design-Default (GM) > klassisch.
 * @returns {'modern'|'classic'}
 */
export function getModernSheetUserStyle() {
	const flagged = game.user.getFlag('symbaroum', 'modernSheetStyle');
	if (flagged === 'modern' || flagged === 'classic') return flagged;
	return getModernSheetDesign().defaultStyle;
}

/**
 * A6v5 (Testrunde 4, Rudolfs Frage): individuelle FARBWELT (dunkel/klassisch)
 * des aktuellen Nutzers für die moderne Ansicht. Gespeichert als User-Flag
 * 'modernSheetTheme' ('dark'|'classic'); UNSET = Welt-Default aus den
 * Designeinstellungen (nur der Nutzer selbst schaltet um - sein Flag gewinnt
 * gegen das Welt-Design, ohne es für andere zu ändern).
 * @returns {'dark'|'classic'|null}
 */
export function getModernSheetUserTheme() {
	const flagged = game.user.getFlag('symbaroum', 'modernSheetTheme');
	if (flagged === 'dark' || flagged === 'classic') return flagged;
	return null;
}

/**
 * Wirksames Design = Welt-Design mit der individuellen Farbwelt des Nutzers
 * (User-Flag > Welt-Default). Nur das theme-Feld wird überschrieben;
 * Gauge/Icons/DefaultStyle bleiben Welt-Sache.
 * @returns {{theme: string, gauge: string, defaultStyle: string, icons: object}}
 */
export function getModernSheetEffectiveDesign() {
	const design = getModernSheetDesign();
	const userTheme = getModernSheetUserTheme();
	if (userTheme) design.theme = userTheme;
	return design;
}

/**
 * Automatisierungspaket 1 (28.10.): Würfeldialoge im modernen Design.
 * Aktiv, wenn dieselben Bedingungen wie für die modernen Blätter gelten:
 * Welt-Setting 'modernSheetEnabled' UND der Nutzer steht auf 'modern'
 * ( Rudolfs Entscheidung: pro User GLOBAL - auch Makro-/Chat-Würfe folgen
 * der Blatt-Ansicht des Nutzers). Gibt null zurück, wenn das klassische
 * Dialog-Design gilt.
 * @returns {boolean}
 */
export function isModernDialogActive() {
	try {
		return !!(game.settings.get('symbaroum', 'modernSheetEnabled') && getModernSheetUserStyle() === 'modern');
	} catch {
		return false;
	}
}

/**
 * Automatisierungspaket 1: Fenster-Klassen für moderne symbDialog-Fenster -
 * dasselbe Muster wie player.js/item.js _modernDialogClasses: das Theme wird
 * beim Öffnen gelesen (ein offener Dialog wechselt nicht live mit).
 * @param {...string} extra weitere Marker-Klassen am Fenster-Root
 * @returns {string[]}
 */
export function modernDialogClasses(...extra) {
	const theme = getModernSheetEffectiveDesign()?.theme === 'classic' ? 'classic' : 'dark';
	return ['modern-dialog', `modern-theme-${theme}`, ...extra];
}

/**
 * Automatisierungspaket 1 v1.2 (Rudolfs Testrunde 2, Punkt 7): schließt die
 * offenen WÜRFELDIALOGE DES EIGENEN NUTZERS. Template-Wahl (modern/klassisch)
 * und Theme-Klassen werden beim Öffnen gelesen - ein offener Dialog wechselt
 * nicht live mit. Rudolfs Entscheidung: beim Design-/Ansichtswechsel werden
 * offene Würfeldialoge stattdessen geschlossen (Neuöffnen zeigt den neuen
 * Stand). Die Würfeldialoge tragen die Marker-Klassen 'symb-roll-dialog' und
 * 'symb-roll-user-<userId>' am Fenster-Root; andere Nutzer und andere
 * Dialoge (Item-/Ausrüstungs-/Geld-Dialoge) bleiben unberührt.
 */
export function closeOpenRollDialogs() {
	try {
		const instances = foundry.applications?.instances;
		const userId = game.user?.id;
		if (!instances || !userId) return;
		const apps = instances instanceof Map ? [...instances.values()] : Object.values(instances);
		for (const app of apps) {
			const el = app?.element;
			if (!el?.classList?.contains?.('symb-roll-dialog')) continue;
			if (!el.classList.contains(`symb-roll-user-${userId}`)) continue;
			app.close?.();
		}
	} catch (err) {
		game.symbaroum.log?.('closeOpenRollDialogs failed', err);
	}
}

/**
 * Rendert alle offenen Akteursblätter neu (nach Setting-/Design-Änderungen).
 * Testrunde-2-Fund: `Object.values(ui.windows)` lieferte in V14 KEINE
 * Applications mehr (die Registry ist dort iterierbar, kein plain Object) -
 * Designänderungen wirkten deshalb erst nach dem nächsten manuellen Render.
 * Robust gegen alle Registry-Formen: Welt-Akteure über ihr ApplicationV2-
 * Singleton-Sheet (game.actors) plus tolerante Iteration über die offenen
 * Fenster-Registries (deckt Token-Akteure ab).
 */
export function renderAllActorSheets() {
	const seen = new Set();
	/* ItemSheets v1.2 (Rudolfs Testrunde 1, Punkt 2): Offene Item-Blätter
	   wurden NICHT live umgeschaltet. Root Cause: ui.windows enthält in V14
	   nur Legacy-V1-Fenster - ApplicationV2-Instanzen (alle Blätter dieses
	   Systems) leben in der Map foundry.applications.instances. Die offenen
	   Akteurblätter wurden bislang allein über den game.actors-Singleton-Pfad
	   erwischt, Item-Blätter fielen durchs Raster (game.items fehlte und die
	   Fenster-Registry war leer). Deshalb jetzt: Instances-Map als primaere
	   Quelle (deckt auch eingebettete/token-gebundene Items ab), plus der
	   Singleton-Pfad ueber game.items (Spiegel des Akteur-Musters). */

	// Nur Blätter des Systems neu rendern - keine anderen offenen Applications
	// (z. B. Würfel-/Einstellungsdialoge, deren Eingaben ein Re-Render verwerfen würde).
	const isActorSheet = (app) => {
		try {
			return app?.document?.documentName === 'Actor' || app?.actor?.documentName === 'Actor';
		} catch {
			return false;
		}
	};
	// Item-Sheet-Modernisierung v1: offene Item-Blätter folgen dem Design-
	// Umschalter ebenfalls live (renderModern wird in _prepareContext je
	// Render gelesen). Sicheres Merkmal: _prepareModernItemContext sitzt nur
	// auf den Item-Blättern dieses Systems (SymbaroumItemSheetBase) - fremde
	// Item-Blätter bleiben unberührt.
	const isSymbaroumItemSheet = (app) => {
		try {
			return typeof app?._prepareModernItemContext === 'function' && app?.document?.documentName === 'Item';
		} catch {
			return false;
		}
	};
	const renderIfOpen = (app) => {
		if (!app || seen.has(app) || typeof app.render !== 'function') return;
		if (!isActorSheet(app) && !isSymbaroumItemSheet(app)) return;
		seen.add(app);
		if (app.rendered === true || app.element) app.render(false);
	};
	for (const actor of game.actors ?? []) renderIfOpen(actor.sheet);
	for (const item of game.items ?? []) renderIfOpen(item.sheet);
	const registries = [];
	if (typeof foundry !== 'undefined' && foundry?.applications?.instances) registries.push(foundry.applications.instances);
	if (typeof ui !== 'undefined' && ui?.windows) registries.push(ui.windows);
	if (game?.windows) registries.push(game.windows);
	for (const registry of registries) {
		if (registry instanceof Map) {
			for (const app of registry.values()) renderIfOpen(app);
		} else if (registry && typeof registry[Symbol.iterator] === 'function') {
			for (const app of registry) renderIfOpen(app);
		} else if (registry) {
			for (const app of Object.values(registry)) renderIfOpen(app);
		}
	}
}

/**
 * GM-Dialog für die Designeinstellungen der alternativen Blätter
 * (analog SymbaroumConfig: HandlebarsApplicationMixin(Application), tag 'form',
 * eigener Submit-Handler, der direkt in das Welt-Setting schreibt).
 */
export class ModernSheetConfig extends HandlebarsApplicationMixin(Application) {
	static DEFAULT_OPTIONS = {
		classes: ['form'],
		tag: 'form',
		form: {
			handler: ModernSheetConfig.#submitHandler,
			closeOnSubmit: true,
			submitOnChange: false,
		},
		position: {
			width: 560,
		},
		window: {
			contentClasses: ['standard-form'],
			title: 'SYMBAROUM.SETTING_MODERNSHEET_DESIGN_TITLE',
			controls: [{ icon: 'fas fa-desktop' }],
		},
		actions: {
			resetDefaults: this._onResetDefaults,
		},
	};

	static PARTS = {
		main: {
			template: 'systems/symbaroum/template/modern-sheet-settings.hbs',
		},
	};

	async _prepareContext(options) {
		const design = getModernSheetDesign();
		return {
			theme: design.theme,
			gauge: design.gauge,
			defaultStyle: design.defaultStyle,
		};
	}

	static async #submitHandler(event, form, formData) {
		event.preventDefault();
		const formFields = foundry.utils.expandObject(formData.object);
		await game.settings.set('symbaroum', 'modernSheetDesign', {
			theme: formFields.theme === 'classic' ? 'classic' : 'dark',
			gauge: formFields.gauge === 'ring' ? 'ring' : 'half',
			defaultStyle: formFields.defaultStyle === 'modern' ? 'modern' : 'classic',
		});
		closeOpenRollDialogs();
		renderAllActorSheets();
	}

	static async _onResetDefaults(event, target) {
		await game.settings.set('symbaroum', 'modernSheetDesign', foundry.utils.deepClone(MODERN_SHEET_DEFAULT_DESIGN));
		closeOpenRollDialogs();
		renderAllActorSheets();
		this.render(true);
	}
}
