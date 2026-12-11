/* =========================================================================
   traitMental.js - MM-PAKET 5 "MENTAL" v1 (Rudolfs Bau-Freigabe
   11.12.2026 "Baue es", Konzeptrunde F1-F5 vom 10.12.2026, Vault-
   Notiz 10-Projekte/MM5 - Mental.md). Lieferumfang v1: Verängstigen
   (terrify) und Fesseln (enthrall). Mystische Resistenz und Heim-
   suchen folgen als eigene Paketversionen.

   Ablauf je Stufe:
   - Novize: STANDARD-Merkmals-Wurffluss (item.js traitSetupTerrify /
     traitSetupEnthrall: Ziel-Pflicht, CASTING_RES [Wil<-Wil]); das
     Symbol (Core fear bzw. System-Status enthrall) kommt ueber die
     GM-Anwenden-Karte von standardPowerResult.
   - Adept/Meister: Ausfuehrungsdialog (Manuell / Zone platzieren /
     Abbruch, Optik der Kraefte, aoe.js maybeZoneExecutionChoice).
     Manuell = Proben fuer alle markierten Ziele; Zone = Kreiszone um
     die Kreatur (Fesseln 20 Felder, Verängstigen 1,5 Felder), Auto-
     Markierung "alle ausser der eigenen Seite" (Regel mm4MeleeEnemies),
     Zonenkarte Ausloesen/Abbrechen (Muster MM-3-Kegel).
   - Fesseln Novize/Adept: Symbol bis zum Ende des naechsten Zugs
     (A34-Zugende-Engine, turnEnd); SC bekommen am Zugbeginn die Karte
     "kann nicht agieren".
   - Fesseln Meister und Verängstigen (alle Stufen): Probe zum Ab-
     schuetteln am Zugbeginn des Opfers (NSC automatisch, SC Anfrage-
     karte mit Taste, Muster Blutrausch). Fesseln Meister: jede
     Verletzung des Opfers hebt den Bann auf.
   - DOPPEL-TAKT (Takt-Geber-Notiz): Kampf = Zugbeginn, ausserhalb des
     Kampfs Weltzeit-Takt worldTimeRoundIndex mit eigener Marke
     mentalTurnWorldTimeMark (Muster mm2TurnWorldTimeMark).

   Konventionen (AGENTS.md 5+7): alle Maschinen in DIESER Datei,
   item.js/hooks.js nur duenne Dispatcher; Helfer aus helpers.js,
   Wuerfel aus roll.js, Kreatur-Aufloesung aus mm3.js. Kommentare
   umlautfrei bis auf Merkmalsnamen.
   ========================================================================= */
import { escapeHtml, tokenCenter, collectRegionTokens, stackedButtonsOnRender, settleFlaggedZoneCards, deleteRequestCard, ownerWhisperIds } from "./helpers.js";
import {
  baseRoll,
  beginGmCardCollection,
  flushGmCardCollection,
  createModifyTokenChatButton,
  createRollData,
  getAttributeValue,
} from "./roll.js";
import { getActorAbilityLevel, isObjectActor, checkSpecialResistanceMod } from "./item.js";
import { mm3ResolveCreatureActor } from "./mm3.js";
import { worldTimeRoundIndex } from "./travel.js";
import { applyCardAudience, CARD_KIND } from "./cardVisibility.js";
import { modernDialogClasses, isModernDialogActive } from "./modernSheetConfig.js";

/* Merkmale dieses Pakets mit ihrem Status-Symbol. */
export const MENTAL_TRAITS = {
  terrify: { statusId: "fear", labelKey: "TRAIT_LABEL.TERRIFY", radiusKey: "TERRIFY_RADIUS_FIELDS", color: "#5b3a7a" },
  enthrall: { statusId: "enthrall", labelKey: "TRAIT_LABEL.ENTHRALL", radiusKey: "ENTHRALL_ZONE_FIELDS", color: "#2f5f8a" },
};

/* Karten-Flag der Zonen-Bereitkarte (Stilllegen wie mm3ConeCard). */
export const MENTAL_ZONE_CARD_FLAG = "mentalZoneCard";

/* Besitzer-Test im mm3/mm4-Sync-Muster: EIN aktiver Spieler mit
   OWNER-Recht, sonst null (dann wuerfelt die SL automatisch). */
function activePlayerOwner(actor) {
  return (
    game.users?.find((user) => user.active && !user.isGM && actor?.testUserPermission?.(user, "OWNER")) ?? null
  );
}

function traitLabel(ref) {
  return game.i18n.localize(MENTAL_TRAITS[ref]?.labelKey ?? "");
}

/* Opfer-Regel "alle ausser der eigenen Seite" (F1, Regel aus
   mm4MeleeEnemies / thornCloak v1.7): gleiche NICHT-neutrale
   Disposition = eigene Seite und bleibt draussen, Neutrale sind immer
   dabei; die Kreatur selbst, Objekt-Aktoren und Tote fallen heraus. */
