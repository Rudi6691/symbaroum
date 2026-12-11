#!/usr/bin/env node
/**
 * Release-Zip mit frisch kompilierten Kompendien (Rudolfs Entscheidung
 * 11.12.2026: "Beim Release aus JSON bauen").
 *
 * Warum: Foundry schreibt CURRENT/MANIFEST/LOG der LevelDB-Packs in jeder
 * Dev-Session neu, ohne dass sich der Inhalt aendert. Die kompilierte ldb
 * wird deshalb NICHT mehr versioniert (packs/buildings/ steht in der
 * .gitignore). Quelle der Wahrheit bleiben die Einzeldokumente in
 * src/packs/<pack>; dieses Skript baut daraus beim Release die ldb und legt
 * sie ins Zip.
 *
 * Ablauf:
 *  1. Pruefen, dass src/packs/<pack> im Arbeitsbaum dem Release-Stand
 *     (<ref>) entspricht (keine uncommitteten oder ungetrackten Quellen).
 *  2. git archive <ref> (respektiert export-ignore) in einen Temp-Ordner.
 *  3. Je Pack aus COMPILED_PACKS: compilePack (foundryvtt-cli) von
 *     src/packs/<pack> nach <tmp>/packs/<pack>; LOCK/LOG-Dateien entfernen.
 *  4. Flaches Zip schreiben (wie bisher git archive, ohne Ordner-Praefix).
 *
 * Aufruf im Repo-Root:
 *   npm run release:zip -- 40.1.20          -> ../symbaroum-v14-40.1.20.zip
 *   npm run release:zip -- 40.1.20 v14 out  -> out/symbaroum-v14-40.1.20.zip
 */
import { execFileSync } from "node:child_process";
import { createWriteStream, existsSync, mkdtempSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/* Packs, deren ldb beim Release aus src/packs gebaut wird. */
export const COMPILED_PACKS = ["buildings"];

/* LevelDB-Laufzeitdateien, die nicht ins Release gehoeren. */
export const isRuntimeOnly = (name) => name === "LOCK" || /^LOG(\.old)?$/.test(name);

/* Repo-Stamm aus der Skript-Lage; im vitest-Modul-Runner (kein file:-
   Schema) der Arbeitsordner, wie tests/helpers/repo-paths.mjs. */
const SCRIPT_FILE = (() => {
	try {
		return fileURLToPath(import.meta.url);
	} catch {
		return null;
	}
})();
const REPO_ROOT = SCRIPT_FILE ? resolve(SCRIPT_FILE, "..", "..") : process.cwd();

const git = (args, options = {}) => execFileSync("git", args, { cwd: REPO_ROOT, encoding: "utf8", ...options });

function fail(message) {
	console.error(`FEHLER: ${message}`);
	process.exit(1);
}

/** Kompiliert ein Pack aus src/packs/<pack> nach <targetRoot>/packs/<pack>. */
export async function compileReleasePack(pack, targetRoot, sourceRoot = REPO_ROOT) {
	const { compilePack } = await import("@foundryvtt/foundryvtt-cli");
	const source = join(sourceRoot, "src", "packs", pack);
	const target = join(targetRoot, "packs", pack);
	if (!existsSync(source)) throw new Error(`Quelle fehlt: src/packs/${pack}`);
	rmSync(target, { recursive: true, force: true });
	mkdirSync(target, { recursive: true });
	await compilePack(source, target, { yaml: false });
	for (const name of readdirSync(target)) {
		if (isRuntimeOnly(name)) rmSync(join(target, name), { force: true });
	}
	return readdirSync(target);
}

async function writeZip(sourceDir, outFile) {
	const { default: archiver } = await import("archiver");
	await new Promise((resolvePromise, reject) => {
		const output = createWriteStream(outFile);
		const archive = archiver("zip", { zlib: { level: 9 } });
		output.on("close", resolvePromise);
		archive.on("error", reject);
		archive.pipe(output);
		archive.directory(sourceDir, false);
		archive.finalize();
	});
}

async function main() {
	const [version, ref = "v14", outDir = ".."] = process.argv.slice(2);
	if (!version) fail("Version fehlt. Aufruf: npm run release:zip -- <version> [ref] [ausgabe-ordner]");

	for (const pack of COMPILED_PACKS) {
		const path = `src/packs/${pack}`;
		const changed = git(["status", "--porcelain", "--", path]).trim();
		if (changed) fail(`${path} hat uncommittete Aenderungen:\n${changed}`);
		try {
			git(["diff", "--quiet", ref, "--", path]);
		} catch {
			fail(`${path} im Arbeitsbaum weicht von ${ref} ab - erst committen oder ${ref} auschecken.`);
		}
	}

	const work = mkdtempSync(join(tmpdir(), "symbaroum-release-"));
	try {
		const tree = join(work, "tree");
		mkdirSync(tree);
		const tar = join(work, "release.tar");
		git(["archive", "--format=tar", "-o", tar, ref]);
		execFileSync("tar", ["-xf", tar, "-C", tree]);

		for (const pack of COMPILED_PACKS) {
			const files = await compileReleasePack(pack, tree);
			if (!files.some((f) => f.endsWith(".ldb")) || !files.includes("CURRENT")) {
				fail(`packs/${pack}: Kompilat unvollstaendig (${files.join(", ")})`);
			}
			console.log(`[OK] packs/${pack}: ${files.join(", ")}`);
		}

		mkdirSync(resolve(REPO_ROOT, outDir), { recursive: true });
		const outFile = resolve(REPO_ROOT, outDir, `symbaroum-v14-${version}.zip`);
		await writeZip(tree, outFile);
		console.log(`[OK] ${outFile}`);
	} finally {
		rmSync(work, { recursive: true, force: true });
	}
}

if (SCRIPT_FILE && process.argv[1] && resolve(process.argv[1]) === SCRIPT_FILE) {
	await main();
}
