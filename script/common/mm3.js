/* ==================================================================
   MM-PAKET 3 „FLAECHEN & AUREN“ (Rudolfs Freigabe 09.12.2026)
   v1.1 (Rudolfs Testrunde + F-Antworten 12.12.2026)
   v1.2 (Rudolfs Testrunde v1.1, Bau-Freigabe 12.12.2026: Radius 1,5
   beide Kreis-Zonen, Feueratem-Kopplungen raus (RAW), slim-Schutz-
   zeile sichtbar, Energie-Flag-Nachtrag, Brew-Menue-Optik aller
   MM-3-Dialoge ohne Hint-Texte, Kegel-ABBRUCH-Taste)
   ==================================================================
   Vier automatisierte Monster-Merkmale (MCX/GRW/WoW/TWH, Vault-
   Notizen „Schaedliche Aura“, „Grabeskaelte“, „Toedlicher Atem“,
   „Feueratem“; alle mit Integriert-Badge, config.js script-
   edAbilities):
   - SCHAEDLICHE AURA (harmfulaura, passiv): GM-sichtbare KREIS-
     Region (v1.1/F4: Radius 2 Felder, deckt den Nahbereich ab -
     alle Felder, die unmittelbar an das Wirker-Token grenzen),
     Farbe fix #650698 (v1.1), Core-Anhang (folgt dem Token beim
     Ziehen/Drehen, verschwindet mit ihm), Core-Clip an bewegungs-
     hindernden Waenden (restriction 'move', Muster Wurzelwand/
     Flammenwand v1.4). v1.1/F1-F2: KEINE Auto-Aktivierung bei
     Kampfstart mehr - Einschalten NUR per Kachel-Klick mit
     ENERGIE-DIALOG (fluechtig je Aktivierung, Muster Kraft-Optik
     symbDialog + modernDialogClasses): Ohne/Feuer/Kaelte/Saeure/
     Blitz, nur „Feuer“ wirkt mechanisch (isFire); die Wahl liegt
     im Region-Flag (nicht aufs Item; das v1-Schadensform-Select am
     Merkmals-Item ist rueckgebaut). Ausschalten per Bestaeti-
     gungsdialog (DIALOG.CONFIRM_DEACTIVATE). Je Zugbeginn der
     Kreatur (updateCombat-Takt): Sweep ueber alle Kreaturen in
     der Region, Schaden 2/3/4 je Stufe als Direktwirkung (Rues-
     tung ignoriert, RAW). v1.1 Karten-Entschlackung (Rudolfs
     Variante B): die oeffentliche Zugbeginn-Karte zeigt nur Titel
     + Trefferzeilen OHNE Betraege (AURA_HIT); Betraege/Buchung
     stehen nur auf der GM-Anwenden-Karte (F40: kein Auto-Anwenden,
     unveraendert). Giftproben-Ergebniszeilen der Giftig-Kopplung
     bleiben (Wuerfel-Details). Erfasst ALLE Kreaturen ausser der
     Kreatur selbst (RAW „Alle“, Wurzelwand-v2.2-Praezedenz);
     Objekte raus (R4). Zone endet mit dem Tod der Kreatur
     (updateActor-Hook).
   - GRABESKAELTE (gravelycold, frei): gleiche Kreis-Technik
     (v1.1/F4: Radius 2 Felder, Farbe fix #34353c), v1.1: keine
     Auto-Aktivierung, direkte Aktivierung per Kachel-Klick (KEIN
     Energie-Dialog), Ausschalten mit Bestaetigung + Raeumung der
     verursachten Laehmungen (flagData.gravelycoldParalysis) und
     Immun-Chips der Szene. RAW-literal nur Spielercharaktere.
     Novize/Adept: Willenskraft-Probe je Runde - SCs mit Besitzer
     bekommen bei aktivem Setting playerResistButton eine ge-
     fluesterte Anfragekarte mit Widerstands-Taste, sonst Auto-
     Wurf am GM-Client. Fehlschlag = Laehmung + ab Adept 2 Direkt-
     schaden; Erfolg = handeln wie gewohnt + IMMUNITAET fuer die
     Restszene (statusloser Chip, szenen-lokal ueber sceneId).
     Meister: aktive [WL<-WL]-Probe der Kreatur (immer GM-Client,
     bewusste Deutung). Laehmungs- und Immun-Chip sind im Effekte-
     Tab per X loeschbar (SL UND Besitzer; v1.1/F5-Fix am X-
     Handler player.js: statuslose Chips loeschen das ActiveEffect
     direkt statt ueber removeCondition mit leerer statusId ins
     Leere zu laufen).
   - TOEDLICHER ATEM (deadlybreath, aktiv): Kachel-Klick, GENAU EIN
     markiertes Ziel. Das ZIEL wuerfelt [GE<-PR] (RAW-getreu,
     Bewusste Deutung a: Wurfrichtungen bleiben un-normalisiert):
     Erfolg = 3 Schaden, Fehlschlag = 6 (Ruestung schuetzt wie
     immer). v1.1/8b: ab ADEPT Ausfuehrungsdialog IDENTISCH zu
     Kraeften (Manuell / Zone platzieren / Abbruch, Optik maybe-
     ZoneExecutionChoice). Manuell = Kette mit Weiter-Taste,
     Stopp beim ersten Ziel-Erfolg (Adept), Meister Stopp erst
     beim zweiten Erfolg. Blitzreflexe-Schutz greift.
   - FEUERATEM (firebreath, aktiv): Novize wie v1 (GENAU EIN Ziel,
     Kreatur wuerfelt [PR<-GE]: Erfolg = 6, Fehlschlag = 3).
     v1.1/9a: ab ADEPT derselbe Ausfuehrungsdialog; Manuell =
     Kette mit Stopp beim ersten Fehlversuch (Meister beim zweiten),
     Zone platzieren = FEUERWOLKE als 60-Grad-Kegel, 20 Felder.
     v1.1/F3 (beide Atem, Zonen-Modus): nach dem Platzieren der
     Zone werden alle Token nach Filter „Alle“ AUSGEWAEHLT (ohne
     Wirker, Objekte raus) und eine Karte mit AUSLOESEN-Taste
     gezeigt; ein Klick wuerfelt die Probe fuer das naechste
     Token und arbeitet dann die folgenden ausgewaehlten Token
     sequenziell ab (je Probe + Schaden + Kopplungen), bis das
     Ketten-Abbruchkriterium erreicht ist (Adept 1 Zaehler,
     Meister 2; Zaehler = Toedlicher Atem: Ziel-Erfolge /
     Feueratem: Kreatur-Fehlversuche) oder alle Token abgearbeitet
     sind; danach raeumt die Engine die Region (Einmal-Sweep,
     bewusste Deutung h). Farbe Feuerwolke #c7561a (wie Flammen-
     wand), Toedlicher-Atem-Kegel #34353c. Ursprung an der
     Kreatur gepinnt, Richtung per Platzierungsklick, Core-Clip.
   - KOPPLUNGEN (Rudolfs Entscheidung „komplett mitbauen“, RAW):
     Alternativer Schaden (Rider-Stufe >= Merkmals-Stufe, Rudolfs
     RAW-Klarstellung + gewaehlte Eigenschaft) leitet den Schaden
     auf die Eigenschaft statt Zaehigkeit; Korruptionsangriff
     (gleiche oder hoehere Stufe) haelt je Opfer mit >= 1 Schaden
     1W4/1W6/1W8 temporare Korruption auf; Giftig (gleiche oder
     hoehere Stufe) haelt die Giftprobe [SH<-ST] (Kreatur
     wuerfelt) mit Gift-DoT in Giftig-Festwerten nach (poisonCalc-
     Engine, B5-Festwerte). v1.1/BUG-A-FIX: Der Wirker wird per
     UUID aufgeloest (fromUuidSync, aoe.js sourceActorUuid-Kanonik
     mit game.actors.get-Fallback) - game.actors.get lieferte bei
     UNVERBUNDENEN Token (Kompendiums-NPC auf der Szene) nur den
     BIAS-Aktor ohne die am Token gepflegten Rider-Daten, deshalb
     koppelte Toedlicher Atem nicht, waehrend die Aura (creature-
     Token.actor) funktionierte.
   - v1.1/BUG-B-FIX: ALLE Sweeps (Aura, Grabeskaelte, Kegel)
     sammeln ihre Opfer ueber die Fallback-Kette (Core-
     RegionDocument.tokens, Rueckfalle TokenDocument#testInside-
     Region, Muster aoe.js _collectRegionTokens/F5): region.tokens
     ist unzuverlaessig - der Feueratem-Meister-Kegel meldete
     faelschlich „keine Kreaturen“, obwohl Token in der Zone
     standen.
   GM-only: Regionen duerfen nur SL anlegen (Foundry-Regel, Netz-
   Praezedenz) - Monstermerkmale spielen ohnehin SLs. */
import { baseRoll, createModifyTokenChatButton, beginGmCardCollection, flushGmCardCollection, createRollData } from "./roll.js";
import { isObjectActor, getActorAbilityLevel, checkSpecialResistanceMod, mathDamageProt, poisonCalc } from "./item.js";
import { modernDialogClasses, isModernDialogActive } from "./modernSheetConfig.js";

/* Region-Flag der MM-3-Zonen (eigener Namensraum, unsichtbar fuer die
   generische Zonen-Maschine, Muster rootwall.js mm2RootwallZone). Der
   Kegel-Flag heisst weiterhin mm3FireCone und traegt jetzt BEIDE
   Atem-Zonen. */
export const MM3_AURA_ZONE_FLAG = "mm3AuraZone";
export const MM3_FIRE_CONE_FLAG = "mm3FireCone";
/* v1.1-Farben (Rudolfs Festlegungen): Aura #650698, Grabeskaelte und
   Toedlicher-Atem-Kegel #34353c, Feuerwolke wie Flammenwand. */
const MM3_AURA_COLOR = "#650698";
const MM3_GRAVE_COLD_COLOR = "#34353c";
const MM3_FIRE_CONE_COLOR = "#c7561a";
const MM3_DEADLY_CONE_COLOR = "#34353c";
/* v1.1/F4: beide Kreis-Zonen decken den Nahbereich ab.
   v1.2/5b (Rudolfs Testrunde v1.1): Radius 1,5 Felder statt 2 -
   deckt die angrenzenden Felder inklusive Halb-Feld-Uebergang. */
const MM3_AURA_RADIUS_FIELDS = 1.5;
/* Reentranz-Guard des Zugbeginn-Takts (Doppel-Feuerungen turn+round). */
const mm3TurnGuard = new Set();

/* ==================================================================
   Kreis-Region (Schaedliche Aura + Grabeskaelte) */
/* ================================================================== */

function mm3TokenCenter(tokenDoc, gridSize) {
  const width = Number(tokenDoc.width) || 1;
  const height = Number(tokenDoc.height) || 1;
  return {
    x: (Number(tokenDoc.x) || 0) + (width * gridSize) / 2,
    y: (Number(tokenDoc.y) || 0) + (height * gridSize) / 2,
  };
}

