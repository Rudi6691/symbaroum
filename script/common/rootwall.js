/* ==================================================================
   MM-2a v2 "Wurzelwand" (Rudolfs Bau-Freigabe 11.12.2026, RAW: Wurzelwand,
   Monsterkodex, Vault-Abgleich 05.12.): Wurzelwand als klickbares
   Monstermerkmal im WEB-Muster (Netz-Zonen-Praezedenz aus MM-Paket 2;
   die generische AoE-Kraftzonen-Maschine passt nicht, weil ihre
   Aktivierung einen Wuerfeldialog und Folge-Proben gegen einen
   AKTEURS-Snapshot laeuft, die Aeste der Wurzelwand aber OPPOSITIONS-
   Proben DES OPFERS gegen die Praezision/Staerke des Wesens sind).

   Umsetzung nach den genehmigten Entscheidungen (v2, 10./11.12.):
   - ZIEL-MARKIERUNGS-FLOW (Rudolfs Vorgabe 11.12.): Der SL legt sein
     Wurzelwand-Objekt-Token SELBST an (Objekt-Aktor mit den Novize-
     Werten Zaehigkeit (O) 10 / Bruchpunkt 5 / Befestigung 5; Werte und
     Actor sind SL-Arbeit), markiert es als ZIEL und loest das Merkmal
     am Wesen aus. Das System liest GENAU EIN Ziel-Token (isObjectActor-
     Gate), kopelt die Blockade-Region per Core-Platzierung mit VORGE-
     SETZTER Anhang-Kopplung (attachment.token; KEIN Hover noetig),
     pinnt die Vorschau bei jeder Mausbewegung aufs Token-Zentrum
     (onMove), laesst per Mausrad rotieren (Core-Default) und aktiviert
     mit dem Platzierungsklick. Beide Regionen folgen dem Token danach
     beim Ziehen und Drehen (Core-Anhang) und verschwinden mit ihm.
   - KERNBEFUND v2 (Foundry 14.369): Region-Restriction 'move' blockiert
     KEINE Bewegung - sie beschneidet nur die Regionsform an bewegungs-
     hindernden Waenden (Core-Clip, Muster Flammenwand v1.4 "strikter
     Core-Clip"; KEIN Raytracing). Die Blockade wirkt deshalb ueber das
     Core-Verhalten "modifyMovementCost" Faktor 5 (hoechster Schwierig-
     keitswert; Durchqueren kostet das Fuenffache), im Regionen-
     werkzeug abschaltbar (Rudolfs Entscheidung 11.12.).
   - ANNAEHERUNGSZONE (Rudolfs Entscheidung 11.12., U-Form): 1-Feld-
     breiter Rahmen um die Wand - Streifen beidseits PLUS Kappen an
     beiden Wandenden - mit 1-2 Pixel Abstand zur Wandflaeche. KEINE
     Loch-Konstruktion: "hole" ist eine per-Shape-Option des Cores und
     getrennte Flaechen mischen sich nicht. Erst AB ADEPT, NUR fuer
     die SL sichtbar (REGION_VISIBILITY.GAMEMASTER), gleicher Core-
     Clip; TOKEN_ENTER-Behavior feuert die Aeste auf Eintretende,
     zusaetzlich feuert die SL-Taste "Aeste ausloesen" auf ALLE
     Kreaturen im Rahmen (v2.2: Feind-Filter GESTRICHEN, Rudolfs
     Entscheidung 11.12. - bewusste RAW-Abweichung, RAW "Feinde";
     Dispositions-Pflege ist am Tisch unzuverlaessig, der Filter
     versagte still bei neutraler Kreatur). KEIN Anfangsbestand
     (Rudolfs F2: bereits davor
     Stehende laufen nur ueber die SL-Taste).
   - AESTE (Logik unveraendert aus MM-2a): [GE<-PR]-Probe des Opfers,
     Misslingens-Schaden 3 (Ruestung ignoriert); Meister: 5 Schaden
     und bei Misserfolg zusaetzlich [ST<-ST]-Probe, Misslingen =
     festgehalten (bind, Befreiungskarte mm2Liberate, Registry-Quelle
     'rootwall' in config.js bindSources). Festgehaltene werden nicht
     erneut angegriffen (RAW). Objekt-Skip (R4, 10.12.).
   - ZERSTOERT: Ueberschreitet die Rundensumme den Bruchpunkt (oder
     faellt die Zaehigkeit auf 0 = Bresche), raeumt die Objekt-Engine
     ueber rootwallObjectDestroyed Regionen, Wand-Token und Fesseln.
     v2.4 (Rudolfs Nachtest v2.3-c): Die RAW-Tages-Sperre („bis zum
     naechsten Tag keine neue Wurzelwand") ist ENTFERNT - bewusste
     RAW-Abweichung, die SL verwaltet frei; das Actor-Flag
     rootwallUsedDay existiert nicht mehr. Die Wand bleibt eine
     ganze Szene bestehen.

   GM-only: Regionen mit Behaviors duerfen nur SL anlegen (Foundry-
   Regel, Netz-Praezedenz) - Monstermerkmale spielen ohnehin SLs. */
