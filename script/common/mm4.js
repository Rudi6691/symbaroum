/* =========================================================================
   MM-PAKET 4 "TOD & REAKTION" v1.1 (Rudolfs Bau-Freigabe 10.12.2026,
   Auswahlrunde F1-F10 festgezogen; v1.1-Umbau nach Rudolfs Testrunde
   v1, Wurzelbefunde P3/P9a/P10): Todeskampf (deathstruggle,
   Reaktion auf den toedlichen Treffer), Raechender Nachfolger
   (avengingsuccessor, Erinnerungs-Karte im Moment des Todes) und
   Blutrausch (bloodlust, aktives Merkmal, Bezaubern+Beissen als
   EINE Kampfaktion, [Wil<-Wil], Trance-Chip, Runden-Drain).
   Konventionen (AGENTS.md 5+7): alle Maschinen in DIESER Paketdatei,
   item.js/hooks.js/dialog.js nur duenne Dispatcher, MM-3-Maschinen
   wiederverwenden statt kopieren (baseRoll + createRollData +
   createModifyTokenChatButton aus roll.js, Grabkaelte-Kartenmuster,
   mm3ResolveCreatureActor, Chebyshev-Radius-Konvention aus der
   thornCloak-Kette, Konzentrationsmuster fuer den Trance-Bruch).
   Kommentare umlautfrei (Abschnitt 5).
   ========================================================================= */
import { tokenCenter, deleteRequestCard } from "./helpers.js";
import {
  baseRoll,
  createModifyTokenChatButton,
  createRollData,
  getAttributeValue,
} from "./roll.js";
import {
  isObjectActor,
  getActorAbilityLevel,
  standardPowerResult,
} from "./item.js";
import {
  mm3ResolveCreatureActor,
  mm3GraveColdZoneCleanup,
  MM3_AURA_ZONE_FLAG,
} from "./mm3.js";

/* -------------------------------------------------------------------------
   Gemeinsame Helfer
   ------------------------------------------------------------------------- */

/* Token-Zentrum: S1 Helfer-Basis (11.12.2026), Weiterleitung auf
   helpers.js tokenCenter (Core TokenDocument#getCenterPoint, mit
   Rastergroesse; vorher x + width/2 ohne Raster, offener Befund). */
function mm4TokenCenter(tokenDoc) {
  return tokenCenter(tokenDoc);
}

/* Zellengroesse der aktiven Szene (V12/V14-Fallbackkette, Muster
   thornCloakTokenCenter in item.js). */
function mm4GridCell() {
  const grid = canvas?.grid;
  return grid?.sizeX ?? grid?.w ?? grid?.size ?? 100;
}

/* Token des Akteurs suchen: bevorzugt in der aktuell offenen Szene,
   sonst ueber alle Szenen. */
function mm4FindActorToken(actor) {
  const actorId = String(actor?.id ?? "");
  if (!actorId) return null;
  const scenes = [canvas?.scene, ...(game.scenes ?? [])].filter(Boolean);
  for (const scene of scenes) {
    const tokenDoc = (scene.tokens ?? []).find(
      (t) => String(t.actor?.id ?? "") === actorId
    );
    if (tokenDoc) return tokenDoc;
  }
  return null;
}

/* Nahkampfreichweite des Todeskampfs (F1): alle Kreaturen-Token im
   Radius um das Zentrum des sterbenden Akteurs, Chebyshev <= 1,5
   Zellen (= 1 Feld). Egorestriktion "keine eigenen Leute" nach der
   thornCloak-v1.7-Konvention (v1.1, Rudolfs Testrunde v1 P3): nur
   GLEICHE nicht-neutrale Disposition zaehlt als eigener Trupp,
   NEUTRALE (Standard-Einstellung) sind immer dabei - der v1-Gleich-
   heits-Skip warf bei Neutral/Neutral JEDES Ziel raus. Spieler sind
   zulaessige Ziele (der Angreifer des Todeskampfs ist im Spiel fast
   immer ein SC), Objekt-Aktoren (isObjectActor) und Tote bleiben
   draussen.
   Export nur fuer die Verhaltens-Spec mm4-behavior.spec.mjs (Option B,
   10.12.2026), Logik unveraendert. */
export function mm4MeleeEnemies(scene, tokenDoc) {
  if (!scene || !tokenDoc) return [];
  const origin = mm4TokenCenter(tokenDoc);
  const radius =
    Number(game.symbaroum?.config?.MM4_DEATH_RADIUS_FIELDS ?? 1.5) * mm4GridCell();
  const myDisposition = Number(tokenDoc?.disposition ?? 0);
  const result = [];
  for (const other of scene.tokens ?? []) {
    if (!other?.actor) continue;
    if (String(other.actor.id) === String(tokenDoc.actor?.id)) continue;
    const otherDisposition = Number(other.disposition ?? 0);
    if (otherDisposition !== 0 && otherDisposition === myDisposition) continue;
    if (isObjectActor(other.actor)) continue;
    if (other.actor?.statuses?.has?.("dead")) continue;
    const center = mm4TokenCenter(other);
    const distance = Math.max(
      Math.abs(center.x - origin.x),
      Math.abs(center.y - origin.y)
    );
    if (distance <= radius) result.push(other);
  }
  return result;
}

/* Waffe des sterbenden Akteurs fuer den letzten Angriff: erste
   Waffe aus system.weapons, "unarmed" faellt auf die erste zurueck
   (Muster Swift-FA-Kette in hooks.js). Liefert null, wenn der Aktor
   gar keine Waffen kennt. Export nur fuer die Verhaltens-Spec
   (Option B, 10.12.2026), Logik unveraendert. */
export function mm4DeathWeapon(actor) {
  const weapons = actor?.system?.weapons ?? [];
  const weapon =
    weapons.find((w) => w?.id && w.id !== "unarmed") ?? weapons[0] ?? null;
  return weapon;
}

/* -------------------------------------------------------------------------
   Todeskampf (F1-F4): GM-Karte beim toedlichen Treffer, Ausloeser je
   Stufe, ERST Angriff, DANN MM-3-Raeumung (Hold-Gate in mm3.js).
   ------------------------------------------------------------------------- */

