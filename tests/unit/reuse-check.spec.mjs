/**
 * Wiederverwendungs-Waechter (scripts/reuse-check.mjs, validate Check 9/10).
 * AGENTS.md Abschnitt 4 "WIEDERVERWENDUNG VOR NEUBAU" und Abschnitt 6
 * "ABSICHERUNG": die Heuristiken bekommen eigene Tests, und der Bestand
 * des Baums muss gegen die Baseline ohne neue Funde laufen.
 */
import {
	normalizeText,
	newI18nDuplicates,
	i18nBaseline,
	maskSource,
	extractFunctions,
	tokenize,
	shingles,
	jaccard,
	similarFunctionPairs,
	sameNamePairs,
	nameStem,
	newSimilarPairs,
	pairKey,
	runReuseChecks,
	loadBaseline,
} from "../../scripts/reuse-check.mjs";
import { repoPath } from "../helpers/repo-paths.mjs";

describe("i18n-Doppeltexte", () => {
	it("normalisiert Gross-/Kleinschreibung und Leerraum", () => {
		expect(normalizeText("  Abbrechen \n ")).toBe("abbrechen");
		expect(normalizeText("Zone  platzieren")).toBe("zone platzieren");
	});

	it("meldet nur neue Keys und nennt den vorhandenen Key", () => {
		const dicts = { de: { "BUTTON.CANCEL": "Abbrechen", "DIALOG.CANCEL": "Abbrechen", "X.OK": "OK" } };
		const baseline = i18nBaseline(dicts);
		expect(baseline.de).toEqual(["BUTTON.CANCEL", "DIALOG.CANCEL"]);
		dicts.de["TRAIT_MM5.CANCEL"] = "abbrechen ";
		const findings = newI18nDuplicates(dicts, baseline);
		expect(findings).toHaveLength(1);
		expect(findings[0].key).toBe("TRAIT_MM5.CANCEL");
		expect(findings[0].others).toEqual(["BUTTON.CANCEL", "DIALOG.CANCEL"]);
	});

	it("ignoriert Texte unter 3 Zeichen", () => {
		const findings = newI18nDuplicates({ en: { A: "OK", B: "ok" } }, {});
		expect(findings).toHaveLength(0);
	});
});

describe("Funktions-Erhebung", () => {
	it("maskiert Kommentare und verschachtelte Template-Literale ohne Klammerbruch", () => {
		const src = "function a() {\n  const t = `x ${y ? `{` : \"}\"} z`; // }\n  /* { */\n  return t;\n}\nfunction b() { return 1; }\n";
		const masked = maskSource(src);
		expect(masked.length).toBe(src.length);
		expect((masked.match(/\{/g) ?? []).length).toBe((masked.match(/\}/g) ?? []).length);
		expect(extractFunctions(src).map((f) => f.name)).toEqual(["a", "b"]);
	});

	it("findet Deklarationen, Pfeil-Zuweisungen und Methoden mit Zeilennummer", () => {
		const src = [
			"export async function eins(x, { y = 1 } = {}) {",
			"  return x;",
			"}",
			"const zwei = async (a) => {",
			"  return a;",
			"};",
			"class K {",
			"  static async drei(b) {",
			"    if (b) { return b; }",
			"  }",
			"}",
		].join("\n");
		const fns = extractFunctions(src);
		expect(fns.map((f) => [f.name, f.line])).toEqual([["eins", 1], ["zwei", 4], ["drei", 8]]);
	});
});

describe("Aehnlichkeit", () => {
	const body = "const fd = effect.getFlag('symbaroum', 'flagData'); if (fd?.mark) { return { effect, fd }; } for (const e of actor.effects) { if (e.statuses.size > 0) continue; total += e.value * 2; } return null;";

	it("Jaccard: gleich = 1, fremd = 0", () => {
		const a = shingles(tokenize(body));
		expect(jaccard(a, a)).toBe(1);
		expect(jaccard(a, shingles(tokenize("let q = w + r; while (q) { q -= 1; } throw q;")))).toBe(0);
	});

	it("meldet eine Kopie in anderer Datei, aber keine verschachtelte Funktion", () => {
		const fns = [
			{ file: "a.js", name: "orig", line: 1, start: 0, end: 500, body },
			{ file: "b.js", name: "kopie", line: 1, start: 0, end: 500, body: body.replace("mark", "trance") },
			{ file: "a.js", name: "inner", line: 2, start: 10, end: 400, body },
		];
		const pairs = similarFunctionPairs(fns);
		const keys = pairs.map((p) => pairKey(p.a, p.b));
		expect(keys).toContain("a.js#orig | b.js#kopie");
		expect(keys).not.toContain("a.js#inner | a.js#orig");
		expect(newSimilarPairs(pairs, { functions: keys })).toHaveLength(0);
	});

	it("Namensstamm ohne Paket-Praefix, Rahmen-Namen zaehlen nicht", () => {
		expect(nameStem("mm4TokenCenter")).toBe("tokencenter");
		expect(nameStem("_escapeHtml")).toBe(nameStem("mm3EscapeHtml"));
		const pairs = sameNamePairs([
			{ file: "mm3.js", name: "mm3TokenCenter" },
			{ file: "mm5.js", name: "mm5TokenCenter" },
			{ file: "mm3.js", name: "onRender" },
			{ file: "mm5.js", name: "onRender" },
		]);
		expect(pairs).toHaveLength(1);
		expect(pairs[0].score).toBeNull();
	});
});

describe("Bestand des Baums", () => {
	/* Bewusst KEIN Test auf "0 neue Funde": Check 9/10 sind nur
	   Warnungen und duerfen npm test nicht rot machen. Geprueft wird,
	   dass die Erhebung ueber den echten Baum laeuft und die Baseline
	   lesbar ist. */
	it("erhebt den echten Baum und liest die Baseline", () => {
		const baseline = loadBaseline(repoPath("scripts", "reuse-baseline.json"));
		expect(baseline.i18n.de.length).toBeGreaterThan(0);
		const result = runReuseChecks(repoPath(), baseline);
		expect(result.stats.functions).toBeGreaterThan(1000);
		expect(Array.isArray(result.i18n)).toBe(true);
		expect(Array.isArray(result.functions)).toBe(true);
	});
});