/* Wirker-Aktor einer Atem-/Grabeskaelte-Maschine aufloesen (v1.1
   BUG-A-FIX): prim per UUID (fromUuidSync loest auch Token-einge-
   bettete Aktore unverbundener Token auf), Fallback game.actors.get
   mit der Legacy-Id (alte v1-Karten in laufenden Sessions). */
export function mm3ResolveCreatureActor(uuid, legacyId) {
  const uuidText = String(uuid ?? "");
  if (uuidText) {
    let doc = null;
    try {
      doc = fromUuidSync(uuidText);
    } catch (uuidError) {
      game.symbaroum.log("MM-3: Wirker-UUID aufloesen", uuidError);
    }
    if (doc) return doc;
    if (uuidText.startsWith("Actor.")) {
      const byId = game.actors?.get(uuidText.slice("Actor.".length)) ?? null;
      if (byId) return byId;
    }
    /* Legacy v1-Karten tragen die nackte Aktor-Id im selben Feld. */
    const byLegacy = game.actors?.get(uuidText) ?? null;
    if (byLegacy) return byLegacy;
  }
  const legacyText = String(legacyId ?? "");
  return legacyText ? (game.actors?.get(legacyText) ?? null) : null;
}

/* Zone einer Kreatur je Merkmal finden (hoechstens EINE je Token und
   Merkmal; doppelte Legacy-Regionen nimmt der Toggle mit). */
export function mm3AuraRegionFor(scene, tokenId, kind) {
  for (const region of scene?.regions ?? []) {
    const zf = region.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
    if (zf && String(zf.kind ?? "") === String(kind) && String(zf.tokenId ?? "") === String(tokenId)) return region;
  }
  return null;
}

/* Opfer-Token einer Region sammeln (v1.1 BUG-B-FIX, Muster aoe.js
   _collectRegionTokens/F5): prim Core-Geometrie (region.tokens),
   Rueckfalle TokenDocument#testInsideRegion (bounds-basiert, die
   kanonische Mitgliedschafts-Pruefung der V14; region.testPoint
   existiert am RegionDocument NICHT). Ohne den Fallback meldeten
   die Sweeps leere Zonen, obwohl Token drin standen. Versteckte
   Token bleiben draussen. */
function mm3CollectRegionTokens(region) {
  let tokens = [...(region.tokens ?? [])];
  if (tokens.length === 0) {
    tokens = [];
    for (const placeable of canvas.tokens?.placeables ?? []) {
      const doc = placeable.document;
      if (!doc?.actor) continue;
      let inside = false;
      if (typeof doc.testInsideRegion === "function") {
        try {
          inside = doc.testInsideRegion(region);
        } catch (regionTestError) {
          game.symbaroum.log("MM-3: testInsideRegion-Rueckfalle", regionTestError);
        }
      }
      if (inside) tokens.push(doc);
    }
  }
  return tokens.filter((td) => !!td?.actor && !td?.hidden);
}

function mm3AuraRegionData(tokenDoc, kind, actorName, energy) {
  const scene = tokenDoc.parent;
  const gridSize = Math.max(1, Math.round(scene?.grid?.size ?? 0)) || 100;
  const center = mm3TokenCenter(tokenDoc, gridSize);
  const nameKey = kind === "gravelycold" ? "TRAIT_GRAVELYCOLD.ZONE_NAME" : "TRAIT_HARMFULAURA.ZONE_NAME";
  return {
    name: game.i18n.format(nameKey, { name: actorName }),
    /* v1.1: fixe Farbe je Art statt Nutzerfarbe (Rudolfs Wahl). */
    color: kind === "gravelycold" ? MM3_GRAVE_COLD_COLOR : MM3_AURA_COLOR,
    displayMeasurements: true,
    highlightMode: "coverage",
    visibility: CONST.REGION_VISIBILITY?.GAMEMASTER ?? CONST.REGION_VISIBILITY.ALWAYS,
    elevation: { bottom: Number(tokenDoc.elevation ?? 0) || 0, top: null },
    levels: [tokenDoc.level],
    hidden: tokenDoc.hidden,
    attachment: { token: tokenDoc.id },
    /* v1.1/F4 + v1.2/5b: Radius 1,5 Felder (Nahbereich-Deckung). */
    shapes: [{ type: "circle", x: center.x, y: center.y, rotation: 0, radius: MM3_AURA_RADIUS_FIELDS * gridSize }],
    /* CORE-CLIP statt Raytracing (Rudolfs Vorgabe, Flammenwand-Idiom
       v1.4/Wurzelwand v2): restriction 'move' beschneidet die Flaeche
       an bewegungshindernden Waenden. REGEL 1: GENAU EIN Level (das
       Token-Level, per Anhang-Kopplung Pflicht). */
    restriction: { enabled: true, type: "move", priority: 0 },
    flags: {
      symbaroum: {
        [MM3_AURA_ZONE_FLAG]: {
          kind: String(kind),
          tokenId: String(tokenDoc.id),
          actorId: String(tokenDoc.actor?.id ?? ""),
          name: String(actorName),
          /* v1.1/F2: Energie-Wahl FLUECHTIG je Aktivierung im
             Region-Flag (nicht aufs Item); nur Grabeskaelte
             bleibt fix "none". */
          energy: String(energy ?? "none"),
        },
      },
    },
  };
}

/* Region anlegen (still, aufs Token zentriert) - doppelte Regionen
   je Merkmal vorher raeumen. Rueckgabe: Region oder null. */
export async function mm3CreateAuraRegion(tokenDoc, kind, energy = "none") {
  const scene = tokenDoc?.parent ?? canvas?.scene;
  if (!scene || !tokenDoc?.actor) return null;
  const existing = mm3AuraRegionFor(scene, tokenDoc.id, kind);
  if (existing) {
    /* v1.2 (Rudolfs Testrunde v1.1, Punkt 4, Robustheit): Die
       Energie-Wahl der Aktivierung gewinnt IMMER. Bei einer bereits
       existierenden Region (z. B. Raeumung fehlgeschlagen oder manuell
       im Regionen-Werkzeug uebrig geblieben) wird das Flag nachge-
       tragen, sonst wuerde ein alter Wert den Feuer-Schutz-Pfad
       der Zugbeginn-Sweeps schlagen. */
    try {
      const zf = existing.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
      if (zf && String(zf.energy ?? "none") !== String(energy ?? "none")) {
        await existing.setFlag("symbaroum", MM3_AURA_ZONE_FLAG, { ...zf, energy: String(energy ?? "none") });
      }
    } catch (energyRefreshError) {
      game.symbaroum.log("MM-3: Energie-Flag nachtragen", energyRefreshError);
    }
    return existing;
  }
  const dupes = [...(scene.regions ?? [])].filter((r) => {
    const zf = r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
    return zf && String(zf.kind ?? "") === String(kind) && String(zf.tokenId ?? "") === String(tokenDoc.id);
  });
  for (const dupe of dupes) {
    try {
      await scene.deleteEmbeddedDocuments("Region", [dupe.id]);
    } catch (dupeError) {
      game.symbaroum.log("MM-3: Doppelte Aura-Region raeumen", dupeError);
    }
  }
  try {
    const created = await scene.createEmbeddedDocuments("Region", [mm3AuraRegionData(tokenDoc, kind, tokenDoc.actor.name, energy)]);
    return created?.[0] ?? null;
  } catch (createError) {
    game.symbaroum.log("MM-3: Aura-Region anlegen", createError);
    return null;
  }
}

/* Region je Merkmal entfernen (still, falls bereits weg). */
export async function mm3RemoveAuraRegion(tokenDoc, kind) {
  const scene = tokenDoc?.parent ?? canvas?.scene;
  const region = mm3AuraRegionFor(scene, tokenDoc?.id, kind);
  if (!region) return;
  try {
    await scene.deleteEmbeddedDocuments("Region", [region.id]);
  } catch (removeError) {
    game.symbaroum.log("MM-3: Aura-Region entfernen", removeError);
  }
}

/* ==================================================================
   Kopplungen (Rudolfs Entscheidung „komplett mitbauen“, RAW) */
/* ================================================================== */

/* Stufen-Gate-Kopplung des Merkmals (Gate bleibt RAW: Rider-Stufe >=
   Merkmals-Stufe, Rudolfs Klarstellung 12.12.): Alternativer Schaden
   (mind. gleiche Stufe + gewaehlte Eigenschaft) leitet auf die
   Eigenschaft; Korruptionsangriff/Giftig (gleiche oder hoehere Stufe)
   haelt Korruptions- bzw. Gift-Rider auf. */
export function mm3Coupling(creatureActor, traitRef, traitLevel) {
  /* v1.2 (Rudolfs Testrunde v1.1, Punkt 12, RAW): Der FEUERATEM
     koppelt NICHT (kein Alternativer Schaden, kein Korruptions-
     angriff, kein Giftig) - die RAW-Kette laesst keine Rider auf
     dem Atem zu. Schaedliche Aura, Grabeskaelte und Toedlicher
     Atem behalten ihre Kopplungen unveraendert. */
  if (String(traitRef ?? "") === "firebreath") {
    return { altAttribute: null, corruptionDie: null, poisonLevel: null };
  }
  const altLvl = getActorAbilityLevel(creatureActor, "alternativedamage");
  let altAttribute = null;
  if (altLvl >= traitLevel) {
    const trait = creatureActor.items?.find((i) => i?.system?.reference === "alternativedamage");
    const attr = String(trait?.system?.alternativeDamageAttribute ?? "").trim();
    if (attr && attr !== "none") altAttribute = attr;
  }
  const corrLvl = getActorAbilityLevel(creatureActor, "corruptingattack");
  const corruptionDie = corrLvl >= traitLevel ? { 1: "1d4", 2: "1d6", 3: "1d8" }[corrLvl] ?? null : null;
  const poisonLvl = getActorAbilityLevel(creatureActor, "poisonous");
  const poisonLevel = poisonLvl >= traitLevel ? poisonLvl : null;
  return { altAttribute, corruptionDie, poisonLevel };
}

/* Ruestung eines Opfers wuerfeln/lesen (Rammen-Idiom: SC wuerfeln die
   Ruestungsformel, NSC ziehen den Festwert ab). Rueckgabe
   { value, text, roll } - roll nur bei SC-Formel. */
async function mm3ArmorValue(victimActor) {
  if (victimActor?.type === "player") {
    const protPc = String(victimActor.system?.combat?.protectionPc ?? "0") || "0";
    try {
      const armorRoll = await new Roll(protPc).evaluate();
      return { value: armorRoll.total, text: protPc, roll: armorRoll };
    } catch (armorError) {
      game.symbaroum.log("MM-3: Ruestungsformel", armorError);
      return { value: 0, text: protPc, roll: null };
    }
  }
  const value = Number(victimActor?.system?.combat?.protectionNpc ?? 0) || 0;
  return { value, text: String(value), roll: null };
}

