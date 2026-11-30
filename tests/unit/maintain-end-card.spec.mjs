/**
 * Suite: "Master-Bind v1.6" (Rudolfs Freigabe 30.11.2026): generische
 * kleine Ende-Karte fuer ALLE "stillen" Maintain-Abbrueche.
 *
 * Anlass: Rudolfs Fragezeile aus der v1.5.1-Testrunde ("Keine Ende-Karte
 * mehr bei Schlingranken und Erdfessel, wenn im Maintain-Dialog 'Nein'
 * gewaehlt wird. War das vorher auch so?"). Befund: der A29-"Nein"-
 * Abbruch (a29AbortMaintainPower, hooks.js) war fuer alle Maintain-
 * Kraefte ohne eigenen Ende-Karten-Zweig STILL - Ende-Karten posten nur
 * Hymnen, Druidenglyphe, die Symbolzonen-Kraefte, Sphaere, Dornenmantel
 * und der Sturmpfeil-Hook. Rudolfs Entscheidung: Option (b), generische
 * Ende-Karte fuer alle stillen Abbrueche.
 *
 * Umsetzung: hooks.js haengt am Ende von a29AbortMaintainPower eine
 * generische Karte an (Titel = Kraftname aus dem Ability-Item wie im
 * A29-Dialog, Zeile = POWER_HYMN.CHAT_END_ABORTED, Muster Sphaere/
 * Dornenmantel). Kraefte mit eigener Karte bleiben ausgeschlossen
 * (Sturmpfeil haette sonst DOPPELTE Karten). KEINE neuen i18n-Keys.
 *
 * Muster: statische Anker (wie bind-frame/bind-sources-dock); die
 * Funktion ist modulprivat, daher Index-Anker gegen die echte Datei,
 * KEINE Produktimports noetig.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { repoPath } from '../helpers/repo-paths.mjs';

const readHooks = () => readFileSync(repoPath('script', 'common', 'hooks.js'), 'utf8');

describe('Master-Bind v1.6: generische Ende-Karte fuer stille Maintain-Abbrueche', () => {
	it('generische Karte sitzt AM ENDE von a29AbortMaintainPower, nach dem Dornenmantel-Zweig', () => {
		const src = readHooks();
		const fnStart = src.indexOf('async function a29AbortMaintainPower');
		expect(fnStart).toBeGreaterThan(-1);
		const thorncloakEnd = src.indexOf('POWER_THORN_CLOAK.CHAT_RESULT_DEACTIVATE', fnStart);
		const genericCall = src.indexOf('hasOwnEndCard', fnStart);
		expect(thorncloakEnd).toBeGreaterThan(fnStart);
		expect(genericCall).toBeGreaterThan(thorncloakEnd);
		// die Funktion endet vor dem naechsten Hook (Konzentrations-Maschine)
		const fnEnd = src.indexOf("Hooks.on('preUpdateActor'", fnStart);
		expect(fnEnd).toBeGreaterThan(genericCall);
		const cardCall = src.indexOf('POWER_HYMN.CHAT_END_ABORTED', genericCall);
		expect(cardCall).toBeGreaterThan(genericCall);
		expect(cardCall).toBeLessThan(fnEnd);
	});

	it('Ausschluss schuetzt ALLE Kraefte mit eigener Ende-Karte (keine Doppelkarten)', () => {
		const src = readHooks();
		const fnStart = src.indexOf('async function a29AbortMaintainPower');
		const fnEnd = src.indexOf("Hooks.on('preUpdateActor'", fnStart);
		const branch = src.slice(fnStart, fnEnd);
		// Sturmpfeil: sein deleteActiveEffect-Hook postet bereits eine Karte
		expect(branch.includes("abilityRef === 'stormarrow'")).toBe(true);
		// Druidenglyphe, Sphaere, Dornenmantel: eigene Zweige mit Karte
		expect(branch.includes("abilityRef === 'drainingglyph'")).toBe(true);
		expect(branch.includes("abilityRef === 'sphere'")).toBe(true);
		expect(branch.includes("abilityRef === 'thorncloak'")).toBe(true);
		// Hymnen + Symbolzonen: config-gesteuerte eigene Karten-Zweige
		expect(branch.includes('HYMN_REFERENCES')).toBe(true);
		expect(branch.includes('SYMBOL_ZONE_POWERS')).toBe(true);
		// der Ausschluss IST die Bedingung der generischen Karte
		const condIdx = src.indexOf('hasOwnEndCard');
		expect(src.slice(condIdx, condIdx + 400).includes('if (!hasOwnEndCard)')).toBe(true);
	});

	it('Kraftname wie im A29-Dialog: Ability-Item-Name mit Referenz-Fallback, html-escaped', () => {
		const src = readHooks();
		const fnStart = src.indexOf('async function a29AbortMaintainPower');
		const fnEnd = src.indexOf("Hooks.on('preUpdateActor'", fnStart);
		const branch = src.slice(fnStart, fnEnd);
		expect(branch.includes('game.symbaroum.htmlEscape(abilityItem?.name ?? abilityRef)')).toBe(true);
	});

	it('Bestandsschutz: die eigenen Ende-Karten-Zweige und der mm2Bind-Ride-Through bleiben unveraendert', () => {
		const src = readHooks();
		expect(src.includes('POWER_THORN_CLOAK.CHAT_RESULT_DEACTIVATE')).toBe(true);
		expect(src.includes('POWER_LABEL.DRAINING_GLYPH')).toBe(true);
		expect(src.includes('POWER_LABEL.SPHERE')).toBe(true);
		expect(src.includes('symbolZonePowerLabel')).toBe(true);
		expect(src.includes('hymnPowerLabel')).toBe(true);
		expect(src.includes('if (flagData.mm2Bind)')).toBe(true);
	});

	it('i18n: beide Karten-Text-Keys existieren in de UND en (KEINE neuen Keys)', () => {
		const de = JSON.parse(readFileSync(repoPath('lang', 'de.json'), 'utf8'));
		const en = JSON.parse(readFileSync(repoPath('lang', 'en.json'), 'utf8'));
		for (const key of ['POWER_HYMN.CHAT_END_POWER', 'POWER_HYMN.CHAT_END_ABORTED']) {
			expect(de[key], `de.json fehlt ${key}`).toBeTruthy();
			expect(en[key], `en.json fehlt ${key}`).toBeTruthy();
		}
	});
});