export function mentalVictimFilter(creatureToken, candidates) {
  const myDisposition = Number(creatureToken?.disposition ?? 0);
  return (candidates ?? []).filter((other) => {
    if (!other?.actor) return false;
    if (String(other.id) === String(creatureToken?.id)) return false;
    const otherDisposition = Number(other.disposition ?? 0);
    if (otherDisposition !== 0 && otherDisposition === myDisposition) return false;
    if (isObjectActor(other.actor)) return false;
    if (other.actor?.statuses?.has?.("dead")) return false;
    return true;
  });
}

/* Mentale Symbole eines Akteurs finden: Status fear bzw. enthrall MIT
   flagData.ability terrify/enthrall (handgesetzte Symbole und die
   Dominieren-Angst bleiben unberuehrt). Stufe: flagData.level (v1.1;
   der Effekte-Tab zeigt sie generisch als "Stufe: Novize/Adept/
   Meister"), Alt-Symbole aus v1 mit mentalLevel, sonst die Merkmals-
   stufe der Kreatur, sonst 1. */
export function mentalConditions(actor) {
  const found = [];
  for (const effect of actor?.effects ?? []) {
    const fd = effect?.getFlag?.("symbaroum", "flagData") ?? effect?.flagData ?? null;
    const ref = String(fd?.ability ?? "");
    const cfg = MENTAL_TRAITS[ref];
    if (!cfg) continue;
    if (!effect?.statuses?.has?.(cfg.statusId)) continue;
    const creature = mm3ResolveCreatureActor(fd.casterUuid, fd.caster);
    const level = Number(fd.level ?? fd.mentalLevel ?? 0) || getActorAbilityLevel(creature, ref) || 1;
    found.push({ effect, fd, ref, level, creature, creatureName: String(fd.casterName ?? creature?.name ?? "") });
  }
  return found;
}

/* Herkunftsdaten am Symbol (v1.1): Stufe (generischer Stufen-Chip),
   Kreatur-UUID und Kreatur-Token fuer die Raeumung bei Tod oder
   Verschwinden der Kreatur. Auch der Novize-Standardpfad bekommt sie
   (item.js traitSetupMental -> targetConditionData). */
export function mentalConditionData(creature, ref, level, creatureTokenId = "") {
  return {
    level: Number(level),
    casterUuid: String(creature?.uuid ?? ""),
    casterTokenId: String(creatureTokenId ?? ""),
    sourceLabel: traitLabel(ref),
  };
}

/* Braucht dieses Symbol eine Abschuettel-Probe am Zugbeginn?
   Verängstigen immer, Fesseln nur Meister (Novize/Adept enden am
   Zugende ueber die A34-Engine). */
export function mentalNeedsShake(entry) {
  return entry?.ref === "terrify" || (entry?.ref === "enthrall" && Number(entry.level) >= 3);
}

/* Folgen-Zeile je Merkmal und Stufe (Ansage, keine Token-Bewegung). */
function effectLine(ref, level, targetname) {
  if (ref === "terrify") {
    return game.i18n.format(level >= 3 ? "TRAIT_TERRIFY.LINE_HIT_MASTER" : "TRAIT_TERRIFY.CHAT_SUCCESS", { targetname });
  }
  return game.i18n.format(level >= 3 ? "TRAIT_ENTHRALL.LINE_HIT_MASTER" : "TRAIT_ENTHRALL.CHAT_SUCCESS", { targetname });
}

/* -------------------------------------------------------------------------
   Aktivierung ab Adept (preDialogFunction aus item.js)
   ------------------------------------------------------------------------- */

/* Ausfuehrungsdialog Manuell / Zone platzieren / Abbruch (Kraefte-
   Optik, Tasten untereinander ueber stackedButtonsOnRender). */
async function mentalExecDialog(label) {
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
      title: game.i18n.format("AOE.EXEC_TITLE", { power: label }),
      content: `<div class="symbaroum${modern ? " modern-roll-dialog" : " dialog"}"></div>`,
      classes: ["symb-roll-dialog", `symb-roll-user-${game.user.id}`, ...(modern ? modernDialogClasses("modern-roll-dialog") : [])],
      buttons: {
        manual: { icon: '<i class="fas fa-user"></i>', label: game.i18n.localize("AOE.EXEC_MANUAL"), callback: () => settle("manual") },
        zone: { icon: '<i class="fas fa-draw-polygon"></i>', label: game.i18n.localize("AOE.EXEC_ZONE"), callback: () => settle("zone") },
        cancel: { icon: '<i class="fas fa-times"></i>', label: game.i18n.localize("BUTTON.CANCEL"), callback: () => settle("cancel") },
      },
      onRender: stackedButtonsOnRender,
      default: "zone",
      width: 460,
    });
    try {
      dialog?.addEventListener?.("close", () => settle("cancel"));
    } catch (closeListenerError) {
      game.symbaroum.log("MM-5: Ausfuehrungsdialog close-Listener", closeListenerError);
    }
  });
}

/* Kachel-Klick ab Adept: Dialog, dann Manuell (markierte Ziele) oder
   Zone. Nur die SL loest aus (Proben und Anwenden-Karte laufen am
   SL-Client). */
