/* ==================================================================
   MM-2a Commit 2 (Rudolfs Bau-Freigabe 05.12.2026, RAW: Wurzelwand,
   Monsterkodex, Vault-Abgleich 05.12.): Wurzelwand als klickbares
   Monstermerkmal im WEB-Muster (Netz-Zonen-Praezedenz aus MM-Paket 2;
   die generische AoE-Kraftzonen-Maschine passt nicht, weil ihre
   Aktivierung einen Wuerfeldialog und Folge-Proben gegen einen
   AKTEURS-Snapshot laeuft, die Aeste der Wurzelwand aber OPPOSITIONS-
   Proben DES OPFERS gegen die Praezision/Staerke des Wesens sind).

   Umsetzung nach den genehmigten Entscheidungen:
   - BLOCKADE C (Default hart): die Wand-Region bekommt die Core-Wall-
     Restriction Typ 'move' - Bewegung durch die Wand ist blockiert.
     Abschaltbar: die SL entfernt die Restriction im Regionen-Werkzeug
     (Foundry-Regionseinstellung), Werte/Geomtrie ebenfalls dort.
   - SCHADSBUCHUNG b (vollwertiger verknuepfter Objekt-Actor): die
     Wand errichtet einen Monster-Actor mit Objekt-Kennzeichen
     (Commit-1-Engine) und Werten 10/5/5 (Zaehigkeit (O) 10, Bruchpunkt
     5, Befestigung 5 = Ruestungs-Item 1W10, NSC-Festwert 5) plus
     eigenem Token ("vom SL platziert") in der Wand-Mitte. Angriffe
     gegen das Wand-Token laufen durch die Objekt-Engine (keine
     Verteidigungsprobe, Befestigung, Bruchpunkt-Rundensumme,
     Zerstoerung/Bresche siehe item.js applyObjectToughnessChange).
   - AESTE (beides einstellbar): Novize ohne Aeste; ab Adept traegt
     die Region ein TOKEN_ENTER-Behavior (automatische Ausloesung auf
     den Eintretenden, Feindfilter ueber Disposition), ZUSATZLICH
     hat die Wurzelwand-Karte eine SL-Taste "Aeste ausloesen" gegen
     ALLE Feinde in der Flaeche (SL kann das Behavior im Regionen-
     Werkzeug entfernen und nur manuell ausloesen). Adept: [GE<-PR]-
     Probe des Opfers, Misslingens-Schaden 3 (Ruestung ignoriert);
     Meister: 5 Schaden und bei Misserfolg zusaetzlich [ST<-ST]-Probe,
     Misslingen = festgehalten (bind, Befreiungskarte mm2Liberate,
     Registry-Quelle 'rootwall' in config.js bindSources). Festge-
     haltene werden von den Aesten nicht erneut angegriffen (RAW).
   - VERSCHIEBEN: erneuter Kachel-Klick versetzt die bestehende Wand
     (alte Region + Wand-Token werden entfernt, neue Platzierung;
     RAW "neue aktive Aktion", Aktionsbuchung bleibt SL-Sache).
   - ZERSTOERT: Ueberschreitet die Rundensumme den Bruchpunkt (oder
     faellt die Zaehigkeit auf 0 = Bresche), raeumt die Objekt-Engine
     ueber rootwallObjectDestroyed Region, Wand-Token und Fesseln;
     das Wesen kann bis zum naechsten Spieltag keine neue Wurzelwand
     errichten (Actor-Flag rootwallUsedDay, SL kann es manuell
     loeschen). Die Wand bleibt eine ganze Szene bestehen.

   GM-only: Regionen mit Behaviors duerfen nur SL anlegen (Foundry-
   Regel, Netz-Praezedenz) - Monstermerkmale spielen ohnehin SLs. */
import { baseRoll, createModifyTokenChatButton } from "./roll.js";
/* RAW-Analyse Kraefte gegen Objekte (10.12., Rudolfs R4-Entscheidung
   "Objekte immer ausfiltern"): Objekt-Skip fuer die Wurzelwand-Aeste.
   Kein Import-Zyklus: item.js laedt rootwall.js nur dynamisch. */
import { isObjectActor } from "./item.js";

