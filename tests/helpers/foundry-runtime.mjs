/**
 * Verhaltens-Laufzeit fuer Engine-Specs (Option B, Rudolfs Freigabe
 * 10.12.2026): steuerbare Wuerfel, Chat- und Szenen-Stubs, damit die
 * Specs die ECHTEN Engine-Funktionen ausfuehren (roll.js, mm3.js, mm4.js,
 * hooks.js) statt deren Quelltext auf Textstellen zu pruefen.
 *
 * Abgrenzung zu tests/setup.mjs: setup.mjs installiert die globale
 * Foundry-Laufzeit, die schon beim IMPORT der Produktmodule stehen muss.
 * Dieser Helfer installiert nur, was erst beim AUFRUF gebraucht wird
 * (Roll, ChatMessage, ActiveEffect, foundry.dice), und jede Spec ruft
 * ihn in beforeEach auf - so bleiben die bestehenden Specs unberuehrt.
 */
import { vi } from "vitest";

/* -------------------------------------------- */
/*  Wuerfel: Roll mit Warteschlange              */
/* -------------------------------------------- */

class MockOperatorTerm {
	constructor(operator) {
		this.operator = operator;
	}
}
class MockNumericTerm {
	constructor(number) {
		this.number = number;
	}
}

/**
 * Installiert eine Roll-Klasse, die ihre Wuerfelergebnisse der Reihe nach
 * aus `queue` zieht (je Einzelwuerfel ein Eintrag). Unterstuetzt die
 * Formeln, die der Wurfkern benutzt: "1d20", "2d20kl", "2d20kh" sowie
 * beliebige "XdY" (Summe). Liefert das Protokoll der gewuerfelten
 * Formeln zurueck (rolled), damit Specs z. B. die Gunst-Formel pruefen.
 * Ist die Warteschlange leer, wirft evaluate() - ein Test, der mehr
 * Wuerfel verbraucht als vorgesehen, faellt damit sichtbar auf.
 */
export function installDice(queue = []) {
	const pending = [...queue];
	const rolled = [];
	const take = () => {
		if (pending.length === 0) throw new Error("installDice: Wuerfel-Warteschlange leer");
		return pending.shift();
	};
	class MockRoll {
		constructor(formula) {
			this.formula = String(formula);
		}
		async evaluate() {
			rolled.push(this.formula);
			const keep = /kl$/.test(this.formula) ? "kl" : /kh$/.test(this.formula) ? "kh" : null;
			const match = /^(\d*)d(\d+)/.exec(this.formula);
			const count = match ? Number(match[1] || 1) : 1;
			const values = Array.from({ length: count }, take);
			const total = keep === "kl" ? Math.min(...values) : keep === "kh" ? Math.max(...values) : values.reduce((a, b) => a + b, 0);
			this.total = total;
			this.terms = [
				{
					modifiers: keep ? [keep] : [],
					results: values.map((result) => ({ result, active: true })),
					options: {},
				},
			];
			/* createRollData (roll.js) nummeriert dice[].options.rollOrder */
			this.dice = this.terms;
			return this;
		}
		/* createRollData buendelt die Wuerfe: Roll.fromTerms([PoolTerm]) */
		static fromTerms(terms) {
			const roll = new MockRoll("pool");
			roll.terms = terms;
			roll.dice = [];
			return roll;
		}
		async getTooltip() {
			return "";
		}
	}
	globalThis.Roll = MockRoll;
	globalThis.foundry.dice = {
		terms: {
			OperatorTerm: MockOperatorTerm,
			NumericTerm: MockNumericTerm,
			PoolTerm: { fromRolls: (rolls) => ({ rolls }) },
		},
	};
	globalThis.Handlebars ??= {};
	globalThis.Handlebars.SafeString ??= class SafeString {
		constructor(text) {
			this.string = text;
		}
		toString() {
			return this.string;
		}
	};
	return { rolled, pending };
}

/* -------------------------------------------- */
/*  Chat / ActiveEffect                          */
/* -------------------------------------------- */

/** ChatMessage-Stub: create() sammelt die Kartendaten in `created`. */
export function installChat() {
	const created = [];
	globalThis.ChatMessage = {
		create: vi.fn(async (data) => {
			created.push(data);
			return data;
		}),
		getSpeaker: vi.fn((data) => data ?? {}),
		getWhisperRecipients: vi.fn(() => []),
	};
	return created;
}

/* -------------------------------------------- */
/*  Akteure, Faehigkeiten, Effekte, Szenen       */
/* -------------------------------------------- */

/** Faehigkeit/Merkmal mit Stufe (getLevel-Vertrag von getActorAbilityLevel). */
export function makeAbility(reference, level, system = {}) {
	return {
		type: "trait",
		system: { reference, ...system },
		getLevel: () => ({ level }),
	};
}

/** Attribut-Block mit total-Werten (getAttributeValue-Vertrag). */
export function makeAttributes(values = {}) {
	const names = ["accurate", "cunning", "discreet", "persuasive", "quick", "resolute", "strong", "vigilant"];
	const attributes = {};
	for (const name of names) attributes[name] = { total: values[name] ?? 10, value: values[name] ?? 10 };
	return attributes;
}

/** Akteur fuer Engine-Specs: Attribute, Items, Effekte, update-Protokoll. */
export function makeEngineActor({ id = "actor-1", name = "Akteur", type = "monster", attributes = {}, items = [], effects = [], toughness = 10, system = {} } = {}) {
	const actor = {
		id,
		uuid: `Actor.${id}`,
		name,
		type,
		items,
		effects,
		statuses: new Set(),
		updates: [],
		system: {
			attributes: makeAttributes(attributes),
			health: { toughness: { value: toughness, max: toughness } },
			combat: { defense: 10 },
			...system,
		},
		async update(changes) {
			this.updates.push(changes);
			return this;
		},
	};
	return actor;
}

/** Statusloser Effekt mit flagData (Chip-Muster mm3/mm4). */
export function makeChip(flagData) {
	const chip = {
		statuses: new Set(),
		flagData,
		deleted: false,
		getFlag: (scope, key) => (scope === "symbaroum" && key === "flagData" ? flagData : undefined),
		async delete() {
			chip.deleted = true;
		},
	};
	return chip;
}

/** TokenDocument-Stub (Pixel-Position, Groesse in Feldern). */
export function makeToken({ id, actor, x = 0, y = 0, width = 1, height = 1, disposition = 0, name, level = "level-1", hidden = false } = {}) {
	return { id, actor, x, y, width, height, disposition, name: name ?? actor?.name ?? id, level, hidden, elevation: 0 };
}

/** Szene mit tokens/regions als Collection (Array + get(id)). */
export function makeScene({ id = "scene-1", tokens = [], regions = [], gridSize = 100 } = {}) {
	const collection = (list) => {
		const result = [...list];
		result.get = (key) => result.find((entry) => String(entry?.id) === String(key)) ?? undefined;
		return result;
	};
	const scene = {
		id,
		grid: { size: gridSize },
		tokens: collection(tokens),
		regions: collection(regions),
		created: [],
		deleted: [],
		async createEmbeddedDocuments(type, data) {
			const docs = data.map((entry, index) => ({ id: `${type}-${scene.created.length + index + 1}`, ...entry }));
			scene.created.push(...docs);
			return docs;
		},
		async deleteEmbeddedDocuments(type, ids) {
			scene.deleted.push(...ids);
			return [];
		},
	};
	for (const token of tokens) token.parent = scene;
	return scene;
}
