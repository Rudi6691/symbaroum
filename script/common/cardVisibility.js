/* ==================================================================
   cardVisibility.js - Karten-Sichtbarkeit "Karten nur fuer Beteiligte"
   (Schritt 1, Rudolfs Freigabe "Baue es" 11.12.2026; Konzept Vault
   10-Projekte/"Karten-Sichtbarkeit - Konzept.md")

   Regel (Rudolfs Entscheidungen 1-4, 11.12.2026):
   - Aktions-/Ergebniskarten (Art A): SL + Besitzer des Handelnden +
     Besitzer der Betroffenen. Ist der Handelnde oder ein Betroffener
     Mitglied der Reisegruppe (travel.js getTravelGroup, einzige
     Mitglieder-Quelle), sehen zusaetzlich alle Besitzer aller
     Mitglieder die Karte.
   - Hinweise zur eigenen Handlung (Art B, z. B. "keine Ziele",
     Netz-Geschosse der Runde): nur SL + Besitzer des Handelnden, ohne
     Gruppenregel.
   - Welt-Einstellung 'cardsParticipantsOnly' (Vorgabe an); aus = alte,
     oeffentliche Karten.
   - Der Foundry-Wurfmodus (privat/blind/nur ich) verengt weiter: Hat
     die Karte schon Empfaenger, bleiben sie unangetastet. Der Helfer
     wird NACH ChatMessage.applyMode aufgerufen.
   - v1.1 (Rudolfs Testrunde Schritt 1, Punkt 9 rot, Freigabe "Dann
     baue v1.1" 11.12.2026): Wurfmodus kommt aus Core. Aufrufer nutzen
     ChatMessage.applyMode(chatData) OHNE festes "public" (Core liest
     dann die Spieler-Einstellung core.messageMode); ein festes "public"
     leerte die Empfaenger. Ist der Modus nicht "public", entscheidet
     allein Core (der Helfer ruft applyMode selbst, falls der Aufrufer
     es nicht tat); die Beteiligten-Regel greift nur bei "public" und
     nur bei eingeschalteter Einstellung.
   - v1.1 (Wunsch zu Punkt 6): verdeckte Platzhalter ("SL hat privat
     gewuerfelt") blendet registerCardVisibilityHooks fuer Nicht-
     Berechtigte aus; der Wuerfelnde selbst und die SL sehen sie.

   Foundry-Core (Kurzpruefung, AGENTS.md Abschnitt 4): Core kennt nur
   den Wurfmodus (ich / SL / alle) und das whisper-Feld; "Besitzer der
   Beteiligten" oder "Gruppe" gibt es nicht. Genutzt werden whisper
   und testUserPermission (ueber helpers.js ownerWhisperIds).
   ================================================================== */
import { ownerWhisperIds } from "./helpers.js";
import { getTravelGroup } from "./travel.js";

export const CARD_VISIBILITY_SETTING = "cardsParticipantsOnly";

export const CARD_KIND = Object.freeze({ ACTION: "action", HINT: "hint" });

/* Welt-Einstellung registrieren (Aufruf aus hooks.js init). */
export function registerCardVisibilitySetting() {
  game.settings.register("symbaroum", CARD_VISIBILITY_SETTING, {
    name: "SYMBAROUM.CARDS_PARTICIPANTS_ONLY",
    hint: "SYMBAROUM.CARDS_PARTICIPANTS_ONLY_HINT",
    scope: "world",
    type: Boolean,
    default: true,
    config: true,
  });
}

export function cardVisibilityActive() {
  try {
    return game.settings.get("symbaroum", CARD_VISIBILITY_SETTING) !== false;
  } catch (settingError) {
    return false;
  }
}

/* Akteur aus Akteur, Token-Dokument oder Placeable. */
function asActor(entry) {
  if (!entry) return null;
  if (entry.documentName === "Actor" || typeof entry.testUserPermission === "function") return entry;
  return entry.actor ?? entry.document?.actor ?? null;
}

/* Empfaenger-Ids einer Karte. actor = Handelnder, affected = Betroffene
   (Akteure, Token-Dokumente oder Placeables). */
export function cardAudience({ kind = CARD_KIND.ACTION, actor = null, affected = [] } = {}) {
  const ids = new Set(ownerWhisperIds(asActor(actor)));
  if (kind === CARD_KIND.HINT) return [...ids];
  const participants = [asActor(actor), ...(affected ?? []).map(asActor)].filter(Boolean);
  for (const participant of participants) {
    for (const id of ownerWhisperIds(participant)) ids.add(id);
  }
  const group = getTravelGroup() ?? [];
  const groupIds = new Set(group.map((member) => String(member.id)));
  if (participants.some((participant) => groupIds.has(String(participant.id)))) {
    for (const member of group) {
      for (const id of ownerWhisperIds(member)) ids.add(id);
    }
  }
  return [...ids];
}

/* Aktueller Wurfmodus des Nutzers (Core-Client-Einstellung). */
export function currentMessageMode() {
  try {
    return game.settings.get("core", "messageMode") ?? "public";
  } catch (modeError) {
    return "public";
  }
}

/* chatData um die Empfaenger ergaenzen. Laesst vorhandene Empfaenger
   (Wurfmodus privat/blind/nur ich, SL-Karten) stehen und tut bei
   abgeschalteter Einstellung nichts. Gibt chatData zurueck. */
export function applyCardAudience(chatData, options = {}) {
  if (!chatData) return chatData;
  /* Schritt 2: nicht-oeffentlicher Modus geht immer an Core, auch wenn
     der Aufrufer schon SL-Empfaenger gesetzt hat (Core behaelt sie bei
     "gm"/"blind" und setzt erst dann das blind-Flag). */
  const mode = currentMessageMode();
  if (mode && mode !== "public") {
    ChatMessage.applyMode(chatData, mode);
    return chatData;
  }
  if (Array.isArray(chatData.whisper) && chatData.whisper.length > 0) return chatData;
  if (!cardVisibilityActive()) return chatData;
  chatData.whisper = cardAudience(options);
  return chatData;
}

/* Soll eine gerenderte Karte fuer den aktuellen Nutzer verschwinden?
   Nur bei eingeschalteter Einstellung, nie fuer SL oder Verfasser,
   nur fuer geflüsterte Karten, deren Inhalt der Nutzer nicht lesen
   darf (Core isContentVisible). */
export function hideForeignPlaceholder(message) {
  if (!message || !cardVisibilityActive()) return false;
  if (game.user?.isGM) return false;
  if (!(Array.isArray(message.whisper) ? message.whisper.length > 0 : (message.whisper?.size ?? 0) > 0)) return false;
  if (message.isAuthor) return false;
  return message.isContentVisible === false;
}

/* Render-Haken registrieren (Aufruf aus hooks.js). */
export function registerCardVisibilityHooks() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!hideForeignPlaceholder(message)) return;
    if (html?.style) html.style.display = "none";
    html?.classList?.add?.("symbaroum-foreign-placeholder");
  });
}
