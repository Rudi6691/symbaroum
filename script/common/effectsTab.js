/**
 * EFFEKTE-TAB v1 (Rudolfs Baufreigabe 30.11.2026, Konzept: 20-Backlog/
 * Effekte-Tab.md): Kontext-Bau fuer den 6. Rail-Reiter der modernen
 * Blatter.
 *
 * Design-Entscheidungen der Designrunde (30.11.):
 *  - Anzeige + Entfernen: der Tab listet die aktiven Engine-Effekte des
 *    Aktors und bietet GM/Besitzern einen Entfernen-Button, der im Sheet
 *    (player.js) ACTOR.removeCondition(statusId) aufruft - NIE das rohe
 *    Loeschen des ActiveEffect (removeCondition laesst den deleteActiveEffect-
 *    Haken die Begleitdaten raeumen; das rohe Effect.delete umgeht ihn).
 *  - KEINE Foundry-Daueranzeige: engine-managed Conditions haben bewusst
 *    KEIN Core-duration-Objekt (Elixiere-v1.4.1-Falle: V14-Core markiert
 *    {value,units}-Dauer als expired und supprimiert das Symbol). Alle
 *    Restdaten (Rundenzaehler etc.) stammen ausschliesslich aus
 *    flags.symbaroum.flagData - genau das zeigt der m-hint unter der Liste.
 *  - Kuratiert + generisch: bekannte flagData-Familien und -Schluessel
 *    bekommen sprechende Labels (Gebunden/Aufrechterhalten/Rundenschaden/
 *    Bonus, Restlaufzeit, Urheber, Kraft), unbekannte PRIMITIVE Schluessel
 *    fallen generisch auf Key-Value zurueck; Objekte/Arrays und reine
 *    Id-Schluessel (Token-/Actor-Referenzen) werden ausgesiebt.
 *  - v1.3 (Rudolfs Testrunde 1, Punkt 3): Kraft-/Attribut-Refs werden
 *    UEBER INJIZIERTE RESOLVER lokalisiert (player.js loest via config-
 *    Map + i18n auf; Fallback roher Ref) - "shapeshift" oder "resolute"
 *    erscheinen nie roh; attributeName/attributeChange laufen als
 *    kuratierte Eigenschaftszeile, level als Stufe; casterName bleibt
 *    Subline-only (Urheber), der Rohschluessel faellt aus dem generischen
 *    Fallback raus.
 *  - v1.4 (Rudolfs Testrunde v1.3, Punkte 3+4): attributeName/
 *    attributeChange lagen NIE auf Effekten (nur auf der fluechtigen
 *    GM-Anwenden-Karte) - die ECHTEN Daten sind flagData.attributeChanges
 *    (Hymnen-+1-Verschiebungen als Array, je Eintrag ein kuratierter
 *    Eigenschafts-Chip) und flagData.resolute (A24-Maintain-Snapshot =
 *    Urheber-Willenskraft bei Wirkungsbeginn, als Subline-Datum hinter
 *    dem Urheber statt als roher Chip "resolute 15").
 *  - v1.5 (Paket 1 "Quelle & Urheber", Rudolfs Baufreigabe 30.11.):
 *    GENERISCHES Quell-Label - Anlegestellen aller Kategorien
 *    (Elixiere, Merkmale, Kraefte, Segen, Lasten) schicken ein
 *    sourceLabel im conditionData-Bereich der Anwenden-Aktion mit, der
 *    GM-Anwenden-Handler (hooks.js) merge-t es wie dot/turnEndRounds
 *    flach auf den Effekt - der Tab zeigt es als "Quelle: X"-Subline
 *    (parallel zum mm2Bind.sourceLabel-Zweig, Subline-Reihenfolge
 *    Quelle -> Urheber -> Snapshot). Rudolfs Entscheidungen:
 *    Variante a (Zeilen bleiben einzeln, KEIN Merge), Netz bekommt
 *    Quelle (Merkmal) + Urheber (Kreatur) an bind UND missgunst,
 *    Elixiere tragen den Elixiernamen, Angst/Beruhigt/Laehmung/
 *    Erschoepfung die Kraft-/Last-Bezeichnung. Maintain-Kraefte mit
 *    Kraft-Chip + Urheber senden KEIN sourceLabel (keine Dublette).
 *  - v1.6 (Paket 2 "Widerstand & Befreiung", Rudolfs Baufreigabe
 *    01.12.): B7 GENERISCHER Widerstands-Snapshot flagData.probe =
 *    { ref, value } (Verallgemeinerung des v1.4-'resolute'-Hardcodes,
 *    Muster A24: Snapshot der ZU UEBERWINDENDEN Eigenschaft des
 *    Wirkers bei Wirkungsbeginn) laeuft als zusaetzliches Subline-
 *    Datum hinter dem Urheber - Anlegestellen: Netz bind + Missgunst
 *    (Scharfsinn = creatureSF), Fangend (Praezision des Angreifers,
 *    v1.2-Opfer-Modell quick + 10 - accurate), Erdrueckende Umarmung
 *    und Greifklauen (Staerke, Befreiung [ST<-ST]). Der v1.4-'resolute'-
 *    Schluessel bleibt als Belt (identisches Bild, A24-Maintain
 *    unveraendert). B5 OBJEKT-ANZEIGE: mm2Liberate am bind wird als
 *    kuratierter "Befreiung"-Chip sichtbar (Attributs-Notation +
 *    Zielwert, z. B. "Befreiung: Staerke<-Scharfsinn 13"), poisoncoat
 *    als "Gift-Grad"-Chip (Grad der aktiven Beschichtung).
 *  - v1.7 (Paket 3 "Chips & Dauer", Rudolfs Baufreigabe 01.12.):
 *    B4 CHIP-KURATIERUNG (Rudolfs Inventur-Entscheidung 5): die rohen
 *    Engine-Marker dazedPenalty (Elixier Nebelball, Malus-Hoehe),
 *    attackerFavour (Zeichen der Pein), thorncloakArmor (Dornenmantel-
 *    Verbuendeter), stormArrow (Sturmpfeil-Marker) und choice (Sphaere,
 *    Attribut-Aufloesung via resolveAttribute) bekommen kuratierte
 *    Labels; addObject ist reiner Engine-Schluessel (Item-Anlage) und
 *    wird ausgesiebt - der Dornenmantel-Bezug laeuft ueber
 *    thorncloakArmor. CHIP-VERDICHTUNG: mehrfache Eigenschafts-Chips
 *    desselben Attributs (attributeChanges-Array plus attributeName/
 *    attributeChange-Paar) summieren anzeigeseitig zu EINEM Chip ("Staerke +4" statt 2x "+2") - die
 *    Raeumung summiert die Wirk-Daten seit v1.5.1, die Anzeige folgt
 *    jetzt (reine Anzeige-Frage, Entfernen-Flow unberuehrt).
 *    B6 DAUER (Rudolfs Inventur-Entscheidung 7, Option A): Effekt ohne
 *    Restlaufzeit bekommt einen Dauer-Chip "permanent"; Heil-Ticks
 *    (dot resource 'heal', z. B. A35-Regeneration) bekommen eine EIGENE
 *    Familien-/Chip-Bezeichnung statt "Rundenschaden" - die Familie
 *    bleibt 'dot' (Chip-Farbe unveraendert), nur die Bezeichner
 *    wechseln.
 *  - v1.7.1 (Sammel-Fix nach Rudolfs Testrunde v1.7, Freigabe
 *    "Ja, aber mit Ergaenzung" + Ergaenzung "Dauer Konzentration"):
 *    (1) RESTLAUFZEIT-FALLBACK: effectDuration ist die dritte Quelle
 *    (der Pein-Stun reist MIT effectDuration, OHNE durationRounds -
 *    Rudolfs Befund: Zeile zeigte faelschlich "Dauer permanent",
 *    korrekt ist "Restlaufzeit 1 Runde"); greift nur, wenn die
 *    Bestands-Schluessel nicht endlich vorliegen (Elixiere behalten
 *    genau EINEN Chip). Zaehler 1 im Singular ("1 Runde").
 *    (2) TIER-Label am Stufen-Chip: 1 = Novize, 2 = Adept,
 *    3 = Meister (en Novice/Adept/Master) ueber die Bestands-Keys
 *    ABILITY.NOVICE/ADEPT/MASTER, Fallback Ziffer (Rudolfs Wunsch
 *    "auch bei Sphaere" - gleicher Chip-Pfad).
 *    (3) DAUER-KASKADE (Rudolfs Ergaenzung): Kraefte, die durch
 *    Konzentration aktiv gehalten werden (maintained-Marker, z. B.
 *    die Maintain-Kraefte), zeigen "Dauer Konzentration" statt
 *    "permanent"; Reihenfolge Restlaufzeit > Konzentration >
 *    permanent.
 *
 * Das Modul ist absichtlich PURE (kein Foundry-Zugriff): player.js
 * injiziert localize und die Effekt-Liste - dadurch ist alles hier
 * ohne Laufzeit testbar (tests/unit/effects-tab.spec.mjs).
 */

