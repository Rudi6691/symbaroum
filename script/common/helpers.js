/* ==================================================================
   helpers.js - gemeinsame Helfer der Paket-Dateien (Stufe S1
   "Helfer-Basis", Stufenplan Code-Verschlankung, Rudolf 11.12.2026)

   Kanonische Fundstelle fuer Bausteine, die vorher als Kopien in
   aoe.js, mm3.js und mm4.js lagen. Die alten Namen bleiben dort als
   einzeilige Weiterleitungen bestehen; neue Pakete (ab MM-5)
   importieren direkt von hier.

   Foundry-Core zuerst (AGENTS.md Abschnitt 4, Kurzpruefung gegen
   Build 371, Rudolfs Entscheidung 11.12.2026 "Core fuer beide"):
   - escapeHtml baut auf foundry.utils.escapeHTML auf.
   - tokenCenter baut auf TokenDocument#getCenterPoint auf (rechnet
     Rastergroesse und Hex-Raster selbst ein).
   - collectRegionTokens nutzt Core region.tokens und
     TokenDocument#testInsideRegion; einen Core-Sammler mit dieser
     Rueckfalle gibt es nicht.
   - stackedButtonsOnRender: DialogV2 kennt keine Option fuer
     untereinander stehende Tasten, daher Eigenbau (Brew-Menue-Rezept).
   ================================================================== */

/* HTML-Escape fuer Namen in Chat-Karten. Core-Funktion; null und
   undefined werden zu "" (Core wuerde "null" ausgeben). */
export function escapeHtml(value) {
  return foundry.utils.escapeHTML(String(value ?? ""));
}

/* Rastergroesse in Pixeln je Feld: Szene des Tokens, sonst aktive
   Leinwand, sonst 100. */
function gridSizeOf(tokenDoc) {
  const grid = tokenDoc?.parent?.grid ?? canvas?.grid;
  return Number(grid?.sizeX ?? grid?.size ?? 0) || 100;
}

/* Mittelpunkt eines Tokens in Pixeln. Bevorzugt Core
   TokenDocument#getCenterPoint (auch fuer ein uebergebenes Placeable
   ueber dessen document). Rueckfalle fuer Daten ohne Core-Methode
   (z. B. Testattrappen): Position + Breite x Rastergroesse / 2.
   gridSize ist optional und gilt nur fuer die Rueckfalle. */
export function tokenCenter(tokenDoc, gridSize) {
  const doc = typeof tokenDoc?.getCenterPoint === "function" ? tokenDoc : tokenDoc?.document;
  if (typeof doc?.getCenterPoint === "function") {
    const { x, y } = doc.getCenterPoint();
    return { x, y };
  }
  const size = Number(gridSize) || gridSizeOf(tokenDoc);
  const width = Number(tokenDoc?.width) || 1;
  const height = Number(tokenDoc?.height) || 1;
  return {
    x: (Number(tokenDoc?.x) || 0) + (width * size) / 2,
    y: (Number(tokenDoc?.y) || 0) + (height * size) / 2,
  };
}

/* Token in einer Region (Opfer-Sammlung). Core region.tokens; ist die
   Menge leer, Rueckfalle ueber TokenDocument#testInsideRegion je
   Token der Leinwand (bounds-basiert), danach region.testPoint, falls
   vorhanden. Versteckte Token und Token ohne Akteur fallen heraus.
   Bisher aoe.js _collectRegionTokens (F5, Rudolfs Freigabe 20.11.)
   und die Kopie mm3.js mm3CollectRegionTokens. */
export function collectRegionTokens(region) {
  let tokens = [...(region?.tokens ?? [])];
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
          console.warn("Symbaroum: testInsideRegion fallback failed", regionTestError);
        }
      }
      if (!inside && typeof region?.testPoint === "function") {
        const point = { x: placeable.center?.x ?? doc.x, y: placeable.center?.y ?? doc.y, elevation: doc.elevation ?? 0 };
        try {
          if (region.testPoint(point)) inside = true;
        } catch (pointError) {
          /* geometrische Rueckfalle gescheitert - Token bleibt draussen */
        }
      }
      if (inside) tokens.push(doc);
    }
  }
  return tokens.filter((td) => !!td?.actor && !td?.hidden);
}

/* Brew-Menue-Rezept als onRender fuer symbDialog: Tasten untereinander
   in voller Breite. width 100% braucht das wichtige Inline-Style gegen
   die System-Regel "dialog.symb-dialog footer button" (width:auto
   !important); box-sizing und align-self sichern gleiche Breite.
   Dialogbreite setzt der Aufrufer (ueblich 460).
   Aufruf: symbDialog({ ..., onRender: stackedButtonsOnRender }) */
export function stackedButtonsOnRender(element) {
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
}

/* Zonen-Bereitkarte stilllegen (Muster aoe.js _settleZoneCards): alle
   Chat-Karten mit dem Karten-Flag flagKey fuer diese Region/Szene
   zeigen danach nur noch Zonen-Name plus Ende-Text, die Tasten
   verschwinden; die Karte bleibt als Beleg im Chat. Bisher
   mm3SettleConeCards (MM-3-Kegel), seit MM-5 v1 (11.12.2026) auch
   fuer die Mental-Zonen (traitMental.js). */
