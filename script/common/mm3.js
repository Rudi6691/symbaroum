/* ==================================================================
   MM-PAKET 3 „FLAECHEN & AUREN“ (Rudolfs Freigabe 09.12.2026)
   ==================================================================
   Vier neu automatisierte Monster-Merkmale (MCX/GRW/WoW/TWH,
   Vault-Notizen „Schaedliche Aura“, „Grabeskaelte“, „Toedlicher
   Atem“, „Feueratem“; alle mit Integriert-Badge, config.js
   scriptedAbilities):
   - SCHAEDLICHE AURA (harmfulaura, passiv): GM-sichtbare KREIS-
     Region (Radius 1 Feld, Nahkampfreichweite) um die Kreatur,
     Core-Anhang (folgt dem Token beim Ziehen/Drehen, verschwindet
     mit ihm), Core-Clip an bewegungshindernden Waenden
     (restriction 'move', Muster Wurzelwand/Flammenwand v1.4).
     Entsteht automatisch bei Kampfstart (createCombat +
     createCombatant, idempotent), zusaetzlich per Klick auf die
     Merkmals-Kachel ein-/ausschaltbar (wie bei Kraeften). Je
     Zugbeginn der Kreatur (updateCombat-Takt, Muster Befreiungs-
     karte): Sweep ueber alle Kreaturen in der Region, Schaden
     2/3/4 je Stufe als Direktwirkung (Ruestung ignoriert, RAW),
     EINE Sammel-Ergebniskarte + EINE GM-Anwendungskarte.
     Erfasst ALLE Kreaturen ausser der Kreatur selbst (RAW „Alle“,
     Praezedenz Wurzelwand v2.2 Dispositions-Filter raus); Objekte
     laufen still mit raus (R4 „Objekte immer ausfiltern“).
   - GRABESKAELTE (gravelycold, frei): gleiche Kreis-Region-Technik
     wie die Aura. RAW-literal nur Spielercharaktere („Spieler-
     charaktere ... werden gelaehmt“). Novize/Adept: Willenskraft-
     Probe je Runde - SCs mit Besitzer bekommen bei aktivem Setting
     playerResistButton eine gefluesterte Anfragekarte mit Wider-
     stands-Taste (Spieler wuerfelt selbst, Wirkung laeuft auf
     seinem Client am eigenen Aktor, Muster aoe.js _runFreeZone/
     v5-Entscheidung 1), ohne Besitzer/Setting Auto-Wurf am GM-
     Client. Fehlschlag = Lähmung (Condition paralysis) + ab Adept
     2 Direktschaden (Ruestung ignoriert); Erfolg = handeln wie
     gewohnt + IMMUNITAET fuer die Restszene (statusloser Chip,
     szenen-lokal ueber sceneId im flagData; Szene-Weistand raeumt
     der Sweep selbst ab). Meister: aktive [WL<-WL]-Probe der
     Kreatur (immer GM-Client, der Spieler hat nichts zu wuerfeln
     - bewusste Deutung). Lähmungs- und Immun-Chip sind beide im
     Effekte-Tab per X loeschbar (SL UND Spieler).
   - TOEDLICHER ATEM (deadlybreath, aktiv): Kachel-Klick, GENAU EIN
     markiertes Ziel. Das ZIEL wuerfelt [GE<-PR] (RAW-getreu,
     Bewusste Deutung a: Wurfrichtungen bleiben un-normalisiert):
     Erfolg = 3 Schaden, Fehlschlag = 6 (Ruestung schuetzt wie
     immer). Ab Adept Kette bei Fehlschlag (Weiter-Taste, frisches
     Zielen, Muster Rammen-Kette), Stopp beim ersten Ziel-Erfolg;
     Meister laeuft die Kette auch nach Erfolgen weiter, Stopp erst
     beim zweiten Erfolg. Blitzreflexe-Schutz greift (deadlybreath
     steht seit MM-2 in rapidReflexesResistList).
   - FEUERATEM (firebreath, aktiv): Kachel-Klick, GENAU EIN
     markiertes Ziel. Die KREATUR wuerfelt [PR<-GE]: Erfolg = 6
     Schaden (volles Leiden), Fehlschlag = 3. Ab Adept Kette bei
     vollem Schaden, Stopp beim ersten Fehlversuch. MEISTER:
     Auswahldialog wie bei Kraeften (Muster maybeZoneExecution-
     Choice): Manuell = Kette mit Stopp erst beim zweiten Fehl-
     versuch, Zone platzieren = FEUERWOLKE als 60-Grad-Kegel, 20
     Felder Reichweite (Rudolfs Vorgabe), Ursprung an der Kreatur
     verankert, Richtung per Platzierungsklick, Farbe wie
     Flammenwand (#c7561a), Core-Clip, erfasst alle Token in der
     Zone mit je eigener Probe; Einmal-Sweep, danach rueumt die
     Engine die Region (RAW-Text nennt keine Dauer - bewusste
     Deutung h). Feuerschaden markiert damageType.fire
     (Feuergeschmiedet/Feuerseele-Schutz), firebreath steht in
     FIRE_DAMAGE_REFERENCES und rapidReflexesResistList.
   - KOPPLUNGEN (Rudolfs Entscheidung „komplett mitbauen“, RAW):
     Alternativer Schaden (mind. gleiche Stufe + gewaehlte Eigen-
     schaft) leitet den Schaden auf die Eigenschaft statt
     Zaehigkeit (attributeChange); Korruptionsangriff (gleiche
     oder hoehere Stufe) haelt je getroffenem Opfer mit >= 1
     Schaden zusaetzlich 1W4/1W6/1W8 temporare Korruption auf
     (Novize/Adept/Meister des Korruptionsangriffs); Giftig
     (gleiche oder hoehere Stufe) haelt die Giftprobe [SH<-ST]
     (Kreatur wuerfelt) mit Gift-DoT in den Festwerten der
     Giftig-Stufe nach (poisonCalc-Engine, B5-Festwerte 2/2, 3/3,
     4/4). Schadensform-Auswahl am Merkmals-Item (system.damage-
     Form, Feuer/Kaelte/Saeure/Blitz, Muster alternativeDamage-
     Attribute) fuer Schaedliche Aura + Toedlicher Atem; nur
     „Feuer“ wirkt mechanisch (damageType.fire).
   GM-only: Regionen duerfen nur SL anlegen (Foundry-Regel, Netz-
   Praezedenz) - Monstermerkmale spielen ohnehin SLs. */
