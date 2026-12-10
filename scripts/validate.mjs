#!/usr/bin/env node
/**
 * Symbaroum V14 - statische Validierungspipeline (Testumgebung v1, A1/A2).
 *
 * Zweck: Billige, schnelle Statik-Checks VOR der Unit-Suite - sie fangen
 * ganze Klassen von Fehlern ab, die sonst erst im Foundry-Client auffallen
 * (Block-Mismatch im Template = weißes Blatt, fehlender i18n-Key = roher
 * Schlüssel-Text in der UI, JSON-Tippfehler = System lädt gar nicht).
 *
 * Nutzung (KEINE Abhängigkeiten nötig, nur Node-Builtins - läuft auch vor
 * dem ersten npm install):
 *   node scripts/validate.mjs        bzw.    npm run validate
 * Exit-Code 0 = alles grün, 1 = mindestens ein Check rot (CI bricht ab).
 *
 * Checks (Konzept-Doc §5.2):
 *  1. Syntax: node --check über alle Produkt- und Test-Skripte
 *  2. HBS-Blockbilanz: je Template-Datei ist jeder geöffnete Block-Helper
 *     ({{#if}}, {{#each}}, ... auch Custom-Helper) wieder geschlossen
 *  3. CSS-Klammerbilanz je Datei (ohne *.map)
 *  4. JSON-Parse: system.json, template.json, package.json, lang/*.json
 *  5. i18n-Parität: de.json und en.json führen denselben Key-Satz
 *  6. i18n-Key-Existenz: statisch referenzierte Keys ({{localize "..."}}
 *     in Templates, i18n.localize("...")/format in Skripten) existieren
 *     in de.json UND en.json
 *  7. HBS-Scope-Lint: unqualifizierte Pfad-Referenzen in
 *     {{#each ... as |var|}}-Blöcken (combat.hbs-Bug-Klasse); chat/
 *     kritisch (FAIL), sonst Hinweis
 *  8. REGEL 1: Region-Restriction braucht levels
 *  9. Wiederverwendung i18n: neuer Key mit demselben Text wie ein
 *     vorhandener (de/en) - nur WARNUNG
 * 10. Wiederverwendung Funktionen: neue Funktion aehnelt einer
 *     vorhandenen stark (Rumpf oder Namensstamm) - nur WARNUNG
 *  9/10 vergleichen gegen den Bestand in scripts/reuse-baseline.json
 *  (scripts/reuse-check.mjs, AGENTS.md Abschnitt 4).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runReuseChecks, formatI18nFinding, formatFunctionFinding } from "./reuse-check.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (file) => path.relative(ROOT, file);

/** Rekursiver Datei-Walk (sortiert für stabile Ausgaben). */
function* walk(dir, predicate) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			yield* walk(full, predicate);
		} else if (!predicate || predicate(full)) {
			yield full;
		}
	}
}

const is = (ext) => (file) => file.endsWith(ext);
const read = (file) => readFileSync(file, "utf8");
const readJson = (file) => JSON.parse(read(file));

const failures = [];
const warnings = [];

/* Warnung: Lauf bleibt gruen, die Funde werden aber gelistet. */
function warn(name, findings, detail) {
	if (findings.length === 0) {
		console.log(`[OK]   ${name}${detail ? ` - ${detail}` : ""}`);
		return;
	}
	warnings.push(name);
	const limit = process.env.REUSE_VERBOSE === "1" ? findings.length : 20;
	console.log(`[WARN] ${name} - ${findings.length} neue(r) Fund(e)${detail ? ` (${detail})` : ""}:`);
	for (const finding of findings.slice(0, limit)) console.log(`       - ${finding}`);
	if (findings.length > limit) console.log(`       ... und ${findings.length - limit} weitere (REUSE_VERBOSE=1 zeigt alle)`);
}

function record(name, problems, detail) {
	if (problems.length === 0) {
		console.log(`[OK]   ${name}${detail ? ` - ${detail}` : ""}`);
	} else {
		failures.push(name);
		console.log(`[FAIL] ${name} - ${problems.length} Problem(e):`);
		for (const problem of problems.slice(0, 20)) console.log(`       - ${problem}`);
		if (problems.length > 20) console.log(`       ... und ${problems.length - 20} weitere`);
	}
}