async function mm4DeathStruggleCard(actor, killer) {
  try {
    const level = getActorAbilityLevel(actor, "deathstruggle");
    if (level < 1) return false;
    const scene = canvas?.scene;
    const tokenDoc = mm4FindActorToken(actor);
    const enemies = mm4MeleeEnemies(scene, tokenDoc);
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.DEATHSTRUGGLE")}</h4>`;
    /* Niemand in Reichweite: Merkmal verpufft (F1), Karte nur als
       Hinweis, keine Buttons. */
    if (enemies.length === 0) {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({
          alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
        }),
        content: `<div class="symbaroum chat ability"><div class="foreground">${title}<p>${game.i18n.format(
          "TRAIT_DEATHSTRUGGLE.CHAT_EMPTY",
          { name: actor.name }
        )}</p></div></div>`,
      });
      return false;
    }
    let pick = null;
    let lines = "";
    let buttonLabel = "";
    if (level === 1) {
      /* Novize (F2): Angreifer bevorzugt, sonst Zufall; Ziel wird
         sofort MARKIERT, damit getTarget("defense") es im Waffen-
         dialog vorfindet. */
      const killerToken = killer
        ? enemies.find(
            (e) => String(e.actor?.id ?? "") === String(killer.actorId ?? "")
          )
        : null;
      const chosen =
        killerToken ?? enemies[Math.floor(Math.random() * enemies.length)];
      pick = { tokenId: chosen.id, name: chosen.name };
      try {
        chosen.object?.setTarget(true, { releaseOthers: true });
      } catch (targetError) {
        game.symbaroum.log("MM-4: Todeskampf-Ziel markieren", targetError);
      }
      lines = game.i18n.format("TRAIT_DEATHSTRUGGLE.NOVICE_LINE", {
        name: actor.name,
        targetname: chosen.name,
      });
      buttonLabel = game.i18n.format("TRAIT_DEATHSTRUGGLE.BUTTON_NOVICE", {
        targetname: chosen.name,
      });
    } else if (level === 2) {
      /* Adept (F2): VOLLE Kampfaktion - aktive Faehigkeiten/Kraefte/
         Merkmale nutzbar, GM markiert das Ziel selbst, wir oeffnen
         nur den Waffendialog ohne Freier-Angriff-Preset. */
      lines = game.i18n.format("TRAIT_DEATHSTRUGGLE.ADEPT_LINE", {
        name: actor.name,
      });
      buttonLabel = game.i18n.localize("TRAIT_DEATHSTRUGGLE.BUTTON_ADEPT");
    } else {
      /* Meister (F2): bis zu 5 markierte Ziele im Radius, je Ziel
         EIN normaler Angriffsdialog in Sequenz. */
      lines = game.i18n.format("TRAIT_DEATHSTRUGGLE.MASTER_LINE", {
        name: actor.name,
      });
      buttonLabel = game.i18n.localize("TRAIT_DEATHSTRUGGLE.BUTTON_MASTER");
    }
    const mode = level === 1 ? "novice" : level === 2 ? "adept" : "master";
    const content = `<div class="symbaroum chat ability"><div class="foreground">${title}<p>${lines}</p><p><button type="button" class="travel-probe-button mm4-death-attack" data-mode="${mode}"><i class="fas fa-fist-raised"></i> ${buttonLabel}</button></p></div></div>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({
        alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
      }),
      content,
      flags: {
        symbaroum: {
          mm4DeathStruggle: {
            tokenId: tokenDoc?.id ?? null,
            actorId: String(actor.id),
            actorName: actor.name,
            level,
            pick,
            killer: killer ?? null,
          },
        },
      },
    });
    return true;
  } catch (cardError) {
    game.symbaroum.log("MM-4: Todeskampf-Karte", cardError);
    return false;
  }
}

/* Ausloeser der Karte (GM-Klick): Novize = Freier Angriff gegen das
   markierte Ziel (FA-Box vorangehakt, Preset mm4DeathFA, Muster
   mm2SwiftFA), Adept = normale Angriffsabwicklung gegen das aktuelle
   Ziel, Meister = Sequenzschleife ueber die markierten Radius-Ziele
   (max. 5). Danach Karte loeschen und die MM-3-Raeumung freigeben
   (F4). */
async function mm4DeathStruggleResolve(message, button) {
  try {
    const flag =
      message?.flags?.symbaroum?.mm4DeathStruggle ??
      (await message?.getFlag?.("symbaroum", "mm4DeathStruggle")) ??
      null;
    if (!flag) return;
    const actor = game.actors?.get(String(flag.actorId ?? "")) ?? null;
    if (!actor) return;
    const weapon = mm4DeathWeapon(actor);
    if (!weapon) {
      ui.notifications.warn(
        game.i18n.format("TRAIT_DEATHSTRUGGLE.NO_WEAPON", { name: actor.name })
      );
      return;
    }
    const scene = canvas?.scene;
    if (flag.level === 1 && flag.pick?.tokenId) {
      const tokenDoc = scene?.tokens?.get(String(flag.pick.tokenId));
      try {
        tokenDoc?.object?.setTarget(true, { releaseOthers: true });
      } catch (targetError) {
        game.symbaroum.log("MM-4: Todeskampf-Ziel nachmarkieren", targetError);
      }
      await actor.enhancedAttackRoll(weapon, {
        mm4DeathFA: true,
        isDeathStruggleAttack: true,
      });
    } else if (flag.level === 2) {
      const marked = Array.from(game.user?.targets ?? []);
      if (marked.length === 0) {
        ui.notifications.warn(
          game.i18n.localize("TRAIT_DEATHSTRUGGLE.NEED_TARGETS")
        );
        return;
      }
      await actor.enhancedAttackRoll(weapon, { isDeathStruggleAttack: true });
    } else if (flag.level === 3) {
      const tokenDoc = mm4FindActorToken(actor);
      const enemies = mm4MeleeEnemies(scene, tokenDoc);
      const markedIds = new Set(
        Array.from(game.user?.targets ?? []).map((t) => String(t.id ?? ""))
      );
      const targets = enemies
        .filter((e) => markedIds.has(String(e.id)))
        .slice(0, 5);
      if (targets.length === 0) {
        ui.notifications.warn(
          game.i18n.localize("TRAIT_DEATHSTRUGGLE.NEED_TARGETS")
        );
        return;
      }
      /* 6a (Rudolfs Testrunde v1.1 Idee, Freigabe 12.12.): DsN-Skip
         fuer die Sequenz - ALLE Wuerfe der Meister-Sequenz laufen
         ohne 3D-Animation (bis zu 5 Angriffsdialoge mit je Angriffs-
         und Schadenswuerfen waeren reine Wartezeit; Rudolfs Ent-
         scheidung: alle Sequenzwuerfe, nicht erst ab dem zweiten).
         Mechanik: solange die Sequenzmarke steht, setzt der
         preCreateChatMessage-Hook in hooks.js das Message-Flag
         "dice-so-nice.skip" auf jede Wurfkarte (DsN 6.4.x liest es
         und unterdrueckt die Animation, Dev-Vault-Notiz "DSN - Dice
         So Nice"); Setting diceSoNiceSkipSequences (client, Default
         an) + Feature-Gate game.dice3d, ohne DsN stiller No-op.
         finally stellt den vorherigen Zustand wieder her (auch bei
         Abbruch). Novize/Adept (Einzelangriff) bleiben unberuehrt. */
      const prevDsnSkip = game.symbaroum.mm4DsnSequenceSkip ?? false;
      game.symbaroum.mm4DsnSequenceSkip = true;
      try {
        for (const target of targets) {
          try {
            target.object?.setTarget(true, { releaseOthers: true });
          } catch (targetError) {
            game.symbaroum.log("MM-4: Meister-Ziel markieren", targetError);
          }
          await actor.enhancedAttackRoll(weapon, {
            isDeathStruggleAttack: true,
          });
        }
      } finally {
        game.symbaroum.mm4DsnSequenceSkip = prevDsnSkip;
      }
    }
    /* Karte erledigt: loeschen und Raeumung freigeben (F4). */
    await mm4DeathHoldRelease(actor);
    try {
      await message.delete();
    } catch (deleteError) {
      game.symbaroum.log("MM-4: Todeskampf-Karte loeschen", deleteError);
    }
  } catch (resolveError) {
    game.symbaroum.log("MM-4: Todeskampf ausloesen", resolveError);
  }
}

/* Release des MM-3-Raeumungs-Holds (F4): raeumt die Aura-Regionen
   des Verstorbenen mit derselben Maschine wie der mm3-Dead-Hook
   (kein neuer Aufraeumcode) und nimmt den Hold zurueck. */
export async function mm4DeathHoldRelease(actor) {
  try {
    game.symbaroum.mm4DeathHold = null;
    if (!actor?.id) return;
    for (const scene of game.scenes ?? []) {
      const stale = [...(scene.regions ?? [])].filter((r) => {
        const zf = r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG];
        return zf && String(zf.actorId ?? "") === String(actor.id);
      });
      if (stale.length === 0) continue;
      const hadGraveCold = stale.some(
        (r) =>
          String(r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG]?.kind ?? "") ===
          "gravelycold"
      );
      try {
        await scene.deleteEmbeddedDocuments("Region", stale.map((r) => r.id));
      } catch (regionDeleteError) {
        game.symbaroum.log(
          "MM-4: Hold-Release raeumt Regionen",
          regionDeleteError
        );
      }
      if (hadGraveCold) {
        try {
          await mm3GraveColdZoneCleanup(scene);
        } catch (graveColdError) {
          game.symbaroum.log(
            "MM-4: Hold-Release raeumt Grabeskaelte",
            graveColdError
          );
        }
      }
    }
  } catch (releaseError) {
    game.symbaroum.log("MM-4: Hold-Release", releaseError);
  }
}

/* -------------------------------------------------------------------------
   Raechender Nachfolger (F5): NUR Erinnerungs-Karte, Anzahl je Stufe
   und Widerstands-Vorgabe als Anzeige, Art der Raecher bleibt SL-
   Sache, kein Spawn-Helper.
   ------------------------------------------------------------------------- */
async function mm4AvengerCard(actor) {
  try {
    const level = getActorAbilityLevel(actor, "avengingsuccessor");
    if (level < 1) return false;
    const count = Number(
      game.symbaroum?.config?.MM4_AVENGER_COUNT?.[level] ?? 0
    );
    const resolute = getAttributeValue(actor, "resolute");
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.AVENGINGSUCCESSOR")}</h4>`;
    const content = `<div class="symbaroum chat ability"><div class="foreground">${title}<p>${game.i18n.format(
      "TRAIT_AVENGINGSUCCESSOR.LINE_COUNT",
      { name: actor.name, count }
    )}</p><p>${game.i18n.format("TRAIT_AVENGINGSUCCESSOR.LINE_RESIST", {
      name: actor.name,
      resolute,
    })}</p><p><em>${game.i18n.localize(
      "TRAIT_AVENGINGSUCCESSOR.LINE_SL"
    )}</em></p></div></div>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({
        alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
      }),
      content,
    });
    return true;
  } catch (avengerError) {
    game.symbaroum.log("MM-4: Raecher-Karte", avengerError);
    return false;
  }
}

/* -------------------------------------------------------------------------
   Blutrausch (F6-F8), v1.1 nach Rudolfs Testrunde v1: Aktivierung
   ueber den STANDARD-Merkmals-Wurffluss (traitSetupBloodlust in
   item.js: getTarget/targetMandatory, CASTING_RES [Wil<-Wil]), Wurf-
   dialog mit Modifikator- und Gunst-Block, bei Erfolg Trance-Chip
   (statusloser ActiveEffect), Aufrechterhaltung am OPFER-Zugbeginn
   (NSC auto, SC Widerstands-Taste), Drain 2/2/3 (ignoriert Ruestung),
   Heiltransfer ab Adept, Trance-Bruch ueber Schaden AN DER KREATUR
   [Willenskraft der Kreatur - Schaden] (Konzentrationsmuster).
   ------------------------------------------------------------------------- */

/* Bestehenden Trance-Chip des Akteurs finden (Muster mm3ImmunityChip:
   nur statuslose Chips mit flagData.mm4Trance zaehlen). */
export function mm4TranceChip(actor) {
  for (const effect of actor?.effects ?? []) {
    if ((effect?.statuses?.size ?? 0) > 0) continue;
    const fd =
      effect?.getFlag?.("symbaroum", "flagData") ?? effect?.flagData ?? null;
    if (fd?.mm4Trance) return { effect, fd };
  }
  return null;
}

async function mm4CreateTranceChip(
  victimActor,
  victimToken,
  creature,
  level,
  scene
) {
  try {
    const existing = mm4TranceChip(victimActor);
    if (existing) await existing.effect.delete();
    await ActiveEffect.create(
      {
        /* v1.1 (Rudolfs Testrunde v1, P9a): Wortanfangs-Schreib-
           weisung wie der mm3-Immun-Chip, KEIN toUpperCase(). */
        name: game.i18n.localize("TRAIT_BLOODLUST.TRANCE_CHIP"),
        img: "icons/svg/blood.svg",
        statuses: [],
        flags: {
          symbaroum: {
            flagData: {
              mm4Trance: {
                sceneId: String(scene?.id ?? ""),
                victimTokenId: String(victimToken?.id ?? ""),
                creatureActorUuid: creature?.uuid ?? null,
                creatureActorId: creature?.id ? String(creature.id) : null,
                creatureTokenId: String(mm4FindActorToken(creature)?.id ?? ""),
                creatureName: creature?.name ?? "",
                level: Number(level ?? 1),
              },
              /* v1.2 (Rudolfs Testrunde v1.1, 8a(c)): Bruch-Hinweis
                 am Chip, Vorlage ist der mm2Liberate-"Befreiung"-
                 Chip am bind - der Effekte-Tab kuratiert ihn GENERISCH
                 als KV-Zeile. v1.2.1 (Rudolfs Testrunde v1.2, Punkte
                 3+4): NUR Novize/Adept tragen liberate, mit der Wirkers-
                 Willenskraft als ZIELZAHL in der Notation (Snapshot
                 bei Chip-Anlage, Muster Befreiung "Staerke<-Scharfsinn
                 13"; {value}-Token ersetzt der Tab); MEISTER traegt
                 GAR KEIN liberate mehr (RAW: "Das Opfer kann die
                 Trance nicht brechen" - ein Bruch-Hinweis waere ir-
                 refuehrend; Schaden an der Kreatur bleibt ueber die
                 Bruch-Maschine erreichbar, s. mm4ResolveBloodlustBreak). */
              ...(Number(level ?? 1) < 3
                ? {
                    liberate: {
                      labelKey: "TRAIT_BLOODLUST.CHIP_BREAK_LABEL",
                      textKey: "TRAIT_BLOODLUST.CHIP_BREAK_PROBE",
                      value: getAttributeValue(creature, "resolute"),
                    },
                  }
                : {}),
            },
          },
        },
      },
      { parent: victimActor }
    );
  } catch (chipError) {
    game.symbaroum.log("MM-4: Trance-Chip anlegen", chipError);
  }
}

/* Aktivierung v1.1 (Rudolfs Testrunde v1, P9a b+d): Der Kachel-Klick
   laeuft ueber den STANDARD-Merkmals-Wurffluss (traitSetupBloodlust
   in item.js: getTarget/targetMandatory, CASTING_RES [Wil<-Wil]),
   der Wurfedialog oeffnet mit Modifikator- und Gunst-Block und die
   Standard-Kette zeigt die Widerstandszeile (formatRollString).
   Diese Result-Funktion (Muster blackbreathChainResult) legt nur
   bei Probeerfolg den Trance-Chip, formatiert die Erfolgszeile mit
   der Drain-Anzahl vor (namesForText kennt nur {actorname}/
   {targetname}) und uebergibt dann an die Standard-Ergebniskarte. */
export async function mm4BloodlustResult(rollData, functionStuff) {
  try {
    const actor = functionStuff?.actor ?? null;
    const victimActor = functionStuff?.targetData?.actor ?? null;
    const succeeded = Array.isArray(rollData)
      ? rollData[0]?.trueActorSucceeded === true
      : true;
    if (succeeded && actor && victimActor) {
      const level = getActorAbilityLevel(actor, "bloodlust");
      if (level >= 1) {
        const scene = canvas?.scene ?? null;
        const victimToken =
          functionStuff?.targetData?.token?.document ??
          mm4FindActorToken(victimActor) ??
          null;
        await mm4CreateTranceChip(victimActor, victimToken, actor, level, scene);
        functionStuff.resultTextSuccess = game.i18n.format(
          "TRAIT_BLOODLUST.CHAT_TRANCE",
          {
            targetname: victimActor.name,
            creature: actor.name,
            count: Number(
              game.symbaroum?.config?.MM4_BLOODLUST_DRAIN?.[level] ?? 2
            ),
          }
        );
      }
    }
    return await standardPowerResult(rollData, functionStuff);
  } catch (resultError) {
    game.symbaroum.log("MM-4: Blutrausch-Ergebnis", resultError);
    return null;
  }
}

/* Aufrechterhaltung am Opfer-Zugbeginn (F7): vergleichende [Wil<-Wil];
   Erfolg der Kreatur = Drain (ruestungslos, direkte Zaehigkeit, Heil
   ab Adept in gleicher Hoehe, Meister heilt ebenso), Erfolg des
   Opfers = Trance endet. viaPlayer (SC-Opfer-Klick auf die Wider-
   stands-Taste): Opfer-Schaden direkt (eigener Aktor), Kreatur-
   Heilung als GM-Anwenden-Karte; auto (NSC-Opfer): alles ueber die
   GM-Anwenden-Karte (Muster Grabkaelte-Sweep). */
export async function mm4ResolveBloodlustMaintain({
  sceneId,
  tokenId,
  creatureActorUuid,
  creatureActorId,
  level,
  viaPlayer,
}) {
  try {
    const scene = game.scenes?.get(String(sceneId ?? "")) ?? canvas?.scene ?? null;
    const tokenDoc = scene?.tokens?.get(String(tokenId ?? "")) ?? null;
    const victimActor = tokenDoc?.actor ?? null;
    if (!victimActor) return false;
    const chip = mm4TranceChip(victimActor);
    if (!chip) return false;
    const trance = chip.fd.mm4Trance ?? {};
    const creature = mm3ResolveCreatureActor(
      trance.creatureActorUuid ?? creatureActorUuid,
      trance.creatureActorId ?? creatureActorId
    );
    if (!creature) return false;
    const tranceLevel = Number(trance.level ?? level ?? 1);
    /* v1.2 RAW-Fix (Rudolfs Freigabe 12.12., Testrunde v1.1): Der
       Meister-Text kennt KEINE Runden-Widerstandsprobe mehr ("Das
       Opfer kann die Trance nicht brechen; dazu muesste es dem
       blutsaugenden Wesen Schaden zufuegen [Willenskraft - Schaden]",
       Vault Blutrausch.md) - die Trance haelt bei Meister WURFLOS,
       der Drain laeuft automatisch (Karte OHNE Probenzeile), die
       Widerstands-Anfragekarte entfaellt (mm4BloodlustTurnTick).
       Novize/Adept bleiben unveraendert vergleichend [Wil<-Wil].
       Der Schaden an der Kreatur bricht die Trance weiter je Stufe
       (mm4ResolveBloodlustBreak, unberuehrt). */
    const isMaster = tranceLevel >= 3;
    const probe = isMaster
      ? null
      : await baseRoll(
          creature,
          "resolute",
          victimActor,
          "resolute",
          0,
          0,
          false
        );
    const rolls = probe ? [...(probe.rolls ?? [])] : [];
    const lines = [];
    const actions = [];
    if (isMaster || probe.hasSucceed) {
      const drain = Number(
        game.symbaroum?.config?.MM4_BLOODLUST_DRAIN?.[tranceLevel] ?? 2
      );
      lines.push(
        game.i18n.format("TRAIT_BLOODLUST.CHAT_DRAIN", {
          targetname: tokenDoc?.name ?? victimActor.name,
          creature: creature.name,
          count: drain,
        })
      );
      if (tranceLevel >= 2) {
        lines.push(
          game.i18n.format("TRAIT_BLOODLUST.CHAT_HEAL", {
            creature: creature.name,
            count: drain,
          })
        );
      }
      if (viaPlayer) {
        /* SC-Opfer: eigener Zaehigkeits-Abzug direkt (Muster Grab-
           kaelte viaPlayer), Kreatur-Heilung als GM-Anwenden-Karte. */
        const toughness = victimActor.system?.health?.toughness;
        if (toughness) {
          try {
            await victimActor.update({
              "system.health.toughness.value": Math.max(
                0,
                Number(toughness.value ?? 0) - drain
              ),
            });
          } catch (damageError) {
            game.symbaroum.log("MM-4: Blutrausch-Drain (Spieler-Pfad)", damageError);
          }
        }
        if (tranceLevel >= 2) {
          actions.push({
            tokenId: String(trance.creatureTokenId ?? ""),
            toughnessChange: drain,
          });
        }
      } else {
        actions.push({
          tokenId: String(tokenDoc?.id ?? ""),
          toughnessChange: -drain,
        });
        if (tranceLevel >= 2) {
          actions.push({
            tokenId: String(trance.creatureTokenId ?? ""),
            toughnessChange: drain,
          });
        }
      }
    } else {
      lines.push(
        game.i18n.format("TRAIT_BLOODLUST.CHAT_BROKE_RESIST", {
          targetname: tokenDoc?.name ?? victimActor.name,
        })
      );
      try {
        await chip.effect.delete();
      } catch (chipDeleteError) {
        game.symbaroum.log("MM-4: Trance-Chip loeschen", chipDeleteError);
      }
    }
    /* v1.2 RAW-Fix: die Probenzeile entfaellt bei Meister - die Karte
       zeigt nur noch Drain/Heil (Wurflosigkeit ist RAW, kein Bug). */
    const probeText = probe
      ? game.i18n.format("TRAIT_BLOODLUST.PROBE_MAINTAIN", {
          creature: creature.name,
          creatureValue: probe.actingAttributeValue,
          targetname: tokenDoc?.name ?? victimActor.name,
          targetValue: probe.resistAttributeValue,
        })
      : "";
    const rollText = probe ? `${probe.diceResult} / ${probe.diceTarget}` : "";
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.BLOODLUST")}</h4>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({
        alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
      }),
      rolls: rolls.length > 0 ? [createRollData(rolls)] : undefined,
      content: `<div class="symbaroum chat ability"><div class="foreground">${title}${
        probe ? `<p>${probeText}: ${rollText}</p>` : ""
      }${lines.map((l) => `<p>${l}</p>`).join("")}</div></div>`,
    });
    if (actions.length > 0) {
      await createModifyTokenChatButton(actions);
    }
    return true;
  } catch (maintainError) {
    game.symbaroum.log("MM-4: Blutrausch aufrechterhalten", maintainError);
    return false;
  }
}

/* Trance-Bruch ueber Schaden (F8, Konzentrationsmuster, v1.1 nach
   Rudolfs Testrunde v1 P10b, RAW Blutrausch): "Wenn man der blut-
   saugenden KREATUR Schaden zufuegt, kann das auch die Trance
   brechen [Willenskraft - Schaden]" - die Probe laeuft gegen die
   WILLENSKRAFT DER KREATUR, W20 <= max(1, Willenskraft der Kreatur
   - Schaden); Erfolg haelt die Trance, Fehlschlag beendet sie.
   sceneId/tokenId benennen das OPFER-Token (Chip-Fundstelle), die
   Kreatur wird daraus aufgeloest. Der Klick-Pfad (SC-Kreatur, Rand-
   fall) und die automatische NSC-Probe laufen beide hier. */
export async function mm4ResolveBloodlustBreak({
  sceneId,
  tokenId,
  creatureActorUuid,
  creatureActorId,
  level,
  damage,
  viaPlayer,
}) {
  try {
    const scene = game.scenes?.get(String(sceneId ?? "")) ?? canvas?.scene ?? null;
    const tokenDoc = scene?.tokens?.get(String(tokenId ?? "")) ?? null;
    const victimActor = tokenDoc?.actor ?? null;
    if (!victimActor) return false;
    const chip = mm4TranceChip(victimActor);
    if (!chip) return false;
    const trance = chip.fd.mm4Trance ?? {};
    const creature = mm3ResolveCreatureActor(
      trance.creatureActorUuid ?? creatureActorUuid,
      trance.creatureActorId ?? creatureActorId
    );
    if (!creature) return false;
    const creatureResolute = getAttributeValue(creature, "resolute");
    const target = Math.max(1, creatureResolute - Number(damage ?? 0));
    const probe = await new Roll("1d20").evaluate();
    const total = Number(probe.total ?? 0);
    const victimName = tokenDoc?.name ?? victimActor.name;
    const lines = [
      game.i18n.format("TRAIT_BLOODLUST.BREAK_TARGET", {
        creature: creature.name,
        resolute: creatureResolute,
        damage: Number(damage ?? 0),
        target,
      }),
    ];
    if (total <= target) {
      lines.push(
        game.i18n.format("TRAIT_BLOODLUST.BREAK_HELD", {
          creature: creature.name,
          victimname: victimName,
          total,
          target,
        })
      );
    } else {
      lines.push(
        game.i18n.format("TRAIT_BLOODLUST.BREAK_ENDED", {
          creature: creature.name,
          victimname: victimName,
          total,
          target,
        })
      );
      try {
        await chip.effect.delete();
      } catch (chipDeleteError) {
        game.symbaroum.log("MM-4: Trance-Chip nach Bruch loeschen", chipDeleteError);
      }
    }
    const title = `<h4>${game.i18n.localize("TRAIT_LABEL.BLOODLUST")}</h4>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({
        alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
      }),
      rolls: [createRollData([probe])],
      content: `<div class="symbaroum chat ability"><div class="foreground">${title}${lines
        .map((l) => `<p>${l}</p>`)
        .join("")}<p>${total} / ${target}</p></div></div>`,
    });
    return true;
  } catch (breakError) {
    game.symbaroum.log("MM-4: Trance-Bruch", breakError);
    return false;
  }
}