/* Schaden eines Atems/Schadensform buchen: Ruestung (ausser Direkt-
   schaden), damageType.fire (Feuergeschmiedet/Feuerseele via
   mathDamageProt), Kopplungen (Alternativer Schaden auf Eigenschaft,
   Korruptions-Rider, Gift-Rider). Sammelt GM-Aktionen in die offene
   GM-Karten-Sammlung und liefert Kartenzeilen + Wuerfel zurueck.
   v1.1 Variante B (Karten-Entschlackung): slim = true unterdrueckt
   die Betrags-Zeilen (CHAT_DAMAGE/_ATTR/ZERO/CORRUPTION_RIDER) auf
   der oeffentlichen Karte - Buchung und GM-Anwenden-Karte bleiben
   unveraendert voll; die Giftproben-Zeilen bleiben (Wuerfel-
   Details). */
async function mm3ApplyDamage({ victimToken, creatureActor, traitRef, traitLevel, damage, direct = false, isFire = false, slim = false, lines, rolls }) {
  const victimActor = victimToken.actor;
  if (!victimActor || damage <= 0) return { booked: false, damage: 0 };
  const coupling = mm3Coupling(creatureActor, traitRef, traitLevel);
  let finalDamage = Math.max(0, damage);
  let infoText = "";
  if (!direct) {
    const armor = await mm3ArmorValue(victimActor);
    if (armor.roll) rolls.push(armor.roll);
    finalDamage = Math.max(0, finalDamage - armor.value);
  }
  const prot = await mathDamageProt(victimActor, finalDamage, isFire ? { fire: true } : {});
  finalDamage = prot.damage;
  infoText = prot.text ?? "";
  /* v1.2 (Rudolfs Testrunde v1.1, Punkt 4): Die Schutz-Auswertung
     von mathDamageProt (Feuergeschmiedet/Feuerseele, Feuer-Aura)
     greift auch im slim-Pfad MECHANISCH (die Reduktion laeuft vor
     der Buchung auf Zaehigkeit ODER Eigenschaft, deckt also auch
     den Alternativer-Schaden-Rider ab) - aber die slim-Karte der
     Variante B unterdrueckt die Betrags-Zeile, die den Schutz-
     Hinweis traegt. Der Hinweis laeuft jetzt als EIGENE schlanke
     Zeile OHNE Betrag, damit die Auswertung auf der oeffentlichen
     Karte sichtbar ist (Feueratem zeigt sie ohnehin auf der
     vollen Ergebnis-Karte). */
  if (slim && infoText) {
    lines.push(`<p>${game.i18n.format("TRAIT_MM3.CHAT_PROTECT", { targetname: victimToken.name })}${infoText}</p>`);
  }
  const actions = [];
  if (finalDamage > 0) {
    if (coupling.altAttribute) {
      actions.push({ tokenId: victimToken.id, attributeName: coupling.altAttribute, attributeChange: -1 * finalDamage });
      if (!slim) {
        lines.push(
          `<p>${game.i18n.format("TRAIT_MM3.CHAT_DAMAGE_ATTR", {
            targetname: victimToken.name,
            count: finalDamage,
            attribute: game.symbaroum.api.getAttributeLabel(victimActor, coupling.altAttribute),
          })}${infoText}</p>`
        );
      }
    } else {
      actions.push({ tokenId: victimToken.id, toughnessChange: -1 * finalDamage });
      if (!slim) {
        lines.push(`<p>${game.i18n.format("TRAIT_MM3.CHAT_DAMAGE", { targetname: victimToken.name, count: finalDamage })}${infoText}</p>`);
      }
    }
    /* Korruptionsangriff-Rider: >= 1 Schadenspunkt -> zusaetzliche
       temporare Korruption nach Korruptionsangriff-Stufe (RAW). */
    if (coupling.corruptionDie) {
      const corruptionRoll = await new Roll(coupling.corruptionDie).evaluate();
      rolls.push(corruptionRoll);
      actions.push({ tokenId: victimToken.id, corruptionChange: corruptionRoll.total });
      if (!slim) {
        lines.push(
          `<p>${game.i18n.format("TRAIT_MM3.CHAT_CORRUPTION_RIDER", { targetname: victimToken.name, count: corruptionRoll.total })}</p>`
        );
      }
    }
    /* Giftig-Rider: Giftprobe [SH<-ST] (Kreatur wuerfelt am GM-
       Client), Fehlschlag = Gift-DoT in Giftig-Festwerten (poisonCalc,
       B5-Modell). Die Ergebniszeilen bleiben auch bei slim (Wuerfel-
       Details, Rudolfs Variante B). */
    if (coupling.poisonLevel) {
      const poisonRoll = await baseRoll(creatureActor, "cunning", victimActor, "strong", 0, 0, false);
      rolls.push(...(poisonRoll.rolls ?? []));
      const poisonStuff = {
        actor: creatureActor,
        actingCharName: creatureActor.name,
        targetData: { tokenId: victimToken.id, token: victimToken, name: victimToken.name, actor: victimActor, hasTarget: true, autoParams: "" },
        poison: coupling.poisonLevel,
        poisonFixedValues: true,
      };
      const poisonRes = await poisonCalc(poisonStuff, poisonRoll);
      if (poisonRes.roll) rolls.push(poisonRes.roll);
      if (poisonRes.poisonDotRoll) rolls.push(poisonRes.poisonDotRoll);
      lines.push(`<p>${poisonRes.poisonChatIntro ?? ""} ${poisonRes.poisonChatResult ?? ""}</p>`);
      if (poisonRes.flagData) actions.push(poisonRes.flagData);
    }
  } else if (!slim) {
    lines.push(`<p>${game.i18n.format("TRAIT_MM3.CHAT_DAMAGE_ZERO", { targetname: victimToken.name })}${infoText}</p>`);
  }
  if (actions.length > 0) await createModifyTokenChatButton(actions);
  return { booked: true, damage: finalDamage };
}

/* ==================================================================
   Schaedliche Aura: Zugbeginn-Sweep */
/* ================================================================== */

export async function mm3HarmfulAuraSweep(region, creatureToken) {
  const creatureActor = creatureToken?.actor;
  const level = getActorAbilityLevel(creatureActor, "harmfulaura");
  if (level < 1 || !region) return;
  const cfg = game.symbaroum.config;
  const damage = cfg.MM3_AURA_DAMAGE?.[level] ?? 2;
  /* v1.1/F2: Energie der Aktivierung aus dem Region-Flag (fluechtig
     je Aktivierung); nur "fire" wirkt mechanisch. */
  const zf = region.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
  const isFire = String(zf?.energy ?? "none") === "fire";
  /* ZIELFILTER (RAW „Alle“, Wurzelwand-v2.2-Praezedenz): alle
     Kreaturen ausser der Kreatur selbst; Objekte raus (R4).
     v1.1 BUG-B: Opfer-Sammlung mit testInsideRegion-Fallback. */
  const victims = mm3CollectRegionTokens(region).filter(
    (t) => String(t.id) !== String(creatureToken.id) && !isObjectActor(t.actor)
  );
  if (victims.length === 0) return;
  const lines = [];
  const rolls = [];
  beginGmCardCollection();
  try {
    for (const victimToken of victims) {
      /* v1.1 Variante B: oeffentliche Karte nur Trefferzeile OHNE
         Betrag; Betraege/Buchung nur auf der GM-Anwenden-Karte
         (mm3ApplyDamage slim, F40-Regel unveraendert). */
      lines.push(game.i18n.format("TRAIT_MM3.AURA_HIT", { targetname: victimToken.name }));
      await mm3ApplyDamage({
        victimToken,
        creatureActor,
        traitRef: "harmfulaura",
        traitLevel: level,
        damage,
        direct: true,
        isFire,
        slim: true,
        lines,
        rolls,
      });
    }
  } finally {
    await flushGmCardCollection();
  }
  const title = `<h4>${game.i18n.localize("TRAIT_LABEL.HARMFULAURA")}</h4>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}</div></div>`,
  });
}

/* ==================================================================
   Grabeskaelte: Immun-Chip + Zugbeginn-Sweep */
/* ================================================================== */

/* Immun-Chip (statuslos, KEIN Token-Symbol, Muster Nagend-Chip):
   flagData.gravelycoldImmune = { sceneId }. Szenen-Weistand raeumt
   der Sweep selbst ab (sceneId-Vergleich). */
function mm3ImmunityChip(actor) {
  for (const effect of actor?.effects ?? []) {
    if (effect.statuses?.has?.("paralysis")) continue;
    const fd = effect?.getFlag?.("symbaroum", "flagData") ?? effect?.flagData ?? null;
    if (fd?.gravelycoldImmune) return { effect, fd };
  }
  return null;
}

export async function mm3CreateImmunityChip(actor, sceneId) {
  if (!actor) return;
  const existing = mm3ImmunityChip(actor);
  if (existing) {
    if (String(existing.fd.gravelycoldImmune.sceneId ?? "") === String(sceneId)) return;
    try {
      await existing.effect.delete();
    } catch (staleError) {
      game.symbaroum.log("MM-3: Immun-Chip (Szene-Wechsel) raeumen", staleError);
    }
  }
  const chipLabel = game.i18n.localize("TRAIT_GRAVELYCOLD.IMMUNE_CHIP")?.replace(/(^\w{1})|(\s+\w{1})/g, (letter) => letter.toUpperCase());
  try {
    await actor.createEmbeddedDocuments?.("ActiveEffect", [
      {
        name: chipLabel || "Immun",
        img: "icons/svg/ice-aura.svg",
        flags: {
          [game.system.id ?? "symbaroum"]: {
            flagData: {
              gravelycoldImmune: { sceneId: String(sceneId) },
              sourceLabel: game.i18n.localize("TRAIT_LABEL.GRAVELYCOLD"),
            },
          },
        },
      },
    ]);
  } catch (chipError) {
    game.symbaroum.log("MM-3: Immun-Chip anlegen", chipError);
  }
}

/* Grabeskaelte-Probe je Opfer aufloesen (GM-Auto-Pfad UND Spieler-
   Klick-Pfad: laeuft auf dem Client des Ausloesers; Wirkung am
   eigenen Aktor direkt, Muster aoe.js _applyFreeZoneEffect).
   v1.1 BUG-A: Wirker per UUID (creatureActorUuid) mit Legacy-Fallback
   (creatureActorId) - unverbundene Token behalten ihre Rider-Daten.
   Rueckgabe true = Opfer hat bestanden (Immun), false = gelaehmt. */