import { baseRoll, createModifyTokenChatButton, getAttributeValue, beginGmCardCollection, flushGmCardCollection, createRollData } from "./roll.js";
import { isObjectActor, getActorAbilityLevel, checkSpecialResistanceMod, mathDamageProt, poisonCalc } from "./item.js";

/* Region-Flag der MM-3-Zonen (eigener Namensraum, unsichtbar fuer die
   generische Zonen-Maschine, Muster rootwall.js mm2RootwallZone). */
export const MM3_AURA_ZONE_FLAG = "mm3AuraZone";
export const MM3_FIRE_CONE_FLAG = "mm3FireCone";
/* Feuerwolke-Farbe wie Flammenwand (Rudolfs Wahl, aoe.js #c7561a). */
const MM3_FIRE_CONE_COLOR = "#c7561a";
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

/* Zone einer Kreatur je Merkmal finden (hoechstens EINE je Token und
   Merkmal; doppelte Legacy-Regionen nimmt der Toggle mit). */
export function mm3AuraRegionFor(scene, tokenId, kind) {
  for (const region of scene?.regions ?? []) {
    const zf = region.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
    if (zf && String(zf.kind ?? "") === String(kind) && String(zf.tokenId ?? "") === String(tokenId)) return region;
  }
  return null;
}