import { baseRoll, createModifyTokenChatButton, getAttributeValue } from "./roll.js";
/* RAW-Analyse Kraefte gegen Objekte (10.12., Rudolfs R4-Entscheidung
   "Objekte immer ausfiltern"): Objekt-Skip fuer die Wurzelwand-Aeste
   und Objekt-Gate fuer das Kopplungsziel. Kein Import-Zyklus: item.js
   laedt rootwall.js nur dynamisch. */
import { isObjectActor } from "./item.js";
import { ownerWhisperIds } from "./helpers.js";

/* Region-Flag der Wurzelwand (eigener Namensraum, unsichtbar fuer die
   generische Zonen-Maschine, Muster flags.symbaroum.mm2WebZone). */
const ROOTWALL_ZONE_FLAG = "mm2RootwallZone";
/* Pixelabstand zwischen Wand- und Annaeherungsflaeche (Rudolf:
   "vielleicht mit 1-2 Pixel Abstand") - keine Loch-Logik noetig. */
const ROOTWALL_ZONE_GAP = 2;
/* v2.4 (Rudolfs Nachtest v2.3-b): Reentranz-Guard der Raeumung - bei
   der Zerstoerung laufen die Objekt-Engine-Kaskade und der delete-
   Region-Hook parallel auf dieselben Dokumente; der zweite Lauf je
   Region-/Token-Schluessel springt still ab (Muster gmApplyInFlight,
   hooks.js v1.5.1). Deckt Region-Loeschungen (endRootwallRegion),
   Fessel-Raeumung (releaseRootwallBinds) und Wand-Token-Loeschung
   (deleteRootwallTokens) ab. */
const rootwallCleanupInFlight = new Set();
/* Spieltag-Stempel fuer "keine neue Wurzelwand bis zum naechsten Tag". */
export function rootwallDayStamp() {
  return Math.floor(Number(game.time?.worldTime ?? 0) / 86400);
}

/* Aktive Wurzelwand-BLOCKADE eines Wesens in der aktuellen Szene
   (hoechstens EINE Wand je Wesen, RAW "verschieben" = SL zieht das
   Token, die angehaengten Regionen wandern mit). */
function findRootwallRegion(scene, casterActorId) {
  for (const region of scene?.regions ?? []) {
    const zf = region.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
    if (zf && zf.kind !== "approach" && String(zf.casterActorId ?? "") === String(casterActorId)) return region;
  }
  return null;
}

/* ==================================================================
   Reine Geometrie-Helfer (spec-getestet, tests/unit/rootwall-form) */
/* ================================================================== */
/* Wandlaenge in Feldern: 20 m RAW wie Flammenwand-Novize ("2 Bewegungs-
   aktionen zum Umgehen"), dynamisch ueber scene.grid.distance (Meter
   je Feld) - Flammenwand-Idiom aus aoe.js. */
export function rootwallWallLengthFields(scene) {
  const metersPerField = Math.max(0.5, Number(scene?.grid?.distance) || 2);
  return Math.max(1, Math.round(20 / metersPerField));
}

/* Annaeherungs-Rahmen (U-Form, Rudolfs Entscheidung 11.12.): VIER
   zentriert verankerte Rechtecke um die Wand - zwei 1-Feld-Streifen
   beidseits der Wandlaengsachse (ueber die Ecken laengs, damit der
   Rahmen schliesst) und zwei 1-Feld-Kappen an den Wandenden - mit
   Pixelabstand zur Wandflaeche. Reine Geometrie: cx/cy = Wandzentrum,
   rotation = Wandrotation (Grad), Laenge/Dicke/Streifen in Pixeln.
   Jedes Shape rotiert um sein eigenes Zentrum (Anker 0.5/0.5), die
   Zentren wandern mit der Wandrotation um (cx, cy). */