/** Familien-Schluessel (bestimmen Chip-Farbe: m-st-{family}). */
export const EFFECT_FAMILY = Object.freeze({
	BOUND: 'bound',
	MAINTAIN: 'maintain',
	DOT: 'dot',
	BONUS: 'bonus',
	OTHER: 'other',
});

/** flagData-Schluessel, die nie generisch als Key-Value durchgereicht werden.
 *  - Objekt-Schluessel werden kuratiert (mm2Bind/dot/conditionData) oder sind
 *    reine Engine-Interna (mm-Registry-Marker).
 *  - Id-Schluessel sind interne Referenzen (Token-/Actor-Uuids) - fuer
 *    Spieler unsichtbarer Ballast, kein Anzeige-Info-Gehalt.
 *  - v1.3 (Rudolfs Testrunde 1, Punkt 3): casterName/casterResolute sind
 *    Urheber-Daten (die Subline zeigt den Urheber sauber) bzw. Engine-
 *    Zahlen; attributeName/attributeChange/attrSymbol/level/abilityRef
 *    werden KURATIERT (Eigenschaft/Stufe/Kraft mit i18n-Aufloesung) und
 *    laufen nicht nochmal generisch durch.
 *  - v1.4 (Rudolfs Testrunde v1.3, Punkte 3+4): attributeChanges (ARRAY,
 *    die echten Hymnen-Verschiebungen auf dem EFFEKT) wird kuratiert
 *    (Eigenschafts-Chips je Eintrag); 'resolute' ist der A24-Maintain-
 *    Snapshot (Urheber-Willenskraft bei Wirkungsbeginn) und laeuft als
 *    Urheber-Subline-Datum, nicht als roher generischer Chip. */