function mm3AuraRegionData(tokenDoc, kind, actorName) {
  const scene = tokenDoc.parent;
  const gridSize = Math.max(1, Math.round(scene?.grid?.size ?? 0)) || 100;
  const center = mm3TokenCenter(tokenDoc, gridSize);
  const nameKey = kind === "gravelycold" ? "TRAIT_GRAVELYCOLD.ZONE_NAME" : "TRAIT_HARMFULAURA.ZONE_NAME";
  return {
    name: game.i18n.format(nameKey, { name: actorName }),
    color: game.user.color,
    displayMeasurements: true,
    highlightMode: "coverage",
    visibility: CONST.REGION_VISIBILITY?.GAMEMASTER ?? CONST.REGION_VISIBILITY.ALWAYS,
    elevation: { bottom: Number(tokenDoc.elevation ?? 0) || 0, top: null },
    levels: [tokenDoc.level],
    hidden: tokenDoc.hidden,
    attachment: { token: tokenDoc.id },
    shapes: [{ type: "circle", x: center.x, y: center.y, rotation: 0, radius: gridSize }],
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
        },
      },
    },
  };
}

/* Region anlegen (still, aufs Token zentriert) - doppelte Regionen
   je Merkmal vorher raeumen. Rueckgabe: Region oder null. */