/* Region-Flag der Wurzelwand (eigener Namensraum, unsichtbar fuer die
   generische Zonen-Maschine, Muster flags.symbaroum.mm2WebZone). */
const ROOTWALL_ZONE_FLAG = "mm2RootwallZone";
/* Spieltag-Stempel fuer "keine neue Wurzelwand bis zum naechsten Tag". */
export function rootwallDayStamp() {
  return Math.floor(Number(game.time?.worldTime ?? 0) / 86400);
}

/* Aktive Wurzelwand-Region eines Wesens in der aktuellen Szene
   ( hoechstens EINE Wand je Wesen, RAW "verschieben" statt zweiter
   Wand). */
function findRootwallRegion(scene, casterActorId) {
  for (const region of scene?.regions ?? []) {
    const zf = region.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
    if (zf && String(zf.casterActorId ?? "") === String(casterActorId)) return region;
  }
  return null;
}

/* Feind-Filter (RAW "Feinde, die sich der Mauer naehern"): Disposition
   des eintretenden Tokens gegen die Disposition des Wirker-Tokens,
   neutrale Token bleiben unangetastet. Rein, testbar. */
export function rootwallIsEnemyOf(tokenDisposition, casterDisposition) {
  if (Number(casterDisposition ?? 0) === 0) return false;
  return Number(tokenDisposition ?? 0) === -1 * Number(casterDisposition ?? 0);
}

/* TOKEN_ENTER-Behavior der Wurzelwand (ab Adept): GM-Routing und
   moved-Guard wie das Netz-Zonen-Script - das Behavior feuert auf
   ALLEN Clients, ausfuehrt der aktive GM; das Aktivierungs-Ereignis
   (moved === false) bleibt still. */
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
   Platzierung (Kachel-Klick, CASTING_NOT - aufgerufen aus item.js
   rootwallWallResult) */