const GENERIC_SKIP = new Set([
	'mm2Bind', 'dot', 'conditionData', 'attributeChanges',
	'tokenId', 'actorId', 'casterId', 'caster', 'creatureActorId',
	'attackerTokenId', 'attackerActorId',
	/* kuratiert (buildEffectKv) - nicht nochmal generisch: */
	'durationRounds', 'turnEndRounds', 'ability',
	/* v1.3: kuratiert bzw. Urheber-/Engine-Daten, nicht generisch: */
	'abilityRef', 'attributeName', 'attributeChange', 'attrSymbol', 'level',
	'casterName', 'casterResolute',
	/* v1.4: Maintain-Snapshot, laeuft in der Urheber-Subline (buildEffectRow): */
	'resolute',
	/* v1.5: generisches Quell-Label (Paket 1) - laeuft als "Quelle: X"-
	 * Subline in buildEffectRow, nicht als roher generischer Chip: */
	'sourceLabel',
	/* v1.6 (Paket 2 "Widerstand & Befreiung"): Widerstands-Snapshot
	 * (B7, laeuft als Urheber-Subline-Datum) sowie die kuratierten
	 * Objekt-Anzeigen (B5: mm2Liberate = Befreiungs-Chip, poisoncoat
	 * = Gift-Grad-Chip) - Objekte fallen im generischen Fallback
	 * ohnehin durch, die explizite Nennung dokumentiert die Kuratierung. */
	'probe', 'mm2Liberate', 'poisoncoat',
	/* MM-4 v1.2 (8a(c)): generischer Bruch-/Befreiungs-Hinweis -
	 * kuratiert in buildEffectKv (Label + Text via i18n), laeuft
	 * nicht als roher generischer Chip (Objekt, faellt ohnehin durch). */
	'liberate',
	/* v1.7 (Paket 3 "Chips & Dauer", B4): die Marker-Schluessel werden
	 * in buildEffectKv KURATIERT (eigene Labels, s. dort); addObject
	 * ist reiner Engine-Schluessel der Item-Anlage (blessedshield/
	 * thorncloakarmor) ohne Anzeige-Info-Gehalt - der Dornenmantel-
	 * Bezug laeuft ueber thorncloakArmor. */
	'dazedPenalty', 'attackerFavour', 'thorncloakArmor', 'stormArrow',
	'choice', 'addObject',
	/* v1.7.1 (Sammel-Fix, Punkt 1): effectDuration ist die FALLBACK-
	 * Restlaufzeit-Quelle (kuratiert in buildEffectKv, s. dort) - kein
	 * roher generischer Chip mehr auf Pein-/Standard-Markern. */
	'effectDuration',
	/* v1.2 Attribut-Anzeige (Rudolfs Freigabe 02.12., Baustein c -
	 * Wuensche: Tageszahl und Staerke-Abzug im Effekt-Chip): der Reise-
	 * Zaehler-Snapshot der Conditions (travel.js Sync) wird KURATIERT
	 * als "Tage"/"Staerke"-Chip angezeigt, nicht als roher Key. */
	'travelDays', 'travelStrengthLoss',
	/* reine Engine-Marker ohne Anzeige-Info: */
	'maintained', 'turnEnd', 'skipFirstTurnEnd',
	/* MM-5 v1.2 (Rudolfs Testrunde MM-5 v1.1, 8.2): Wirker-Kennungen
	 * der Mental-Symbole sind reine Engine-Daten (Raeumung bei Tod/
	 * Verschwinden); der Urheber steht schon als casterName-Subline. */
	'casterUuid', 'casterTokenId',
	/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.): der
	 * Snapshot des Nagend-Chips { attribute, points } laeuft als
	 * KURATIERTE Unterzeile in buildEffectRow (gepruefte Eigenschaft +
	 * Punktzahl), nicht als roher generischer Chip - Objekte fallen im
	 * generischen Fallback ohnehin durch, die explizite Nennung
	 * dokumentiert die Kuratierung. */
	'nagend',
]);

/** Kuratierte Key-Value-Schluessel -> i18n-Label-Schluessel. */
const KV_KEYS = Object.freeze({
	durationRounds: 'MODERN.EFFECTS_KV_ROUNDS',
	turnEndRounds: 'MODERN.EFFECTS_KV_ROUNDS',
});

/** Restlaufzeit-Anzeige ("3 Runden"); Zaehler 1 im Singular ("1 Runde",
 *  Rudolfs Wortlaut in der v1.7-Testrunde). */
const roundsValue = (localize, count) =>
	localize(count === 1 ? 'MODERN.EFFECTS_ROUNDS_VALUE_ONE' : 'MODERN.EFFECTS_ROUNDS_VALUE').replace('{count}', String(count));

const firstStatusId = (statuses) => {
	if (!statuses) return null;
	const first = typeof statuses?.[Symbol.iterator] === 'function' ? [...statuses][0] : undefined;
	return first ? String(first) : null;
};

const readFlagData = (effect) => {
	if (typeof effect?.getFlag === 'function') return effect.getFlag('symbaroum', 'flagData') ?? null;
	return effect?.flagData ?? null;
};