export function rootwallApproachShapes({ cx, cy, rotation = 0, lengthPx, thicknessPx, stripPx, gapPx = ROOTWALL_ZONE_GAP }) {
  const angle = (Number(rotation) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const edge = Number(gapPx) + Number(stripPx);
  const sideOffset = Number(thicknessPx) / 2 + Number(gapPx) + Number(stripPx) / 2;
  const endOffset = Number(lengthPx) / 2 + Number(gapPx) + Number(stripPx) / 2;
  const across = Number(thicknessPx) + 2 * edge;
  const rect = (dx, dy, width, height) => ({
    type: "rectangle",
    x: Number(cx) + cos * dx - sin * dy,
    y: Number(cy) + sin * dx + cos * dy,
    rotation: Number(rotation),
    width,
    height,
    anchorX: 0.5,
    anchorY: 0.5,
  });
  return [
    rect(0, -sideOffset, Number(lengthPx) + 2 * edge, Number(stripPx)),
    rect(0, sideOffset, Number(lengthPx) + 2 * edge, Number(stripPx)),
    rect(-endOffset, 0, Number(stripPx), across),
    rect(endOffset, 0, Number(stripPx), across),
  ];
}

/* TOKEN_ENTER-Behavior der Annaeherungszone (ab Adept): GM-Routing und
   moved-Guard wie das Netz-Zonen-Script - das Behavior feuert auf
   ALLEN Clients, ausfuehrt der aktive GM; das Aktivierungs-Ereignis
   (moved === false) bleibt still (kein Anfangsbestand, Rudolfs F2). */
const ROOTWALL_ZONE_ENTER_SCRIPT = [
  "const r = (typeof region !== \"undefined\") ? region : null;",
  "const zexec = game.users.activeGM?.id ?? null;",
  "if (!zexec || game.user.id !== zexec) return;",
  "const ev = (typeof event !== \"undefined\") ? event : null;",
  "if (ev?.data?.moved === false) return;",
  "const t = ev?.data?.token ?? ev?.token ?? (typeof token !== \"undefined\" ? token : null);",
  "const rid = r?.id ?? r?.document?.id ?? null;",
  "const tid = t?.document?.id ?? t?.id ?? null;",
  "if (!rid || !tid) return;",
  "game.symbaroum.api?.mm2RootwallZoneEnter?.(rid, tid);",
].join("\n");

/* ==================================================================
   Kopplungs-Flow (Ziel-Markierung, CASTING_NOT - aufgerufen aus
   item.js rootwallWallResult) */
/* ================================================================== */
export async function rootwallWallCouple(functionStuff) {
  try {
    const caster = functionStuff?.actor ?? null;
    if (!caster) return null;
    const level = Number(functionStuff.powerLvl?.level ?? 1);
    const scene = canvas?.scene;
    if (!scene) {
      ui.notifications.warn(game.i18n.localize("AOE.ERR_NO_SCENE"));
      return null;
    }
    /* v2.4 (Rudolfs Nachtest v2.3-c): Die RAW-Tages-Sperre ist KOMPLETT
       ENTFERNT (bewusste RAW-Abweichung zu „bis zum naechsten Tag keine
       neue Wurzelwand"); das Actor-Flag rootwallUsedDay existiert nicht
       mehr, die SL verwaltet frei. */
    /* GM-only (Behaviors, Netz-Praezedenz). */
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("TRAIT_ROOTWALL.NOTIFY_GM_ONLY"));
      return null;
    }
    /* Ziel-Markierungs-Flow (Rudolfs Vorgabe 11.12.): GENAU EIN als
       Ziel markiertes Wurzelwand-Objekt-Token - der SL legt das Token
       samt Novize-Werten selbst an, das Merkmal kopelt nur an.
       LERNWEIS (roter Testpunkt 11.12.): game.user.targets liefert
       CANVAS-TOKEN-PLACEABLES, KEINE TokenDocuments - das Placeable
       hat kein .level/.getCenterPoint/.elevation/.hidden. Ueber
       .document gehen wir auf das TokenDocument; level ist dort
       Pflichtfeld (Initial "defaultLevel0000"), REGEL 1 und die
       placeRegion-Anhangspruefung sind damit erfuellt. */
    const targets = Array.from(game.user.targets ?? []);
    if (targets.length !== 1) {
      ui.notifications.warn(game.i18n.localize("TRAIT_ROOTWALL.NOTIFY_NEED_TARGET"));
      return null;
    }
    const wallTokenDoc = targets[0]?.document ?? targets[0];
    if (!wallTokenDoc?.actor || !isObjectActor(wallTokenDoc.actor)) {
      ui.notifications.warn(game.i18n.localize("TRAIT_ROOTWALL.NOTIFY_NOT_OBJECT"));
      return null;
    }
    /* Hoechstens EINE Wand je Wesen je Szene: eine bestehende Kopplung
       wird erst entfernt (Ende-Taste oder Regionen-Werkzeug). */
    if (findRootwallRegion(scene, caster.id)) {
      ui.notifications.warn(game.i18n.format("TRAIT_ROOTWALL.NOTIFY_ALREADY_WALL", { name: caster.name }));
      return null;
    }
    const casterName = functionStuff.actingCharName ?? caster.name;
    const gridSize = Math.max(1, Math.round(scene.grid?.size ?? 0)) || 100;
    const lengthPx = rootwallWallLengthFields(scene) * gridSize;
    /* Wandgeometrie wie Flammenwand-Novize: 20 m Linie, 1 Feld dick,
       ZENTRIERT auf dem Wand-Token (Anker 0.5/0.5 = Rechteckzentrum,
       der Token steht im Zentrum der Wand). */
    const tokenCenter = wallTokenDoc.getCenterPoint?.() ?? { x: Number(wallTokenDoc.x ?? 0), y: Number(wallTokenDoc.y ?? 0) };
    /* Snapshot der Wirker-Werte zur Kopplungszeit - Aeste-Proben
       laufen spaeter gegen diese Werte, auch wenn das Wesen
       zwischenzeitlich faellt (MM-2a-Muster). */
    const snapshot = {
      level,
      casterActorId: caster.id,
      casterName,
      wallTokenId: wallTokenDoc.id,
      wallActorId: wallTokenDoc.actor.id,
      precision: Number(caster.system?.attributes?.accurate?.total ?? 10),
      strong: Number(caster.system?.attributes?.strong?.total ?? 10),
      placedDay: rootwallDayStamp(),
    };
    const wallRegionData = {
      name: game.i18n.format("TRAIT_ROOTWALL.ZONE_NAME", { name: casterName }),
      color: game.user.color,
      displayMeasurements: true,
      highlightMode: "coverage",
      visibility: CONST.REGION_VISIBILITY?.ALWAYS,
      elevation: { bottom: Number(wallTokenDoc.elevation ?? 0) || 0, top: null },
      levels: [wallTokenDoc.level],
      hidden: wallTokenDoc.hidden,
      attachment: { token: wallTokenDoc.id },
      shapes: [
        {
          type: "rectangle",
          x: tokenCenter.x,
          y: tokenCenter.y,
          rotation: 0,
          width: lengthPx,
          height: gridSize,
          anchorX: 0.5,
          anchorY: 0.5,
        },
      ],
      /* CORE-CLIP statt Raytracing (Rudolfs Korrektur 11.12., Flammen-
         wand-Idiom v1.4): restriction 'move' laesst Foundry die Flaeche
         an bewegungshindernden Waenden selbst beschneiden. REGEL 1:
         levels mit GENAU EINem Level (hier das Token-Level, per
         Anhang-Kopplung Pflicht und damit per Konstruktion erfuellt). */
      restriction: { enabled: true, type: "move", priority: 0 },
      /* BLOCKADE (Rudolfs Entscheidung 11.12.): Core kann Bewegung
         per Region nicht hart sperren - das Kosten-Verhalten verteuert
         das Durchqueren auf das Fuenffache (Schwierigkeit 5, hoechster
         Wert des Core-Behaviors; Sprung/Kriechen/Klettern leiten sich
         davon ab, Teleportation bleibt SL-Sache). Im Regionen-
         werkzeug abschaltbar/aenderbar. */
      behaviors: [
        { type: "modifyMovementCost", system: { difficulties: { walk: 5, fly: 5, swim: 5, burrow: 5 } } },
      ],
      flags: {
        symbaroum: {
          [ROOTWALL_ZONE_FLAG]: { ...snapshot, kind: "wall" },
        },
      },
    };
    let region = null;
    try {
      region = await canvas.regions.placeRegion(wallRegionData, {
        /* Vorschau bleibt aufs Token-Zentrum gepinnt (Rudolfs Flow:
           "Dann wird die Zone darauf zentriert und ich kann sie noch
           rotieren. Mit dem Platzierungsklick wird sie aktiv.");
           die Mausrad-Rotation laeuft im Core-Default weiter. */
        onMove: (args) => {
          const attachedId = args?.document?.attachment?.token ?? wallTokenDoc.id;
          const attachedDoc = scene.tokens?.get(attachedId) ?? wallTokenDoc;
          const center = attachedDoc.getCenterPoint?.() ?? tokenCenter;
          args?.shape?.move?.(center, { snap: false });
          return false;
        },
      });
    } catch (placeError) {
      game.symbaroum.log("MM-2a v2: Wurzelwand-Platzierung", placeError);
      return null;
    }
    if (!region) return null; /* SL hat die Platzierung abgebrochen. */
    /* Annaeherungszone (U-Form, erst ab Adept): programmatisch am
       selben Token angehaengt, aus der finalen Rotation der Blockade
       abgeleitet (eine interaktive Drehung genuegt). */
    let approachRegion = null;
    if (level >= 2) {
      const shape = region.shapes?.[0];
      const approachData = {
        name: game.i18n.format("TRAIT_ROOTWALL.APPROACH_NAME", { name: casterName }),
        color: game.user.color,
        displayMeasurements: true,
        highlightMode: "coverage",
        visibility: CONST.REGION_VISIBILITY?.GAMEMASTER,
        elevation: { bottom: Number(wallTokenDoc.elevation ?? 0) || 0, top: null },
        levels: [wallTokenDoc.level],
        hidden: wallTokenDoc.hidden,
        attachment: { token: wallTokenDoc.id },
        shapes: rootwallApproachShapes({
          cx: Number(shape?.x ?? tokenCenter.x),
          cy: Number(shape?.y ?? tokenCenter.y),
          rotation: Number(shape?.rotation ?? 0),
          lengthPx,
          thicknessPx: gridSize,
          stripPx: gridSize,
          gapPx: ROOTWALL_ZONE_GAP,
        }),
        restriction: { enabled: true, type: "move", priority: 0 },
        behaviors: [
          { type: "executeScript", system: { source: ROOTWALL_ZONE_ENTER_SCRIPT, events: [CONST.REGION_EVENTS.TOKEN_ENTER] } },
        ],
        flags: {
          symbaroum: {
            [ROOTWALL_ZONE_FLAG]: { ...snapshot, kind: "approach", wallRegionId: region.id },
          },
        },
      };
      try {
        const created = await scene.createEmbeddedDocuments("Region", [approachData]);
        approachRegion = created?.[0] ?? null;
      } catch (approachError) {
        game.symbaroum.log("MM-2a v2: Annaeherungszone", approachError);
      }
    }
    /* Verkabelung: Link am SL-Objekt (Zerstoerung/Bresche laeuft ueber
       die Objekt-Engine, item.js applyObjectToughnessChange), Wand-
       Region erfaehrt ihre Annaeherungszone (Cascade beim Ende). */
    try {
      await wallTokenDoc.actor.setFlag("symbaroum", "rootwallLink", {
        regionId: region.id,
        sceneId: scene.id,
        casterActorId: caster.id,
      });
    } catch (linkError) {
      game.symbaroum.log("MM-2a v2: rootwallLink", linkError);
    }
    if (approachRegion) {
      try {
        await region.setFlag("symbaroum", `${ROOTWALL_ZONE_FLAG}.approachRegionId`, approachRegion.id);
      } catch (flagError) {
        game.symbaroum.log("MM-2a v2: approachRegionId-Flag", flagError);
      }
    }
    const zf = region.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG] ?? { ...snapshot, kind: "wall" };
    await postRootwallCard(region, approachRegion, zf, caster);
    return null;
  } catch (rootwallError) {
    game.symbaroum.log("MM-2a v2: Wurzelwand-Kopplung", rootwallError);
    return null;
  }
}