/* ================================================================== */
export async function rootwallWallPlace(functionStuff) {
  try {
    const caster = functionStuff?.actor ?? null;
    if (!caster) return null;
    const level = Number(functionStuff.powerLvl?.level ?? 1);
    const scene = canvas?.scene;
    if (!scene) {
      ui.notifications.warn(game.i18n.localize("AOE.ERR_NO_SCENE"));
      return null;
    }
    /* RAW: wurde die Wand ZERSTOERT, keine neue bis zum naechsten
       Tag. Das Tag-Flag sitzt am Wirker; die SL kann es manuell
       loeschen (Ausnahme-Spiel). Verschieben ist hiervon nicht
       betroffen (keine Zerstoerung). */
    const used = (await caster.getFlag("symbaroum", "rootwallUsedDay")) ?? null;
    if (used && Number(used.day ?? -1) === rootwallDayStamp()) {
      ui.notifications.warn(game.i18n.format("TRAIT_ROOTWALL.NOTIFY_USED_TODAY", { name: caster.name }));
      return null;
    }
    /* GM-only (Behaviors, Netz-Praezedenz). */
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("TRAIT_ROOTWALL.NOTIFY_GM_ONLY"));
      return null;
    }
    /* Verschieben: bestaehende Wand des Wesens endet (Region loeschen
       - der deleteRegion-Hook raeumt Wand-Token und Fesseln). */
    const existing = findRootwallRegion(scene, caster.id);
    let moved = false;
    if (existing) {
      await scene.deleteEmbeddedDocuments("Region", [existing.id]);
      moved = true;
    }
    const casterName = functionStuff.actingCharName ?? caster.name;
    const gridSize = Math.max(1, Math.round(scene.grid?.size ?? 0)) || 100;
    const lengthCells = 5; // Mauer: 2 Bewegungsaktionen zum Umgehen (10 m)
    const behaviors =
      level >= 2
        ? [{ type: "executeScript", system: { source: ROOTWALL_ZONE_ENTER_SCRIPT, events: [CONST.REGION_EVENTS.TOKEN_ENTER] } }]
        : [];
    const regionData = {
      name: game.i18n.format("TRAIT_ROOTWALL.ZONE_NAME", { name: casterName }),
      color: game.user.color,
      displayMeasurements: true,
      highlightMode: "coverage",
      visibility: CONST.REGION_VISIBILITY?.ALWAYS,
      shapes: [
        {
          type: "rectangle",
          /* Anker = Mittelpunkt einer langen Seite (Flammenwand-Linien-
             Muster): die Wand erstreckt sich ± halbe Laenge um den
             Klickpunkt, 1 Feld dick, frei drehbar. */
          x: 0,
          y: 0,
          rotation: 0,
          width: lengthCells * gridSize,
          height: gridSize,
          anchorX: 0.5,
          anchorY: 0,
        },
      ],
      restriction: { enabled: true, type: "move", priority: 0 },
      behaviors,
      flags: {
        symbaroum: {
          [ROOTWALL_ZONE_FLAG]: {
            level,
            casterActorId: caster.id,
            casterName,
            /* Snapshot der Wirker-Werte (Praezision/Staerke) zur
               Auslosezeit - Aeste-Proben laufen spaeter gegen diese
               Werte, auch wenn das Wesen zwischenzeitlich faellt. */
            precision: Number(caster.system?.attributes?.accurate?.total ?? 10),
            strong: Number(caster.system?.attributes?.strong?.total ?? 10),
            placedDay: rootwallDayStamp(),
          },
        },
      },
    };
    let placed = null;
    try {
      placed = await canvas.regions.placeRegions([regionData]);
    } catch (placeError) {
      game.symbaroum.log("MM-2a: Wurzelwand-Platzierung", placeError);
      return null;
    }
    if (!Array.isArray(placed) || placed.length === 0) return null;
    const region = placed[0];
    const zf = region.flags.symbaroum[ROOTWALL_ZONE_FLAG];
    /* Objekt-Actor + Wand-Token (Schadensbuchung b): Werte 10/5/5,
       Befestigung 5 als Ruestungs-Item 1W10 (NSC-Festwert 5). */
    const wallActor = await Actor.create(
      {
        name: game.i18n.format("TRAIT_ROOTWALL.WALL_NAME", { name: casterName }),
        type: "monster",
        system: {
          isObject: true,
          breakpoint: 5,
          creatureCategory: "",
          creatureSubtype: "",
          health: { toughness: { value: 10, max: 10, threshold: 0 } },
        },
      },
      { renderSheet: false }
    );
    if (wallActor) {
      await wallActor.createEmbeddedDocuments("Item", [
        {
          name: game.i18n.localize("TRAIT_ROOTWALL.FORTIFICATION_NAME"),
          type: "armor",
          system: { baseProtection: "1d10", bonusProtection: "" },
        },
      ]);
      await wallActor.setFlag("symbaroum", "rootwallLink", {
        regionId: region.id,
        sceneId: scene.id,
        casterActorId: caster.id,
      });
      /* Wand-Token in der Wand-Mitte (SL kann es frei verschieben -
         die Bruchpunkt-Logik haengt am Actor, nicht an der Position). */
      const shape = region.shapes?.[0];
      const tx = Math.max(0, Math.round(Number(shape?.x ?? 0) - gridSize / 2));
      const ty = Math.max(0, Math.round(Number(shape?.y ?? 0) - gridSize / 2));
      try {
        await scene.createEmbeddedDocuments("Token", [
          { name: wallActor.name, x: tx, y: ty, actorId: wallActor.id },
        ]);
      } catch (tokenError) {
        game.symbaroum.log("MM-2a: Wurzelwand-Token", tokenError);
      }
    }
    await postRootwallCard(region, zf, moved);
    return null;
  } catch (rootwallError) {
    game.symbaroum.log("MM-2a: Wurzelwand-Platzierung", rootwallError);
    return null;
  }
}

/* Wurzelwand-Karte (persistentes Bedienzentrum, Muster aoe-zone-card
   als Inline-HTML: keine neue hbs-Vorlage): Wertezeile, Aeste-Taste
   (ab Adept), Versetzen- und Entfernen-Tasten. */