export async function mm3ResolveGraveCold({ sceneId, tokenId, creatureActorUuid, creatureActorId, level, viaPlayer }) {
  const scene = game.scenes?.get(sceneId) ?? canvas?.scene;
  const tokenDoc = scene?.tokens?.get(tokenId) ?? null;
  const victimActor = tokenDoc?.actor ?? null;
  const creatureActor = mm3ResolveCreatureActor(creatureActorUuid, creatureActorId);
  if (!victimActor || !creatureActor) return false;
  const lines = [];
  const rolls = [];
  let withstood = false;
  let probeText = "";
  let rollText = "";
  if (Number(level) >= 3) {
    /* Meister: aktive [WL<-WL]-Probe der Kreatur (immer GM-Client -
       der Spieler wuerfelt hier nichts, bewusste Deutung). */
    const probe = await baseRoll(creatureActor, "resolute", victimActor, "resolute", 0, 0, false);
    rolls.push(...(probe.rolls ?? []));
    withstood = !probe.hasSucceed;
    probeText = game.i18n.format("TRAIT_GRAVELYCOLD.PROBE_MASTER", {
      creature: creatureActor.name,
      creatureValue: probe.actingAttributeValue,
      targetname: tokenDoc.name,
      targetValue: probe.resistAttributeValue,
    });
    rollText = `${probe.diceResult} / ${probe.diceTarget}`;
  } else {
    /* Novize/Adept: Willenskraft-Probe des Opfers (Auto oder Spieler-
       Taste - beide laufen hier mit dem Opfer als Wuerfendem). */
    const probe = await baseRoll(victimActor, "resolute", null, null, 0, 0, false);
    rolls.push(...(probe.rolls ?? []));
    withstood = probe.hasSucceed === true;
    probeText = game.i18n.format("TRAIT_GRAVELYCOLD.PROBE", { targetname: tokenDoc.name, targetValue: probe.diceTarget });
    rollText = `${probe.diceResult} / ${probe.diceTarget}`;
  }
  const actions = [];
  if (withstood) {
    lines.push(game.i18n.format("TRAIT_GRAVELYCOLD.CHAT_STOOD", { targetname: tokenDoc.name }));
    /* Erfolg = Immunitaet fuer die Restszene; stehende Laehmung
       darf das Opfer ablegen (RAW „wie gewohnt handeln“). */
    if (victimActor.hasCondition?.("paralysis")) {
      try {
        await victimActor.removeCondition("paralysis");
      } catch (paralysisError) {
        game.symbaroum.log("MM-3: Laehmung nach bestandener Probe raeumen", paralysisError);
      }
    }
    await mm3CreateImmunityChip(victimActor, sceneId);
  } else {
    lines.push(game.i18n.format("TRAIT_GRAVELYCOLD.CHAT_PARALYZED", { targetname: tokenDoc.name }));
    /* Laehmung: direkt anlegen (Spieler-Client: eigener Aktor,
       v5-Entscheidung-1-Muster; GM-Client: gleicher Pfad, GM-Rechte). */
    const paralysisEffect = foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === "paralysis"));
    if (viaPlayer) {
      try {
        await victimActor.addCondition(paralysisEffect, {
          gravelycoldParalysis: { sceneId: String(sceneId) },
          sourceLabel: game.i18n.localize("TRAIT_LABEL.GRAVELYCOLD"),
        });
      } catch (paralysisError) {
        game.symbaroum.log("MM-3: Laehmung anlegen (Spieler-Pfad)", paralysisError);
      }
    } else {
      actions.push({
        tokenId: tokenDoc.id,
        addEffect: paralysisEffect,
        conditionData: {
          gravelycoldParalysis: { sceneId: String(sceneId) },
          sourceLabel: game.i18n.localize("TRAIT_LABEL.GRAVELYCOLD"),
        },
      });
    }
    /* Adept/Meister: zusaetzlich 2 Direktschaden je Runde (Ruestung
       ignoriert, RAW). */
    if (Number(level) >= 2) {
      if (viaPlayer) {
        const toughness = victimActor.system?.health?.toughness;
        if (toughness) {
          try {
            await victimActor.update({ "system.health.toughness.value": Math.max(0, Number(toughness.value ?? 0) - game.symbaroum.config.MM3_GRAVE_COLD_DAMAGE) });
          } catch (damageError) {
            game.symbaroum.log("MM-3: Grabeskaelte-Schaden (Spieler-Pfad)", damageError);
          }
        }
      } else {
        actions.push({ tokenId: tokenDoc.id, toughnessChange: -1 * game.symbaroum.config.MM3_GRAVE_COLD_DAMAGE });
      }
      lines.push(
        game.i18n.format("TRAIT_GRAVELYCOLD.CHAT_DAMAGE", { targetname: tokenDoc.name, count: game.symbaroum.config.MM3_GRAVE_COLD_DAMAGE })
      );
    }
  }
  if (actions.length > 0) await createModifyTokenChatButton(actions);
  /* Ergebnis-Karte je Opfer (oeffentlich, Muster aoe-Zonen-Ergebnis-
     karte: Probenwerte + Wurf + Wirkung als Zeilen). */
  const title = `<h4>${game.i18n.localize("TRAIT_LABEL.GRAVELYCOLD")}</h4>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
    content: `<div class="symbaroum chat ability"><div class="foreground">${title}<p>${probeText}: ${rollText}</p>${lines
      .map((l) => `<p>${l}</p>`)
      .join("")}</div></div>`,
  });
  return withstood;
}

/* Anfragekarte fuer SCs mit Besitzer + aktivem playerResistButton
   (Muster aoe.js _freeZoneRequestCard: gefluestert an Besitzer +
   GM, Widerstands-Taste wuerfelt auf dem Client des Spielers).
   v1.1 BUG-A: die Karte traegt die UUID des Wirker-Aktors. */
async function mm3PostGraveColdRequestCard(sceneId, tokenDoc, creatureActor, level) {
  const owner = game.users?.find((user) => user.active && !user.isGM && tokenDoc.actor?.testUserPermission?.(user, "OWNER"));
  if (!owner) return false;
  const content = `<div class="symbaroum chat travel-day-card mm3-resist-request">
	<div class="foreground">
		<h4>${game.i18n.format("TRAIT_GRAVELYCOLD.CARD_RESIST_REQUEST", {
      name: game.symbaroum.htmlEscape(tokenDoc.actor?.name ?? tokenDoc.name ?? ""),
      creature: game.symbaroum.htmlEscape(creatureActor?.name ?? ""),
    })}</h4>
		<p><button type="button" class="travel-probe-button mm3-gravecold-resist" data-mm3-scene="${sceneId}" data-mm3-token="${tokenDoc.id}" data-mm3-creature="${creatureActor?.uuid ?? ""}" data-mm3-level="${Number(level) || 1}"><i class="fas fa-dice"></i> ${game.i18n.localize("TRAIT_GRAVELYCOLD.BUTTON_RESIST")}</button></p>
	</div>
</div>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    whisper: [owner.id, game.user.id],
    content,
  });
  return true;
}

export async function mm3GraveColdSweep(region, creatureToken) {
  const creatureActor = creatureToken?.actor;
  const level = getActorAbilityLevel(creatureActor, "gravelycold");
  if (level < 1 || !region) return;
  /* RAW-literal nur Spielercharaktere (Vault-Notiz: „Spieler-
     charaktere, die sich in Nahkampfreichweite befinden“); Kreatur
     selbst nie betroffen; Objekte raus (R4). v1.1 BUG-B:
     Opfer-Sammlung mit testInsideRegion-Fallback. */
  const victims = mm3CollectRegionTokens(region).filter(
    (t) => t?.actor?.type === "player" && String(t.id) !== String(creatureToken.id) && !isObjectActor(t.actor)
  );
  if (victims.length === 0) return;
  const sceneId = region.parent?.id ?? canvas?.scene?.id;
  const requestLines = [];
  for (const tokenDoc of victims) {
    /* Immun-Chip der AKTUELLEN Szene: still ueberspringen; Chip aus
       einer ALTEN Szene ist verfallen - abraeumen und neu angreifen. */
    const immune = mm3ImmunityChip(tokenDoc.actor);
    if (immune) {
      if (String(immune.fd.gravelycoldImmune.sceneId ?? "") === String(sceneId)) {
        requestLines.push(game.i18n.format("TRAIT_GRAVELYCOLD.CHAT_IMMUNE", { targetname: tokenDoc.name }));
        continue;
      }
      try {
        await immune.effect.delete();
      } catch (staleError) {
        game.symbaroum.log("MM-3: verfallener Immun-Chip raeumen", staleError);
      }
    }
    /* Meister-Probe wuerfelt die KREATUR (immer GM-Client); Novize/
       Adept: SC mit Besitzer + Setting bekommt die Anfragekarte,
       sonst Auto-Wurf am GM-Client. */
    const levelNum = Number(level) || 1;
    if (levelNum < 3) {
      const requested = await mm3PostGraveColdRequestCard(sceneId, tokenDoc, creatureActor, levelNum);
      if (requested) continue;
    }
    await mm3ResolveGraveCold({
      sceneId,
      tokenId: tokenDoc.id,
      creatureActorUuid: creatureActor?.uuid ?? "",
      creatureActorId: creatureActor?.id ?? "",
      level: levelNum,
      viaPlayer: false,
    });
  }
  if (requestLines.length > 0) {
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.GRAVELYCOLD")}</h4>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      content: `<div class="symbaroum chat ability"><div class="foreground">${title}${requestLines.map((l) => `<p>${l}</p>`).join("")}</div></div>`,
    });
  }
}

/* ==================================================================
   Kampf-Takt: Sweep je Zugbeginn, Raeumung bei Kampfende, Zone endet
   mit Kreatur-Tod */
/* ================================================================== */

const MM3_AURA_KINDS = ["harmfulaura", "gravelycold"];

/* v1.1/F1-F2: KEINE Auto-Anlage der Regionen bei Kampfstart mehr
   (createCombat/createCombatant-Hooks sind gestrichen) - die Zone
   entsteht ausschliesslich per Kachel-Klick mit Energie-Dialog
   (Schaedliche Aura) bzw. direkter Aktivierung (Grabeskaelte). */

export async function mm3AuraCombatTeardown(scene) {
  const target = scene ?? canvas?.scene;
  if (!target) return;
  const stale = [...(target.regions ?? [])].filter((r) => !!r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG]);
  if (stale.length === 0) return;
  try {
    await target.deleteEmbeddedDocuments("Region", stale.map((r) => r.id));
  } catch (teardownError) {
    game.symbaroum.log("MM-3: Aura-Regionen bei Kampfende raeumen", teardownError);
  }
}

/* v1.1: verursachte Laehmungen (flagData.gravelycoldParalysis, Quelle
   Grabeskaelte) und Immun-Chips der Szene raeumen - Lauf beim
   Deaktivieren der Grabeskaelte-Zone. */
export async function mm3GraveColdZoneCleanup(scene) {
  const sceneId = String(scene?.id ?? "");
  if (!sceneId) return;
  for (const tokenDoc of scene?.tokens ?? []) {
    const actor = tokenDoc?.actor;
    if (!actor) continue;
    for (const effect of [...(actor.effects ?? [])]) {
      const fd = effect?.getFlag?.("symbaroum", "flagData") ?? effect?.flagData ?? null;
      const paralysisSource = fd?.gravelycoldParalysis;
      const immuneSource = fd?.gravelycoldImmune;
      const isParalysisFromZone = !!paralysisSource && String(paralysisSource.sceneId ?? "") === sceneId;
      const isImmuneFromZone = !!immuneSource && String(immuneSource.sceneId ?? "") === sceneId;
      if (!isParalysisFromZone && !isImmuneFromZone) continue;
      try {
        await effect.delete();
      } catch (cleanupError) {
        game.symbaroum.log("MM-3: Grabeskaelte-Begleiteffekte raeumen", cleanupError);
      }
    }
  }
}

/* Zugbeginn-Takt (updateCombat): Sweep der Aura-Merkmale des JEWEILIG
   aktiven Kampfteilnehmers ueber seine angehaengten Regionen. */