/* Anfragekarte (Muster mm3PostGraveColdRequestCard: gefluestert an
   Besitzer + GM, Taste wuerfelt auf dem Client des Spielers).
   kind = maintain | break; v1.1 (P10b): maintain geht an den BESITZER
   DES OPFERS (Widerstandsprobe des Opfers), break an den BESITZER
   DER KREATUR (Trance-Bruch-Probe der Kreatur nach erlittenem
   Schaden). */
async function mm4PostBloodlustRequestCard(victimActor, tokenDoc, trance, kind, owner, damage = 0) {
  try {
    const sceneId = String(trance.sceneId ?? "");
    const tokenId = String(tokenDoc?.id ?? "");
    const creatureUuid = String(trance.creatureActorUuid ?? "");
    const creatureId = String(trance.creatureActorId ?? "");
    const level = Number(trance.level ?? 1);
    const body =
      kind === "break"
        ? game.i18n.format("TRAIT_BLOODLUST.BREAK_REQUEST", {
            creature: String(trance.creatureName ?? ""),
            victimname: tokenDoc?.name ?? victimActor.name,
          })
        : game.i18n.format("TRAIT_BLOODLUST.RESIST_REQUEST", {
            actorname: tokenDoc?.name ?? victimActor.name,
            creature: String(trance.creatureName ?? ""),
          });
    const buttonClass =
      kind === "break" ? "mm4-bloodlust-break" : "mm4-bloodlust-resist";
    const buttonLabel =
      kind === "break"
        ? game.i18n.localize("TRAIT_BLOODLUST.BUTTON_BREAK")
        : game.i18n.localize("TRAIT_BLOODLUST.BUTTON_RESIST");
    const content = `<div class="symbaroum chat travel-day-card mm4-resist-request"><div class="foreground"><h4>${
      kind === "break"
        ? game.i18n.localize("TRAIT_BLOODLUST.CARD_BREAK_REQUEST")
        : game.i18n.localize("TRAIT_BLOODLUST.CARD_RESIST_REQUEST")
    }</h4><p>${body}</p><p><button type="button" class="travel-probe-button ${buttonClass}" data-mm4-scene="${sceneId}" data-mm4-token="${tokenId}" data-mm4-creature="${creatureUuid}" data-mm4-creature-id="${creatureId}" data-mm4-level="${level}" data-mm4-damage="${Number(damage ?? 0)}"><i class="fas fa-dice"></i> ${buttonLabel}</button></p></div></div>`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({
        alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE"),
      }),
      whisper: [owner.id, game.user.id],
      content,
    });
  } catch (requestError) {
    game.symbaroum.log("MM-4: Blutrausch-Anfragekarte", requestError);
  }
}

