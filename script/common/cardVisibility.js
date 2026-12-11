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

/* chatData um die Empfaenger ergaenzen. Laesst vorhandene Empfaenger
   (Wurfmodus privat/blind/nur ich, SL-Karten) stehen und tut bei
   abgeschalteter Einstellung nichts. Gibt chatData zurueck. */
export function applyCardAudience(chatData, options = {}) {
  if (!chatData || !cardVisibilityActive()) return chatData;
  if (Array.isArray(chatData.whisper) && chatData.whisper.length > 0) return chatData;
  chatData.whisper = cardAudience(options);
  return chatData;
}