/* -------------------------------------------- */
/*  1. Syntax: node --check                      */
/* -------------------------------------------- */

{
	const files = [
		...walk(path.join(ROOT, "script"), is(".js")),
		...walk(path.join(ROOT, "scripts"), is(".mjs")),
		...walk(path.join(ROOT, "tests"), is(".mjs")),
		path.join(ROOT, "vitest.config.mjs"),
	].filter((file) => statSync(file).isFile());
	const problems = [];
	for (const file of files) {
		const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
		if (result.status !== 0) {
			problems.push(`${rel(file)}: ${(result.stderr || "").split("\n")[0]}`);
		}
	}
	record("Syntax (node --check)", problems, `${files.length} Dateien`);
}

/* -------------------------------------------- */
/*  2. HBS-Blockbilanz                           */
/* -------------------------------------------- */

{
	const files = [...walk(path.join(ROOT, "template"), is(".hbs"))];
	const problems = [];
	for (const file of files) {
		const content = read(file);
		const opened = {};
		const closed = {};
		for (const match of content.matchAll(/\{\{#([a-zA-Z][\w-]*)/g)) opened[match[1]] = (opened[match[1]] ?? 0) + 1;
		for (const match of content.matchAll(/\{\{\/([a-zA-Z][\w-]*)\}\}/g)) closed[match[1]] = (closed[match[1]] ?? 0) + 1;
		for (const [name, count] of Object.entries(opened)) {
			if ((closed[name] ?? 0) !== count) {
				problems.push(`${rel(file)}: {{#${name}}} ${count}x geöffnet, ${closed[name] ?? 0}x geschlossen`);
			}
		}
		/* Schließer ohne Öffner in derselben Datei sind ebenso ein Bruch. */
		for (const [name, count] of Object.entries(closed)) {
			if ((opened[name] ?? 0) !== count) {
				problems.push(`${rel(file)}: {{/${name}}} ${count}x geschlossen, ${opened[name] ?? 0}x geöffnet`);
			}
		}
	}
	record("HBS-Blockbilanz (template/)", problems, `${files.length} Templates`);
}

/* -------------------------------------------- */
/*  3. CSS-Klammerbilanz                         */
/* -------------------------------------------- */

{
	const files = [...walk(path.join(ROOT, "css"), (file) => file.endsWith(".css") && !file.endsWith(".css.map"))];
	const problems = [];
	for (const file of files) {
		const content = read(file);
		const open = (content.match(/\{/g) ?? []).length;
		const close = (content.match(/\}/g) ?? []).length;
		if (open !== close) problems.push(`${rel(file)}: ${open}x "{", ${close}x "}"`);
	}
	record("CSS-Klammerbilanz (css/)", problems, `${files.length} Dateien`);
}

/* -------------------------------------------- */
/*  4. JSON-Parse                                */
/* -------------------------------------------- */

{
	const files = [
		path.join(ROOT, "system.json"),
		path.join(ROOT, "template.json"),
		path.join(ROOT, "package.json"),
		...walk(path.join(ROOT, "lang"), is(".json")),
	];
	const problems = [];
	for (const file of files) {
		try {
			readJson(file);
		} catch (error) {
			problems.push(`${rel(file)}: ${error.message.split("\n")[0]}`);
		}
	}
	record("JSON-Parse (system/template/package/lang)", problems, `${files.length} Dateien`);
}

/* -------------------------------------------- */
/*  5. + 6. i18n-Checks                           */
/* -------------------------------------------- */

{
	const de = readJson(path.join(ROOT, "lang", "de.json"));
	const en = readJson(path.join(ROOT, "lang", "en.json"));

	/* Parität */
	{
		const deKeys = new Set(Object.keys(de));
		const enKeys = new Set(Object.keys(en));
		const problems = [
			...[...deKeys].filter((key) => !enKeys.has(key)).map((key) => `nur de.json: ${key}`),
			...[...enKeys].filter((key) => !deKeys.has(key)).map((key) => `nur en.json: ${key}`),
		];
		record("i18n-Parität de/en", problems, `${deKeys.size} = ${enKeys.size} Keys`);
	}

	/* Key-Existenz statisch referenzierter Schlüssel */
	{
		const referenced = new Map(); // key -> [Quellen]
		const add = (key, source) => {
			if (!referenced.has(key)) referenced.set(key, []);
			referenced.get(key).push(source);
		};
		/* Templates: {{localize "KEY"}} / {{localize 'KEY'}} */
		for (const file of walk(path.join(ROOT, "template"), is(".hbs"))) {
			const content = read(file);
			for (const match of content.matchAll(/\{\{localize\s+["']([^"']+)["']/g)) {
				add(match[1], rel(file));
			}
		}
		/* Skripte: i18n.localize("KEY") / i18n.format("KEY", ...) - schließt
		   game.i18n.localize(...) ein. Nur VOLLSTÄNDIG literarische Keys
		   (direkt gefolgt von ) oder ,) - zusammengesetzte Keys wie
		   "ITEM.Type" + item.type.capitalize() sind dynamisch und werden
		   bewusst nicht geprüft. */
		for (const file of walk(path.join(ROOT, "script"), is(".js"))) {
			const content = read(file);
			for (const match of content.matchAll(/i18n\s*\.\s*(?:localize|format)\(\s*["']([^"']+)["']\s*[,)]/g)) {
				add(match[1], rel(file));
			}
		}
		/* Bekannte Lücken: Keys, die absichtlich NICHT in den System-
		   Sprachdateien liegen. Jeder Eintrag braucht einen Grund; nach
		   Rudolfs Abnahme entweder beheben und hier streichen oder
		   dauerhaft dokumentiert lassen. */
		const KNOWN_GAPS = new Set([
			/* Aktuell nur ein Eintrag. Testumgebung v1.1 (27.11.2026): der
			   fruehere Eintrag (ARMOR.PC_PROTCETION, Tippfehler in
			   template/chat/item.hbs L. 73) ist nach Rudolfs Entscheidung
			   B1 im Template gefixt (jetzt ARMOR.PC_PROTECTION) und hier
			   gestrichen. */
			/* TOKEN.TitlePrototype (hooks.js, Objekt-Schutz Teil 3,
			   Rudolfs Fund + Freigabe 08.12.): Foundry-CORE-Key - der
			   Kontextmenue-Eintrag "Prototyp-Figur" ist ans Core-Vorbild
			   (ActorSheetV2.#onConfigurePrototypeToken) angelehnt und
			   uebernimmt dessen Titel bewusst aus dem Core-Sprachpaket.
			   Eine Kopie in den System-Sprachdateien wuerde die Core-
			   Uebersetzung ueberschatten, deshalb nur referenziert und
			   hier als dauerhafte, begruendete Luecke dokumentiert. */
			"TOKEN.TitlePrototype",
		]);
		const problems = [];
		for (const [key, sources] of [...referenced].sort(([a], [b]) => a.localeCompare(b))) {
			if (KNOWN_GAPS.has(key)) continue;
			if (de[key] === undefined) problems.push(`de.json fehlt: ${key} (z. B. ${sources[0]})`);
			if (en[key] === undefined) problems.push(`en.json fehlt: ${key} (z. B. ${sources[0]})`);
		}
		record("i18n-Key-Existenz (statische Referenzen)", problems, `${referenced.size} Keys geprüft`);
	}
}

/* -------------------------------------------- */
/*  7. HBS-Scope-Lint                            */
/* -------------------------------------------- */

/*
 * combat.hbs-Bug-Klasse (MM-2a v1.2, 1,5-h-Fall): In {{#each ... as |var|}}-
 * Blöcken lösen unqualifizierte Pfad-Referenzen (erste Segment ist weder
 * deklarierte Loop-Variable noch @-Spezial noch this/../-Präfix noch
 * Literal) nur über den Context-Stack auf - nach Umbauten der Daten-
 * struktur brechen sie lautlos. Der Lint listet solche Referenzen
 * statisch auf.
 * Bewertung: chat/-Templates (Kampfkarten) sind KRITISCH - ein Fund dort
 * lässt validate ROT laufen (aktuell 0 Funde, als Regressions-Wächter
 * beabsichtigt). Alle übrigen Templates zählen als Hinweis; die Liste
 * erscheint mit SCOPE_LINT_VERBOSE=1, die Zusammenfassung immer.
 */
{
	const KNOWN_HELPERS = new Set([
		"localize",
		"removeMarkup",
		"removeStyling",
		"numberFormat",
		"enrich",
		"eq",
		"unless",
	]);
	const isLiteral = (token) =>
		/^-?\d+(\.\d+)?$/.test(token) ||
		token === "true" ||
		token === "false" ||
		token === "null" ||
		token === "undefined" ||
		(/^["']/.test(token) && /["']$/.test(token));

	/* Alle {{...}}-Ausdrücke je Datei; Kommentare ({{!-- --}}, {{! }})
	   entfallen. Liefert { inner, line } mit 1-basierter Zeile. */
	function* scanExpressions(content) {
		let i = 0;
		let line = 1;
		while (i < content.length) {
			const start = content.indexOf("{{", i);
			if (start === -1) break;
			line += content.slice(i, start).split("\n").length - 1;
			if (content.startsWith("{{!--", start) || content.startsWith("{{!", start)) {
				const marker = content.startsWith("{{!--", start) ? "--}}" : "!}}";
				const end = content.indexOf(marker, start);
				if (end === -1) break; /* unbalanciert: Check 2 meldet das */
				i = end + marker.length;
				continue;
			}
			const triple = content.startsWith("{{{", start);
			const closer = triple ? "}}}" : "}}";
			const end = content.indexOf(closer, start + 2);
			if (end === -1) break;
			yield { inner: content.slice(start + (triple ? 3 : 2), end), line };
			i = end + closer.length;
		}
	}

	/* Top-Level-Token eines Parameter-Strings: respektiert "..." '...'
	   und (...) sowie key=value (als ein Token). */
	function tokenizeParams(text) {
		const tokens = [];
		let current = "";
		let depth = 0;
		let quote = null;
		for (const ch of text) {
			if (quote) {
				current += ch;
				if (ch === quote) quote = null;
				continue;
			}
			if (ch === '"' || ch === "'") {
				quote = ch;
				current += ch;
				continue;
			}
			if (ch === "(") depth += 1;
			if (ch === ")") depth -= 1;
			if (depth === 0 && /\s/.test(ch)) {
				if (current) tokens.push(current);
				current = "";
				continue;
			}
			current += ch;
		}
		if (current) tokens.push(current);
		return tokens;
	}

	/* Pfad-Referenzen aus einem Token; @-Spezials, this/../-Präfixe,
	   Literale und Hash-Keys entfallen, Sub-Ausdrücke öffnen sich. */
	function collectRefs(token, refs) {
		const t = token;
		if (t.startsWith("(") && t.endsWith(")")) {
			const parts = tokenizeParams(t.slice(1, -1));
			for (let idx = 0; idx < parts.length; idx += 1) {
				if (idx === 0) continue; /* Helper-Name */
				collectRefs(parts[idx], refs);
			}
			return;
		}
		if (t.includes("=")) {
			collectRefs(t.slice(t.indexOf("=") + 1), refs);
			return;
		}
		if (isLiteral(t)) return;
		if (t.startsWith("@") || t.startsWith("./") || t === "." || t === "this" || t.startsWith("this.") || t.startsWith("../")) return;
		refs.push(t);
	}

	/* Kernprüfung: Fundstellen { line, ref, eachVars } je Template-Inhalt. */
	function lintHbsScope(content) {
		const findings = [];
		const stack = [];
		const eachActive = () => {
			const frames = stack.filter((frame) => frame.isEach);
			return frames.length > 0 && frames.every((frame) => frame.vars !== null);
		};
		const eachVars = () => {
			const vars = new Set();
			for (const frame of stack) if (frame.isEach && frame.vars) for (const v of frame.vars) vars.add(v);
			return vars;
		};
		const check = (refs, line) => {
			if (!eachActive()) return;
			const vars = eachVars();
			for (const ref of refs) {
				if (KNOWN_HELPERS.has(ref)) continue;
				if (vars.has(ref.split(".")[0].split("[")[0])) continue;
				findings.push({ line, ref, eachVars: [...vars].join(" ") });
			}
		};
		for (const { inner, line } of scanExpressions(content)) {
			const trimmed = inner.trim();
			if (trimmed.startsWith("/")) {
				const name = trimmed.slice(1).split(".")[0].split("[")[0];
				for (let idx = stack.length - 1; idx >= 0; idx -= 1) {
					if (stack[idx].name === name) {
						stack.length = idx;
						break;
					}
				}
				continue;
			}
			if (trimmed.startsWith("#")) {
				const parts = tokenizeParams(trimmed.slice(1));
				const name = parts.shift();
				const refs = [];
				let vars = null;
				for (let idx = 0; idx < parts.length; idx += 1) {
					if (parts[idx] === "as") {
						vars = new Set();
						for (let j = idx + 1; j < parts.length && parts[j].startsWith("|"); j += 1) {
							for (const v of parts[j].split("|")) if (v) vars.add(v);
						}
						break;
					}
					collectRefs(parts[idx], refs);
				}
				check(refs, line);
				stack.push({ name, isEach: name === "each", vars });
				continue;
			}
			if (trimmed.startsWith("else")) {
				if (trimmed.startsWith("else if")) {
					const refs = [];
					for (const t of tokenizeParams(trimmed.slice("else if".length))) collectRefs(t, refs);
					check(refs, line);
				}
				continue;
			}
			const parts = tokenizeParams(trimmed);
			if (parts.length === 0) continue;
			const refs = [];
			if (parts.length === 1) {
				collectRefs(parts[0], refs);
			} else {
				for (let idx = 1; idx < parts.length; idx += 1) collectRefs(parts[idx], refs);
			}
			check(refs, line);
		}
		return findings;
	}

	{
		const files = [...walk(path.join(ROOT, "template"), is(".hbs"))];
		const critical = [];
		const notices = [];
		for (const file of files) {
			const relFile = rel(file).replaceAll("\\", "/");
			const isChat = relFile.startsWith("template/chat/");
			for (const finding of lintHbsScope(read(file))) {
				const entry = `${relFile}: L${finding.line} {{{${finding.ref}}}} (Loop-Variablen: ${finding.eachVars})`;
				(isChat ? critical : notices).push(entry);
			}
		}
		if (critical.length === 0) {
			record("HBS-Scope-Lint (template/)", [], `${files.length} Templates, 0 kritische Fundstellen (chat/), ${notices.length} Hinweis(e) sonst${process.env.SCOPE_LINT_VERBOSE === "1" ? "" : " - SCOPE_LINT_VERBOSE=1 zeigt sie"}`);
		} else {
			failures.push("HBS-Scope-Lint");
			console.log(`[FAIL] HBS-Scope-Lint - ${critical.length} kritische Fundstelle(n) in chat/:`);
			for (const entry of critical.slice(0, 20)) console.log(`       - ${entry}`);
			if (critical.length > 20) console.log(`       ... und ${critical.length - 20} weitere`);
		}
		if (process.env.SCOPE_LINT_VERBOSE === "1") {
			for (const entry of notices) console.log(`       Hinweis - ${entry}`);
		}
	}
}

/* -------------------------------------------- */
/*  8. REGEL 1: Restriction braucht levels      */
/* -------------------------------------------- */

/*
 * REGEL 1 (05./11.12.2026, AGENTS.md Abschnitt 5): Jeder inline
 * gebaute Region-Datensatz mit aktivierter Restriction braucht ein
 * levels-Feld mit GENAU EINEM Level - sonst wirft Foundry
 * "A restricted Region must be included only in one Level" (das
 * Region-Schema defaultet levels auf leer; MM-2a-Defekt Wurzelwand,
 * Testpunkt 4 der ObjektFilter-Runde). Der Check sucht inline
 * Restriction-Literale (restriction: { ... enabled: true ... }) und
 * trifft NUR ANLAGE-DATENSAETZE: Nur Fundstellen mit einem
 * shapes:-Literal im +-1500-Zeichen-Fenster werden geprueft, dort
 * muss auch eine levels-Zuweisung im Fenster stehen. Updates auf
 * bestehenden Regionen (region.update, Socket-Install-Payloads)
 * tragen ihr levels aus der Anlage und werden so nicht mehr
 * false-positiv getroffen (aoe.js: 6 Fundstellen, Fensterpruefung
 * 11.12.). Bewusste Grenzen: Zuweisungen ueber Variablen sind
 * statisch nicht aufloesbar; die eine dokumentierte Ausnahme ist
 * die Restriction-Probe in aoe.js.
 */
{
	const files = [...walk(path.join(ROOT, "script"), is(".js"))];
	/* Bekannte begruendete Ausnahme (wie KNOWN_GAPS oben: jeder
	   Eintrag braucht einen Grund). */
	const REGEL1_EXCEPTIONS = [
		/* aoe.js probePlayerRestrictionCreate (v1.4.1, live und
		   getestet): wirft eine Wegwerf-Probe-Region ueber
		   scene.createEmbeddedDocuments, um zu pruefen, ob der
		   Spieler anlegen darf. Bewusst OHNE levels: Nur
		   canvas.regions.placeRegion erzwingt levels.size === 1
		   (REGEL-1-Urheber), der create-Pfad des Cores erlaubt
		   leere levels ohne Wurf; die Probe wird sofort wieder
		   geloescht. Ein levels-Feld dazuzugeben wuerde die Probe
		   von der echten Anlage-Bedingung entkoppeln. */
		/probePlayerRestrictionCreate/,
	];
	const problems = [];
	for (const file of files) {
		const content = read(file);
		for (const match of content.matchAll(/restriction\s*:\s*\{[^{}]*\}/g)) {
			if ( !/enabled\s*:\s*true/.test(match[0]) ) continue;
			const start = Math.max(0, match.index - 1500);
			const end = Math.min(content.length, match.index + match[0].length + 1500);
			const window = content.slice(start, end);
			if ( !/\bshapes\s*:/.test(window) ) continue;
			if ( /\blevels\b/.test(window) ) continue;
			if ( REGEL1_EXCEPTIONS.some((rx) => rx.test(window)) ) continue;
			problems.push(`${rel(file)}: Anlage-Datensatz mit aktiverter Restriction ohne levels-Zuweisung (REGEL 1)`);
		}
	}
	record("REGEL 1: Region-Restriction mit levels (script/)", problems, `${files.length} Dateien`);
}

/* -------------------------------------------- */
/*  9. + 10. Wiederverwendung (nur Warnungen)    */
/* -------------------------------------------- */

/*
 * WIEDERVERWENDUNG VOR NEUBAU (AGENTS.md Abschnitt 4, Rudolf
 * 10.12.2026): Neue i18n-Texte, die es schon gibt, und neue Funktionen,
 * die einer vorhandenen stark aehneln, werden gemeldet, damit das
 * Vorhandene genutzt wird. Nur Warnung, nie rot. Bestehende Doppelungen
 * stehen als Bestand in scripts/reuse-baseline.json; ist ein neuer Fund
 * bewusst gewollt, Baseline neu schreiben: npm run reuse:baseline.
 */
{
	try {
		const reuse = runReuseChecks(ROOT);
		warn("Wiederverwendung i18n (de/en-Doppeltexte)", reuse.i18n.map(formatI18nFinding), "vorhandenen Key nutzen");
		warn(
			"Wiederverwendung Funktionen (script/)",
			reuse.functions.map(formatFunctionFinding),
			`${reuse.stats.functions} Funktionen geprüft; vorhandene Funktion mitnehmen statt kopieren`,
		);
	} catch (error) {
		warn("Wiederverwendung (Prüfung nicht gelaufen)", [String(error?.message ?? error)]);
	}
}

/* -------------------------------------------- */
/*  Ergebnis                                     */
/* -------------------------------------------- */

console.log("");
if (failures.length > 0) {
	console.log(`ERGEBNIS: ROT - ${failures.length} Check(s) fehlgeschlagen: ${failures.join(", ")}`);
	process.exitCode = 1;
} else {
	console.log(`ERGEBNIS: GRÜN - alle Checks bestanden${warnings.length > 0 ? ` (${warnings.length} Warnung(en): ${warnings.join(", ")})` : ""}.`);
}