/* Zugbeginn-Sweep am Opfer (Muster Grabkaelte-Takt): NSC-Opfer direkt
   automatisch, SC-Opfer mit Besitzer-Anfragekarte. */
async function mm4BloodlustTurnTick(combat) {
  try {
    const combatant = combat?.combatant;
    const actor = combatant?.actor ?? null;
    const tokenDoc = combatant?.token ?? null;
    if (!actor || !tokenDoc) return false;
    const chip = mm4TranceChip(actor);
    if (!chip) return false;
    const trance = chip.fd.mm4Trance ?? {};
    /* Besitzer-Test im mm3-Sync-Muster (getOwnerPlayer ist async und
       liefert ein Array - hier braucht der preUpdateActor/Takt-Pfad
       EINEN synchron bestimmbaren Spieler). */
    const owner = game.users?.find(
      (user) =>
        user.active &&
        !user.isGM &&
        actor.testUserPermission?.(user, "OWNER")
    );
    /* v1.2 RAW-Fix (Rudolfs Freigabe 12.12.): Meister-Opfer erhalten
       KEINE Widerstands-Anfragekarte mehr ("Das Opfer kann die Trance
       nicht brechen") - der Sweep wickelt den Drain direkt automa-
       tisch ab (mm4ResolveBloodlustMaintain prueft isMaster erneute
       als Defense in Depth, auch fuer Alt-Chips mit falscher Stufe).
       Novize/Adept: SC-Opfer weiterhin Anfragekarte, NSC auto. */
    if (Number(trance.level ?? 1) < 3 && owner) {
      await mm4PostBloodlustRequestCard(
        actor,
        tokenDoc,
        trance,
        "maintain",
        owner
      );
      return true;
    }
    return mm4ResolveBloodlustMaintain({
      sceneId: trance.sceneId ?? tokenDoc.parent?.id,
      tokenId: tokenDoc.id,
      creatureActorUuid: trance.creatureActorUuid,
      creatureActorId: trance.creatureActorId,
      level: trance.level,
      viaPlayer: false,
    });
  } catch (tickError) {
    game.symbaroum.log("MM-4: Blutrausch-Zugbeginn", tickError);
    return false;
  }
}