export async function mm3AuraTurnTick(combat, changed) {
  if (!game.user?.isActiveGM) return;
  /* 'round'-Zusatz-Gate (Hymnen v1.2 F3-Praezedenz): bei Solo-Kaempfen
     aendert „Naechste Runde“ nur round (turn bleibt 0) - der Aura-
     Takt wuerde sonst nie feuern. Die Guard-Keys duellieren Doppel-
     Feuerungen (turn UND round im selben Wechsel) ueber die turn-
     Komponente. */
  if (!("turn" in changed) && !("round" in changed)) return;
  const combatant = combat?.combatant ?? null;
  const tokenDoc = combatant?.token ?? null;
  const actor = combatant?.actor ?? null;
  if (!tokenDoc || !actor) return;
  const guardKey = `${combat?.id ?? "?"}:${combat?.round ?? 0}:${combat?.turn ?? 0}:${actor.id}`;
  if (mm3TurnGuard.has(guardKey)) return;
  mm3TurnGuard.add(guardKey);
  const scene = tokenDoc.parent ?? combat?.scene ?? canvas?.scene;
  if (!scene) return;
  for (const kind of MM3_AURA_KINDS) {
    if (getActorAbilityLevel(actor, kind) < 1) continue;
    const region = mm3AuraRegionFor(scene, tokenDoc.id, kind);
    if (!region) continue;
    if (kind === "harmfulaura") await mm3HarmfulAuraSweep(region, tokenDoc);
    else await mm3GraveColdSweep(region, tokenDoc);
  }
}

/* Kachel-Klick: Aura-Zone ein-/ausschalten (SL-only, Web/Wurzelwand-
   Muster CASTING_NOT + eigener Result-Dispatcher).
   v1.1/F1-F2 NEUER FLOW: Einschalten mit ENERGIE-DIALOG (nur
   Schaedliche Aura; Energie fluechtig je Aktivierung im Region-
   Flag), Grabeskaelte direkt. Ausschalten nur nach Bestaetigung
   (DIALOG.CONFIRM_DEACTIVATE); Grabeskaelte raeumt zusaetzlich
   ihre Laehmungen und Immun-Chips der Szene. */
export async function mm3AuraToggle(actor, traitRef) {
  try {
    const scene = canvas?.scene;
    if (!scene) {
      ui.notifications.warn(game.i18n.localize("AOE.ERR_NO_SCENE"));
      return null;
    }
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MM3.NOTIFY_GM_ONLY"));
      return null;
    }
    const actingToken = game.symbaroum.api.getActorToken(actor);
    if (!actingToken) {
      ui.notifications.error(game.i18n.localize("ERROR.NO_TOKEN_SELECTED"));
      return null;
    }
    const tokenDoc = actingToken?.document ?? actingToken;
    const traitLabel = game.i18n.localize(traitRef === "gravelycold" ? "TRAIT_LABEL.GRAVELYCOLD" : "TRAIT_LABEL.HARMFULAURA");
    const existing = mm3AuraRegionFor(scene, tokenDoc.id, traitRef);
    if (existing) {
      const confirmed = await mm3ConfirmDialog(traitLabel);
      if (!confirmed) return null;
      await mm3RemoveAuraRegion(tokenDoc, traitRef);
      if (traitRef === "gravelycold") await mm3GraveColdZoneCleanup(scene);
      ui.notifications.info(game.i18n.format("TRAIT_MM3.ZONE_OFF", { name: actor.name }));
      return null;
    }
    let energy = "none";
    if (traitRef === "harmfulaura") {
      const choice = await mm3AuraEnergyDialog(actor);
      if (choice === "cancel") return null;
      energy = choice;
    }
    const created = await mm3CreateAuraRegion(tokenDoc, traitRef, energy);
    ui.notifications.info(game.i18n.format(created ? "TRAIT_MM3.ZONE_ON" : "TRAIT_MM3.ZONE_ON_FAIL", { name: actor.name }));
    return null;
  } catch (toggleError) {
    game.symbaroum.log("MM-3: Aura-Zone schalten", toggleError);
    return null;
  }
}

/* Bestaetigungsdialog beim Ausschalten (Ja/Nein, Muster symbDialog;
   X-Schliessen zaehlt als Nein - nichts passiert). */
async function mm3ConfirmDialog(traitLabel) {
  const { symbDialog } = await import("./symbDialog.js");
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const modern = isModernDialogActive();
    const dialog = symbDialog({
      title: game.i18n.format("DIALOG.CONFIRM_DEACTIVATE", { ability: traitLabel }),
      content: `<div class="symbaroum${modern ? " modern-roll-dialog" : " dialog"}"><p>${game.i18n.format("DIALOG.CONFIRM_DEACTIVATE", { ability: traitLabel })}</p></div>`,
      classes: ["symb-roll-dialog", `symb-roll-user-${game.user.id}`, ...(modern ? modernDialogClasses("modern-roll-dialog") : [])],
      buttons: {
        yes: {
          icon: '<i class="fas fa-check"></i>',
          label: game.i18n.localize("BUTTON.YES"),
          callback: () => settle(true),
        },
        no: {
          icon: '<i class="fas fa-times"></i>',
          label: game.i18n.localize("BUTTON.NO"),
          callback: () => settle(false),
        },
      },
      /* v1.2/3a (Rudolfs Testrunde v1.1): Brew-Menue-Rezept (Quelle
         brewing.js, Kanonik aoe.js maybeZoneExecutionChoice) - Tasten
         UNTEREINANDER mit voller Breite (width 100% important gegen
         die System-CSS-Regel width:auto !important), Dialogbreite
         460. Alle MM-3-Dialoge sehen damit aus wie die Alchemie- und
         Kraefte-Dialoge. */
      onRender: (element) => {
        const btns = element?.querySelectorAll?.("footer button");
        if (!btns || btns.length === 0) return;
        const footer = btns[0].closest("footer") ?? btns[0].parentElement;
        if (footer) {
          footer.style.display = "flex";
          footer.style.flexDirection = "column";
          footer.style.gap = "0.25rem";
        }
        for (const b of btns) {
          b.style.boxSizing = "border-box";
          b.style.setProperty("width", "100%", "important");
          b.style.setProperty("align-self", "stretch", "important");
        }
      },
      default: "no",
      width: 460,
    });
    /* symbDialog unterstuetzt bewusst KEINE close-Option (symbDialog.js
       Z. 54) - X-Schliessen stattdessen als close-Event an der Dialog-
       Instanz abfangen (Muster Single-Instance-Raeumung), sonst haengt
       die settle-Promise beim Schliessen ohne Tasten-Klick. */
    try {
      dialog?.addEventListener?.("close", () => settle(false));
    } catch (closeListenerError) {
      game.symbaroum.log("MM-3: Bestaetigungsdialog close-Listener", closeListenerError);
    }
    /* v1.3/P3+P6 (Rudolfs Testrunde v1.2): KEIN zusaetzliches render
       mehr - symbDialog rendert selbst (renderPromise-verdrahtet,
       symbDialog.js Z66/173-174); der Re-Render wischte die onRender-
       Inline-Styles und hob die Brew-Optik auf. */
  });
}

/* Energie-Dialog der Schaedlichen Aura (v1.1/F2, Kraft-Optik wie
   aoe.js maybeZoneExecutionChoice): Ohne/Feuer/Kaelte/Saeure/Blitz
   + Abbruch; die Wahl ist FLUECHTIG je Aktivierung (Region-Flag),
   nur "fire" wirkt mechanisch. */
async function mm3AuraEnergyDialog(actor) {
  const { symbDialog } = await import("./symbDialog.js");
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const energyIcons = {
      none: "fas fa-ban",
      fire: "fas fa-fire",
      cold: "fas fa-snowflake",
      acid: "fas fa-flask",
      lightning: "fas fa-bolt",
    };
    const buttons = {};
    for (const id of game.symbaroum.config.MM3_DAMAGE_FORMS ?? ["none", "fire", "cold", "acid", "lightning"]) {
      buttons[id] = {
        icon: `<i class="${energyIcons[id] ?? "fas fa-ban"}"></i>`,
        label: game.i18n.localize(`TRAIT.DAMAGE_FORM_${String(id).toUpperCase()}`),
        callback: () => settle(id),
      };
    }
    buttons.cancel = {
      icon: '<i class="fas fa-times"></i>',
      label: game.i18n.localize("BUTTON.CANCEL"),
      callback: () => settle("cancel"),
    };
    const modern = isModernDialogActive();
    const dialog = symbDialog({
      title: game.i18n.format("TRAIT_MM3.ZONE_ENERGY_TITLE", { name: actor.name }),
      /* v1.2/3a: Beschreibungstext ueber den Tasten ENTFERNT (Rudolfs
         Wunsch; der ZONE_ENERGY_HINT-Key ist damit ungenutzt und aus
         beiden lang-Dateien entfernt). */
      content: `<div class="symbaroum${modern ? " modern-roll-dialog" : " dialog"}"></div>`,
      classes: ["symb-roll-dialog", `symb-roll-user-${game.user.id}`, ...(modern ? modernDialogClasses("modern-roll-dialog") : [])],
      buttons,
      /* v1.2/3a: Brew-Menue-Rezept - Tasten untereinander, volle
         Breite, Dialogbreite 460 (Muster mm3ConfirmDialog). */
      onRender: (element) => {
        const btns = element?.querySelectorAll?.("footer button");
        if (!btns || btns.length === 0) return;
        const footer = btns[0].closest("footer") ?? btns[0].parentElement;
        if (footer) {
          footer.style.display = "flex";
          footer.style.flexDirection = "column";
          footer.style.gap = "0.25rem";
        }
        for (const b of btns) {
          b.style.boxSizing = "border-box";
          b.style.setProperty("width", "100%", "important");
          b.style.setProperty("align-self", "stretch", "important");
        }
      },
      default: "none",
      width: 460,
    });
    try {
      dialog?.addEventListener?.("close", () => settle("cancel"));
    } catch (closeListenerError) {
      game.symbaroum.log("MM-3: Energie-Dialog close-Listener", closeListenerError);
    }
    /* v1.3/P3 (Rudolfs Testrunde v1.2): kein zusaetzliches render -
       symbDialog rendert selbst, Re-Render hob die Brew-Optik auf. */
  });
}

/* ==================================================================
   Toedlicher Atem + Feueratem: Kachel-Maschinen mit RAW-Kette */
/* ================================================================== */

/* Ein Ketten-Schritt (Manuell-Modus): Probe je Richtung, Schaden,
   Ergebnis-Karte, Weiter-Taste wenn die Kette noch laeuft.
   state = Message-Flag. v1.1 BUG-A: Wirker per UUID aufgeloest. */