async function postRootwallCard(region, zf, moved) {
  const infoLines = [
    `<p>${game.i18n.format("TRAIT_ROOTWALL.CARD_VALUES", { name: game.symbaroum.htmlEscape(zf.casterName ?? "") })}</p>`,
    `<p>${game.i18n.localize("TRAIT_ROOTWALL.CARD_BLOCKADE")}</p>`,
  ];
  if (moved) infoLines.unshift(`<p>${game.i18n.localize("TRAIT_ROOTWALL.CARD_MOVED")}</p>`);
  const buttons = [];
  if (Number(zf.level ?? 1) >= 2) {
    buttons.push(
      `<button class="rootwall-branches" data-region-id="${region.id}" data-scene-id="${region.parent?.id ?? ""}">${game.i18n.localize("TRAIT_ROOTWALL.BUTTON_BRANCHES")}</button>`
    );
  }
  buttons.push(
    `<button class="rootwall-move" data-region-id="${region.id}" data-scene-id="${region.parent?.id ?? ""}">${game.i18n.localize("TRAIT_ROOTWALL.BUTTON_MOVE")}</button>`
  );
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
    content,
    flags: { symbaroum: { rootwallCard: { regionId: region.id, sceneId: region.parent?.id ?? null } } },
  });
}

/* ==================================================================
   Aeste (ab Adept): Opfer-Proben + Schadens-/Fessel-Buchung */
/* ================================================================== */
async function rootwallBranchAttack(region, tokenDocs) {
  const zf = region?.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
  if (!zf || Number(zf.level ?? 1) < 2) return;
  const scene = region.parent;
  const casterToken = scene?.tokens?.find((t) => t.actor?.id === zf.casterActorId) ?? null;
  const casterDisposition = Number(casterToken?.disposition ?? 0);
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
    /* RAW "Feinde": Dispositionsfilter gegen das Wesen. */
    if (!rootwallIsEnemyOf(Number(tokenDoc.disposition ?? 0), casterDisposition)) continue;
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
              target: Number(hold.diceTarget ?? 10),
              source: "rootwall",
              attr: game.symbaroum.api.getAttributeLabel(victim, "strong"),
              attackerName: String(zf.casterName ?? ""),
            },
            labelLine: game.i18n.format("TRAIT_ROOTWALL.CHAT_BIND_LABEL", { targetname: tokenDoc.name }),
            extraBindData: { rootwallRegionId: region.id },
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

/* Enter-Ausloesung (Behavior, GM-routiert): nur der Eintretende. */
export async function rootwallZoneEnter(regionId, tokenId) {
  const region = canvas.scene?.regions?.get(regionId) ?? null;
  if (!region) return;
  const tokenDoc = region.parent?.tokens?.get(tokenId) ?? null;
  if (!tokenDoc?.actor || tokenDoc.hidden) return;
  await rootwallBranchAttack(region, [tokenDoc]);
}

/* SL-Taste "Aeste ausloesen": alle Token in der Flaeche. */
export async function rootwallTriggerBranches(regionId, sceneId) {
  const scene = game.scenes?.get(sceneId) ?? canvas.scene;
  const region = scene?.regions?.get(regionId) ?? null;
  if (!region) return;
  const inRegion = (region.tokens ?? []).filter((t) => !!t?.actor && !t.hidden);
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
/* Wand-Token eines verknuepften Wand-Actors loeschen (Token-Flag
   nicht noetig: der Link am Actor nennt Region + Szene). */
async function deleteRootwallTokens(wallActor) {
  const link = (await wallActor.getFlag("symbaroum", "rootwallLink")) ?? null;
  if (!link) return;
  const scene = game.scenes?.get(link.sceneId) ?? null;
  if (!scene) return;
  const wallTokens = (scene.tokens ?? []).filter((t) => t.actor?.id === wallActor.id);
  if (wallTokens.length === 0) return;
  try {
    await scene.deleteEmbeddedDocuments("Token", wallTokens.map((t) => t.id));
  } catch (tokenError) {
    game.symbaroum.log("MM-2a: Wurzelwand-Token-Raeumung", tokenError);
  }
}

/* Fesseln der Wand loesen (RAW: "bis ... die Wand zerstoert oder
   bewegt wird"): bind-Conditions mit Quelle rootwall, deren gespeicherte
   Region-Id zur uebergebenen passt; ohne gespeicherte Id (Altlast)
   raeumen alle rootwall-Fesseln des Wesens. */
async function releaseRootwallBinds(regionId, casterActorId) {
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
        game.symbaroum.log("MM-2a: Wurzelwand-Fessel-Raeumung", releaseError);
      }
    }
  }
  void casterActorId;
}