export async function mentalTraitExec(functionStuff) {
  try {
    const creature = functionStuff?.actor ?? null;
    const ref = String(functionStuff?.ability?.reference ?? "");
    if (!creature || !MENTAL_TRAITS[ref]) return null;
    if (!game.user?.isGM) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MENTAL.NOTIFY_GM_ONLY"));
      return null;
    }
    const level = getActorAbilityLevel(creature, ref);
    if (level < 2) return null;
    const choice = await mentalExecDialog(traitLabel(ref));
    if (choice === "zone") return placeMentalZone(creature, ref, level);
    if (choice !== "manual") return null;
    const creatureToken = functionStuff.token?.document ?? functionStuff.token ?? game.symbaroum.api.getActorToken(creature)?.document ?? null;
    const marked = Array.from(game.user.targets ?? []).map((t) => t?.document ?? t);
    const victims = mentalVictimFilter(creatureToken ?? { id: "", actor: creature }, marked);
    if (victims.length === 0) {
      ui.notifications.warn(game.i18n.localize("TRAIT_MENTAL.NEED_TARGETS"));
      return null;
    }
    await rollMentalVictims({ creature, ref, level, victims, creatureTokenId: String(creatureToken?.id ?? "") });
    return null;
  } catch (execError) {
    game.symbaroum.log("MM-5: Ausfuehrung", execError);
    return null;
  }
}

/* Proben fuer alle Opfer in EINEM Durchgang: [Wil<-Wil] Kreatur gegen
   Opfer (Sonderwiderstaende wie im Standardfluss), gelungene Probe der
   Kreatur = Symbol ueber die GM-Anwenden-Karte (gesammelt, eine Karte).
   Fesseln Novize/Adept tragen turnEnd (Ende des naechsten Zugs),
   Fesseln Meister und Verängstigen bleiben bis zur Abschuettel-Probe. */
export async function rollMentalVictims({ creature, ref, level, victims, creatureTokenId = "" }) {
  const cfg = MENTAL_TRAITS[ref];
  const status = CONFIG.statusEffects.find((e) => e.id === cfg.statusId);
  const rolls = [];
  const lines = [];
  beginGmCardCollection();
  try {
    for (const tokenDoc of victims) {
      const victimActor = tokenDoc?.actor ?? null;
      if (!victimActor) continue;
      const resMod = checkSpecialResistanceMod(victimActor.system?.combat?.damageReductions ?? [], "", ref);
      const probe = await baseRoll(creature, "resolute", victimActor, "resolute", resMod.favour, -1 * resMod.modifier, false);
      rolls.push(...(probe.rolls ?? []));
      const targetname = escapeHtml(tokenDoc.name ?? victimActor.name);
      const probeLine = game.i18n.format("TRAIT_MENTAL.LINE_PROBE", {
        targetname,
        roll: probe.diceResult,
        target: probe.diceTarget,
      });
      if (probe.hasSucceed) {
        lines.push(`<p>${probeLine} ${effectLine(ref, level, targetname)}${resMod.autoParams ? ` (${escapeHtml(resMod.autoParams)})` : ""}</p>`);
        if (status && !victimActor.hasCondition?.(cfg.statusId)) {
          await createModifyTokenChatButton([
            {
              tokenId: String(tokenDoc.id),
              addEffect: foundry.utils.duplicate(status),
              effectDuration: 1,
              ...(ref === "enthrall" && level < 3 ? { turnEnd: true } : {}),
              casterId: creature.id,
              abilityRef: ref,
              casterResolute: getAttributeValue(creature, "resolute"),
              casterName: creature.name,
              conditionData: mentalConditionData(creature, ref, level, creatureTokenId),
            },
          ]);
        }
      } else {
        const resistKey = ref === "terrify" ? "TRAIT_TERRIFY.CHAT_RESIST" : "TRAIT_ENTHRALL.CHAT_RESIST";
        lines.push(`<p>${probeLine} ${game.i18n.format(resistKey, { targetname })}</p>`);
      }
    }
  } finally {
    await flushGmCardCollection();
  }
  const title = `<h4>${game.i18n.format("TRAIT_MENTAL.SWEEP_TITLE", { trait: traitLabel(ref), creature: escapeHtml(creature.name) })}</h4>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
    content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}</div></div>`,
  });
  return lines.length;
}

/* -------------------------------------------------------------------------
   Zone (Muster MM-3-Kegel: Bereitkarte Ausloesen/Abbrechen)
   ------------------------------------------------------------------------- */

/* Kreiszone um die Kreatur anlegen (kein Platzierklick: Mittelpunkt
   ist die Kreatur), Opfer markieren, Bereitkarte posten. */