async function mm3BreathStep(state, targetToken) {
  const creatureActor = mm3ResolveCreatureActor(state.creatureActorUuid, state.creatureActorId);
  const victimActor = targetToken?.actor ?? null;
  if (!creatureActor || !victimActor) return false;
  const cfg = game.symbaroum.config;
  const isFire = state.abilityRef === "firebreath";
  const traitLevel = Number(state.level) || 1;
  const rolls = [];
  const lines = [];
  /* Blitzreflexe/Sonderwiderstaende des Opfers (rapidReflexesResist-
     List, Muster checkSpecialResistanceMod): Gunst/Modifikator auf
     die Probe, dmgavoiding = widerstandenes Merkmal nimmt den
     reduzierten Schaden komplett weg. */
  const targetResMod = checkSpecialResistanceMod(victimActor.system?.combat?.damageReductions ?? [], "", state.abilityRef);
  let dmgavoiding = targetResMod.dmgavoiding === true;
  let probe;
  let victimResisted;
  if (isFire) {
    /* Feueratem: DIE KREATUR wuerfelt [PR<-GE] (RAW-getreu, Bewusste
       Deutung a). Erfolg = 6 (volles Leiden), Fehlschlag = 3. */
    probe = await baseRoll(creatureActor, "accurate", victimActor, "quick", targetResMod.favour, -1 * targetResMod.modifier, false);
    victimResisted = !probe.hasSucceed;
  } else {
    /* Toedlicher Atem: DAS ZIEL wuerfelt [GE<-PR] (RAW-getreu).
       Erfolg (widerstanden) = 3, Fehlschlag = 6. */
    probe = await baseRoll(victimActor, "quick", creatureActor, "accurate", targetResMod.favour, -1 * targetResMod.modifier, false);
    victimResisted = probe.hasSucceed === true;
  }
  rolls.push(...(probe.rolls ?? []));
  /* Schaden je Ausgang (RAW): Toedlicher Atem - Ziel schafft die
     Probe = 3 (success), scheitert = 6 (fail); Feueratem - Kreatur
     schafft die Probe = 6 (success), scheitert = 3 (fail). Beide
     Config-Maps zaehlen aus der Perspektive des je RAW Wuerfelnden;
     victimResisted kehrt die Feueratem-Perspektive. Blitzreflexe
     (dmgavoiding) nimmt das WIDERSTANDENE Opfer komplett aus dem
     Schaden. */
  const damageValues = cfg[isFire ? "MM3_FIRE_BREATH" : "MM3_DEADLY_BREATH"];
  let damage = victimResisted
    ? isFire
      ? damageValues.fail
      : damageValues.success
    : isFire
      ? damageValues.success
      : damageValues.fail;
  if (victimResisted && dmgavoiding) damage = 0;
  lines.push(
    `<p>${game.i18n.format(victimResisted ? "TRAIT_MM3.BREATH_RESISTED" : "TRAIT_MM3.BREATH_HIT", {
      targetname: targetToken.name,
      roll: probe.diceResult,
      target: probe.diceTarget,
    })}${targetResMod.autoParams ? ` (${targetResMod.autoParams})` : ""}</p>`
  );
  /* Schadensbuchung: Ruestung schuetzt wie immer (RAW), Feueratem
     fix Feuerschaden (v1.1: das v1-Schadensform-Select am Merkmal
     ist rueckgebaut, eine Energie-Wahl gibt es nur an der Aura). */
  const isFireDamage = isFire;
  beginGmCardCollection();
  try {
    await mm3ApplyDamage({
      victimToken: targetToken,
      creatureActor,
      traitRef: state.abilityRef,
      traitLevel,
      damage,
      direct: false,
      isFire: isFireDamage,
      lines,
      rolls,
    });
  } finally {
    await flushGmCardCollection();
  }
  /* Ketten-Fortschritt (RAW, symmetrisch je Merkmal): Zaehlerstand
     = Toedlicher Atem: Ziel-Erfolge / Feueratem: Fehlversuche der
     Kreatur. Stopp bei 1 (Adept) bzw. 2 (Meister) Zaehlern; Adept
     ketet NUR nach dem Nicht-Zaehler-Ergebnis (Toedlicher Atem:
     nach Fehlschlag des Ziels, Feueratem: nach vollem Schaden),
     Meister laeuft nach BEIDEN Ausgaengen weiter. */
  const counterKey = isFire ? "fails" : "successes";
  if (victimResisted) state[counterKey] = (Number(state[counterKey]) || 0) + 1;
  const stopAt = traitLevel >= 3 ? 2 : 1;
  let continueChain = false;
  if (traitLevel >= 2) {
    continueChain = (Number(state[counterKey]) || 0) < stopAt && (traitLevel >= 3 || !victimResisted);
  }
  /* Ergebnis-Karte je Schritt; Weiter-Taste bei laufender Kette
     (SL markiert das naechste Ziel und klickt). */
  const label = isFire ? "TRAIT_LABEL.FIREEBREATH" : "TRAIT_LABEL.DEADLYBREATH";
  const title = `<h4>${game.i18n.localize(label)}</h4>`;
  const continueBtn = continueChain
    ? `<div class="finalTxt"><button class="mm3-breath-chain" data-mm3-state="${encodeURIComponent(JSON.stringify({ ...state, handled: [...(state.handled ?? []), targetToken.id] }))}">${game.i18n.localize("TRAIT_MM3.BREATH_CHAIN_BUTTON")}</button></div>`
    : "";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
    content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}${continueBtn}</div></div>`,
  });
  return continueChain;
}

/* v1.1/8b+9a: Ausfuehrungsdialog BEIDER Atem-Merkmale ab ADEPT,
   IDENTISCH zu Kraeften (Optik aoe.js maybeZoneExecutionChoice):
   Manuell (Kette mit Weiter-Taste) / Zone platzieren (Kegel) /
   Abbruch. */
async function mm3BreathExecDialog(traitLabel) {
  const { symbDialog } = await import("./symbDialog.js");
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const modern = isModernDialogActive();
    const dialog = symbDialog({
      title: game.i18n.format("TRAIT_MM3.BREATH_EXEC_TITLE", { trait: traitLabel }),
      /* v1.2/8a: Beschreibungstext ueber den Tasten ENTFERNT (Rudolfs
         Wunsch; der BREATH_EXEC_HINT-Key ist damit ungenutzt und aus
         beiden lang-Dateien entfernt). */
      content: `<div class="symbaroum${modern ? " modern-roll-dialog" : " dialog"}"></div>`,
      classes: ["symb-roll-dialog", `symb-roll-user-${game.user.id}`, ...(modern ? modernDialogClasses("modern-roll-dialog") : [])],
      buttons: {
        manual: {
          icon: '<i class="fas fa-user"></i>',
          label: game.i18n.localize("TRAIT_MM3.BREATH_EXEC_MANUAL"),
          callback: () => settle("manual"),
        },
        zone: {
          icon: '<i class="fas fa-draw-polygon"></i>',
          label: game.i18n.localize("TRAIT_MM3.BREATH_EXEC_CONE"),
          callback: () => settle("zone"),
        },
        cancel: {
          icon: '<i class="fas fa-times"></i>',
          label: game.i18n.localize("BUTTON.CANCEL"),
          callback: () => settle("cancel"),
        },
      },
      /* v1.2/8a: Brew-Menue-Rezept - Tasten untereinander, volle
         Breite, Dialogbreite 460 (Muster mm3ConfirmDialog); der
         Dialog sieht damit aus wie die Kraefte-Ausfuehrungs-
         dialoge (aoe.js maybeZoneExecutionChoice). */
      onRender: (element) => {
        const btns = element?.querySelectorAll?.("footer button");
        if (!btns || btns.length === 0) return;
        const footer = btns[0].closest("footer") ?? btns[0].parentElement;
        if (footer) {
          footer.style.display = "flex";
          footer.style.flexDirection = "column";
          footer.style.gap = "0.25rem";
        }
        for (const b of btns) {
          b.style.boxSizing = "border-box";
          b.style.setProperty("width", "100%", "important");
          b.style.setProperty("align-self", "stretch", "important");
        }
      },
      default: "manual",
      width: 460,
    });
    try {
      dialog?.addEventListener?.("close", () => settle("cancel"));
    } catch (closeListenerError) {
      game.symbaroum.log("MM-3: Ausfuehrungsdialog close-Listener", closeListenerError);
    }
    /* v1.3/P6 (Rudolfs Testrunde v1.2): kein zusaetzliches render -
       symbDialog rendert selbst, Re-Render hob die Brew-Optik auf. */
  });
}

/* Kachel-Ergebnis-Funktion beider Atem-Merkmale (CASTING_NOT, Genau
   EIN markiertes Ziel im Manuell-Modus; ab Adept zuerst Ausfuehrungs-
   dialog). */
export async function mm3BreathResult(_null, functionStuff) {
  try {
    const creatureActor = functionStuff?.actor;
    if (!creatureActor) return null;
    const abilityRef = String(functionStuff.ability?.reference ?? "");
    const level = getActorAbilityLevel(creatureActor, abilityRef);
    if (level < 1) return null;
    const traitLabel = game.i18n.localize(abilityRef === "firebreath" ? "TRAIT_LABEL.FIREEBREATH" : "TRAIT_LABEL.DEADLYBREATH");
    /* v1.1/8b+9a: ab ADEPT Ausfuehrungsdialog (beide Atem, Kraefte-
       Optik). Novize bleibt Einzelziel ohne Dialog. */
    if (level >= 2) {
      const choice = await mm3BreathExecDialog(traitLabel);
      if (choice === "cancel") return null;
      if (choice === "zone") {
        await mm3PlaceBreathCone(creatureActor, abilityRef);
        return null;
      }
    }
    const marked = Array.from(game.user.targets ?? []).filter((t) => t?.actor);
    if (marked.length !== 1) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MM3.BREATH_NEED_TARGET"));
      return null;
    }
    const targetToken = marked[0]?.document ?? marked[0];
    const state = {
      abilityRef,
      creatureActorUuid: String(creatureActor.uuid ?? ""),
      creatureActorId: String(creatureActor.id ?? ""),
      creatureName: creatureActor.name,
      level,
      successes: 0,
      fails: 0,
      handled: [],
    };
    await mm3BreathStep(state, targetToken);
    return null;
  } catch (breathError) {
    game.symbaroum.log("MM-3: Atem-Maschine", breathError);
    return null;
  }
}

/* Weiter-Taste der Ketten-Karte (SL): naechstes markiertes Ziel. */
export async function mm3BreathChainContinue(encodedState) {
  try {
    const state = JSON.parse(decodeURIComponent(encodedState));
    const marked = Array.from(game.user.targets ?? []).filter((t) => t?.actor && !(state.handled ?? []).includes(t.id));
    if (marked.length !== 1) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MM3.BREATH_NEED_TARGET"));
      return;
    }
    const targetToken = marked[0]?.document ?? marked[0];
    await mm3BreathStep(state, targetToken);
  } catch (chainError) {
    game.symbaroum.log("MM-3: Atem-Kette fortsetzen", chainError);
  }
}

/* ==================================================================
   Atem-Zonen-Modus (v1.1/F3, beide Atem ab Adept): Kegel 60 Grad,
   20 Felder, Ursprung an der Kreatur gepinnt */
/* ================================================================== */

/* Atemkegel platzieren (60 Grad, 20 Felder, Richtung per Platzier-
   klick, Farbe je Merkmal, Core-Clip). Danach (F3): alle Token der
   Zone nach Filter „Alle“ AUSGEWAEHLT (ohne Wirker, Objekte raus,
   Muster aoe.js _autoTargetRegion) und eine Karte mit AUSLOESEN-
   Taste; die Abarbeitung laeuft in mm3ConeTrigger. */
export async function mm3PlaceBreathCone(creatureActor, abilityRef) {
  try {
    const scene = canvas?.scene;
    const actingToken = game.symbaroum.api.getActorToken(creatureActor);
    if (!scene || !actingToken) {
      ui.notifications.warn(game.i18n.localize("ERROR.NO_TOKEN_SELECTED"));
      return null;
    }
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MM3.NOTIFY_GM_ONLY"));
      return null;
    }
    const isFire = abilityRef === "firebreath";
    const tokenDoc = actingToken?.document ?? actingToken;
    const gridSize = Math.max(1, Math.round(scene.grid?.size ?? 0)) || 100;
    const center = mm3TokenCenter(tokenDoc, gridSize);
    const radius = Math.max(1, Number(game.symbaroum.config.MM3_FIRE_CONE_FIELDS) || 20) * gridSize;
    const regionData = {
      name: game.i18n.format(isFire ? "TRAIT_FIREEBREATH.CONE_NAME" : "TRAIT_DEADLYBREATH.CONE_NAME", { name: creatureActor.name }),
      color: isFire ? MM3_FIRE_CONE_COLOR : MM3_DEADLY_CONE_COLOR,
      displayMeasurements: true,
      highlightMode: "coverage",
      visibility: CONST.REGION_VISIBILITY?.ALWAYS ?? CONST.REGION_VISIBILITY.ALWAYS,
      elevation: { bottom: Number(tokenDoc.elevation ?? 0) || 0, top: null },
      levels: [tokenDoc.level],
      hidden: tokenDoc.hidden,
      restriction: { enabled: true, type: "move", priority: 0 },
      shapes: [{ type: "cone", x: center.x, y: center.y, rotation: 0, radius, angle: 60 }],
      flags: {
        symbaroum: {
          [MM3_FIRE_CONE_FLAG]: { actorId: String(creatureActor.id), tokenId: String(tokenDoc.id), name: String(creatureActor.name) },
        },
      },
    };
    /* Platzierung: Ursprung bleibt auf die Kreatur gepinnt (Richtung
       frei drehbar, Mausrad-Rotation = Core-Default, Muster Wurzel-
       wand onMove), Abbruch = nichts passiert. */
    const region = await canvas.regions.placeRegion(regionData, {
      onMove: (args) => {
        args?.shape?.move?.(center, { snap: false });
        return false;
      },
    });
    if (!region) return null;
    /* v1.1 BUG-B + F3: Opfer-Sammlung mit testInsideRegion-Fallback
       (region.tokens allein ist unzuverlaessig), Filter „Alle“ ohne
       Wirker, Objekte raus (R4). */
    const victims = mm3CollectRegionTokens(region).filter(
      (t) => !!t?.actor && String(t.id) !== String(tokenDoc.id) && !isObjectActor(t.actor)
    );
    const lines = [];
    const level = getActorAbilityLevel(creatureActor, abilityRef);
    if (victims.length === 0) {
      lines.push(`<p>${game.i18n.localize(isFire ? "TRAIT_FIREEBREATH.CONE_NO_TARGETS" : "TRAIT_DEADLYBREATH.CONE_NO_TARGETS")}</p>`);
      const emptyTitle = `<h4>${game.i18n.localize(isFire ? "TRAIT_LABEL.FIREEBREATH" : "TRAIT_LABEL.DEADLYBREATH")}</h4>`;
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
        content: `<div class="symbaroum chat ability"><div class="foreground">${emptyTitle}${lines.join("")}</div></div>`,
      });
      /* Einmal-Sweep ohne Opfer: Region sofort raeumen. */
      try {
        await scene.deleteEmbeddedDocuments("Region", [region.id]);
      } catch (coneCleanupError) {
        game.symbaroum.log("MM-3: Atemkegel raeumen (leer)", coneCleanupError);
      }
      return null;
    }
    /* F3: alle Opfer auswahlen (Zielmarkierung wie bei Kraeften,
       Muster aoe.js _autoTargetRegion). */
    let first = true;
    for (const victimToken of victims) {
      victimToken.object?.setTarget(true, { releaseOthers: first });
      first = false;
    }
    /* Bereit-Karte mit AUSLOESEN-Taste: ein Klick arbeitet die
       ausgewaehlten Token sequenziell ab (mm3ConeTrigger). */
    const state = {
      abilityRef: String(abilityRef),
      creatureActorUuid: String(creatureActor.uuid ?? ""),
      creatureActorId: String(creatureActor.id ?? ""),
      level: Number(level) || 2,
      sceneId: String(scene.id),
      regionId: String(region.id),
      victimIds: victims.map((t) => String(t.id)),
    };
    /* v1.4/6 (Rudolfs Testrunde v1.3): Titel der Bereitkarte im AoE-
       Format AOE.REGION_NAME „{Kraft} [{Wirker}]" - derselbe Titel
       wandert ins Karten-Flag, damit Bereit- UND Stilllegungs-Karte
       ihn identisch zeigen (AoE-Paritaet: dieselbe Karte morpht nur
       den Inhalt). Die Region selbst behaelt ihren CONE_NAME, die
       separate Ergebnis-Karte ihren CONE_SWEEP_TITLE. */
    const cardName = game.i18n.format("AOE.REGION_NAME", {
      name: game.i18n.localize(isFire ? "TRAIT_LABEL.FIREEBREATH" : "TRAIT_LABEL.DEADLYBREATH"),
      user: creatureActor.name,
    });
    const cardLine = `<div class="aoe-card-line"><i class="fas fa-draw-polygon"></i><b>${mm3EscapeHtml(cardName)}</b></div>`;
    /* v1.3/9 (Rudolfs Testrunde v1.2): Karte im AoE-Zonenkarten-Muster
       (aoe-zone-card.hbs): Tasten in aoe-zone-btn-Optik mit Icons und
       den AoE-Labels, Karten-Flag mm3ConeCard (regionId/sceneId/name)
       fuer das Spaeter-Stilllegen (Muster aoe.js _settleZoneCards),
       CONE_READY-Zeile entfaellt - die ausgewaehlten Token sind
       ohnehin markiert (Rudolfs Ruecknahme der v1.1-Detailzeile). */
    const triggerBtn = `<div class="aoe-card-buttons"><button type="button" class="aoe-zone-btn mm3-cone-trigger" data-mm3-state="${encodeURIComponent(
      JSON.stringify(state)
    )}"><i class="fas fa-bolt"></i> ${game.i18n.localize("AOE.BUTTON_TRIGGER")}</button><button type="button" class="aoe-zone-btn aoe-zone-end mm3-cone-cancel" data-mm3-state="${encodeURIComponent(
      JSON.stringify(state)
    )}"><i class="fas fa-times-circle"></i> ${game.i18n.localize("AOE.BUTTON_ABORT")}</button></div>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      content: `<div class="symbaroum chat aoe-card aoe-zone-card">${cardLine}${triggerBtn}</div>`,
      flags: { symbaroum: { mm3ConeCard: { regionId: String(region.id), sceneId: String(scene.id), name: String(cardName) } } },
    });
    return null;
  } catch (coneError) {
    game.symbaroum.log("MM-3: Atemkegel platzieren", coneError);
    return null;
  }
}