/* Region sauber beenden (wenn sie noch existiert). */
async function endRootwallRegion(scene, regionId) {
  if (!scene || !regionId) return;
  if (!scene.regions?.get(regionId)) return;
  try {
    await scene.deleteEmbeddedDocuments("Region", [regionId]);
  } catch (regionError) {
    game.symbaroum.log("MM-2a: Wurzelwand-Regions-Raeumung", regionError);
  }
}

/* Zerstoerung/Bresche der Wurzelwand (Aufrufer: Objekt-Engine,
   item.js applyObjectToughnessChange): Region + Wand-Token + Fesseln
   raeumen, Tages-Flag am Wirker setzen. breached = Bresche (Zaehigkeit
   0, durchbrochene Wand ist passierbar) - beide Pfade beenden die
   Wand (RAW-Gebaeuderegeln: Zugaenglich/Zerstoert). */
export async function rootwallObjectDestroyed(wallActor, breached) {
  if (!wallActor) return;
  const link = (await wallActor.getFlag("symbaroum", "rootwallLink")) ?? null;
  if (!link) return; // kein Wurzelwand-Objekt: Objekt-Engine ohne Wand-Raeumung
  const scene = game.scenes?.get(link.sceneId) ?? null;
  const region = scene?.regions?.get(link.regionId) ?? null;
  const caster = game.actors?.get(link.casterActorId) ?? null;
  await deleteRootwallTokens(wallActor);
  await releaseRootwallBinds(link.regionId, link.casterActorId);
  await endRootwallRegion(scene, link.regionId);
  if (caster) {
    await caster.setFlag("symbaroum", "rootwallUsedDay", {
      day: rootwallDayStamp(),
      breached: breached === true,
    });
  }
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
    const moveButtons = html.querySelectorAll("button.rootwall-move");
    for (const btn of moveButtons) {
      btn.addEventListener("click", async () => {
        const scene = game.scenes?.get(btn.dataset.sceneId) ?? canvas.scene;
        const region = scene?.regions?.get(btn.dataset.regionId) ?? null;
        if (!region) return;
        const zf = region.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
        const caster = game.actors?.get(zf?.casterActorId ?? "") ?? null;
        if (!caster) return;
        /* Versetzen = Wand neu platzieren: Region loeschen (Hook raeumt
           Token/Fesseln), dann Kachel-Platzierung erneut ausfuehren
           (GL-Client nur die Loeschung; die SL platziert selbst). */
        await scene.deleteEmbeddedDocuments("Region", [region.id]);
        const { rootwallWallPlace } = await import("./rootwall.js");
        await rootwallWallPlace({
          actor: caster,
          powerLvl: { level: Number(zf?.level ?? 1) },
          actingCharName: zf?.casterName ?? caster.name,
        });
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

  /* Regions-Loeschung (SL-Ende-Taste, Versetzen, Regionen-Werkzeug):
     Wand-Token raeumen, Fesseln loesen, Tages-Flag NICHT setzen
     (nur Zerstoerung/Bresche sperrt bis zum naechsten Tag; das
     planvolle Versetzen/Entfernen bleibt RAW-frei). */
  Hooks.on("deleteRegion", async (region) => {
    const zf = region?.flags?.symbaroum?.[ROOTWALL_ZONE_FLAG];
    if (!zf) return;
    const scene = region.parent;
    const wallTokens = (scene?.tokens ?? []).filter(
      (t) => t.actor?.getFlag?.("symbaroum", "rootwallLink")?.regionId === region.id
    );
    if (wallTokens.length > 0) {
      try {
        await scene.deleteEmbeddedDocuments("Token", wallTokens.map((t) => t.id));
      } catch (tokenError) {
        game.symbaroum.log("MM-2a: Wurzelwand-Token-Raeumung (Region geloescht)", tokenError);
      }
    }
    await releaseRootwallBinds(region.id, zf.casterActorId);
  });
}