const isActive = (effect) => !(effect?.isSuppressed === true || effect?.isExpired === true || effect?.duration?.expired === true);

/** Familien-Erkennung (kuratiert): Bindung > Aufrechterhalten > Rundenschaden > Bonus > Rest. */
export function detectEffectFamily(flagData) {
	if (flagData?.mm2Bind) return EFFECT_FAMILY.BOUND;
	if (flagData?.maintained === true) return EFFECT_FAMILY.MAINTAIN;
	if (flagData?.dot || flagData?.conditionData?.poison) return EFFECT_FAMILY.DOT;
	if (flagData?.attrSymbol || flagData?.attributeName || flagData?.attributeChanges) return EFFECT_FAMILY.BONUS;
	return EFFECT_FAMILY.OTHER;
}

/** Kuratierte Key-Value-Paare eines Effekts (Restlaufzeit, Rundenschaden,
 *  Kraft, Eigenschaft, Stufe). resolveAbility/resolveAttribute sind
 *  injizierte i18n-Aufloeser (player.js: config-Map -> Label-Key ->
 *  localize; Fallback roher Ref) - das Modul bleibt dadurch PURE und
 *  ohne Foundry-Zugriff testbar (v1.3, Rudolfs Testrunde-Punkt 3:
 *  Engine-Refs wie "shapeshift"/"resolute" duerfen nie roh erscheinen).
 *  v1.4: das attributeChanges-ARRAY (die echte Hymnen-Form auf dem
 *  Effekt) wird je Eintrag kuratiert - Name via resolveAttribute,
 *  +n/(-n)-Suffix analog dem attributeName-Zweig. */