export async function mm3CreateAuraRegion(tokenDoc, kind) {
  const scene = tokenDoc?.parent ?? canvas?.scene;
  if (!scene || !tokenDoc?.actor) return null;
  const existing = mm3AuraRegionFor(scene, tokenDoc.id, kind);
  if (existing) return existing;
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
    const created = await scene.createEmbeddedDocuments("Region", [mm3AuraRegionData(tokenDoc, kind, tokenDoc.actor.name)]);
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

/* Schadensform am Merkmals-Item (schema-loses Feld system.damageForm,
   Muster system.alternativeDamageAttribute; nur fuer harmfulaura +
   deadlybreath gepflegt, Feueratem ist RAW-fix Feuer). */
export function mm3DamageForm(actor, traitRef) {
  const trait = actor?.items?.find((i) => i?.system?.reference === traitRef);
  return String(trait?.system?.damageForm ?? "").trim() || "none";
}

/* Stufen-Gate-Kopplung des Merkmals: Alternativer Schaden (mind.
   gleiche Stufe + gewaehlte Eigenschaft) leitet auf die Eigenschaft;
   Korruptionsangriff/Giftig (gleiche oder hoehere Stufe) haelt
   Korruptions- bzw. Gift-Rider auf. */
export function mm3Coupling(creatureActor, traitRef, traitLevel) {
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
   GM-Karten-Sammlung und liefert Kartenzeilen + Wuerfel zurueck. */
async function mm3ApplyDamage({ victimToken, creatureActor, traitRef, traitLevel, damage, direct = false, isFire = false, lines, rolls }) {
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
  const actions = [];
  if (finalDamage > 0) {
    if (coupling.altAttribute) {
      actions.push({ tokenId: victimToken.id, attributeName: coupling.altAttribute, attributeChange: -1 * finalDamage });
      lines.push(
        `<p>${game.i18n.format("TRAIT_MM3.CHAT_DAMAGE_ATTR", {
          targetname: victimToken.name,
          count: finalDamage,
          attribute: game.symbaroum.api.getAttributeLabel(victimActor, coupling.altAttribute),
        })}${infoText}</p>`
      );
    } else {
      actions.push({ tokenId: victimToken.id, toughnessChange: -1 * finalDamage });
      lines.push(
        `<p>${game.i18n.format("TRAIT_MM3.CHAT_DAMAGE", { targetname: victimToken.name, count: finalDamage })}${infoText}</p>`
      );
    }
    /* Korruptionsangriff-Rider: >= 1 Schadenspunkt -> zusaetzliche
       temporare Korruption nach Korruptionsangriff-Stufe (RAW). */
    if (coupling.corruptionDie) {
      const corruptionRoll = await new Roll(coupling.corruptionDie).evaluate();
      rolls.push(corruptionRoll);
      actions.push({ tokenId: victimToken.id, corruptionChange: corruptionRoll.total });
      lines.push(
        `<p>${game.i18n.format("TRAIT_MM3.CHAT_CORRUPTION_RIDER", { targetname: victimToken.name, count: corruptionRoll.total })}</p>`
      );
    }
    /* Giftig-Rider: Giftprobe [SH<-ST] (Kreatur wuerfelt am GM-
       Client), Fehlschlag = Gift-DoT in Giftig-Festwerten (poisonCalc,
       B5-Modell). */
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
  } else {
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
  const isFire = mm3DamageForm(creatureActor, "harmfulaura") === "fire";
  /* ZIELFILTER (RAW „Alle“, Wurzelwand-v2.2-Praezedenz): alle
     Kreaturen ausser der Kreatur selbst; Objekte raus (R4). */
  const victims = [...(region.tokens ?? [])].filter(
    (t) => !!t?.actor && !t.hidden && String(t.id) !== String(creatureToken.id) && !isObjectActor(t.actor)
  );
  if (victims.length === 0) return;
  const lines = [];
  const rolls = [];
  beginGmCardCollection();
  try {
    for (const victimToken of victims) {
      /* Direktwirkung (Ruestung ignoriert, RAW), damageType.fire bei
         gewaehlter Schadensform Feuer (damageProt/Feuergeschmiedet),
         Kopplungen je Opfer. */
      await mm3ApplyDamage({
        victimToken,
        creatureActor,
        traitRef: "harmfulaura",
        traitLevel: level,
        damage,
        direct: true,
        isFire,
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
   Rueckgabe true = Opfer hat bestanden (Immun), false = gelaehmt. */
export async function mm3ResolveGraveCold({ sceneId, tokenId, creatureActorId, level, viaPlayer }) {
  const scene = game.scenes?.get(sceneId) ?? canvas?.scene;
  const tokenDoc = scene?.tokens?.get(tokenId) ?? null;
  const victimActor = tokenDoc?.actor ?? null;
  const creatureActor = game.actors?.get(String(creatureActorId ?? "")) ?? null;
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
   GM, Widerstands-Taste wuerfelt auf dem Client des Spielers). */
async function mm3PostGraveColdRequestCard(sceneId, tokenDoc, creatureActor, level) {
  const owner = game.users?.find((user) => user.active && !user.isGM && tokenDoc.actor?.testUserPermission?.(user, "OWNER"));
  if (!owner) return false;
  const content = `<div class="symbaroum chat travel-day-card mm3-resist-request">
	<div class="foreground">
		<h4>${game.i18n.format("TRAIT_GRAVELYCOLD.CARD_RESIST_REQUEST", {
      name: game.symbaroum.htmlEscape(tokenDoc.actor?.name ?? tokenDoc.name ?? ""),
      creature: game.symbaroum.htmlEscape(creatureActor?.name ?? ""),
    })}</h4>
		<p><button type="button" class="travel-probe-button mm3-gravecold-resist" data-mm3-scene="${sceneId}" data-mm3-token="${tokenDoc.id}" data-mm3-creature="${creatureActor?.id ?? ""}" data-mm3-level="${Number(level) || 1}"><i class="fas fa-dice"></i> ${game.i18n.localize("TRAIT_GRAVELYCOLD.BUTTON_RESIST")}</button></p>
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
     selbst nie betroffen; Objekte raus (R4). */
  const victims = [...(region.tokens ?? [])].filter(
    (t) => t?.actor?.type === "player" && !t.hidden && String(t.id) !== String(creatureToken.id) && !isObjectActor(t.actor)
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
    await mm3ResolveGraveCold({ sceneId, tokenId: tokenDoc.id, creatureActorId: creatureActor.id, level: levelNum, viaPlayer: false });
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
   Kampf-Takt: Regionen bei Kampfstart/Combatant-Import, Sweep je
   Zugbeginn, Raeumung bei Kampfende */
/* ================================================================== */

const MM3_AURA_KINDS = ["harmfulaura", "gravelycold"];

/* Regionen fuer EINEN Combatanten anlegen (idempotent; Aufruf aus
   createCombat/createCombatant). */
export async function mm3AuraCombatantSetup(tokenDoc) {
  if (!tokenDoc?.actor) return;
  for (const kind of MM3_AURA_KINDS) {
    if (getActorAbilityLevel(tokenDoc.actor, kind) >= 1) {
      await mm3CreateAuraRegion(tokenDoc, kind);
    }
  }
}

export async function mm3AuraCombatSetup(combat) {
  if (!game.user?.isGM) return;
  const scene = combat?.scene ?? canvas?.scene;
  if (!scene) return;
  for (const combatant of combat?.combatants ?? []) {
    const tokenDoc = combatant?.token ?? scene.tokens?.get(combatant?.tokenId) ?? null;
    if (tokenDoc?.actor) await mm3AuraCombatantSetup(tokenDoc);
  }
}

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

/* Zugbeginn-Takt (updateCombat): Sweep der Aura-Merkmale des JEWEILIG
   aktiven Kampfteilnehmers ueber seine angehaengten Regionen. */
export async function mm3AuraTurnTick(combat, changed) {
  if (!game.user?.isActiveGM) return;
  /* 'round'-Zusatz-Gate (Hymnen v1.2 F3-Praezedenz): bei Solo-Kaempfen
     aendert "Naechste Runde" nur round (turn bleibt 0) - der Aura-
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
   Muster CASTING_NOT + eigener Result-Dispatcher). */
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
    const existing = mm3AuraRegionFor(scene, tokenDoc.id, traitRef);
    if (existing) {
      await mm3RemoveAuraRegion(tokenDoc, traitRef);
      ui.notifications.info(game.i18n.format("TRAIT_MM3.ZONE_OFF", { name: actor.name }));
      return null;
    }
    const created = await mm3CreateAuraRegion(tokenDoc, traitRef);
    ui.notifications.info(game.i18n.format(created ? "TRAIT_MM3.ZONE_ON" : "TRAIT_MM3.ZONE_ON_FAIL", { name: actor.name }));
    return null;
  } catch (toggleError) {
    game.symbaroum.log("MM-3: Aura-Zone schalten", toggleError);
    return null;
  }
}

/* ==================================================================
   Toedlicher Atem + Feueratem: Kachel-Maschinen mit RAW-Kette */
/* ================================================================== */

/* Ein Ketten-Schritt: Probe je Richtung, Schaden, Ergebnis-Karte,
   Weiter-Taste wenn die Kette noch laeuft. state = Message-Flag. */
async function mm3BreathStep(state, targetToken) {
  const creatureActor = game.actors?.get(String(state.creatureActorId ?? "")) ?? null;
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
     fix Feuerschaden, Schadensform am Merkmal fuer Toedlicher Atem. */
  const isFireDamage = isFire || mm3DamageForm(creatureActor, "deadlybreath") === "fire";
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

/* Kachel-Ergebnis-Funktion beider Atem-Merkmale (CASTING_NOT, Genau
   EIN markiertes Ziel; Feueratem-Meister zuerst Auswahldialog). */
export async function mm3BreathResult(_null, functionStuff) {
  try {
    const creatureActor = functionStuff?.actor;
    if (!creatureActor) return null;
    const abilityRef = String(functionStuff.ability?.reference ?? "");
    const level = getActorAbilityLevel(creatureActor, abilityRef);
    if (level < 1) return null;
    /* Feueratem-Meister: Auswahldialog wie bei Kraeften (Muster
       maybeZoneExecutionChoice): Manuell = RAW-Kette mit Stopp beim
       zweiten Fehlversuch, Zone = Feuerwolke platzieren. */
    if (abilityRef === "firebreath" && level >= 3) {
      const choice = await mm3FireBreathChoiceDialog();
      if (choice === "cancel") return null;
      if (choice === "zone") {
        await mm3PlaceFireCone(creatureActor);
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
      creatureActorId: creatureActor.id,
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
   Feueratem-Meister: Feuerwolke als 60-Grad-Kegel */
/* ================================================================== */

async function mm3FireBreathChoiceDialog() {
  const { symbDialog } = await import("./symbDialog.js");
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const dialog = symbDialog({
      title: game.i18n.format("TRAIT_FIREEBREATH.EXEC_TITLE", { trait: game.i18n.localize("TRAIT_LABEL.FIREEBREATH") }),
      content: `<div class="symbaroum dialog"><p>${game.i18n.localize("TRAIT_FIREEBREATH.EXEC_HINT")}</p></div>`,
      buttons: {
        manual: {
          icon: '<i class="fas fa-user"></i>',
          label: game.i18n.localize("TRAIT_FIREEBREATH.EXEC_MANUAL"),
          callback: () => settle("manual"),
        },
        zone: {
          icon: '<i class="fas fa-draw-polygon"></i>',
          label: game.i18n.localize("TRAIT_FIREEBREATH.EXEC_CONE"),
          callback: () => settle("zone"),
        },
        cancel: {
          icon: '<i class="fas fa-times"></i>',
          label: game.i18n.localize("BUTTON.CANCEL"),
          callback: () => settle("cancel"),
        },
      },
      default: "manual",
      classes: ["symb-roll-dialog"],
    });
    /* symbDialog unterstuetzt bewusst KEINE close-Option (symbDialog.js
       Z. 54) - X-Schliessen stattdessen als close-Event an der Dialog-
       Instanz abfangen (Muster Single-Instance-Raeumung), sonst haengt
       die settle-Promise beim Schliessen ohne Tasten-Klick. */
    try {
      dialog?.addEventListener?.("close", () => settle("cancel"));
    } catch (closeListenerError) {
      game.symbaroum.log("MM-3: Feuerwolke-Dialog close-Listener", closeListenerError);
    }
    dialog?.render?.(true);
  });
}

/* Feuerwolke platzieren (Kegel 60 Grad, 20 Felder, Ursprung an der
   Kreatur, Richtung per Platzierungsklick, Farbe wie Flammenwand,
   Core-Clip) und SOFORT alle Token in der Zone abarbeiten
   (je eigene [PR<-GE]-Probe der Kreatur, 6/3 Schaden); danach raeumt
   die Engine die Region (Einmal-Sweep, RAW nennt keine Dauer -
   bewusste Deutung h). */
export async function mm3PlaceFireCone(creatureActor) {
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
    const tokenDoc = actingToken?.document ?? actingToken;
    const gridSize = Math.max(1, Math.round(scene.grid?.size ?? 0)) || 100;
    const center = mm3TokenCenter(tokenDoc, gridSize);
    const radius = Math.max(1, Number(game.symbaroum.config.MM3_FIRE_CONE_FIELDS) || 20) * gridSize;
    const regionData = {
      name: game.i18n.format("TRAIT_FIREEBREATH.CONE_NAME", { name: creatureActor.name }),
      color: MM3_FIRE_CONE_COLOR,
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
       frei drehbar, Muster Wurzelwand onMove), Abbruch = nichts
       passiert. */
    const region = await canvas.regions.placeRegion(regionData, {
      onMove: (args) => {
        args?.shape?.move?.(center, { snap: false });
        return false;
      },
    });
    if (!region) return null;
    /* Sweep: alle Kreaturen in der Zone (ausser der Kreatur selbst,
       R4-Objektfilter; Kegel erfasst alle Token in der Zone). */
    const victims = [...(region.tokens ?? [])].filter(
      (t) => !!t?.actor && !t.hidden && String(t.id) !== String(tokenDoc.id) && !isObjectActor(t.actor)
    );
    const lines = [];
    const rolls = [];
    const level = getActorAbilityLevel(creatureActor, "firebreath");
    if (victims.length > 0) {
      beginGmCardCollection();
      try {
        for (const victimToken of victims) {
          const targetResMod = checkSpecialResistanceMod(victimToken.actor.system?.combat?.damageReductions ?? [], "", "firebreath");
          const probe = await baseRoll(creatureActor, "accurate", victimToken.actor, "quick", targetResMod.favour, -1 * targetResMod.modifier, false);
          rolls.push(...(probe.rolls ?? []));
          const resisted = !probe.hasSucceed;
          let damage = resisted
            ? game.symbaroum.config.MM3_FIRE_BREATH.fail
            : game.symbaroum.config.MM3_FIRE_BREATH.success;
          if (resisted && targetResMod.dmgavoiding) damage = 0;
          lines.push(
            `<p>${game.i18n.format(resisted ? "TRAIT_MM3.BREATH_RESISTED" : "TRAIT_MM3.BREATH_HIT", {
              targetname: victimToken.name,
              roll: probe.diceResult,
              target: probe.diceTarget,
            })}</p>`
          );
          await mm3ApplyDamage({
            victimToken,
            creatureActor,
            traitRef: "firebreath",
            traitLevel: level,
            damage,
            direct: false,
            isFire: true,
            lines,
            rolls,
          });
        }
      } finally {
        await flushGmCardCollection();
      }
    } else {
      lines.push(`<p>${game.i18n.localize("TRAIT_FIREEBREATH.CONE_NO_TARGETS")}</p>`);
    }
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.FIREEBREATH")} - ${game.i18n.localize("TRAIT_FIREEBREATH.CONE_SWEEP_TITLE")}</h4>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
      content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}</div></div>`,
    });
    /* Einmal-Sweep: Region raeumen (bewusste Deutung h). */
    try {
      await scene.deleteEmbeddedDocuments("Region", [region.id]);
    } catch (coneCleanupError) {
      game.symbaroum.log("MM-3: Feuerwolke raeumen", coneCleanupError);
    }
    return null;
  } catch (coneError) {
    game.symbaroum.log("MM-3: Feuerwolke platzieren", coneError);
    return null;
  }
}

/* ==================================================================
   Hooks (Registrierung aus hooks.js, Muster registerRootwallHooks) */
/* ================================================================== */

export function registerMm3Hooks() {
  /* Kampfstart/-Combatant: Aura-Regionen je Merkmal anlegen
     (idempotent); Kampfende: Raeumen. */
  Hooks.on("createCombat", async (combat) => {
    if (!game.user?.isGM) return;
    await mm3AuraCombatSetup(combat);
  });
  Hooks.on("createCombatant", async (combatant) => {
    if (!game.user?.isGM) return;
    const tokenDoc = combatant?.token ?? null;
    if (tokenDoc?.actor) await mm3AuraCombatantSetup(tokenDoc);
  });
  Hooks.on("deleteCombat", async (combat) => {
    if (!game.user?.isGM) return;
    await mm3AuraCombatTeardown(combat?.scene ?? canvas?.scene);
  });
  /* Zugbeginn-Takt: Sweeps der Aura-Merkmale des aktiven Teilnehmers
     (Muster Befreiungskarte/Liberation-Sweep, isActiveGM). */
  Hooks.on("updateCombat", async (combat, changed) => {
    await mm3AuraTurnTick(combat, changed);
  });
  /* SL loescht eine Aura-Region im Regionen-Werkzeug: still ok
     (Toggle/Neustart legt sie neu an) - kein Hook-Zwang noetig, die
     Region traegt keine Verhaltens. */

  /* Karte: Widerstands-Taste der Grabeskaelte-Anfragekarte laeuft
     auf dem Client des klickenden Spielers (eigener Aktor). */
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
          creatureActorId: btn.dataset.mm3Creature,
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
  });
}