/* Tod raeumt Trance-Chips: Opfer tot = sein Chip weg; Kreatur tot =
   alle Chips dieser Kreatur weg (Muster mm3GraveColdZoneCleanup,
   Weltakteure + Token der aktuellen Szene). */
async function mm4TranceDeathCleanup(actor) {
  try {
    const chip = mm4TranceChip(actor);
    if (chip) {
      try {
        await chip.effect.delete();
      } catch (victimChipError) {
        game.symbaroum.log("MM-4: Opfer-Chip nach Tod loeschen", victimChipError);
      }
    }
    const deadId = String(actor?.id ?? "");
    if (!deadId) return;
    const holders = new Set(game.actors ?? []);
    for (const tokenDoc of canvas?.scene?.tokens ?? []) {
      if (tokenDoc?.actor) holders.add(tokenDoc.actor);
    }
    for (const holder of holders) {
      const victimChip = mm4TranceChip(holder);
      if (!victimChip) continue;
      if (String(victimChip.fd.mm4Trance?.creatureActorId ?? "") !== deadId) continue;
      try {
        await victimChip.effect.delete();
      } catch (creatureChipError) {
        game.symbaroum.log("MM-4: Kreatur-Chips nach Tod loeschen", creatureChipError);
      }
    }
  } catch (cleanupError) {
    game.symbaroum.log("MM-4: Trance-Tod-Aufraeumen", cleanupError);
  }
}