export async function settleFlaggedZoneCards(flagKey, regionId, sceneId, endText) {
  for (const message of game.messages ?? []) {
    const card = message.flags?.symbaroum?.[flagKey];
    if (!card || String(card.regionId ?? "") !== String(regionId) || String(card.sceneId ?? "") !== String(sceneId)) continue;
    try {
      await message.update({
        content: `<div class="symbaroum aoe-card"><div class="aoe-card-line"><i class="fas fa-draw-polygon"></i><b>${escapeHtml(
          card.name ?? ""
        )}</b></div><div class="aoe-card-detail">${escapeHtml(endText)}</div></div>`,
      });
    } catch (settleError) {
      game.symbaroum.log("Zonenkarte stilllegen", settleError);
    }
  }
}

/* Anfragekarte nach dem Klick entfernen (MM-5 v1.1, Rudolfs Testrunde
   MM-5 v1 Punkt 8.2 "zu 6"): Spieler duerfen eine von der SL erstellte
   Chat-Karte nicht loeschen. Wer das Recht hat, loescht direkt; sonst
   bittet der Client die aktive SL ueber die Core-Query
   'symbaroum.deleteRequestCard' (Muster aoe.js requestAoeZoneInstall).
   Die SL loescht nur Karten mit einer der Anfrage-Klassen in
   REQUEST_CARD_CLASSES, damit die Query kein allgemeiner Loesch-Weg ist. */
export const REQUEST_CARD_CLASSES = ["mental-shake-request", "mm4-resist-request"];

function isRequestCard(message) {
  const content = String(message?.content ?? "");
  return REQUEST_CARD_CLASSES.some((cls) => content.includes(cls));
}

export async function deleteRequestCard(message) {
  if (!message) return false;
  if (game.user?.isGM || message.canUserModify?.(game.user, "delete")) {
    await message.delete();
    return true;
  }
  const gm = game.users?.activeGM ?? null;
  if (!gm) return false;
  const result = await gm.query("symbaroum.deleteRequestCard", { messageId: String(message.id) }, { timeout: 10000 });
  return result === true;
}

export async function deleteRequestCardQueryHandler({ messageId } = {}) {
  const message = game.messages?.get(String(messageId ?? "")) ?? null;
  if (!message || !isRequestCard(message)) return false;
  await message.delete();
  return true;
}

/* Registrierung der Query (Aufruf aus hooks.js; CONFIG.queries erst
   im ready, Muster registerAoeHooks). */
export function registerRequestCardQuery() {
  Hooks.once("ready", () => {
    globalThis.CONFIG.queries ??= {};
    globalThis.CONFIG.queries["symbaroum.deleteRequestCard"] = deleteRequestCardQueryHandler;
  });
}

/* Empfaenger fuer SL-plus-Besitzer-Karten (MM-5 v1.2, Rudolfs
   Testrunde MM-5 v1 Punkt 8.2, Freigabe 11.12.2026): alle SL, alle
   Nutzer mit OWNER-Recht am Akteur und der erstellende Nutzer selbst
   (er muss seine eigene Karte bedienen koennen). Ohne Akteur bleiben
   SL und Ersteller. Core kennt keinen fertigen "Besitzer-Whisper";
   Muster: Besitzer-Suche per testUserPermission (mm3.js Grabeskaelte-
   Karte, aoe.js Widerstandskarte). Rueckgabe: eindeutige Nutzer-Ids. */
export function ownerWhisperIds(actor) {
  const ids = new Set();
  for (const user of game.users ?? []) {
    if (user.isGM || actor?.testUserPermission?.(user, "OWNER")) ids.add(String(user.id));
  }
  if (game.user?.id) ids.add(String(game.user.id));
  return [...ids];
}

/* Genau EIN Client fuehrt Folge-Schreibvorgaenge eines Dokument-Hakens
   aus (Rudolfs Testrunde Karten-Sichtbarkeit Schritt 2, Befund
   Hymnenende, Freigabe 11.12.2026). on*-Haken wie deleteActiveEffect
   feuern auf JEDEM verbundenen Client; ohne Wache schreiben alle, die
   duerfen (Doppel-Buchung), und alle anderen werfen Rechte-Fehler.
   Regel: ist eine SL aktiv, nur die aktive SL (Core game.users.activeGM,
   Muster mm4.js isActiveGM). Ohne SL (Rueckfall, Rudolf: "sollte nicht
   vorkommen") der erste aktive Besitzer nach Nutzer-Id. */
export function isPrimaryClient(actor) {
  const activeGM = game.users?.activeGM ?? null;
  if (activeGM) return String(activeGM.id) === String(game.user?.id ?? "");
  const owners = [...(game.users ?? [])]
    .filter((user) => user.active && !user.isGM && actor?.testUserPermission?.(user, "OWNER"))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return owners.length > 0 && String(owners[0].id) === String(game.user?.id ?? "");
}