export async function placeMentalZone(creature, ref, level) {
  try {
    const scene = canvas?.scene;
    const actingToken = game.symbaroum.api.getActorToken(creature);
    const tokenDoc = actingToken?.document ?? actingToken;
    if (!scene || !tokenDoc) {
      ui.notifications.warn(game.i18n.localize("ERROR.NO_TOKEN_SELECTED"));
      return null;
    }
    const cfg = MENTAL_TRAITS[ref];
    const gridSize = Math.max(1, Math.round(scene.grid?.size ?? 0)) || 100;
    const center = tokenCenter(tokenDoc, gridSize);
    const fields = Number(game.symbaroum.config[cfg.radiusKey]) || (ref === "enthrall" ? 20 : 1.5);
    const cardName = game.i18n.format("AOE.REGION_NAME", { name: traitLabel(ref), user: creature.name });
    const [region] = await scene.createEmbeddedDocuments("Region", [
      {
        name: cardName,
        color: cfg.color,
        displayMeasurements: true,
        highlightMode: "coverage",
        visibility: CONST.REGION_VISIBILITY?.ALWAYS ?? 2,
        elevation: { bottom: Number(tokenDoc.elevation ?? 0) || 0, top: null },
        levels: [tokenDoc.level],
        hidden: tokenDoc.hidden,
        /* v1.1 (Rudolfs Testrunde v1): Gesang/Blick bzw. Schrei - nur
           geraeuschblockierende Waende beschneiden die Zone. */
        restriction: { enabled: true, type: "sound", priority: 0 },
        shapes: [{ type: "circle", x: center.x, y: center.y, rotation: 0, radius: fields * gridSize }],
        flags: { symbaroum: { mentalZone: { ref, actorId: String(creature.id), tokenId: String(tokenDoc.id) } } },
      },
    ]);
    if (!region) return null;
    const victims = mentalVictimFilter(tokenDoc, collectRegionTokens(region));
    if (victims.length === 0) {
      /* Karten-Sichtbarkeit Schritt 1: "keine Ziele" = Hinweis an SL + Besitzer. */
      await ChatMessage.create(applyCardAudience({
        speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
        content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${escapeHtml(cardName)}</h4><p>${game.i18n.localize("TRAIT_MENTAL.ZONE_NO_TARGETS")}</p></div></div>`,
      }, { kind: CARD_KIND.HINT, actor: creature }));
      try {
        await scene.deleteEmbeddedDocuments("Region", [region.id]);
      } catch (emptyCleanupError) {
        game.symbaroum.log("MM-5: Zone raeumen (leer)", emptyCleanupError);
      }
      return null;
    }
    let first = true;
    for (const victim of victims) {
      victim.object?.setTarget?.(true, { releaseOthers: first });
      first = false;
    }
    const state = encodeURIComponent(
      JSON.stringify({
        ref,
        level: Number(level),
        creatureActorUuid: String(creature.uuid ?? ""),
        creatureActorId: String(creature.id ?? ""),
        creatureTokenId: String(tokenDoc.id),
        sceneId: String(scene.id),
        regionId: String(region.id),
        victimIds: victims.map((t) => String(t.id)),
      })
    );
    const cardLine = `<div class="aoe-card-line"><i class="fas fa-draw-polygon"></i><b>${escapeHtml(cardName)}</b></div>`;
    const buttons = `<div class="aoe-card-buttons"><button type="button" class="aoe-zone-btn mental-zone-trigger" data-mental-state="${state}"><i class="fas fa-bolt"></i> ${game.i18n.localize(
      "AOE.BUTTON_TRIGGER"
    )}</button><button type="button" class="aoe-zone-btn aoe-zone-end mental-zone-cancel" data-mental-state="${state}"><i class="fas fa-times-circle"></i> ${game.i18n.localize(
      "AOE.BUTTON_ABORT"
    )}</button></div>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      /* v1.2: Zonenkarte nur fuer SL und Besitzer der Kreatur. */
      whisper: ownerWhisperIds(creature),
      content: `<div class="symbaroum chat aoe-card aoe-zone-card">${cardLine}${buttons}</div>`,
      flags: { symbaroum: { [MENTAL_ZONE_CARD_FLAG]: { regionId: String(region.id), sceneId: String(scene.id), name: String(cardName) } } },
    });
    return region;
  } catch (zoneError) {
    game.symbaroum.log("MM-5: Zone anlegen", zoneError);
    return null;
  }
}

/* Zone raeumen und Markierungen loesen (beide Tasten). */
async function clearMentalZone(scene, state) {
  try {
    const region = scene.regions?.get(String(state.regionId ?? "")) ?? null;
    if (region) await scene.deleteEmbeddedDocuments("Region", [region.id]);
  } catch (regionError) {
    game.symbaroum.log("MM-5: Zone raeumen", regionError);
  }
  for (const victimId of Array.isArray(state.victimIds) ? state.victimIds.map(String) : []) {
    try {
      scene.tokens?.get(victimId)?.object?.setTarget?.(false);
    } catch (targetError) {
      game.symbaroum.log("MM-5: Markierung loesen", targetError);
    }
  }
}

/* ABBRECHEN: Zone sofort weg, keine Probe (F1). */
export async function mentalZoneCancel(encodedState) {
  try {
    const state = JSON.parse(decodeURIComponent(encodedState));
    const scene = game.scenes?.get(String(state.sceneId ?? "")) ?? canvas?.scene;
    if (!scene) return;
    await clearMentalZone(scene, state);
    await settleFlaggedZoneCards(MENTAL_ZONE_CARD_FLAG, state.regionId, state.sceneId, game.i18n.localize("AOE.ABORT_MESSAGE"));
  } catch (cancelError) {
    game.symbaroum.log("MM-5: Zone abbrechen", cancelError);
  }
}

/* AUSLOESEN: Proben fuer die markierten Opfer (die SL darf die Auto-
   Markierung vorher aendern; ohne Markierung gelten die Opfer der
   Zone), danach Zone raeumen und Karte stilllegen (F1). */
export async function mentalZoneTrigger(encodedState) {
  try {
    const state = JSON.parse(decodeURIComponent(encodedState));
    const scene = game.scenes?.get(String(state.sceneId ?? "")) ?? canvas?.scene;
    if (!scene) return;
    const creature = mm3ResolveCreatureActor(state.creatureActorUuid, state.creatureActorId);
    if (!creature) return;
    const marked = Array.from(game.user?.targets ?? [])
      .map((t) => t?.document ?? t)
      .filter((t) => t?.actor && String(t.parent?.id ?? scene.id) === String(scene.id));
    const victims =
      marked.length > 0 ? marked : (state.victimIds ?? []).map((id) => scene.tokens?.get(String(id))).filter((t) => t?.actor);
    const creatureToken = scene.tokens?.get(String(state.creatureTokenId ?? "")) ?? { id: "", actor: creature };
    await rollMentalVictims({
      creature,
      ref: String(state.ref),
      level: Number(state.level) || 2,
      victims: mentalVictimFilter(creatureToken, victims),
      creatureTokenId: String(state.creatureTokenId ?? ""),
    });
    await clearMentalZone(scene, state);
    for (const target of marked) {
      try {
        target.object?.setTarget?.(false);
      } catch (releaseError) {
        game.symbaroum.log("MM-5: Markierung loesen", releaseError);
      }
    }
    await settleFlaggedZoneCards(MENTAL_ZONE_CARD_FLAG, state.regionId, state.sceneId, game.i18n.localize("AOE.END_MESSAGE"));
  } catch (triggerError) {
    game.symbaroum.log("MM-5: Zone ausloesen", triggerError);
  }
}

/* -------------------------------------------------------------------------
   Zugbeginn: Karte "kann nicht agieren" und Abschuettel-Probe
   ------------------------------------------------------------------------- */

/* Abschuettel-Probe [Wil<-Wil] des Opfers gegen die Kreatur. Erfolg
   loescht das Symbol; Fehlschlag haelt es (Fesseln Meister: Zug
   verloren). Laeuft am SL-Client (NSC, kein aktiver Besitzer) oder am
   Spieler-Client (Taste der Anfragekarte, eigener Aktor). */
export async function resolveMentalShake({ sceneId, tokenId, ref }) {
  try {
    const scene = game.scenes?.get(String(sceneId ?? "")) ?? canvas?.scene ?? null;
    const tokenDoc = scene?.tokens?.get(String(tokenId ?? "")) ?? null;
    const victimActor = tokenDoc?.actor ?? null;
    if (!victimActor) return false;
    const entry = mentalConditions(victimActor).find((e) => e.ref === String(ref));
    if (!entry || !mentalNeedsShake(entry)) return false;
    const targetname = escapeHtml(tokenDoc.name ?? victimActor.name);
    const creatureName = escapeHtml(entry.creatureName);
    let probe = null;
    if (entry.creature) {
      const resMod = checkSpecialResistanceMod(victimActor.system?.combat?.damageReductions ?? [], "", entry.ref);
      probe = await baseRoll(victimActor, "resolute", entry.creature, "resolute", -1 * resMod.favour, resMod.modifier, false);
    } else {
      /* Kreatur nicht mehr aufloesbar: Probe gegen den Willenskraft-
         Schnappschuss der Anwendung (flagData.resolute). */
      const roll = await new Roll("1d20").evaluate();
      const target = getAttributeValue(victimActor, "resolute") - (Number(entry.fd.resolute ?? 10) - 10);
      probe = { rolls: [roll], diceResult: Number(roll.total), diceTarget: target, hasSucceed: Number(roll.total) <= target };
    }
    const lines = [`<p>${game.i18n.format("TRAIT_MENTAL.LINE_SHAKE_PROBE", { targetname, creature: creatureName, roll: probe.diceResult, target: probe.diceTarget })}</p>`];
    if (probe.hasSucceed) {
      lines.push(`<p>${game.i18n.format(entry.ref === "terrify" ? "TRAIT_TERRIFY.SHAKE_SUCCESS" : "TRAIT_ENTHRALL.SHAKE_SUCCESS", { targetname })}</p>`);
      try {
        await entry.effect.delete();
      } catch (deleteError) {
        game.symbaroum.log("MM-5: Symbol nach Abschuetteln loeschen", deleteError);
      }
    } else if (entry.ref === "terrify") {
      lines.push(`<p>${game.i18n.format("TRAIT_TERRIFY.SHAKE_FAIL", { targetname })} ${effectLine("terrify", entry.level, targetname)}</p>`);
    } else {
      lines.push(`<p>${game.i18n.format("TRAIT_ENTHRALL.SHAKE_FAIL", { targetname })}</p>`);
    }
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
      rolls: probe.rolls?.length > 0 ? [createRollData(probe.rolls)] : undefined,
      content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${traitLabel(entry.ref)}</h4>${lines.join("")}</div></div>`,
    });
    return probe.hasSucceed === true;
  } catch (shakeError) {
    game.symbaroum.log("MM-5: Abschuettel-Probe", shakeError);
    return false;
  }
}

/* Anfragekarte an Besitzer + SL (Muster mm4PostBloodlustRequestCard). */
async function postMentalShakeCard(victimActor, tokenDoc, entry, owner) {
  const isTerrify = entry.ref === "terrify";
  const actorname = escapeHtml(tokenDoc?.name ?? victimActor.name);
  const creature = escapeHtml(entry.creatureName);
  const content = `<div class="symbaroum chat travel-day-card mental-shake-request"><div class="foreground"><h4>${game.i18n.localize(
    isTerrify ? "TRAIT_TERRIFY.CARD_SHAKE" : "TRAIT_ENTHRALL.CARD_SHAKE"
  )}</h4><p>${game.i18n.format(isTerrify ? "TRAIT_TERRIFY.SHAKE_REQUEST" : "TRAIT_ENTHRALL.SHAKE_REQUEST", {
    actorname,
    creature,
  })}</p><p><button type="button" class="travel-probe-button mental-shake" data-mental-scene="${escapeHtml(
    tokenDoc?.parent?.id ?? canvas?.scene?.id ?? ""
  )}" data-mental-token="${escapeHtml(tokenDoc?.id ?? "")}" data-mental-ref="${entry.ref}"><i class="fas fa-dice"></i> ${game.i18n.localize(
    isTerrify ? "TRAIT_TERRIFY.BUTTON_SHAKE" : "TRAIT_ENTHRALL.BUTTON_SHAKE"
  )}</button></p></div></div>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    whisper: [owner.id, game.user.id],
    content,
  });
}

