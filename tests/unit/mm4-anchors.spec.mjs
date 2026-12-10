/**
 * MM-4-ANKER v1 (Rudolfs Bau-Freigabe 10.12.2026, Auswahlrunde F1-F10):
 * Statische Regression-Anker fuer das Tod-&-Reaktion-Paket, Muster
 * mm3-anchors.spec.mjs (readFileSync + toContain; mm4.js ist im
 * Harness nicht ladbar, deshalb Quelltext-Anker).
 *
 * Acht Anker der festgezogenen Entscheidungen:
 *  - F1/F2 (Todeskampf): Radius-Konstante MM4_DEATH_RADIUS_FIELDS mit
 *    Chebyshev-Abstand, Ziel-Markierung ueber setTarget, Novize =
 *    Angreifer bevorzugt sonst Zufall, Karte mit mm4DeathStruggle-
 *    Flag und mm4-death-attack-Taste, Novizen-Freier-Angriff mit
 *    Preset mm4DeathFA (vorangehakte FA-Box in dialog.js, Muster
 *    mm2SwiftFA).
 *  - F4 (Hold-Gate): mm3.js haelt die Todesraeumung ueber
 *    game.symbaroum.mm4DeathHold an, mm4DeathHoldRelease in mm4.js
 *    raeumt mit derselben MM-3-Maschine (MM3_AURA_ZONE_FLAG) nach.
 *  - F5 (Raechender Nachfolger): NUR Anzeige-Karte (Anzahl je Stufe
 *    ueber MM4_AVENGER_COUNT, Widerstands-Vorgabe als Text), kein
 *    Spawn-Helper.
 *  - F6 (Blutrausch): vergleichende [Wil<-Wil]-Probe ueber baseRoll,
 *    statusloser Trance-Chip mit flagData.mm4Trance.
 *  - F7 (Sweep): Zugbeginn-Widerstand, Drain je Stufe ueber
 *    MM4_BLOODLUST_DRAIN ruestungslos (toughnessChange), Heiltransfer
 *    ab Adept (tranceLevel >= 2), SC-Opfer-Widerstands-Taste
 *    mm4-bloodlust-resist (Grabkaelte-Anfragekarten-Muster).
 *  - F8 (Trance-Bruch): Schadens-Check im preUpdateActor-Muster, W20-
 *    Probe gegen max(1, Willenskraft - Schaden), NSC automatisch,
 *    SC-Opfer-Taste mm4-bloodlust-break.
 *  - F3 (Killer-Kontext): hooks.js friert den Angreifer beim GM-
 *    Anwenden-Klick (mm4ApplyKiller) und im applyDeadOverlay
 *    (mm4KillerContext) ein, mm4.js verbraucht ihn fuer den
 *    Novizen-Autopick.
 *  - i18n-Paritaet: TRAIT_LABEL.BLOODLUST = "Blutrausch" (de) bei
 *    unveraendertem "Bloodlust" (en) und je 29 neue MM-4-Keys in
 *    beiden Sprachen (de = en).
 *
 * v1.1 (Rudolfs Testrunde v1, Wurzelanalysen bestaetigt):
 *  - P3 Todeskampf-Pool: Dispositions-Regel nach der thornCloak-
 *    v1.7-Konvention (nur GLEICHE nicht-neutrale Disposition ist
 *    eigener Trupp, NEUTRALE immer dabei, Spieler zulaessig).
 *  - P9a Blutrausch-Aktivierung ueber den STANDARD-Wurffluss
 *    (CASTING_RES [Wil<-Wil], traitSetupBloodlust, mm4BloodlustResult
 *    als Result-Funktion, Standard-Ergebniskarte).
 *  - P10b Trance-Bruch auf der KREATUR-Seite: Schaden an der blut-
 *    saugenden Kreatur prueft ihre Chips, Probe gegen die Willens-
 *    kraft DER KREATUR minus Schaden.
 *
 * v1.2 (Rudolfs Testrunde v1.1, Freigabe 12.12.):
 *  - 8a(a) CHAT_INTRO "und beißt zu" (en "bites").
 *  - 8a(b) GENERISCHES SL-X im Effekte-Tab: JEDE statusloser Chip
 *    mit Engine-flagData traegt das X fuer die SL (effectsTab.js).
 *  - 8a(c) Generischer Bruch-Hinweis flagData.liberate am Chip
 *    (Vorlage mm2Liberate-"Befreiung"): "Trance brechen" mit
 *    [Wil<-Wil] (Novize/Adept) bzw. nur Schaden an der Kreatur
 *    (Meister), je 32 MM-4-Keys in beiden Sprachen.
 *  - RAW-Fix Meister: KEIN Runden-Widerstand ("Das Opfer kann die
 *    Trance nicht brechen"), Drain automatisch ohne Probenzeile,
 *    keine Widerstands-Anfragekarte.
 *  - 6a DsN-Skip: Sequenzmarke + Setting diceSoNiceSkipSequences +
 *    Message-Flag 'dice-so-nice.skip' am preCreateChatMessage-Hook.
 *
 * v1.2.1 (Rudolfs Testrunde v1.2, Punkte 3+4, Freigabe 12.12.):
 *  - Zielzahl liberate.value: Wirkers-Willenskraft als {value}-Token
 *    in der Notation ("[Wil<-Wil 13]", Muster Befreiung), nur
 *    Novize/Adept tragen liberate, MEISTER GAR KEINS (kein irrefueh-
 *    render Bruch-Hinweis); CHIP_BREAK_DAMAGE entfaellt als toter Key,
 *    je 31 MM-4-Keys in beiden Sprachen.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { repoPath } from "../helpers/repo-paths.mjs";

const mm4Source = readFileSync(repoPath("script", "common", "mm4.js"), "utf8");
const mm3Source = readFileSync(repoPath("script", "common", "mm3.js"), "utf8");
const hooksSource = readFileSync(repoPath("script", "common", "hooks.js"), "utf8");
const effectsTabSource = readFileSync(repoPath("script", "common", "effectsTab.js"), "utf8");
const dialogSource = readFileSync(repoPath("script", "common", "dialog.js"), "utf8");
const itemSource = readFileSync(repoPath("script", "common", "item.js"), "utf8");
const deSource = readFileSync(repoPath("lang", "de.json"), "utf8");
const enSource = readFileSync(repoPath("lang", "en.json"), "utf8");

describe("MM-4 v1: Todeskampf (F1/F2)", () => {
  it("nutzt die Radius-Konstante mit Chebyshev-Abstand und markiert das Ziel ueber setTarget", () => {
    expect(mm4Source).toContain("MM4_DEATH_RADIUS_FIELDS");
    expect(mm4Source).toContain("Math.max(");
    expect(mm4Source).toContain('setTarget(true, { releaseOthers: true })');
  });

  it("wirft die GM-Karte mit Flag, Stufen-Tasten und Novizen-Freiem-Angriff samt FA-Preset in dialog.js", () => {
    expect(mm4Source).toContain("mm4DeathStruggle");
    expect(mm4Source).toContain("mm4-death-attack");
    expect(mm4Source).toContain("mm4DeathFA: true");
    expect(mm4Source).toContain("killer.actorId");
    expect(dialogSource).toContain("mm4DeathFA");
    expect(itemSource).toContain('case "bloodlust":');
  });
});

describe("MM-4 v1: Hold-Gate ERST Angriff, DANN Raeumung (F4)", () => {
  it("haelt die mm3-Todesraeumung an und released mit derselben MM-3-Maschine", () => {
    expect(mm3Source).toContain("mm4DeathHold");
    expect(mm4Source).toContain("export async function mm4DeathHoldRelease");
    expect(mm4Source).toContain("MM3_AURA_ZONE_FLAG");
    expect(mm4Source).toContain("mm3GraveColdZoneCleanup");
  });
});

describe("MM-4 v1: Raechender Nachfolger nur Anzeige (F5)", () => {
  it("zeigt Anzahl je Stufe und Widerstands-Vorgabe als Karte, ohne Spawn-Helper", () => {
    expect(mm4Source).toContain("MM4_AVENGER_COUNT");
    expect(mm4Source).toContain("TRAIT_AVENGINGSUCCESSOR.LINE_COUNT");
    expect(mm4Source).toContain("TRAIT_AVENGINGSUCCESSOR.LINE_RESIST");
    expect(mm4Source).not.toContain("spawnHelper");
    expect(mm4Source).not.toContain("createEmbeddedDocuments(\"Token\"");
  });
});

describe("MM-4 v1: Blutrausch vergleichende Probe und Trance-Chip (F6)", () => {
  it("wurfelt [Wil<-Wil] ueber baseRoll und legt den statuslosen Chip mit flagData.mm4Trance an", () => {
    expect(mm4Source).toContain('"resolute",');
    expect(mm4Source).toContain("flagData");
    expect(mm4Source).toContain("mm4Trance");
    expect(mm4Source).toContain("TRAIT_BLOODLUST.TRANCE_CHIP");
  });

  it("aktiviert v1.1 ueber den Standard-Wurffluss (Result-Funktion statt Direkt-Aktivierung)", () => {
    expect(mm4Source).toContain("mm4BloodlustResult");
    expect(mm4Source).toContain("standardPowerResult");
    expect(itemSource).toContain("traitSetupBloodlust");
    expect(itemSource).toContain("mm4BloodlustResultWrapper");
    expect(itemSource).toContain("TRAIT_BLOODLUST.CHAT_INTRO");
  });

  it("haelt die i18n-Paritaet: Blutrausch (de) gegenueber Bloodlust (en) mit je 31 MM-4-Keys", () => {
    expect(deSource).toContain('"TRAIT_LABEL.BLOODLUST": "Blutrausch"');
    expect(enSource).toContain('"TRAIT_LABEL.BLOODLUST": "Bloodlust"');
    for (const key of [
      "TRAIT_DEATHSTRUGGLE.CHAT_EMPTY",
      "TRAIT_DEATHSTRUGGLE.NEED_TARGETS",
      "TRAIT_AVENGINGSUCCESSOR.LINE_SL",
      "TRAIT_BLOODLUST.CHAT_INTRO",
      "TRAIT_BLOODLUST.BUTTON_RESIST",
      "TRAIT_BLOODLUST.BUTTON_BREAK",
      "TRAIT_BLOODLUST.CHIP_BREAK_LABEL",
      "TRAIT_BLOODLUST.CHIP_BREAK_PROBE",
    ]) {
      expect(deSource).toContain(`"${key}"`);
      expect(enSource).toContain(`"${key}"`);
    }
    expect(deSource).not.toContain("TRAIT_BLOODLUST.NEED_TARGET");
    expect(enSource).not.toContain("TRAIT_BLOODLUST.NEED_TARGET");
  });
});

describe("MM-4 v1: Blutrausch-Sweep mit Drain und Heiltransfer (F7)", () => {
  it("bucht Drain je Stufe ruestungslos, heilt ab Adept und bietet SC-Opfern die Widerstands-Taste", () => {
    expect(mm4Source).toContain("MM4_BLOODLUST_DRAIN");
    expect(mm4Source).toContain("toughnessChange");
    expect(mm4Source).toContain("tranceLevel >= 2");
    expect(mm4Source).toContain("mm4-bloodlust-resist");
    expect(mm4Source).toContain("mm4ResolveBloodlustMaintain");
  });
});

describe("MM-4 v1: Trance-Bruch nur ueber Schaden (F8)", () => {
  it("prueft im preUpdateActor-Muster mit W20 gegen max(1, Willenskraft der Kreatur - Schaden)", () => {
    expect(mm4Source).toContain('Hooks.on("preUpdateActor"');
    expect(mm4Source).toContain('new Roll("1d20")');
    expect(mm4Source).toContain("Math.max(1, creatureResolute - Number(damage ?? 0))");
    expect(mm4Source).toContain("mm4-bloodlust-break");
    expect(mm4Source).toContain("mm4ResolveBloodlustBreak");
  });
});

describe("MM-4 v1: Killer-Kontext aus der GM-Anwenden-Runde (F3)", () => {
  it("friert den Angreifer in hooks.js ein und verbraucht ihn im mm4-Dead-Handler", () => {
    expect(hooksSource).toContain("mm4ApplyKiller");
    expect(hooksSource).toContain("mm4KillerContext");
    expect(mm4Source).toContain("mm4KillerContext");
    expect(hooksSource).toContain("registerMm4Hooks");
  });
});

describe("MM-4 v1.1: Todeskampf-Pool nach der Testrunde (P3)", () => {
  it("laesst NEUTRALE und Spieler als Ziele zu und filtert nur gleiche nicht-neutrale Disposition", () => {
    expect(mm4Source).toContain(
      "otherDisposition !== 0 && otherDisposition === myDisposition"
    );
    expect(mm4Source).not.toContain('other.actor?.type === "player"');
  });
});

describe("MM-4 v1.1: Trance-Bruch auf der Kreatur-Seite (P10b)", () => {
  it("triggert auf Schaden an der Kreatur und prueft ihre Chips, nicht das Opfer", () => {
    expect(mm4Source).toContain(
      'String(trance.creatureActorId ?? "") !== creatureId'
    );
    expect(mm4Source).toContain('getAttributeValue(creature, "resolute")');
    expect(mm4Source).toContain("BREAK_TARGET");
    expect(mm4Source).toContain("BREAK_HELD");
  });
});

describe("MM-4 v1.2: Intro-Text 8a(a)", () => {
  it("nennt das Beissen statt des Stossens in beiden Sprachen", () => {
    expect(deSource).toContain("und beißt zu.");
    expect(enSource).toContain("with a gaze and bites.");
    expect(deSource).not.toContain("und stößt zu.");
    expect(enSource).not.toContain("with a gaze and strikes.");
  });
});

describe("MM-4 v1.2: Generisches SL-X und liberate-Chip 8a(b)/8a(c)", () => {
  it("gibt JEDEM statuslosen Chip mit flagData das SL-X (effectsTab.js, keine Whitelist)", () => {
    expect(effectsTabSource).toContain(
      "if (!row.statusId && readFlagData(effect)) row.removable = !!(isGM && canRemove);"
    );
  });

  it("kuratiert flagData.liberate generisch als Bruch-Hinweis am Chip (Vorlage Befreiung)", () => {
    expect(effectsTabSource).toContain("flagData.liberate?.labelKey && flagData.liberate?.textKey");
    expect(effectsTabSource).toContain("localize(String(flagData.liberate.labelKey))");
    expect(effectsTabSource).toContain("libText.replace('{value}', String(libValue))");
    expect(effectsTabSource).toContain("'liberate',");
  });

  it("traegt der Trance-Chip NUR Novize/Adept: liberate mit Wirkers-Zielzahl, Meister GAR KEIN liberate", () => {
    expect(mm4Source).toContain("...(Number(level ?? 1) < 3");
    expect(mm4Source).toContain("liberate: {");
    expect(mm4Source).toContain('"TRAIT_BLOODLUST.CHIP_BREAK_LABEL"');
    expect(mm4Source).toContain('"TRAIT_BLOODLUST.CHIP_BREAK_PROBE"');
    expect(mm4Source).toContain('value: getAttributeValue(creature, "resolute")');
    /* v1.2.1: Schadens-Variante ist entfallen - weder Code noch Key. */
    expect(mm4Source).not.toContain("CHIP_BREAK_DAMAGE");
    expect(deSource).not.toContain("CHIP_BREAK_DAMAGE");
    expect(enSource).not.toContain("CHIP_BREAK_DAMAGE");
  });
});