/* -------------------------------------------------------------------------
   Hooks (Muster registerMm3Hooks)
   ------------------------------------------------------------------------- */
/* Todes-Sperre: Dedup der Todeskampf-/Raecher-Ausloesung je
   Kreatur, Revive gibt wieder frei. v1.2.2 (Rudolfs Befund aus der
   Testrunde S1 Helfer-Basis, Freigabe 11.12.2026):
   - Schluessel ist die UUID des (Token-)Akteurs statt der Akteur-ID.
     Unverknuepfte Token derselben Kreatur teilen sich die ID des
     Basis-Akteurs; mit der ID sperrte der erste Tod alle weiteren.
   - Freigabe auch beim Loeschen des Tot-Effekts (deleteActiveEffect):
     Das Entfernen des Tot-Symbols ist ein Effekt-Loeschen und loest
     kein updateActor aus; vorher blieb die Kreatur bis F5 gesperrt,
     wenn zuerst die Zaehigkeit und danach das Symbol zurueckgesetzt
     wurde.
   Export nur fuer die Spec mm4-death-gate.spec.mjs. */
const mm4DeathSeen = new Set();

export function mm4DeathKey(actor) {
  return String(actor?.uuid ?? actor?.id ?? "");
}

/* true = erste Ausloesung fuer diese Kreatur (Sperre jetzt gesetzt). */
export function mm4DeathGateEnter(actor) {
  const key = mm4DeathKey(actor);
  if (!key || mm4DeathSeen.has(key)) return false;
  mm4DeathSeen.add(key);
  return true;
}