/* Wurzelwand-Karte (persistentes Bedienzentrum, Muster aoe-zone-card
   als Inline-HTML: keine neue hbs-Vorlage): Wertezeile, Kopplungs- und
   Blockade-Hinweis, Aeste-Taste (ab Adept, wirkt auf die Annaeherungs-
   zone) und Entfernen-Taste (raeumt Regionen und Wand-Token). */
async function postRootwallCard(region, approachRegion, zf, caster = null) {
  const infoLines = [
    `<p>${game.i18n.format("TRAIT_ROOTWALL.CARD_VALUES", { name: game.symbaroum.htmlEscape(zf.casterName ?? "") })}</p>`,
    `<p>${game.i18n.localize("TRAIT_ROOTWALL.CARD_COUPLED")}</p>`,
    `<p>${game.i18n.localize("TRAIT_ROOTWALL.CARD_BLOCKADE")}</p>`,
  ];
  const buttons = [];
  if (approachRegion) {
    buttons.push(
      `<button class="rootwall-branches" data-region-id="${approachRegion.id}" data-scene-id="${region.parent?.id ?? ""}">${game.i18n.localize("TRAIT_ROOTWALL.BUTTON_BRANCHES")}</button>`
    );
  }
  buttons.push(
    `<button class="rootwall-end" data-region-id="${region.id}" data-scene-id="${region.parent?.id ?? ""}">${game.i18n.localize("TRAIT_ROOTWALL.BUTTON_END")}</button>`
  );
  const content = `<div class="symbaroum chat ability"><div class="foreground">
    <h4>${game.i18n.localize("TRAIT_LABEL.ROOTWALL")}</h4>
    ${infoLines.join("")}
    <div class="finalTxt">${buttons.join(" ")}</div>
  </div></div>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    /* MM-5 v1.2 (Rudolfs Testrunde MM-5 v1, 8.2): Bedienkarte der Zone
       nur fuer SL und Besitzer der Kreatur. */
    whisper: ownerWhisperIds(caster),
    content,
    flags: {
      symbaroum: {
        rootwallCard: {
          regionId: region.id,
          approachRegionId: approachRegion?.id ?? null,
          sceneId: region.parent?.id ?? null,
        },
      },
    },
  });
}

/* ==================================================================
   Aeste (ab Adept, Trigger = Annaeherungszone): Opfer-Proben +
   Schadens-/Fessel-Buchung */
/* ================================================================== */
async function rootwallBranchAttack(region, tokenDocs) {
  const zf = region?.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
  if (!zf || Number(zf.level ?? 1) < 2) return;
  const damage = Number(zf.level ?? 1) >= 3 ? 5 : 3; // Adept 3, Meister 5
  const lines = [];
  const rolls = [];
  const actions = [];
  const held = new Set();
  for (const tokenDoc of tokenDocs) {
    const victim = tokenDoc?.actor;
    if (!victim) continue;
    /* RAW-Analyse Kraefte gegen Objekte (10.12., Rudolfs
       R4-Entscheidung "Objekte immer ausfiltern"): Wurzelwand-Aeste
       ignorieren Objekte (kein Angriff, keine Fesselung). */
    if (isObjectActor(victim)) continue;
    /* ZIELFILTER v2.2 (Rudolfs Entscheidung 11.12., bewusste RAW-
       Abweichung zu RAW "Feinde"): Die Aeste treffen ALLE Kreaturen.
       Der alte Dispositions-Filter pruefte die Gesinnung des
       WIRKER-Tokens gegen die des Eintretenden: Stand die Kreatur
       neutral (Foundry-Default), blockierte er STILL jede Kreatur,
       egal welche Gesinnung - der rote Testpunkt 6. Gesinnungen
       sind am Tisch unzuverlaessig gepflegt, deshalb faellt der
       Filter ganz weg. */
    /* Festgehaltene werden nicht erneut angegriffen (RAW). */
    if (victim.hasCondition?.("bind")) {
      held.add(tokenDoc.id);
      lines.push(`<p>${game.i18n.format("TRAIT_ROOTWALL.CHAT_BRANCH_HELD_SKIP", { targetname: tokenDoc.name })}</p>`);
      continue;
    }
    /* [Gewandtheit<-Praezision]: das OPFER wuerfelt gegen den
       Praezision-Snapshot des Wesens. */
    const casterStub = {
      system: { attributes: { accurate: { label: "ATTRIBUTE.ACCURATE", total: Number(zf.precision ?? 10) } } },
    };
    const dodge = await baseRoll(victim, "quick", casterStub, "accurate", 0, 0, false);
    rolls.push(...(dodge.rolls ?? []));
    if (dodge.hasSucceed) {
      lines.push(
        `<p>${game.i18n.format("TRAIT_ROOTWALL.CHAT_BRANCH_DODGED", { targetname: tokenDoc.name, roll: dodge.diceResult, target: dodge.diceTarget })}</p>`
      );
      continue;
    }
    lines.push(
      `<p>${game.i18n.format("TRAIT_ROOTWALL.CHAT_BRANCH_HIT", { targetname: tokenDoc.name, roll: dodge.diceResult, target: dodge.diceTarget, count: damage })}</p>`
    );
    actions.push({ tokenId: tokenDoc.id, toughnessChange: -1 * damage });
    /* Meister: Misslingens-Wurf gegen die Aeste = zusaetzliche
       [Staerke<-Staerke]-Probe, Misslingen = festgehalten (bind +
       Befreiungskarte, Quelle 'rootwall'). */
    if (Number(zf.level ?? 1) >= 3) {
      const strongStub = {
        system: { attributes: { strong: { label: "ATTRIBUTE.STRONG", total: Number(zf.strong ?? 10) } } },
      };
      const hold = await baseRoll(victim, "strong", strongStub, "strong", 0, 0, false);
      rolls.push(...(hold.rolls ?? []));
      if (hold.hasSucceed) {
        lines.push(
          `<p>${game.i18n.format("TRAIT_ROOTWALL.CHAT_HOLD_BROKE", { targetname: tokenDoc.name, roll: hold.diceResult, target: hold.diceTarget })}</p>`
        );
      } else {
        lines.push(
          `<p>${game.i18n.format("TRAIT_ROOTWALL.CHAT_BRANCH_HELD", { targetname: tokenDoc.name, roll: hold.diceResult, target: hold.diceTarget })}</p>`
        );
        const { bindFrameGmActions } = await import("./item.js");
        actions.push(
          ...bindFrameGmActions({
            tokenId: tokenDoc.id,
            victimName: tokenDoc.name,
            source: "rootwall",
            sourceLabel: game.i18n.localize("TRAIT_LABEL.ROOTWALL"),
            liberate: {
              tokenId: tokenDoc.id,
              victimName: tokenDoc.name,
              /* v2.4 (Rudolfs Nachtest v2.3-a): Zielwert EXPLIZIT nach der
                 offiziellen [X<-Y]-Konvention (Vault Erfolgsprobe: X +
                 (10 - Y)) berechnet statt den Probenwert (hold.diceTarget)
                 zu uebernehmen - im Nachtest kam auf der Befreiungskarte
                 ein unerklaerter Wert an; die explizite Berechnung ist
                 settings- und klemmungsunabhaengig. Beispiel Rudolfs
                 Testwerte: Opfer-Staerke 12, Wirker-Staerke 15 -> Ziel
                 12 + (10 - 15) = 7. */
              target: getAttributeValue(victim, "strong") + (10 - Number(zf.strong ?? 10)),
              source: "rootwall",
              attr: game.symbaroum.api.getAttributeLabel(victim, "strong"),
              attackerName: String(zf.casterName ?? ""),
            },
            labelLine: game.i18n.format("TRAIT_ROOTWALL.CHAT_BIND_LABEL", { targetname: tokenDoc.name }),
            /* v2.3 (roter Testpunkt 10): Hier steht die BLOCKADE-Regions-
               Id (zf.wallRegionId am Annaeherungs-Flag), NICHT die Id der
               Annaeherungszone - releaseRootwallBinds vergleicht an allen
               Raeumungs-Stellen gegen die Blockade-Id (rootwallLink bzw.
               deleteRegion-Hook); der alte Annaeherungs-Abgleich sprang
               immer ab und liess die bind-Symbole der Opfer stehen. */
            extraBindData: { rootwallRegionId: zf.wallRegionId ?? region.id },
          })
        );
        held.add(tokenDoc.id);
      }
    }
  }
  const title = `<h4>${game.i18n.localize("TRAIT_LABEL.ROOTWALL")} - ${game.i18n.localize("TRAIT_ROOTWALL.CARD_BRANCHES_TITLE")}</h4>`;
  if (lines.length === 0 && rolls.length === 0) return;
  const content = `<div class="symbaroum chat ability"><div class="foreground">${title}${lines.join("")}</div></div>`;
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    content,
  });
  if (actions.length > 0) {
    await createModifyTokenChatButton(actions);
  }
}

/* Enter-Ausloesung (Behavior auf der Annaeherungszone, GM-routiert):
   nur der Eintretende. */
export async function rootwallZoneEnter(regionId, tokenId) {
  const region = canvas.scene?.regions?.get(regionId) ?? null;
  if (!region) return;
  const tokenDoc = region.parent?.tokens?.get(tokenId) ?? null;
  if (!tokenDoc?.actor || tokenDoc.hidden) return;
  await rootwallBranchAttack(region, [tokenDoc]);
}

/* SL-Taste "Aeste ausloesen": alle Token im Annaeherungs-Rahmen. */
export async function rootwallTriggerBranches(regionId, sceneId) {
  const scene = game.scenes?.get(sceneId) ?? canvas.scene;
  const region = scene?.regions?.get(regionId) ?? null;
  if (!region) return;
  /* LERNWEIS v2.2 (roter Testpunkt "Taste tut nichts"): RegionDocument
     .tokens ist beim Core ein SET (ReadonlySet<TokenDocument>), kein
     Array - .filter direkt darauf wirft TypeError. Array.from zuerst. */
  const inRegion = Array.from(region.tokens ?? []).filter((t) => !!t?.actor && !t.hidden);
  if (inRegion.length === 0) {
    ui.notifications.info(game.i18n.localize("AOE.ERR_NO_TOKENS"));
    return;
  }
  await rootwallBranchAttack(region, inRegion);
}

/* ==================================================================
   Raeumung: Zerstoerung/Bresche (Objekt-Engine), Regions-Ende,
   Fessel-Bereinigung, Tages-Flag */
/* ================================================================== */
/* Wand-Token eines verknuepften Wand-Actors loeschen (der Link am
   Actor nennt Region + Szene; das Wand-Token ist SL-angelegt, sein
   Actor traegt den rootwallLink). Die Core-Anhang-Kopplung raeumt
   angehaengte Regionen beim Token-Loeschen selbst mit. */
async function deleteRootwallTokens(wallActor) {
  const link = (await wallActor.getFlag("symbaroum", "rootwallLink")) ?? null;
  if (!link) return;
  const scene = game.scenes?.get(link.sceneId) ?? null;
  if (!scene) return;
  const wallTokens = (scene.tokens ?? []).filter((t) => t.actor?.id === wallActor.id);
  if (wallTokens.length === 0) return;
  /* v2.4 Reentranz-Guard: laeuft die Token-Loeschung fuer diese Wand
     bereits (Kaskade UND deleteRegion-Hook), springt der zweite Lauf
     still ab („Token does not exist"-Doppelloeschung). */
  const tokenKey = `token:${wallActor.id}`;
  if (rootwallCleanupInFlight.has(tokenKey)) return;
  rootwallCleanupInFlight.add(tokenKey);
  try {
    await scene.deleteEmbeddedDocuments("Token", wallTokens.map((t) => t.id));
  } catch (tokenError) {
    game.symbaroum.log("MM-2a v2: Wurzelwand-Token-Raeumung", tokenError);
  } finally {
    rootwallCleanupInFlight.delete(tokenKey);
  }
}

/* Fesseln der Wand loesen (RAW: "bis ... die Wand zerstoert oder
   bewegt wird"): bind-Conditions mit Quelle rootwall, deren gespeicherte
   Region-Id zur uebergebenen passt; ohne gespeicherte Id (Altlast)
   raeumen alle rootwall-Fesseln des Wesens. */
async function releaseRootwallBinds(regionId, casterActorId) {
  /* v2.4 Reentranz-Guard: laeuft die Fessel-Raeumung fuer diese
     Region-Id bereits (Objekt-Engine-Kaskade UND deleteRegion-Hook
     feuern beide mit der Blockade-Id), springt der zweite Lauf
     still ab - derselbe Effekt wurde sonst doppelt geloescht und
     Foundry meldete serverseitig „ActiveEffect does not exist". */
  const releaseKey = String(regionId ?? "");
  if (releaseKey && rootwallCleanupInFlight.has(releaseKey)) return;
  if (releaseKey) rootwallCleanupInFlight.add(releaseKey);
  try {
    for (const scene of game.scenes ?? []) {
      for (const tokenDoc of scene.tokens ?? []) {
        const actor = tokenDoc?.actor;
        if (!actor?.hasCondition?.("bind")) continue;
        const bindEffect = actor.hasCondition("bind");
        const fd = bindEffect?.getFlag?.("symbaroum", "flagData");
        if (!fd || String(fd.mm2Bind?.source ?? "") !== "rootwall") continue;
        const storedRegion = String(fd.rootwallRegionId ?? "");
        if (regionId && storedRegion && storedRegion !== String(regionId)) continue;
        try {
          await actor.removeCondition("bind");
        } catch (releaseError) {
          game.symbaroum.log("MM-2a v2: Wurzelwand-Fessel-Raeumung", releaseError);
        }
      }
    }
  } finally {
    if (releaseKey) rootwallCleanupInFlight.delete(releaseKey);
  }
  void casterActorId;
}

/* Region sauber beenden (wenn sie noch existiert). */
async function endRootwallRegion(scene, regionId) {
  if (!scene || !regionId) return;
  /* v2.4 Reentranz- und Existenz-Guard: laeuft die Loeschung fuer diese
     Region-Id bereits (Kaskade UND deleteRegion-Hook), springt der
     zweite Lauf still ab; eine Region, die der Core inzwischen selbst
     entfernt hat (Anhang-Kopplung beim Token-Loeschen), wird still
     uebersprungen - vorher kam es zum serverseitigen „Region does not
     exist"-Fehler. */
  const regionKey = String(regionId);
  if (rootwallCleanupInFlight.has(regionKey)) return;
  const region = scene.regions?.get(regionId);
  if (!region) return;
  rootwallCleanupInFlight.add(regionKey);
  try {
    await scene.deleteEmbeddedDocuments("Region", [regionId]);
  } catch (regionError) {
    game.symbaroum.log("MM-2a v2: Wurzelwand-Regions-Raeumung", regionError);
  } finally {
    rootwallCleanupInFlight.delete(regionKey);
  }
}

/* Zerstoerung/Bresche der Wurzelwand (Aufrufer: Objekt-Engine,
   item.js applyObjectToughnessChange): Annaeherungszone, Region,
   Wand-Token + Fesseln raeumen. breached = Bresche (Zaehigkeit 0,
   durchbrochene Wand ist passierbar) - beide Pfade beenden die Wand
   (RAW-Gebaeuderegeln: Zugaenglich/Zerstoert).
   v2.4: KEIN Tages-Flag mehr (Rudolfs Nachtest v2.3-c, bewusste
   RAW-Abweichung). Die REGIONEN werden VOR dem Wand-Token geraeumt:
   Das Loeschen des angehaengten Tokens reisst die Regionen im Core
   mit (Testplan Punkt 4) und liess die deleteRegion-Kaskade gegen
   die eigene Sequenz rennen; jetzt kaskadiert der deleteRegion-
   Hook (Annaeherungszone, Token, Fesseln) und die eigene Sequenz
   laeuft danach nur noch ueber die stillen Reentranz-/Existenz-
   Guards - keine Doppelloeschungen, keine „does not exist"-Fehler. */
export async function rootwallObjectDestroyed(wallActor, breached) {
  if (!wallActor) return;
  const link = (await wallActor.getFlag("symbaroum", "rootwallLink")) ?? null;
  if (!link) return; // kein Wurzelwand-Objekt: Objekt-Engine ohne Wand-Raeumung
  const scene = game.scenes?.get(link.sceneId) ?? null;
  const wallRegion = scene?.regions?.get(link.regionId) ?? null;
  const approachRegionId =
    wallRegion?.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG]?.approachRegionId ?? null;
  await endRootwallRegion(scene, link.regionId);
  await endRootwallRegion(scene, approachRegionId);
  await deleteRootwallTokens(wallActor);
  await releaseRootwallBinds(link.regionId, link.casterActorId);
  const wallName = wallActor.name ?? "";
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ alias: game.i18n.localize("DIALOG.SYSTEM_MESSAGE") }),
    content: `<div class="symbaroum chat ability"><div class="foreground"><div class="finalTxt"><p>${game.symbaroum.htmlEscape(wallName)}${game.i18n.localize(breached ? "TRAIT_ROOTWALL.CHAT_BREACHED_END" : "TRAIT_ROOTWALL.CHAT_DESTROYED_END")}</p></div></div></div>`,
  });
}

/* ==================================================================
   Hooks (Registrierung aus hooks.js, Muster registerAoeHooks) */
/* ================================================================== */
export function registerRootwallHooks() {
  /* SL-Karten-Tasten der Wurzelwand-Karte (Muster death-test-request). */
  Hooks.on("renderChatMessageHTML", async (chatItem, html) => {
    const branchesButtons = html.querySelectorAll("button.rootwall-branches");
    for (const btn of branchesButtons) {
      btn.addEventListener("click", async () => {
        await rootwallTriggerBranches(btn.dataset.regionId, btn.dataset.sceneId);
      });
    }
    const endButtons = html.querySelectorAll("button.rootwall-end");
    for (const btn of endButtons) {
      btn.addEventListener("click", async () => {
        const scene = game.scenes?.get(btn.dataset.sceneId) ?? canvas.scene;
        const region = scene?.regions?.get(btn.dataset.regionId) ?? null;
        if (region) await scene.deleteEmbeddedDocuments("Region", [region.id]);
      });
    }
  });

  /* Regions-Loeschung (SL-Ende-Taste, Regionen-Werkzeug, Token-
     Loeschung ueber die Core-Anhang-Kopplung, Objekt-Engine): Bei der
     BLOCKADE-Region kaskadiert das Wand-Ende - Annaeherungszone,
     Wand-Token und Fesseln raeumen, Tages-Flag NICHT setzen (nur
     Zerstoerung/Bresche sperrt bis zum naechsten Tag). Eine einzeln
     entfernte Annaeherungszone (SL-Entscheid im Regionen-Werkzeug)
     kaskadiert NICHT: die Blockade bleibt stehen. */
  Hooks.on("deleteRegion", async (region) => {
    const zf = region?.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
    if (!zf) return;
    if (zf.kind === "approach") return;
    const scene = region.parent;
    /* v2.4: Annaeherungszone ueber endRootwallRegion raeumen - der
       Reentranz-Guard dort faengt das Rennen gegen die Objekt-Engine-
       Kaskade ab, der Existenz-Check bleibt. */
    if (zf.approachRegionId) {
      await endRootwallRegion(scene, zf.approachRegionId);
    }
    const wallActor = game.actors?.get(String(zf.wallActorId ?? "")) ?? null;
    if (wallActor) await deleteRootwallTokens(wallActor);
    await releaseRootwallBinds(region.id, zf.casterActorId);
  });
}