/* Karte "kann nicht agieren" (F1: nur SC, gefluestert an Besitzer + SL). */
async function postCannotActCard(victimActor, tokenDoc, entry, owner) {
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    whisper: [owner.id, game.user.id],
    content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${traitLabel(entry.ref)}</h4><p>${game.i18n.format("TRAIT_ENTHRALL.CANNOT_ACT", {
      actorname: escapeHtml(tokenDoc?.name ?? victimActor.name),
      creature: escapeHtml(entry.creatureName),
    })}</p></div></div>`,
  });
}

/* Zugbeginn am Opfer (Kampf) bzw. Weltzeit-Takt (inCombat false):
   - Fesseln Novize/Adept: nur im Kampf die Karte "kann nicht agieren"
     an SC; das Symbol endet am Zugende (A34, ausserhalb des Kampfs
     ueber den Weltzeit-Ablauf a28WorldTimeExpiry).
   - Abschuettel-Faelle: SC mit aktivem Besitzer Anfragekarte, sonst
     automatische Probe am SL-Client. */
export async function mentalTurnStart(actor, tokenDoc, inCombat = true) {
  const entries = mentalConditions(actor);
  if (entries.length === 0) return 0;
  const owner = activePlayerOwner(actor);
  let handled = 0;
  for (const entry of entries) {
    if (!mentalNeedsShake(entry)) {
      if (inCombat && owner) {
        await postCannotActCard(actor, tokenDoc, entry, owner);
        handled++;
      }
      continue;
    }
    if (owner) {
      await postMentalShakeCard(actor, tokenDoc, entry, owner);
    } else {
      await resolveMentalShake({ sceneId: tokenDoc?.parent?.id ?? canvas?.scene?.id, tokenId: tokenDoc?.id, ref: entry.ref });
    }
    handled++;
  }
  return handled;
}

/* Fesseln Meister: jede Verletzung hebt den Bann auf (RAW). */
export async function mentalDamageBreak(actor) {
  const entry = mentalConditions(actor).find((e) => e.ref === "enthrall" && e.level >= 3);
  if (!entry) return false;
  try {
    await entry.effect.delete();
  } catch (deleteError) {
    game.symbaroum.log("MM-5: Bann nach Verletzung loeschen", deleteError);
    return false;
  }
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    content: `<div class="symbaroum chat ability"><div class="foreground"><h4>${traitLabel("enthrall")}</h4><p>${game.i18n.format(
      "TRAIT_ENTHRALL.DAMAGE_BREAK",
      { targetname: escapeHtml(actor.name) }
    )}</p></div></div>`,
  });
  return true;
}

/* Schadens-Erkennung im Muster mm4 (Zaehigkeit sinkt); verschachtelte
   und gepunktete Aenderungs-Schreibweise. */
export function toughnessDrop(actor, change) {
  const nested = change?.system?.health?.toughness?.value;
  const dotted = change?.["system.health.toughness.value"];
  const newValue = nested ?? dotted;
  if (newValue === undefined || newValue === null) return 0;
  const oldValue = Number(actor?.system?.health?.toughness?.value ?? 0);
  return Math.max(0, oldValue - Number(newValue));
}

/* Gehoert dieses Symbol zur Kreatur? UUID gewinnt (unverknuepfte Token
   teilen die Akteur-Id); Kreatur-Token-Id fuer geloeschte Token; die
   nackte Akteur-Id nur bei Alt-Symbolen ohne UUID. */
export function mentalEntryFromCaster(entry, casterActor, casterTokenId = "") {
  const fd = entry?.fd ?? {};
  const uuid = String(casterActor?.uuid ?? "");
  if (fd.casterUuid) {
    if (uuid && String(fd.casterUuid) === uuid) return true;
  } else if (casterActor?.id && String(fd.caster ?? "") === String(casterActor.id)) {
    return true;
  }
  return !!casterTokenId && !!fd.casterTokenId && String(fd.casterTokenId) === String(casterTokenId);
}

/* v1.1 (Rudolfs Testrunde v1, 8.2): Stirbt die Kreatur oder verschwindet
   ihr Token aus der Szene, fallen Verängstigen und Fesseln bei allen
   ihren Opfern ab (Weltakteure plus Token der Szenen, Muster
   mm4TranceDeathCleanup). Rueckgabe: Anzahl geloeschter Symbole. */
export async function releaseMentalVictims(casterActor, casterTokenId = "") {
  const holders = new Set(game.actors ?? []);
  for (const scene of game.scenes ?? []) {
    for (const tokenDoc of scene.tokens ?? []) {
      if (tokenDoc?.actor) holders.add(tokenDoc.actor);
    }
  }
  for (const tokenDoc of canvas?.scene?.tokens ?? []) {
    if (tokenDoc?.actor) holders.add(tokenDoc.actor);
  }
  let released = 0;
  for (const holder of holders) {
    for (const entry of mentalConditions(holder)) {
      if (!mentalEntryFromCaster(entry, casterActor, casterTokenId)) continue;
      try {
        await entry.effect.delete();
        released++;
      } catch (releaseError) {
        game.symbaroum.log("MM-5: Symbol nach Ende der Kreatur loeschen", releaseError);
      }
    }
  }
  return released;
}

/* -------------------------------------------------------------------------
   Hooks (Registrierung aus hooks.js, Muster registerMm4Hooks)
   ------------------------------------------------------------------------- */

export function registerTraitMentalHooks() {
  const sweepSeen = new Set();

  /* Weltzeit-Marke (DOPPEL-TAKT, Muster mm2TurnWorldTimeMark):
     0 = noch nie initialisiert, Initialisierung OHNE Tick. */
  Hooks.once("init", () => {
    game.settings.register("symbaroum", "mentalTurnWorldTimeMark", {
      name: "MM5 world-time turn mark",
      hint: "Technical marker (world-time round mark) for the MM5 turn-start sweep.",
      scope: "world",
      type: Number,
      default: 0,
      config: false,
    });
  });
  Hooks.once("ready", () => {
    try {
      if (!game.user?.isActiveGM) return;
      const initMark = worldTimeRoundIndex(game.time?.worldTime ?? 0);
      if (initMark !== null && initMark > 0 && !(Number(game.settings.get("symbaroum", "mentalTurnWorldTimeMark")) || 0)) {
        game.settings.set("symbaroum", "mentalTurnWorldTimeMark", initMark);
      }
    } catch (markError) {
      game.symbaroum.log("MM-5: Weltzeit-Marke initialisieren", markError);
    }
  });

  /* Kampf-Takt: Zugbeginn des Opfers, dedup je Kampf/Runde/Zug. */
  Hooks.on("updateCombat", async (combat, changed) => {
    try {
      if (!game.user?.isActiveGM) return;
      if (!("turn" in (changed ?? {})) && !("round" in (changed ?? {}))) return;
      const combatant = combat?.combatant;
      const actor = combatant?.actor ?? null;
      if (!actor) return;
      const guardKey = `${combat?.id ?? ""}:${combat?.round ?? 0}:${combat?.turn ?? 0}:${actor.id}`;
      if (sweepSeen.has(guardKey)) return;
      sweepSeen.add(guardKey);
      await mentalTurnStart(actor, combatant?.token ?? null, true);
    } catch (combatError) {
      game.symbaroum.log("MM-5: updateCombat", combatError);
    }
  });

  /* Weltzeit-Takt ausserhalb des Kampfs: ein Sweep je Marken-
     Voranschritt, Rueckwaerts-Klemme, stiller Ruecktritt im Kampf
     (der Zugbeginn bedient die Opfer). */
  Hooks.on("updateWorldTime", async (worldTime) => {
    try {
      if (!game.user?.isActiveGM) return;
      const mark = worldTimeRoundIndex(worldTime);
      if (mark === null) return;
      const last = Number(game.settings.get("symbaroum", "mentalTurnWorldTimeMark")) || 0;
      if (mark < last) {
        await game.settings.set("symbaroum", "mentalTurnWorldTimeMark", mark);
        return;
      }
      if (mark === last) return;
      if (game.combat?.active) return;
      await game.settings.set("symbaroum", "mentalTurnWorldTimeMark", mark);
      for (const tokenDoc of canvas?.scene?.tokens ?? []) {
        if (!tokenDoc?.actor) continue;
        await mentalTurnStart(tokenDoc.actor, tokenDoc, false);
      }
    } catch (worldTimeError) {
      game.symbaroum.log("MM-5: Weltzeit-Takt", worldTimeError);
    }
  });

  /* Fesseln Meister: Verletzung erkennen (am aendernden Client, der
     das Opfer schreiben darf) und nach dem Update den Bann loesen. */
  Hooks.on("preUpdateActor", (actor, change, options) => {
    try {
      if (toughnessDrop(actor, change) <= 0) return;
      if (!mentalConditions(actor).some((e) => e.ref === "enthrall" && e.level >= 3)) return;
      if (options) options.mentalEnthrallBreak = true;
    } catch (preUpdateError) {
      game.symbaroum.log("MM-5: Verletzung erkennen", preUpdateError);
    }
  });
  Hooks.on("updateActor", async (actor, _change, options, userId) => {
    try {
      if (!options?.mentalEnthrallBreak || userId !== game.user?.id) return;
      await mentalDamageBreak(actor);
    } catch (updateError) {
      game.symbaroum.log("MM-5: Bann nach Verletzung", updateError);
    }
  });

  /* v1.1: Tod der Kreatur (Tot-Status ueber Akteur-Update oder neuen
     Tot-Effekt) und Verschwinden ihres Tokens aus der Szene raeumen
     die Opfer-Symbole (nur aktive SL). */
  const releaseIfDead = async (actor) => {
    if (!game.user?.isActiveGM || !actor?.statuses?.has?.("dead")) return;
    if (getActorAbilityLevel(actor, "terrify") < 1 && getActorAbilityLevel(actor, "enthrall") < 1) return;
    await releaseMentalVictims(actor, String(actor.token?.id ?? ""));
  };
  Hooks.on("updateActor", async (actor) => {
    try {
      await releaseIfDead(actor);
    } catch (deathError) {
      game.symbaroum.log("MM-5: Tod der Kreatur", deathError);
    }
  });
  Hooks.on("createActiveEffect", async (effect) => {
    try {
      if (!effect?.statuses?.has?.("dead")) return;
      const actor = effect.parent;
      if (actor?.documentName !== "Actor") return;
      await releaseIfDead(actor);
    } catch (deathEffectError) {
      game.symbaroum.log("MM-5: Tot-Effekt der Kreatur", deathEffectError);
    }
  });
  Hooks.on("deleteToken", async (tokenDoc) => {
    try {
      if (!game.user?.isActiveGM) return;
      const actor = tokenDoc?.actor ?? null;
      if (!actor) return;
      if (getActorAbilityLevel(actor, "terrify") < 1 && getActorAbilityLevel(actor, "enthrall") < 1) return;
      /* Verknuepfter Akteur mit weiterem Token in der Szene: bleibt da. */
      const stillThere = [...(tokenDoc.parent?.tokens ?? [])].some(
        (other) => other?.id !== tokenDoc.id && other?.actorLink && String(other.actor?.id ?? "") === String(actor.id) && tokenDoc.actorLink
      );
      if (stillThere) return;
      await releaseMentalVictims(actor, String(tokenDoc.id));
    } catch (tokenError) {
      game.symbaroum.log("MM-5: Token der Kreatur entfernt", tokenError);
    }
  });

  /* Karten-Tasten: Zone Ausloesen/Abbrechen (SL), Abschuetteln
     (Besitzer des Opfers oder SL; Karte verschwindet danach). */
  Hooks.on("renderChatMessageHTML", (message, html) => {
    try {
      for (const btn of html?.querySelectorAll?.("button.mental-zone-trigger, button.mental-zone-cancel") ?? []) {
        btn.addEventListener("click", async (event) => {
          event.preventDefault();
          if (!game.user?.isGM) {
            ui.notifications.warn(game.i18n.localize("TRAIT_MENTAL.NOTIFY_GM_ONLY"));
            return;
          }
          if (btn.disabled) return;
          btn.disabled = true;
          const wrap = btn.closest(".aoe-card-buttons");
          if (wrap) wrap.style.display = "none";
          if (btn.classList.contains("mental-zone-trigger")) await mentalZoneTrigger(btn.dataset.mentalState);
          else await mentalZoneCancel(btn.dataset.mentalState);
        });
      }
      const shakeButton = html?.querySelector?.("button.mental-shake");
      if (shakeButton) {
        shakeButton.addEventListener("click", async (event) => {
          event.preventDefault();
          if (shakeButton.disabled) return;
          shakeButton.disabled = true;
          await resolveMentalShake({
            sceneId: shakeButton.dataset.mentalScene,
            tokenId: shakeButton.dataset.mentalToken,
            ref: shakeButton.dataset.mentalRef,
          });
          try {
            await deleteRequestCard(message);
          } catch (deleteError) {
            game.symbaroum.log("MM-5: Anfragekarte loeschen", deleteError);
          }
        });
      }
    } catch (renderError) {
      game.symbaroum.log("MM-5: renderChatMessageHTML", renderError);
    }
  });
}