/* v1.3/9: Minimal-Escaping fuer Karteninhalte (Muster aoe.js
   _escapeHtml; hier lokal, mm3.js hatte bislang keinen Helfer). */
function mm3EscapeHtml(text) {
  return String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* v1.3/9 (Rudolfs Testrunde v1.2, Muster aoe.js _settleZoneCards):
   Kegel-Bereitkarte stilllegen - der Karteninhalt wird auf den
   Zonen-Namen plus Ende-Text ersetzt, die Tasten verschwinden damit;
   die Karte bleibt als Beleg im Chat (AoE-Endekarten-Optik). */
async function mm3SettleConeCards(regionId, sceneId, endText) {
  for (const message of game.messages ?? []) {
    const card = message.flags?.symbaroum?.mm3ConeCard;
    if (!card || String(card.regionId ?? "") !== String(regionId) || String(card.sceneId ?? "") !== String(sceneId)) continue;
    try {
      await message.update({
        content: `<div class="symbaroum aoe-card"><div class="aoe-card-line"><i class="fas fa-draw-polygon"></i><b>${mm3EscapeHtml(
          card.name ?? ""
        )}</b></div><div class="aoe-card-detail">${mm3EscapeHtml(endText)}</div></div>`,
      });
    } catch (settleError) {
      game.symbaroum.log("MM-3: Kegel-Karte stilllegen", settleError);
    }
  }
}

/* ABBRECHEN-Taste der Kegel-Karte (v1.2/13, Muster AoE-Zonenkarte
   aoeEndZone): Region rueckwaerts raeumen, Zielmarkierungen loesen,
   KEINE Wirkung und keine Buchung. v1.3/9 (Rudolfs Testrunde v1.2):
   die Karte wird wie bei AoE auf die Abbruch-Meldung stillgelegt
   (AOE.ABORT_MESSAGE) statt einer reinen Notification. */
export async function mm3ConeCancel(encodedState) {
  try {
    const state = JSON.parse(decodeURIComponent(encodedState));
    const scene = game.scenes?.get(String(state.sceneId ?? "")) ?? canvas?.scene;
    if (!scene) return;
    try {
      const region = scene.regions?.get(String(state.regionId ?? "")) ?? null;
      if (region) await scene.deleteEmbeddedDocuments("Region", [region.id]);
    } catch (coneCancelRegionError) {
      game.symbaroum.log("MM-3: Atemkegel abbrechen (Region)", coneCancelRegionError);
    }
    for (const victimId of Array.isArray(state.victimIds) ? state.victimIds.map(String) : []) {
      try {
        scene.tokens?.get(victimId)?.object?.setTarget(false);
      } catch (coneCancelTargetError) {
        game.symbaroum.log("MM-3: Atemkegel abbrechen (Markierung)", coneCancelTargetError);
      }
    }
    /* v1.3/9: Feedback nur ueber die stillgelegte Karte (AoE-Muster),
       keine zusaetzliche Notification. */
    await mm3SettleConeCards(String(state.regionId ?? ""), String(state.sceneId ?? ""), game.i18n.localize("AOE.ABORT_MESSAGE"));
  } catch (coneCancelError) {
    game.symbaroum.log("MM-3: Atemkegel abbrechen", coneCancelError);
  }
}

/* AUSLOESEN-Taste der Kegel-Karte (v1.1/F3): Probe fuer das naechste
   Token, dann solange mit den folgenden ausgewaehlten Token
   weiter, bis das Ketten-Abbruchkriterium erreicht ist (Adept
   1 Zaehler, Meister 2; Zaehler = Toedlicher Atem: Ziel-Erfolge /
   Feueratem: Kreatur-Fehlversuche) oder alle Token abgearbeitet
   sind. Danach Region-Raeumung (Einmal-Sweep, bewusste Deutung h)
   und Zielmarkierungen loesen. */
export async function mm3ConeTrigger(encodedState) {
  try {
    const state = JSON.parse(decodeURIComponent(encodedState));
    const scene = game.scenes?.get(String(state.sceneId ?? "")) ?? canvas?.scene;
    if (!scene) return;
    const creatureActor = mm3ResolveCreatureActor(state.creatureActorUuid, state.creatureActorId);
    if (!creatureActor) return;
    const cfg = game.symbaroum.config;
    const isFire = String(state.abilityRef ?? "") === "firebreath";
    const level = Number(state.level) || 2;
    const stopAt = level >= 3 ? 2 : 1;
    const counterKey = isFire ? "fails" : "successes";
    const rolls = [];
    const lines = [];
    const victimIds = Array.isArray(state.victimIds) ? state.victimIds.map(String) : [];
    beginGmCardCollection();
    try {
      for (const victimId of victimIds) {
        const tokenDoc = scene.tokens?.get(victimId) ?? null;
        const victimActor = tokenDoc?.actor ?? null;
        if (!tokenDoc || !victimActor) continue;
        /* Blitzreflexe/Sonderwiderstaende je Opfer (wie im Manuell-
           Schritt). */
        const targetResMod = checkSpecialResistanceMod(victimActor.system?.combat?.damageReductions ?? [], "", state.abilityRef);
        let probe;
        let victimResisted;
        if (isFire) {
          probe = await baseRoll(creatureActor, "accurate", victimActor, "quick", targetResMod.favour, -1 * targetResMod.modifier, false);
          victimResisted = !probe.hasSucceed;
        } else {
          probe = await baseRoll(victimActor, "quick", creatureActor, "accurate", targetResMod.favour, -1 * targetResMod.modifier, false);
          victimResisted = probe.hasSucceed === true;
        }
        rolls.push(...(probe.rolls ?? []));
        const damageValues = cfg[isFire ? "MM3_FIRE_BREATH" : "MM3_DEADLY_BREATH"];
        let damage = victimResisted
          ? isFire
            ? damageValues.fail
            : damageValues.success
          : isFire
            ? damageValues.success
            : damageValues.fail;
        if (victimResisted && targetResMod.dmgavoiding === true) damage = 0;
        lines.push(
          `<p>${game.i18n.format(victimResisted ? "TRAIT_MM3.BREATH_RESISTED" : "TRAIT_MM3.BREATH_HIT", {
            targetname: tokenDoc.name,
            roll: probe.diceResult,
            target: probe.diceTarget,
          })}${targetResMod.autoParams ? ` (${targetResMod.autoParams})` : ""}</p>`
        );
        await mm3ApplyDamage({
          victimToken: tokenDoc,
          creatureActor,
          traitRef: String(state.abilityRef),
          traitLevel: level,
          damage,
          direct: false,
          isFire,
          lines,
          rolls,
        });
        if (victimResisted) state[counterKey] = (Number(state[counterKey]) || 0) + 1;
        /* Ketten-Abbruchkriterium erreicht: Rest der Auswahl bleibt
           unveraendert markiert (SL sieht, wer nicht mehr dran war),
           die Abarbeitung endet. */
        if ((Number(state[counterKey]) || 0) >= stopAt) break;
      }
    } finally {
      await flushGmCardCollection();
    }
    const title = `<h4>${game.i18n.localize(isFire ? "TRAIT_LABEL.FIREEBREATH" : "TRAIT_LABEL.DEADLYBREATH")} - ${game.i18n.localize(
      isFire ? "TRAIT_FIREEBREATH.CONE_SWEEP_TITLE" : "TRAIT_DEADLYBREATH.CONE_SWEEP_TITLE"
    )}</h4>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
      content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}</div></div>`,
    });
    /* Zielmarkierungen loesen (F3-Auswahl war nur Arbeits-Anzeige). */
    for (const victimId of victimIds) {
      try {
        scene.tokens?.get(victimId)?.object?.setTarget(false);
      } catch (releaseError) {
        game.symbaroum.log("MM-3: Kegel-Zielmarkierung loesen", releaseError);
      }
    }
    /* Einmal-Sweep: Region raeumen (bewusste Deutung h). */
    const region = scene.regions?.get(String(state.regionId ?? "")) ?? null;
    if (region) {
      try {
        await scene.deleteEmbeddedDocuments("Region", [region.id]);
      } catch (coneCleanupError) {
        game.symbaroum.log("MM-3: Atemkegel raeumen", coneCleanupError);
      }
    }
    /* v1.3/9 (Rudolfs Testrunde v1.2): Bereitkarte stilllegen (Text
       AOE.END_MESSAGE, AoE-Muster) - mit dem Karteninhalt verschwinden
       BEIDE Tasten, auch die Abbruch-Taste, obwohl die Zone bereits
       weg ist (Rudolfs Kritikpunkt an der v1.2-Loesung). */
    await mm3SettleConeCards(String(state.regionId ?? ""), String(state.sceneId ?? ""), game.i18n.localize("AOE.END_MESSAGE"));
  } catch (triggerError) {
    game.symbaroum.log("MM-3: Atemkegel ausloesen", triggerError);
  }
}