export function buildEffectKv(flagData, localize, resolvers = {}) {
	const resolveAbility = resolvers.resolveAbility ?? ((ref) => ref);
	const resolveAttribute = resolvers.resolveAttribute ?? ((ref) => ref);
	const kv = [];
	if (!flagData) return kv;
	/* v1.7.1 (Sammel-Fix, Punkt 1): Restlaufzeit-Kaskade mit effect-
	 * Duration als FALLBACK - der Pein-Stun (und viele Standard-
	 * Marker) reisen MIT effectDuration, OHNE durationRounds; bislang
	 * feuerte darum der B6-Dauer-Chip ("Dauer permanent", Rudolfs
	 * Befund: korrekt ist "Restlaufzeit 1 Runde"). Der Fallback greift
	 * NUR, wenn durationRounds/turnEndRounds nicht endlich vorliegen:
	 * Elixiere tragen BEIDE Schluessel mit gleichem Wert und behalten
	 * dadurch genau EINEN Restlaufzeit-Chip. */
	const rounds = flagData.durationRounds ?? flagData.turnEndRounds;
	const roundsCount = Number.isFinite(Number(rounds))
		? Number(rounds)
		: (Number.isFinite(Number(flagData.effectDuration)) ? Number(flagData.effectDuration) : null);
	if (roundsCount !== null) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_ROUNDS'), v: roundsValue(localize, roundsCount) });
	}
	const dot = flagData.dot ?? flagData.conditionData?.poison;
	if (dot) {
		const formula = String(dot.formula ?? dot.fixedDamage ?? '').trim();
		const stacks = Number(dot.stacks ?? 1);
		const value = formula ? (stacks > 1 ? `${formula} x ${stacks}` : formula) : (stacks > 1 ? `x ${stacks}` : '');
		/* v1.7 (Paket 3, B6): dot.resource 'heal' ist ein Heil-Tick
		 * (z. B. A35-Regeneration, Elixiere) - EIGENE Chip-Bezeichnung
		 * statt "Rundenschaden" (Rudolfs Entscheidung 7); die Familie
		 * bleibt 'dot' (Chip-Farbe), nur der Bezeichner wechselt. */
		if (value) kv.push({ k: localize(dot.resource === 'heal' ? 'MODERN.EFFECTS_KV_HEAL' : 'MODERN.EFFECTS_KV_DAMAGE'), v: value });
	}
	if (flagData.ability || flagData.abilityRef) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_ABILITY'), v: resolveAbility(String(flagData.ability ?? flagData.abilityRef)) });
	}
	/* v1.7 (Paket 3, B4 CHIP-VERDICHTUNG): attributeName/attributeChange
	 * und das attributeChanges-Array (v1.4: die ECHTEN Hymnen-/
	 * Elixier-Verschiebungen auf dem Effekt, je Eintrag {name, value})
	 * werden gemeinsam eingesammelt - gleiche Eigenschaft summiert
	 * ANZEIGESEITIG zu EINEM Chip ("Staerke +4" statt 2x "+2"); die
	 * Raeumung summiert die Wirk-Daten seit v1.5.1, die Anzeige folgt
	 * jetzt (Rudolfs Inventur-Entscheidung: Wildpfriem-Rohstapelung
	 * ist kein Bug, Verdichtung ist reine Anzeige-Frage). Eintraege
	 * ohne endlichen Wert tragen 0 bei, Summe 0 bleibt ohne Suffix
	 * (wie Einzelwert 0); Reihenfolge = erstes Auftreten. */
	const attrSums = new Map();
	const collectAttr = (rawName, rawValue, hasValue) => {
		const name = String(rawName ?? '').trim();
		if (!name) return;
		const agg = attrSums.get(name) ?? { sum: 0, hasValue: false };
		if (hasValue) {
			agg.sum += Number(rawValue);
			agg.hasValue = true;
		}
		attrSums.set(name, agg);
	};
	if (flagData.attributeName) {
		collectAttr(flagData.attributeName, flagData.attributeChange, flagData.attributeChange !== undefined && Number.isFinite(Number(flagData.attributeChange)));
	}
	if (Array.isArray(flagData.attributeChanges)) {
		for (const changeEntry of flagData.attributeChanges) {
			if (!changeEntry || typeof changeEntry !== 'object') continue;
			collectAttr(changeEntry.name, changeEntry.value, changeEntry.value !== undefined && Number.isFinite(Number(changeEntry.value)));
		}
	}
	for (const [attrName, attrAgg] of attrSums) {
		const suffix = !attrAgg.hasValue ? '' : (attrAgg.sum > 0 ? ` (+${attrAgg.sum})` : attrAgg.sum < 0 ? ` (${attrAgg.sum})` : '');
		kv.push({ k: localize('MODERN.EFFECTS_KV_ATTRIBUTE'), v: `${resolveAttribute(attrName)}${suffix}` });
	}
	if (Number.isFinite(Number(flagData.level))) {
		/* v1.7.1 (Sammel-Fix, Punkt 2): Stufen-Chip zeigt das TIER-Label
		 * statt der Ziffer (1 = Novize, 2 = Adept, 3 = Meister; en
		 * Novice/Adept/Master) ueber die Bestands-Keys ABILITY.NOVICE/
		 * ADEPT/MASTER, Fallback Ziffer fuer andere Werte - deckt
		 * Dornenmantel- und Sphaere-Marker automatisch ab (Rudolfs
		 * Wunsch "auch bei Sphaere", gleicher Chip-Pfad). */
		const level = Number(flagData.level);
		const tierKey = level === 1 ? 'ABILITY.NOVICE' : level === 2 ? 'ABILITY.ADEPT' : level === 3 ? 'ABILITY.MASTER' : null;
		kv.push({ k: localize('MODERN.EFFECTS_KV_LEVEL'), v: tierKey ? localize(tierKey) : String(level) });
	}
	/* v1.6 (Paket 2, B5): mm2Liberate reist in der bind-Condition mit
	 * (target/source/attr) - der Befreiungs-Zielwert wird als kuratierter
	 * Chip sichtbar: "Befreiung" + Attributs-Notation + Zielwert (z. B.
	 * "Staerke<-Scharfsinn 13", Rudolfs Entscheidung 6 der Inventur).
	 * attr ist bereits ein lokalisiertes Notations-Label der Quelle. */
	if (flagData.mm2Liberate && Number.isFinite(Number(flagData.mm2Liberate.target))) {
		const libAttr = String(flagData.mm2Liberate.attr ?? '').trim();
		const libValue = libAttr ? `${libAttr} ${Number(flagData.mm2Liberate.target)}` : String(Number(flagData.mm2Liberate.target));
		kv.push({ k: localize('MODERN.EFFECTS_KV_LIBERATE'), v: libValue });
	}
	/* MM-4 v1.2 (Rudolfs Testrunde v1.1, Punkt 8a(c), Freigabe
	 * 12.12.): GENERISCHER Bruch-/Befreiungs-Hinweis flagData.liberate
	 * = { labelKey, textKey } - JEDE Engine kann ihn ihrem Chip mitge-
	 * ben, der Tab kuratiert Label UND Text per injiziertem localize
	 * (i18n-Keys im Chip statt eingebrannter Texte: sprachwechsel-
	 * stabil, Muster des mm2Liberate-KV-Chips). Erstnutzer ist die
	 * Blutrausch-Trance: "Trance brechen: [Willenskraft<-Willens-
	 * kraft 13]".
	 * v1.2.1 (Rudolfs Testrunde v1.2, Punkte 3+4): optionale Zielzahl
	 * liberate.value - der Tab ersetzt den {value}-Token im Text durch
	 * die Zahl (Zielzahl IN der Notation, Muster Befreiung); OHNE
	 * endlichen Wert faellt der Token ersatzlos weg (generischer
	 * Vertrag bleibt, Alt-Chips ohne value zeigen die Wert-freie
	 * Notation). */
	if (flagData.liberate?.labelKey && flagData.liberate?.textKey) {
		const libText = localize(String(flagData.liberate.textKey));
		const libValue = Number(flagData.liberate.value);
		kv.push({
			k: localize(String(flagData.liberate.labelKey)),
			v: Number.isFinite(libValue)
				? libText.replace('{value}', String(libValue))
				: libText.replace(' {value}', ''),
		});
	}
	/* v1.6 (Paket 2, B5): poisoncoat-Objekt (Grad der aktiven Szenen-
	 * Beschichtung, setPoisonCoat) - "Gift-Grad"-Chip statt unsichtbarer
	 * Objektdaten (Rudolfs Entscheidung 6: BEIDE anzeigen). */
	if (flagData.poisoncoat && Number.isFinite(Number(flagData.poisoncoat.grade))) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_GRADE'), v: String(Number(flagData.poisoncoat.grade)) });
	}
	/* v1.7 (Paket 3, B4 CHIP-KURATIERUNG - Rudolfs Inventur-Entscheidung
	 * 5, 2. Antwortrunde): die bislang rohen Engine-Marker bekommen
	 * kuratierte Labels. Boolesche Marker sind reine Label-Chips (leerer
	 * Wert, das Template zeigt nur den fetten Bezeichner). */
	if (Number.isFinite(Number(flagData.dazedPenalty))) {
		const dazed = Number(flagData.dazedPenalty);
		kv.push({ k: localize('MODERN.EFFECTS_KV_DAZED'), v: dazed > 0 ? `-${dazed}` : String(dazed) });
	}
	if (flagData.attackerFavour === true) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_FAVOUR'), v: '' });
	}
	if (flagData.thorncloakArmor === true) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_THORNCLOAK'), v: '' });
	}
	if (flagData.stormArrow === true) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_STORMARROW'), v: '' });
	}
	/* choice (Sphaere-Marker): gewaehltes Angriffs-Attribut, Aufloesung
	 * via resolveAttribute - der rohe Ref ("resolute"/"quick") erscheint
	 * nie (v1.3-Prinzip). */
	if (typeof flagData.choice === 'string' && flagData.choice.trim()) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_CHOICE'), v: resolveAttribute(String(flagData.choice).trim()) });
	}
	/* v1.2 Attribut-Anzeige (Rudolfs Freigabe 02.12., Baustein c -
	 * Wuensche: Tageszahl und Staerke-Abzug im Effekt-Chip): Der Reise-
	 * Zaehler-Snapshot der Conditions (travel.js Sync) als kuratierte
	 * Chips: "Tage" = ROHZAEHLER (Rudolfs Entscheidung 02.12. gegen
	 * Tage-seit-Schwelle - konsistent mit Reisetag-Dialog und Sidebar-
	 * Chip), "Staerke" = Hunger-Staerke-Malus mit Minus-Praefix, nur
	 * wenn > 0 (reine Anzeige, Quelle der Wahrheit bleiben die Reise-
	 * Zaehler). */
	if (Number.isFinite(Number(flagData.travelDays))) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_TRAVEL_DAYS'), v: String(Number(flagData.travelDays)) });
	}
	if (Number.isFinite(Number(flagData.travelStrengthLoss)) && Number(flagData.travelStrengthLoss) > 0) {
		kv.push({ k: localize('MODERN.EFFECTS_KV_TRAVEL_STRENGTH'), v: `-${Number(flagData.travelStrengthLoss)}` });
	}
	/* v1.7 (Paket 3, B6 DAUER - Rudolfs Inventur-Entscheidung 7, Option
	 * A): Effekt OHNE Restlaufzeit bekommt einen Dauer-Chip "permanent"
	 * statt gar keiner Laufzeit-Angabe; bewusst LETZTER kuratierter
	 * Chip (Restlaufzeit bleibt erster, bestehende Reihenfolge steht).
	 * Effekte MIT durationRounds/turnEndRounds behalten den Restlauf-
	 * zeit-Chip und bekommen keinen Dauer-Chip. */
	if (roundsCount === null) {
		/* v1.7.1 (Sammel-Fix, Punkt 3 - Rudolfs Ergaenzung zur Freigabe):
		 * Kraefte, die durch Konzentration aktiv gehalten werden
		 * (maintained-Marker, z. B. die Maintain-Kraefte: Sphaere,
		 * Sturmpfeil, Dornenmantel-Verbuendete, Hymnen-Marker), zeigen
		 * "Dauer Konzentration" statt "permanent"; alles andere ohne
		 * Restlaufzeit (z. B. A35-Regeneration) bleibt "permanent".
		 * Kaskade: Restlaufzeit > Konzentration > permanent. */
		kv.push({
			k: localize('MODERN.EFFECTS_KV_DURATION'),
			v: localize(flagData.maintained === true ? 'MODERN.EFFECTS_KV_CONCENTRATION' : 'MODERN.EFFECTS_KV_PERMANENT'),
		});
	}
	return kv;
}

