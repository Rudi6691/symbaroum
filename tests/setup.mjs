/**
 * Vitest-Setup: Foundry-Mock-Layer für die Symbaroum-Testumgebung v1.
 *
 * Rahmen (Konzept-Doc §5, A4 "Erst-Suite minimal"):
 *  - Kein echtes Foundry, keine Lizenz, kein Netz - die Unit-Suite läuft
 *    gegen die echten Produktmodule aus script/common/ und ersetzt nur die
 *    Foundry-Laufzeitumgebung durch deterministische Stubs.
 *  - i18n: echtes lang/de.json (keine Fake-Texte) - localize/format
 *    verhalten sich wie Foundry (fehlender Key => Key selbst).
 *  - Einstellungen: game.settings.get liefert undefined, solange nichts
 *    gesetzt ist; die Produktmodule pumpen ihre Defaults selbst über ?? 10
 *    (getCurrencyRates). set() speichert im Map-Store.
 *
 * Lernweis-kritische Punkte (Reihenfolge ist Absicht, nicht Stil):
 *  1. globalThis.Actor / globalThis.Item Müssen VOR jedem Import der
 *     Produktmodule existieren: mergeStackDrop prüft sourceParent
 *     instanceof Actor gegen den GLOBAL, und Modul-Scope-Code (z. B.
 *     resources.js L/F-Helfer) referenziert game beim Aufruf.
 *  2. modernSheetConfig.js destrukturiert foundry.applications.api beim
 *     IMPORT (Modul-Scope!) - der Stub muss also stehen, bevor Vitest die
 *     Spec-Dateien lädt, die (transitiv über stacking.js -> container.js ->
 *     resources.js) modernSheetConfig importieren.
 *  3. HandlebarsApplicationMixin wird als Mixin aufgerufen
 *     (ModernSheetConfig extends HandlebarsApplicationMixin(Application)),
 *     der Stub ist deshalb eine callable Funktion, die die Basis-Klasse
 *     zurückgibt.
 *
 * Test-Fixtures (makeItem/makeActor) liegen in tests/helpers/fixtures.mjs
 * und werden von den Specs direkt importiert - setup.mjs installiert nur
 * die globale Laufzeit.
 */
import { readFileSync } from "node:fs";
import { makeItem } from "./helpers/fixtures.mjs";
import { repoPath } from "./helpers/repo-paths.mjs";

/* -------------------------------------------- */
/*  i18n: echtes lang/de.json                    */
/* -------------------------------------------- */

const deLang = JSON.parse(readFileSync(repoPath("lang", "de.json"), "utf8"));

function formatString(template, data = {}) {
	return String(template).replace(/\{(\w+)\}/g, (match, name) =>
		Object.prototype.hasOwnProperty.call(data, name) ? String(data[name]) : ""
	);
}

const i18n = {
	localize: (key) => deLang[key] ?? key,
	format: (key, data) => formatString(deLang[key] ?? key, data),
};

/* -------------------------------------------- */
/*  game: Settings-Store, User, Symbaroum-API    */
/* -------------------------------------------- */

const settingsStore = new Map();

const game = {
	i18n,
	settings: {
		get: (scope, key) => settingsStore.get(`${scope}.${key}`),
		set: (scope, key, value) => settingsStore.set(`${scope}.${key}`, value),
	},
	user: {
		id: "test-user",
		isGM: true,
	},
	symbaroum: {
		api: {},
	},
	/* Tests können den Store prüfen/leeren (z. B. für Kurs-Tests). */
	__testSettings: settingsStore,
};

/* -------------------------------------------- */
/*  Hooks / ui / canvas / CONFIG / foundry       */
/* -------------------------------------------- */

const hookCalls = [];

/* Option B (10.12.2026): on/once merken den Handler mit (fn), damit
   Verhaltens-Specs registrierte Hook-Handler gezielt aufrufen koennen
   (Hooks.__handlers(name) liefert die Handler in Registrier-Reihenfolge). */
const Hooks = {
	on: (name, fn) => hookCalls.push({ type: "on", name, fn }),
	once: (name, fn) => hookCalls.push({ type: "once", name, fn }),
	off: () => {},
	call: (name, ...args) => hookCalls.push({ type: "call", name }),
	callAll: (name, ...args) => hookCalls.push({ type: "callAll", name }),
	__handlers: (name) => hookCalls.filter((entry) => entry.name === name && entry.fn).map((entry) => entry.fn),
};

const notifications = [];

const ui = {
	notifications: {
		info: (msg) => notifications.push({ level: "info", msg }),
		warn: (msg) => notifications.push({ level: "warn", msg }),
		error: (msg) => notifications.push({ level: "error", msg }),
	},
};

/* -------------------------------------------- */
/*  Globale Klassen: VOR Produkt-Import-Phase!    */
/*  (siehe Lernweis-Kommentar oben, Punkt 1/2)   */
/* -------------------------------------------- */

globalThis.Actor = class MockActor {
	constructor({ id = "actor-1", items = [], isOwner = true } = {}) {
		this.id = id;
		this.isOwner = isOwner;
		this.items = items;
		this.items.get = (itemId) => items.find((entry) => entry && entry.id === itemId) ?? null;
		for (const item of items) item.parent ??= this;
		this.created = [];
		this.deleted = [];
		this.updates = [];
	}
	async createEmbeddedDocuments(_type, dataArray) {
		const created = dataArray.map((data) => makeItem(data));
		for (const item of created) item.parent = this;
		this.created.push(...created);
		return created;
	}
	async deleteEmbeddedDocuments(_type, ids) {
		this.deleted.push(...ids);
		return [];
	}
	async update(changes) {
		this.updates.push(changes);
		return this;
	}
};

globalThis.Item = class MockItem {};

globalThis.game = game;
globalThis.Hooks = Hooks;
globalThis.ui = ui;
globalThis.canvas = {};
globalThis.CONFIG = {};
globalThis.foundry = {
	applications: {
		api: {
			Application: class MockApplication {},
			HandlebarsApplicationMixin: (Base) => Base,
			DialogV2: class MockDialogV2 {},
		},
		/* Option B (10.12.2026): Sheet-Basisklassen, damit hooks.js (transitiv
		   ueber player.js -> sheet/actor.js) im Harness ladbar ist. sheet/
		   actor.js und sheet/item.js destrukturieren foundry.applications.
		   sheets beim IMPORT. */
		sheets: {
			ActorSheetV2: class MockActorSheetV2 {},
			ItemSheetV2: class MockItemSheetV2 {},
			DocumentSheetV2: class MockDocumentSheetV2 {},
			journal: {
				JournalEntrySheet: class MockJournalEntrySheet {},
			},
		},
		/* player.js erweitert ContextMenu im Modul-Scope (CMPowerMenu). */
		ux: {
			ContextMenu: class MockContextMenu {},
		},
	},
	/* tours/SymbaroumTour.js erweitert foundry.nue.Tour im Modul-Scope
	   (transitiv aus hooks.js). */
	nue: {
		Tour: class MockTour {},
	},
	/* S1 Helfer-Basis (11.12.2026): helpers.js escapeHtml baut auf
	   Core foundry.utils.escapeHTML auf - gleiche Tabelle wie Core
	   Build 371 (& < > " '). */
	utils: {
		escapeHTML: (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[c]),
	},
};