/* ==================================================================
   Hooks (Registrierung aus hooks.js, Muster registerRootwallHooks) */
/* ================================================================== */

export function registerMm3Hooks() {
  /* v1.1/F1-F2: KEINE createCombat/createCombatant-Hooks mehr - die
     Regionen entstehen ausschliesslich per Kachel-Klick (Energie-
     dialog). Kampfende: Raeumen bleibt. */
  Hooks.on("deleteCombat", async (combat) => {
    if (!game.user?.isGM) return;
    await mm3AuraCombatTeardown(combat?.scene ?? canvas?.scene);
  });
  /* Zugbeginn-Takt: Sweeps der Aura-Merkmale des aktiven Teilnehmers
     (Muster Befreiungskarte/Liberation-Sweep, isActiveGM). */
  Hooks.on("updateCombat", async (combat, changed) => {
    await mm3AuraTurnTick(combat, changed);
  });
  /* v1.1: Zone endet mit dem Tod der Kreatur - stirbt der Wirker
     (Status 'dead'), raeumt der aktive GM alle seine Aura-Regionen
     (beide Arten) ueber alle Szenen (isActiveGM-Gated gegen Doppel-
     feuerungen im Mehr-SL-Betrieb). */
  Hooks.on("updateActor", async (actor) => {
    if (!game.user?.isActiveGM) return;
    if (!actor?.statuses?.has?.("dead")) return;
    /* MM-4 v1 (Rudolfs Bau-Freigabe 10.12.2026, F4): Hat der Ver-
       storbene Todeskampf und laeuft gerade dessen Ausloeserunde
       (mm4DeathHold), haelten wir die MM-3-Raeumung an bis die
       Todeskampf-Karte abgearbeitet ist - ERST Angriff, DANN Raum-
       ung; Release macht mm4DeathHoldRelease in mm4.js (ausserdem
       Sicherheits-Release am naechsten Takt). */
    if (String(game.symbaroum?.mm4DeathHold ?? "") === String(actor.id)) return;
    for (const scene of game.scenes ?? []) {
      const stale = [...(scene.regions ?? [])].filter((r) => {
        const zf = r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
        return zf && String(zf.actorId ?? "") === String(actor.id);
      });
      if (stale.length === 0) continue;
      /* v1.3/P10 (Rudolfs Testrunde v1.2): Tod raeumt zusaetzlich die
         Grabeskaelte-Begleiteffekte (Laehmung + Immun-Chips) derselben
         Szene - dieselbe Maschine wie die Deaktivierung
         (mm3GraveColdZoneCleanup), kein neuer Aufraeumcode. */
      const hadGraveCold = stale.some((r) => String(r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG]?.kind ?? "") === "gravelycold");
      try {
        await scene.deleteEmbeddedDocuments("Region", stale.map((r) => r.id));
      } catch (deathCleanupError) {
        game.symbaroum.log("MM-3: Aura-Regionen nach Kreatur-Tod raeumen", deathCleanupError);
      }
      if (hadGraveCold) {
        try {
          await mm3GraveColdZoneCleanup(scene);
        } catch (graveColdCleanupError) {
          game.symbaroum.log("MM-3: Tod raeumt Grabeskaelte-Begleiteffekte", graveColdCleanupError);
        }
      }
    }
  });
  /* SL loescht eine Aura-Region im Regionen-Werkzeug: still ok
     (Toggle/Neustart legt sie neu an) - kein Hook-Zwang noetig, die
     Region traegt keine Verhaltens. */

  /* Karte: Widerstands-Taste der Grabeskaelte-Anfragekarte laeuft
     auf dem Client des klickenden Spielers (eigener Aktor; das
     data-mm3-creature-Feld traegt seit v1.1 die UUID). */
  Hooks.on("renderChatMessageHTML", async (chatItem, html) => {
    const resistButtons = html.querySelectorAll("button.mm3-gravecold-resist");
    for (const btn of resistButtons) {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        btn.disabled = true;
        const { mm3ResolveGraveCold } = await import("./mm3.js");
        await mm3ResolveGraveCold({
          sceneId: btn.dataset.mm3Scene,
          tokenId: btn.dataset.mm3Token,
          creatureActorUuid: btn.dataset.mm3Creature,
          level: Number(btn.dataset.mm3Level) || 1,
          viaPlayer: true,
        });
      });
    }
    /* Karte: Weiter-Taste der Atem-Kette (SL). */
    const chainButtons = html.querySelectorAll("button.mm3-breath-chain");
    for (const btn of chainButtons) {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        btn.disabled = true;
        btn.style.display = "none";
        const { mm3BreathChainContinue } = await import("./mm3.js");
        await mm3BreathChainContinue(btn.dataset.mm3State);
      });
    }
    /* Karte: AUSLOESEN-Taste der Kegel-Zone (SL, v1.1/F3). v1.3/9
       (Rudolfs Testrunde v1.2): der Klick versteckt das GESAMTE
       Tasten-Div (auch die Abbruch-Taste), die Karte wird am Ende
       von mm3ConeTrigger stillgelegt. */
    const coneButtons = html.querySelectorAll("button.mm3-cone-trigger");
    for (const btn of coneButtons) {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        btn.disabled = true;
        const wrap = btn.closest(".aoe-card-buttons");
        if (wrap) wrap.style.display = "none";
        const { mm3ConeTrigger } = await import("./mm3.js");
        await mm3ConeTrigger(btn.dataset.mm3State);
      });
    }
    /* Karte: ABBRECHEN-Taste der Kegel-Zone (SL, v1.2/13) - beide
       Tasten der Karte verstummen, dann Region + Markierungen
       raeumen (mm3ConeCancel, v1.3/9: Karte wird stillgelegt). */
    const coneCancelButtons = html.querySelectorAll("button.mm3-cone-cancel");
    for (const btn of coneCancelButtons) {
      btn.addEventListener("click", async () => {
        if (btn.disabled) return;
        btn.disabled = true;
        const wrap = btn.closest(".aoe-card-buttons");
        if (wrap) wrap.style.display = "none";
        const { mm3ConeCancel } = await import("./mm3.js");
        await mm3ConeCancel(btn.dataset.mm3State);
      });
    }
  });
}