/** Generischer Fallback: unbekannte PRIMITIVE Schluessel als Key-Value
 *  (Objekte/Arrays und GENERIC_SKIP fallen durch - bewusst, s.o.). */
export function buildGenericKv(flagData) {
	const kv = [];
	if (!flagData || typeof flagData !== 'object') return kv;
	for (const [key, value] of Object.entries(flagData)) {
		if (GENERIC_SKIP.has(key)) continue;
		if (value === null || value === undefined || value === '') continue;
		if (typeof value === 'object') continue;
		kv.push({ k: key, v: String(value) });
	}
	return kv;
}

/** Eine Zeile des Effekte-Tabs (alles fuer das Template vorbereitet,
 *  Handlebars bekommt nur Plain Objects - A39-Lernweis). */
export function buildEffectRow(effect, localize, resolvers = {}) {
	const resolveAttribute = resolvers.resolveAttribute ?? ((ref) => ref);
	const flagData = readFlagData(effect);
	const statusId = firstStatusId(effect?.statuses);
	const family = detectEffectFamily(flagData);
	const kv = [...buildEffectKv(flagData, localize, resolvers), ...buildGenericKv(flagData)];
	const subParts = [];
	if (flagData?.mm2Bind?.sourceLabel) subParts.push(`${localize('MODERN.EFFECTS_KV_SOURCE')}: ${flagData.mm2Bind.sourceLabel}`);
	/* v1.5 (Paket 1 "Quelle & Urheber"): generisches Quell-Label -
	 * Anlegestellen (Elixiere, Netz-Merkmal, Angst, Beruhigt, Epileptisch)
	 * schicken es im conditionData-Bereich der Anwenden-Aktion mit; der
	 * GM-Anwenden-Handler legt es flach auf den Effekt. Parallel zum
	 * mm2Bind.sourceLabel-Zweig, gleiche Subline-Reihenfolge: Quelle ->
	 * Urheber -> Snapshot. Maintain-Kraefte mit Kraft-Chip senden es
	 * bewusst NICHT (keine Dublette zum Kraft-Chip, Rudolfs Deutung). */
	if (flagData?.sourceLabel) subParts.push(`${localize('MODERN.EFFECTS_KV_SOURCE')}: ${flagData.sourceLabel}`);
	if (flagData?.casterName) subParts.push(`${localize('MODERN.EFFECTS_KV_CASTER')}: ${flagData.casterName}`);
	/* v1.4: flagData.resolute ist der A24-Maintain-Snapshot (Urheber-
	 * Willenskraft bei Wirkungsbeginn, Rudolfs Testrunde v1.3 Punkt 4) -
	 * als kuratiertes Subline-Datum hinter dem Urheber, NICHT als roher
	 * generischer Chip ("resolute 15"). */
	if (flagData?.resolute !== undefined && Number.isFinite(Number(flagData.resolute))) {
		subParts.push(`${resolveAttribute('resolute')} ${Number(flagData.resolute)}`);
	}
	/* v1.6 (Paket 2, B7): generischer Widerstands-Snapshot flagData.probe
	 * = { ref, value } - Verallgemeinerung des v1.4-'resolute'-Hardcodes
	 * (Muster A24: die ZU UEBERWINDENDE Eigenschaft des Wirkers bei
	 * Wirkungsbeginn). Anlegestellen schicken ihn mit (item.js/hooks.js:
	 * Netz cunning/creatureSF, Fangend accurate/Angreifer, Umarmung und
	 * Greifklauen strong/Angreifer); der v1.4-Belt bleibt unberuehrt
	 * (A24-Maintain: identisches Bild). Label via resolveAttribute. */
	if (flagData?.probe?.ref && Number.isFinite(Number(flagData.probe.value))) {
		subParts.push(`${resolveAttribute(String(flagData.probe.ref))} ${Number(flagData.probe.value)}`);
	}
	/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.): kuratierte
	 * Unterzeile des Nagend-Chips - gepruefte Eigenschaft (via resolve-
	 * Attribute aufgeloest; nur bei AKTIVER Gebiets-Mechanik im Snapshot
	 * vorhanden, travel.js syncNagendConditionChip) plus Punktzahl (long-
	 * term-Stand; Quelle der Wahrheit bleibt das Feld, der Chip ist reine
	 * Anzeige). Ohne bekannte Eigenschaft (z. B. nach Abbruch oder Legacy-
	 * Werte) steht nur die Punktzahl. */
	if (flagData?.nagend) {
		const nagendPoints = Number(flagData.nagend.points);
		if (Number.isFinite(nagendPoints)) {
			const nagendAttr = flagData.nagend.attribute ? resolveAttribute(String(flagData.nagend.attribute)) : '';
			/* v1.1 (Punkt 4): zweite Eigenschaft gesetzt = Unterzeile
			 * "A oder B" (RAW-Wahlmuster APG A9-1), sonst die Bestands-
			 * Unterzeile bzw. nur die Punktzahl. */
			const nagendAttr2 = flagData.nagend.attribute2 ? resolveAttribute(String(flagData.nagend.attribute2)) : '';
			subParts.push(
				nagendAttr && nagendAttr2
					? localize('NAGEND.EFFECTS_SUBLINE_DUAL')
							.replace('{attribute1}', nagendAttr)
							.replace('{attribute2}', nagendAttr2)
							.replace('{points}', String(nagendPoints))
					: nagendAttr
						? localize('NAGEND.EFFECTS_SUBLINE')
								.replace('{attribute}', nagendAttr)
								.replace('{points}', String(nagendPoints))
						: localize('NAGEND.EFFECTS_SUBLINE_NOATTR').replace('{points}', String(nagendPoints))
			);
		}
	}
	/* v1.7 (Paket 3, B6): Heil-Ticks (dot resource 'heal', z. B.
	 * A35-Regeneration) zeigen statt "Rundenschaden" die EIGENE
	 * Familien-Bezeichnung - die Familie bleibt 'dot' (Chip-Farbe
	 * unveraendert), nur das Label wechselt (Rudolfs Entscheidung 7). */
	const rowDot = flagData?.dot ?? flagData?.conditionData?.poison;
	const isHealTick = !!rowDot && rowDot.resource === 'heal';
	return {
		id: effect?.id ?? effect?._id ?? '',
		name: effect?.name ?? '',
		img: effect?.img ?? '',
		family,
		familyLabel: isHealTick ? localize('MODERN.EFFECTS_FAMILY_HEAL') : localize(`MODERN.EFFECTS_FAMILY_${family.toUpperCase()}`),
		sub: subParts.join(' \u00b7 '),
		kv,
		statusId,
	};
}

/* Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Reise-Conditions
 * (Hunger/Durst) sind reine Anzeige-Zeilen - Quelle der Wahrheit sind die
 * Reise-Zaehler (travel.js syncTravelConditionChips legt/entfernt sie),
 * der X-Button entfaellt fuer beide (siehe removable-Pruefung unten). */
const NON_REMOVABLE_STATUSES = new Set(['hungern', 'duersten']);

/**
 * Gesamtkontext des Effekte-Tabs.
 * @param {Iterable} effects  AktiveEffekt-Dokumente des Aktors (foundry-
 *                            Collection oder Array; duck-getippt gelesen).
 * @param {object} options    { localize(key), canRemove(boolean), isGM(boolean),
 *                             resolveAbility(ref), resolveAttribute(ref) }
 *   canRemove liegt beim Aufrufer (player.js): isEditable && actor.isOwner.
 *   isGM (NAGENDE KORRUPTION v1) gibt den Nagend-Chip fuer die SL frei
 *   (X-Button, s. u.); resolveAbility/resolveAttribute (v1.3) werden an
 *   die Zeilen/Zellen durchgereicht und kuratieren Kraft-/Attribut-Refs
 *   per i18n.
 *   Ohne Recht werden Zeilen reiner Anzeige (removable bleibt false) -
 *   der Tab selbst ist in limitedView eh nicht erreichbar.
 */