/* true = Sperre war gesetzt und ist jetzt aufgehoben. */
export function mm4DeathGateRelease(actor) {
  return mm4DeathSeen.delete(mm4DeathKey(actor));
}

export function registerMm4Hooks() {
  /* Dedup des Blutrausch-Sweeps je Kampf-Takt. */
  const mm4SweepSeen = new Set();

  /* Toedlicher Treffer auf ein Monster mit Todeskampf/Raecher-Merkmal:
     Killer-Kontext einfrieren (hooks.js setzt game.symbaroum.mm4Killer-
     Context beim GM-Anwenden-Klick), Hold setzen (F4) und Karten
     werfen. Muss VOR dem mm3-Dead-Hook laufen (hooks.js ruft
     registerMm4Hooks vor registerMm3Hooks), damit das Hold-Gate
     greift. */
  Hooks.on("updateActor", async (actor) => {
    try {
      if (!game.user?.isActiveGM) return;
      const actorId = String(actor?.id ?? "");
      const isDead = !!actor?.statuses?.has?.("dead");
      const isMonster = !!actor && actor.type !== "player" && !isObjectActor(actor);
      if (isDead && isMonster && actorId && mm4DeathGateEnter(actor)) {
        /* Killer-Kontext verbrauchen (nur wenn er zu DIESEM Opfer
           passt; sonst verfaellt er). */
        const ctx = game.symbaroum?.mm4KillerContext ?? null;
        let killer = null;
        if (ctx && String(ctx.victimActorId ?? "") === actorId) {
          killer = ctx.killer ?? null;
        }
        game.symbaroum.mm4KillerContext = null;
        /* Hold NUR setzen, wenn der Verstorbene Todeskampf hat UND
           ueberhaupt MM-3-Zonen haelt - sonst gibt es nichts
           aufzuhalten (F4). */
        const hasDeathStruggle =
          getActorAbilityLevel(actor, "deathstruggle") >= 1;
        const hasMm3Zones = [...(game.scenes ?? [])].some((scene) =>
          [...(scene.regions ?? [])].some(
            (r) =>
              String(r.flags?.symbaroum?.[MM3_AURA_ZONE_FLAG]?.actorId ?? "") ===
              actorId
          )
        );
        if (hasDeathStruggle && hasMm3Zones) {
          game.symbaroum.mm4DeathHold = actorId;
        }
        await mm4DeathStruggleCard(actor, killer);
        await mm4AvengerCard(actor);
      } else if (!isDead && mm4DeathGateRelease(actor)) {
        /* Revive: Ausloesung wieder freigeben, evtl. haengenden Hold
           loeschen. */
        if (String(game.symbaroum?.mm4DeathHold ?? "") === actorId) {
          game.symbaroum.mm4DeathHold = null;
        }
      }
      if (isDead) {
        await mm4TranceDeathCleanup(actor);
      }
    } catch (actorHookError) {
      game.symbaroum.log("MM-4: updateActor", actorHookError);
    }
  });

  /* v1.2.2: Revive ueber das Loeschen des Tot-Effekts (Tot-Symbol
     entfernt, kein updateActor). Freigabe nur, wenn kein weiterer
     Tot-Effekt am Akteur bleibt. */
  Hooks.on("deleteActiveEffect", (effect) => {
    try {
      if (!game.user?.isActiveGM) return;
      if (!effect?.statuses?.has?.("dead")) return;
      const actor = effect.parent;
      if (!actor || actor.documentName !== "Actor") return;
      const stillDead = [...(actor.effects ?? [])].some(
        (other) => other !== effect && other?.id !== effect.id && other?.statuses?.has?.("dead")
      );
      if (stillDead) return;
      if (mm4DeathGateRelease(actor)) {
        const actorId = String(actor.id ?? "");
        if (String(game.symbaroum?.mm4DeathHold ?? "") === actorId) {
          game.symbaroum.mm4DeathHold = null;
        }
      }
    } catch (effectHookError) {
      game.symbaroum.log("MM-4: deleteActiveEffect", effectHookError);
    }
  });

  /* Trance-Bruch-Check (F8, v1.1 nach Rudolfs Testrunde v1 P10b,
     RAW Blutrausch): Schadens-Ereignis an der blutsaugenden KREATUR
     prueft ALLE Trance-Chips dieser Kreatur - "Wenn man der blut-
     saugenden Kreatur Schaden zufuegt, kann das auch die Trance
     brechen [Willenskraft - Schaden]". Schaden am OPFER (auch der
     Runden-Drain) loest NICHTS aus. Muster: Konzentrationsmaschine
     preUpdateActor. NSC-Kreatur: automatische Probe am GM-Client;
     SC-Kreatur (Randfall): Anfragekarte an den Besitzer, Klick
     wuerfelt am Spieler-Client. */
  Hooks.on("preUpdateActor", (actor, change) => {
    try {
      if (!game.user?.isActiveGM) return;
      const newValue = change?.system?.health?.toughness?.value ?? undefined;
      if (newValue === undefined) return;
      const oldValue = Number(actor?.system?.health?.toughness?.value ?? 0);
      const damage = oldValue - Number(newValue);
      if (!(damage > 0)) return;
      const creatureId = String(actor?.id ?? "");
      if (!creatureId) return;
      /* Alle Opfer-Chips dieser Kreatur finden: Weltakteure plus
         Token der aktiven Szene, Set-dedup (Muster mm4TranceDeath-
         Cleanup). */
      const holders = new Set(game.actors ?? []);
      for (const tokenDoc of canvas?.scene?.tokens ?? []) {
        if (tokenDoc?.actor) holders.add(tokenDoc.actor);
      }
      /* Besitzer-Test im mm3-Sync-Muster (der Hook laeuft syn-
         chron, getOwnerPlayer waere async und liefert ein Array). */
      const owner = game.users?.find(
        (user) =>
          user.active &&
          !user.isGM &&
          actor.testUserPermission?.(user, "OWNER")
      );
      for (const holder of holders) {
        const chip = mm4TranceChip(holder);
        if (!chip) continue;
        const trance = chip.fd.mm4Trance ?? {};
        if (String(trance.creatureActorId ?? "") !== creatureId) continue;
        /* Opfer-Token ueber die Chip-Fundstelle (sceneId + victim-
           TokenId), Fallback Akteur-Suche. */
        const scene =
          game.scenes?.get(String(trance.sceneId ?? "")) ?? canvas?.scene ?? null;
        const victimTokenDoc =
          scene?.tokens?.get(String(trance.victimTokenId ?? "")) ??
          mm4FindActorToken(holder) ??
          null;
        if (owner) {
          mm4PostBloodlustRequestCard(
            holder,
            victimTokenDoc,
            trance,
            "break",
            owner,
            damage
          );
        } else {
          mm4ResolveBloodlustBreak({
            sceneId: trance.sceneId,
            tokenId: victimTokenDoc?.id ?? "",
            creatureActorUuid: trance.creatureActorUuid,
            creatureActorId: trance.creatureActorId,
            level: trance.level,
            damage,
            viaPlayer: false,
          });
        }
      }
    } catch (preUpdateError) {
      game.symbaroum.log("MM-4: Trance-Bruch-Check", preUpdateError);
    }
  });

  /* Zugbeginn: Sicherheits-Release eines haengenden Holds (F4), dann
     Blutrausch-Sweep am aktiven Opfer (dedup je Runde+Takt). */
  Hooks.on("updateCombat", async (combat, changed) => {
    try {
      if (!game.user?.isActiveGM) return;
      const holdId = String(game.symbaroum?.mm4DeathHold ?? "");
      if (holdId) {
        const heldActor = game.actors?.get(holdId) ?? null;
        await mm4DeathHoldRelease(heldActor);
      }
      if (!("turn" in (changed ?? {})) && !("round" in (changed ?? {}))) return;
      const combatant = combat?.combatant;
      const actor = combatant?.actor ?? null;
      if (!actor) return;
      const guardKey = `${combat?.id ?? ""}:${combat?.round ?? 0}:${
        combat?.turn ?? 0
      }:${actor.id}`;
      if (mm4SweepSeen.has(guardKey)) return;
      mm4SweepSeen.add(guardKey);
      await mm4BloodlustTurnTick(combat);
    } catch (combatHookError) {
      game.symbaroum.log("MM-4: updateCombat", combatHookError);
    }
  });

  /* Karten-Buttons: Todeskampf (GM), Blutrausch-Widerstand und
     Trance-Bruch (Spieler-Klick, Muster Grabkaelte-Handler). */
  Hooks.on("renderChatMessageHTML", async (message, html) => {
    try {
      const button = html?.querySelector?.("button.mm4-death-attack");
      if (button) {
        button.addEventListener("click", async (event) => {
          event.preventDefault();
          if (!game.user?.isGM) {
            ui.notifications.warn(
              game.i18n.localize("TRAIT_MM3.NOTIFY_GM_ONLY")
            );
            return;
          }
          await mm4DeathStruggleResolve(message, button);
        });
      }
      const resistButton = html?.querySelector?.("button.mm4-bloodlust-resist");
      if (resistButton) {
        resistButton.addEventListener("click", async (event) => {
          event.preventDefault();
          await mm4ResolveBloodlustMaintain({
            sceneId: resistButton.dataset.mm4Scene,
            tokenId: resistButton.dataset.mm4Token,
            creatureActorUuid: resistButton.dataset.mm4Creature,
            creatureActorId: resistButton.dataset.mm4CreatureId,
            level: Number(resistButton.dataset.mm4Level ?? 1),
            viaPlayer: true,
          });
          try {
            await deleteRequestCard(message);
          } catch (deleteError) {
            game.symbaroum.log("MM-4: Widerstands-Karte loeschen", deleteError);
          }
        });
      }
      const breakButton = html?.querySelector?.("button.mm4-bloodlust-break");
      if (breakButton) {
        breakButton.addEventListener("click", async (event) => {
          event.preventDefault();
          await mm4ResolveBloodlustBreak({
            sceneId: breakButton.dataset.mm4Scene,
            tokenId: breakButton.dataset.mm4Token,
            creatureActorUuid: breakButton.dataset.mm4Creature,
            creatureActorId: breakButton.dataset.mm4CreatureId,
            level: Number(breakButton.dataset.mm4Level ?? 1),
            damage: Number(breakButton.dataset.mm4Damage ?? 0),
            viaPlayer: true,
          });
          try {
            await deleteRequestCard(message);
          } catch (deleteError) {
            game.symbaroum.log("MM-4: Bruch-Karte loeschen", deleteError);
          }
        });
      }
    } catch (renderError) {
      game.symbaroum.log("MM-4: renderChatMessageHTML", renderError);
    }
  });
}
