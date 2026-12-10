#!/usr/bin/env node
/**
 * Symbaroum V14 - Wiederverwendungs-Waechter (AGENTS.md Abschnitt 4,
 * "WIEDERVERWENDUNG VOR NEUBAU", Rudolfs Freigabe 10.12.2026).
 *
 * Zwei pragmatische Heuristiken, die NUR WARNEN (nie den Lauf rot
 * machen). Sie werden von scripts/validate.mjs als Check 9 und 10
 * aufgerufen:
 *   9. i18n-Doppeltexte: ein NEUER Key in de.json/en.json traegt
 *      denselben Text wie ein vorhandener Key (Vergleich ohne Gross-/
 *      Kleinschreibung und Mehrfach-Leerzeichen, Texte ab 3 Zeichen).
 *      Hinweis: vorhandenen Key wiederverwenden.
 *  10. Aehnliche Funktionen in script/: (a) ein Rumpf aehnelt einem
 *      vorhandenen stark (Jaccard ueber 4er-Token-Schindeln des Rumpfs
 *      ohne Kommentare/Literale, ab 0.80, Rumpf ab 30 Token) oder
 *      (b) eine Funktion in einer anderen Datei traegt denselben
 *      Namensstamm (mm4TokenCenter ~ mm3TokenCenter). Hinweis:
 *      vorhandene Funktion mitnehmen statt kopieren.
 *
 * Bestand: Alle Doppelungen, die es beim Einfuehren schon gab, stehen
 * in scripts/reuse-baseline.json und werden nicht gemeldet. Gewarnt
 * wird nur, was NEU dazukommt. Nach einer bewussten Entscheidung
 * ("ist gewollt doppelt") die Baseline neu schreiben:
 *   node scripts/reuse-check.mjs --write-baseline
 * (bzw. npm run reuse:baseline). Ohne Argument druckt das Skript die
 * Warnungen wie validate. REUSE_VERBOSE=1 zeigt alle Funde statt der
 * ersten 20.
 *
 * Nur Node-Builtins (wie validate.mjs).
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULTS = Object.freeze({
	i18nMinLength: 3,
	fnMinTokens: 30,
	fnThreshold: 0.8,
	shingle: 4,
});

/* -------------------------------------------- */
/*  i18n                                         */
/* -------------------------------------------- */

export function normalizeText(value) {
	return String(value).trim().replace(/\s+/g, " ").toLowerCase();
}

/** Gruppen gleicher Texte: Map normText -> [keys] (nur Gruppen >= 2). */
export function i18nDuplicateGroups(dict, { minLength = DEFAULTS.i18nMinLength } = {}) {
	const groups = new Map();
	for (const [key, value] of Object.entries(dict)) {
		if (typeof value !== "string") continue;
		const norm = normalizeText(value);
		if (norm.length < minLength) continue;
		if (!groups.has(norm)) groups.set(norm, []);
		groups.get(norm).push(key);
	}
	for (const [norm, keys] of [...groups]) if (keys.length < 2) groups.delete(norm);
	return groups;
}

/**
 * Neue Doppeltexte: je Key, der in einer Gruppe steht, aber nicht in der
 * Baseline, ein Fund { lang, key, text, others }.
 */
export function newI18nDuplicates(dicts, baseline = {}, options = {}) {
	const findings = [];
	for (const [lang, dict] of Object.entries(dicts)) {
		const known = new Set(baseline[lang] ?? []);
		for (const [norm, keys] of i18nDuplicateGroups(dict, options)) {
			for (const key of keys) {
				if (known.has(key)) continue;
				findings.push({ lang, key, text: norm, others: keys.filter((k) => k !== key) });
			}
		}
	}
	return findings.sort((a, b) => a.key.localeCompare(b.key) || a.lang.localeCompare(b.lang));
}

export function i18nBaseline(dicts, options = {}) {
	const out = {};
	for (const [lang, dict] of Object.entries(dicts)) {
		out[lang] = [...i18nDuplicateGroups(dict, options).values()].flat().sort();
	}
	return out;
}

/* -------------------------------------------- */
/*  Funktionen                                   */
/* -------------------------------------------- */