export function buildEffectsContext(effects, options = {}) {
	const localize = options.localize ?? ((key) => key);
	const canRemove = options.canRemove === true;
	const isGM = options.isGM === true;
	const resolvers = { resolveAbility: options.resolveAbility, resolveAttribute: options.resolveAttribute };
	const rows = [];
	for (const effect of effects ?? []) {
		if (!isActive(effect)) continue;
		const row = buildEffectRow(effect, localize, resolvers);
		if (!row.statusId && !readFlagData(effect)) continue; // reine Item-Transfer-Effekte ohne Engine-Anteil: kein Tab-Eintrag (v1)
		/* Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Hunger/
		   Durst-Conditions (Quelle Reise-Zaehler, travel.js syncTravel-
		   ConditionChips) sind im Effekte-Tab NICHT per X entfernbar;
		   Rueckweg nur ueber die Zaehler bzw. den Regel-Schalter. */
		row.removable = !!(canRemove && row.statusId && !NON_REMOVABLE_STATUSES.has(row.statusId));
		/* MM-4 v1.2 (Rudolfs Testrunde v1.1, Punkt 8a(b), Freigabe
		 * 12.12.): GENERISCHES SL-X fuer statuslose Engine-Chips - statt
		 * je Chip einer Einzelfreigabe gilt ab sofort: JEDER statuslose
		 * Chip mit Engine-flagData traegt fuer die SL das X (Vorfall:
		 * Blutrausch-Trance-Chip flagData.mm4Trance; der X-Klick-Handler
		 * in sheet/player.js loescht statuslose Chips fuer die SL
		 * bereits GENERISCH direkt, die preDelete-Guards decken beide
		 * Loeschpfade). Spieler bleiben draussen; die expliziten
		 * Ausnahmen darunter hebeln das nicht: Nagend bleibt SL-only
		 * (identisches Ergebnis), der Grabeskaelte-Immun-Chip behaelt
		 * zusaetzlich seinen Besitzer-Zweig. */
		if (!row.statusId && readFlagData(effect)) row.removable = !!(isGM && canRemove);
		/* NAGENDE KORRUPTION v1 (Rudolfs Konzept-Freigabe 12.12.): der
		   Nagend-Chip ist NUR durch die SL entfernbar (Spieler sehen
		   reine Anzeige; dazu der preDeleteActiveEffect-Hard-Guard in
		   hooks.js gegen jegliche Nicht-GM-Loeschpfade).
		   v1.1 (Punkt 1): Der Chip ist STATUSLOS (kein Token-Symbol) -
		   das Gate haengt zusaetzlich am flagData-Snapshot statt nur
		   an der Status-Id; LEGACY-Chips mit statusId 'nagend' bleiben
		   abgedeckt. */
		if (row.statusId === 'nagend' || readFlagData(effect)?.nagend) row.removable = !!(isGM && canRemove);
		/* MM-PAKET 3 „FLAECHEN & AUREN“ (Rudolfs Entscheidung 09.12.2026):
		   Der Grabeskaelte-IMMUN-Chip (statuslos, flagData.gravelycold-
		   Immune) ist von SL UND Besitzer-Spieler manuell loeschbar -
		   canRemove liegt beim Aufrufer bereits auf isEditable &&
		   actor.isOwner, das GM-Kriterium faellt hier bewusst weg
		   (dazu der preDeleteActiveEffect-Guard in hooks.js). Die
		   Lähmung darunter ist eine normale Condition und bleibt
		   ueber das Standard-Gate loeschbar. */
		if (readFlagData(effect)?.gravelycoldImmune) row.removable = !!canRemove;
		rows.push(row);
	}
	return {
		rows,
		count: rows.length,
		maintainCount: rows.filter((r) => r.family === EFFECT_FAMILY.MAINTAIN).length,
		boundCount: rows.filter((r) => r.family === EFFECT_FAMILY.BOUND).length,
	};
}