describe("MM-4 v1.2: RAW-Fix Meister ohne Runden-Widerstand", () => {
  it("haelt die Trance bei Meister wurflos: kein baseRoll, Drain automatisch, Karte ohne Probenzeile", () => {
    expect(mm4Source).toContain("const isMaster = tranceLevel >= 3;");
    expect(mm4Source).toContain("if (isMaster || probe.hasSucceed) {");
    expect(mm4Source).toContain("const probe = isMaster");
  });

  it("sendet Meister-Opfern KEINE Widerstands-Anfragekarte mehr", () => {
    expect(mm4Source).toContain("Number(trance.level ?? 1) < 3 && owner");
  });
});

describe("MM-4 v1.2: DsN-Skip fuer die Meister-Sequenz (6a)", () => {
  it("setzt die Sequenzmarke um den Meister-Loop und stellt sie im finally wieder her", () => {
    expect(mm4Source).toContain("game.symbaroum.mm4DsnSequenceSkip = true;");
    expect(mm4Source).toContain("game.symbaroum.mm4DsnSequenceSkip = prevDsnSkip;");
  });

  it("registriert das Setting und setzt das Message-Flag am preCreateChatMessage-Hook mit DsN-Gates", () => {
    expect(hooksSource).toContain("'diceSoNiceSkipSequences'");
    expect(hooksSource).toContain("game.symbaroum?.mm4DsnSequenceSkip !== true");
    expect(hooksSource).toContain("'flags.dice-so-nice.skip'");
    expect(hooksSource).toContain("if (!game.dice3d) return;");
    for (const key of [
      "SYMBAROUM.OPTIONAL_DSN_SKIP_SEQUENCES",
      "SYMBAROUM.OPTIONAL_DSN_SKIP_SEQUENCES_HINT",
    ]) {
      expect(deSource).toContain(`"${key}"`);
      expect(enSource).toContain(`"${key}"`);
    }
  });
});