/*
 * Ersetzt Kommentare, String-, Template- und Regex-Literale durch
 * Leerzeichen gleicher Laenge (Zeilenumbrueche bleiben), damit Klammer-
 * suche und Tokenisierung nicht in Literalen haengen bleiben. Heuristik:
 * "/" gilt als Regex-Beginn, wenn davor ein Operator, eine oeffnende
 * Klammer, ein Komma oder ein Schluesselwort wie return steht.
 */
export function maskSource(source) {
	const out = source.split("");
	const n = source.length;
	const blank = (from, to) => {
		for (let k = from; k < to; k += 1) if (out[k] !== "\n") out[k] = " ";
	};
	/* Literal-Ende (Index hinter dem Schliesser). Template-Literale
	   duerfen ${...}-Ausdruecke mit weiteren Strings/Templates
	   enthalten (verschachtelte Backticks sind im Fork haeufig). */
	const skipString = (start, quote) => {
		let j = start + 1;
		while (j < n && source[j] !== quote) {
			if (source[j] === "\\") j += 1;
			else if (source[j] === "\n") break;
			j += 1;
		}
		return Math.min(n, j + 1);
	};
	let skipTemplate;
	const skipExpression = (start) => {
		let depth = 1;
		let j = start;
		while (j < n) {
			const c = source[j];
			if (c === '"' || c === "'") { j = skipString(j, c); continue; }
			if (c === "`") { j = skipTemplate(j); continue; }
			if (c === "/" && source[j + 1] === "*") { const e = source.indexOf("*/", j + 2); j = e === -1 ? n : e + 2; continue; }
			if (c === "{") depth += 1;
			else if (c === "}") {
				depth -= 1;
				if (depth === 0) return j + 1;
			}
			j += 1;
		}
		return n;
	};
	skipTemplate = (start) => {
		let j = start + 1;
		while (j < n) {
			const c = source[j];
			if (c === "\\") { j += 2; continue; }
			if (c === "`") return j + 1;
			if (c === "$" && source[j + 1] === "{") { j = skipExpression(j + 2); continue; }
			j += 1;
		}
		return n;
	};
	let i = 0;
	let lastSignificant = "";
	let lastWord = "";
	while (i < n) {
		const ch = source[i];
		const next = source[i + 1];
		if (ch === "/" && next === "/") {
			const end = source.indexOf("\n", i);
			const stop = end === -1 ? n : end;
			blank(i, stop);
			i = stop;
			continue;
		}
		if (ch === "/" && next === "*") {
			const end = source.indexOf("*/", i + 2);
			const stop = end === -1 ? n : end + 2;
			blank(i, stop);
			i = stop;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === "`") {
			const stop = ch === "`" ? skipTemplate(i) : skipString(i, ch);
			blank(i + 1, Math.max(i + 1, stop - 1));
			i = stop;
			lastSignificant = "S";
			lastWord = "";
			continue;
		}
		if (ch === "/") {
			const regexAllowed = lastSignificant === "" || /[(,=:[!&|?{};+\-*%<>~^]/.test(lastSignificant) || /^(return|typeof|case|in|of|delete|void|throw|new)$/.test(lastWord);
			if (regexAllowed) {
				let j = i + 1;
				let inClass = false;
				while (j < n && source[j] !== "\n") {
					const c = source[j];
					if (c === "\\") { j += 2; continue; }
					if (c === "[") inClass = true;
					else if (c === "]") inClass = false;
					else if (c === "/" && !inClass) break;
					j += 1;
				}
				if (source[j] === "/") {
					blank(i + 1, j);
					i = j + 1;
					lastSignificant = "S";
					lastWord = "";
					continue;
				}
			}
		}
		if (!/\s/.test(ch)) {
			if (/[A-Za-z0-9_$]/.test(ch)) {
				let j = i;
				while (j < n && /[A-Za-z0-9_$]/.test(source[j])) j += 1;
				lastWord = source.slice(i, j);
				lastSignificant = "w";
				i = j;
				continue;
			}
			lastSignificant = ch;
			lastWord = "";
		}
		i += 1;
	}
	return out.join("");
}

const NOT_METHOD = new Set(["if", "for", "while", "switch", "catch", "function", "return", "with", "else", "do", "try", "constructor"]);

/** Ende des Blocks, der bei openIndex ("{") beginnt, in maskiertem Code. */
function matchBrace(masked, openIndex) {
	let depth = 0;
	for (let k = openIndex; k < masked.length; k += 1) {
		const c = masked[k];
		if (c === "{") depth += 1;
		else if (c === "}") {
			depth -= 1;
			if (depth === 0) return k;
		}
	}
	return -1;
}

/**
 * Funktionen eines Quelltexts: function-Deklarationen, Zuweisungen von
 * function-/Pfeil-Ausdruecken mit Block-Rumpf und Klassen-/Objekt-
 * Methoden. Liefert [{ name, line, start, end, body }].
 */
export function extractFunctions(source) {
	const masked = maskSource(source);
	const lineStarts = [0];
	for (let k = 0; k < source.length; k += 1) if (source[k] === "\n") lineStarts.push(k + 1);
	const lineOf = (index) => {
		let lo = 0;
		let hi = lineStarts.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (lineStarts[mid] <= index) lo = mid;
			else hi = mid - 1;
		}
		return lo + 1;
	};
	const found = [];
	const seen = new Set();
	const patterns = [
		/\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g,
		/\b([A-Za-z_$][\w$]*)\s*[:=]\s*(?:async\s+)?function\b[^(]*\(/g,
		/\b([A-Za-z_$][\w$]*)\s*[:=]\s*(?:async\s+)?(?:\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{/g,
		/* Methoden: Zeilenanfang name( ... ) { - die Parameterliste wird
		   unten per Klammerzaehlung uebersprungen (ein Regex mit [^()]*
		   ueber Zeilen lief auf item.js katastrophal lang). */
		/^[ \t]*(?:static[ \t]+)?(?:async[ \t]+)?(?:[gs]et[ \t]+)?\*?([A-Za-z_$][\w$]*)[ \t]*\(/gm,
	];
	for (const rx of patterns) {
		for (const match of masked.matchAll(rx)) {
			const name = match[1];
			if (NOT_METHOD.has(name)) continue;
			let sigEnd = match.index + match[0].length;
			if (match[0].endsWith("(")) {
				/* Parameterliste bis zur passenden ")" ueberspringen. */
				let depth = 1;
				let k = sigEnd;
				while (k < masked.length && depth > 0) {
					if (masked[k] === "(") depth += 1;
					else if (masked[k] === ")") depth -= 1;
					k += 1;
				}
				sigEnd = k;
			}
			const open = masked.indexOf("{", sigEnd - 1);
			if (open === -1) continue;
			/* Zwischen Signatur und Rumpf darf nur die Parameterliste stehen. */
			const between = masked.slice(sigEnd, open);
			if (!/^\s*(?:=>\s*)?$/.test(between)) continue;
			if (seen.has(open)) continue;
			const close = matchBrace(masked, open);
			if (close === -1) continue;
			seen.add(open);
			found.push({
				name,
				line: lineOf(match.index),
				start: open,
				end: close,
				body: masked.slice(open + 1, close),
			});
		}
	}
	return found.sort((a, b) => a.start - b.start);
}

/** Rumpf-Token: Woerter und Satzzeichen, Zahlen als N. */
export function tokenize(body) {
	const tokens = body.match(/[A-Za-z_$][\w$]*|\d[\w.]*|[^\s\w]/g) ?? [];
	return tokens.map((t) => (/^\d/.test(t) ? "N" : t));
}

export function shingles(tokens, k = DEFAULTS.shingle) {
	const set = new Set();
	for (let i = 0; i + k <= tokens.length; i += 1) set.add(tokens.slice(i, i + k).join(" "));
	return set;
}

export function jaccard(a, b) {
	if (a.size === 0 && b.size === 0) return 0;
	const [small, large] = a.size <= b.size ? [a, b] : [b, a];
	let inter = 0;
	for (const x of small) if (large.has(x)) inter += 1;
	return inter / (a.size + b.size - inter);
}

export const functionId = (fn) => `${fn.file}#${fn.name}`;
export const pairKey = (a, b) => [functionId(a), functionId(b)].sort().join(" | ");

/**
 * Aehnliche Funktionspaare ueber alle Dateien. fns: [{ file, name, line,
 * start, end, body }]. Verschachtelte Paare (eine Funktion enthaelt die
 * andere) zaehlen nicht.
 */
export function similarFunctionPairs(fns, { minTokens = DEFAULTS.fnMinTokens, threshold = DEFAULTS.fnThreshold, k = DEFAULTS.shingle } = {}) {
	const items = [];
	for (const fn of fns) {
		const tokens = tokenize(fn.body);
		if (tokens.length < minTokens) continue;
		items.push({ fn, sh: shingles(tokens, k) });
	}
	items.sort((a, b) => a.sh.size - b.sh.size);
	const pairs = [];
	for (let i = 0; i < items.length; i += 1) {
		const a = items[i];
		for (let j = i + 1; j < items.length; j += 1) {
			const b = items[j];
			/* Jaccard >= t setzt Groessenverhaeltnis >= t voraus. */
			if (a.sh.size < threshold * b.sh.size) break;
			if (a.fn.file === b.fn.file && ((a.fn.start <= b.fn.start && b.fn.end <= a.fn.end) || (b.fn.start <= a.fn.start && a.fn.end <= b.fn.end))) continue;
			const score = jaccard(a.sh, b.sh);
			if (score >= threshold) pairs.push({ a: a.fn, b: b.fn, score });
		}
	}
	return pairs.sort((x, y) => y.score - x.score);
}

/*
 * Zweites Signal: gleicher Namensstamm in ANDERER Datei (Paket-Praefixe
 * mm3/mm4/a29/aoe und fuehrende Unterstriche entfallen). Faengt die
 * typische "Muster kopiert und umbenannt"-Doppelung (mm3TokenCenter/
 * mm4TokenCenter, mm3EscapeHtml/_escapeHtml), deren Rumpf nach dem
 * Anpassen unter der Aehnlichkeitsschwelle liegt. Rahmen-Namen
 * (Foundry-Overrides, Dialog-Callbacks) zaehlen nicht.
 */
const GENERIC_STEMS = new Set([
	"callback", "settle", "onmove", "onrender", "render", "update", "close", "submit", "preparecontext",
	"ondrop", "condition", "preparebasedata", "preparederiveddata", "initializedata", "getdata",
	"activatelisteners", "defaultoptions", "constructor", "handler", "init", "ready", "setup",
]);

export function nameStem(name) {
	return name.replace(/^_+/, "").replace(/^(mm\d+|a\d+|aoe)(?=[A-Z_])/, "").replace(/_/g, "").toLowerCase();
}

export function sameNamePairs(fns) {
	const byStem = new Map();
	for (const fn of fns) {
		const stem = nameStem(fn.name);
		if (stem.length < 4 || GENERIC_STEMS.has(stem)) continue;
		if (!byStem.has(stem)) byStem.set(stem, []);
		byStem.get(stem).push(fn);
	}
	const pairs = [];
	for (const list of byStem.values()) {
		for (let i = 0; i < list.length; i += 1) {
			for (let j = i + 1; j < list.length; j += 1) {
				if (list[i].file === list[j].file) continue;
				pairs.push({ a: list[i], b: list[j], score: null });
			}
		}
	}
	return pairs;
}

export function newSimilarPairs(pairs, baseline = {}) {
	const known = new Set(baseline.functions ?? []);
	return pairs.filter((p) => !known.has(pairKey(p.a, p.b)));
}

/* -------------------------------------------- */
/*  Repo-Anbindung                               */
/* -------------------------------------------- */

/* Lernweis "vitest-jsdom - import.meta.url ohne file-Schema": unter dem
   vitest-Runner wirft fileURLToPath, dann gilt das Arbeitsverzeichnis
   (Repo-Stamm bei npm test/CI) - Muster tests/helpers/repo-paths.mjs. */
function resolveRepoRoot() {
	try {
		return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
	} catch {
		return process.cwd();
	}
}

export const REPO_ROOT = resolveRepoRoot();
export const BASELINE_FILE = path.join(REPO_ROOT, "scripts", "reuse-baseline.json");

function* walkJs(dir) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) yield* walkJs(full);
		else if (entry.name.endsWith(".js")) yield full;
	}
}

export function collectRepoFunctions(root = REPO_ROOT) {
	const fns = [];
	for (const file of walkJs(path.join(root, "script"))) {
		const relFile = path.relative(root, file).replaceAll("\\", "/");
		for (const fn of extractFunctions(readFileSync(file, "utf8"))) fns.push({ ...fn, file: relFile });
	}
	return fns;
}

export function loadRepoDicts(root = REPO_ROOT) {
	return {
		de: JSON.parse(readFileSync(path.join(root, "lang", "de.json"), "utf8")),
		en: JSON.parse(readFileSync(path.join(root, "lang", "en.json"), "utf8")),
	};
}

export function loadBaseline(file = BASELINE_FILE) {
	if (!existsSync(file)) return { i18n: {}, functions: [] };
	return JSON.parse(readFileSync(file, "utf8"));
}

/** Beide Pruefungen gegen den Baum; liefert die NEUEN Funde. */
export function runReuseChecks(root = REPO_ROOT, baseline = loadBaseline()) {
	const dicts = loadRepoDicts(root);
	const fns = collectRepoFunctions(root);
	const pairs = [...similarFunctionPairs(fns), ...sameNamePairs(fns)];
	return {
		i18n: newI18nDuplicates(dicts, baseline.i18n ?? {}),
		functions: newSimilarPairs(pairs, baseline),
		stats: { functions: fns.length, pairs: pairs.length },
	};
}

export function writeBaseline(root = REPO_ROOT, file = BASELINE_FILE) {
	const dicts = loadRepoDicts(root);
	const fns = collectRepoFunctions(root);
	const pairs = [...similarFunctionPairs(fns), ...sameNamePairs(fns)];
	const data = {
		_hinweis: "Bestand fuer scripts/reuse-check.mjs (Checks 9/10 in validate). Nur per 'npm run reuse:baseline' neu schreiben, nachdem die neuen Funde bewusst abgenommen sind.",
		i18n: i18nBaseline(dicts),
		functions: [...new Set(pairs.map((p) => pairKey(p.a, p.b)))].sort(),
	};
	writeFileSync(file, `${JSON.stringify(data, null, "\t")}\n`);
	return data;
}

/** Ausgabezeilen fuer validate.mjs. */
export function formatI18nFinding(f) {
	return `${f.lang}.json ${f.key} = "${f.text}" wie ${f.others.slice(0, 3).join(", ")}${f.others.length > 3 ? ` (+${f.others.length - 3})` : ""}`;
}

export function formatFunctionFinding(p) {
	const how = p.score === null ? "gleicher Namensstamm" : `${Math.round(p.score * 100)} % Rumpf`;
	return `${p.a.file}:${p.a.line} ${p.a.name}() ~ ${p.b.file}:${p.b.line} ${p.b.name}() (${how})`;
}

/* CLI */
function isCliEntry() {
	try {
		return Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
	} catch {
		return false;
	}
}

if (isCliEntry()) {
	if (process.argv.includes("--write-baseline")) {
		const data = writeBaseline();
		console.log(`reuse-baseline.json geschrieben: ${data.i18n.de.length} de-, ${data.i18n.en.length} en-Keys, ${data.functions.length} Funktionspaare.`);
	} else {
		const result = runReuseChecks();
		for (const f of result.i18n) console.log(`[WARN] i18n-Doppeltext: ${formatI18nFinding(f)}`);
		for (const p of result.functions) console.log(`[WARN] Aehnliche Funktion: ${formatFunctionFinding(p)}`);
		console.log(`${result.i18n.length} neue i18n-Doppeltexte, ${result.functions.length} neue aehnliche Funktionspaare (${result.stats.functions} Funktionen geprueft).`);
	}
}
