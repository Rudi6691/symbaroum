/*
 * Paket-2-QA Bauwerk 3: Golden-Render-Smoke-Tests fuer die fuenf
 * Kampfkarten-Templates (combat/ability/item/roll/death). Jede Karte
 * wird einmal mit Handlebars (E:-node_modules, v4.7.8) kompiliert und
 * mit einer Kanon-Fixture gerendert; die Asserts sind bewusst
 * KONSERVATIV (Schluesselzeilen vorhanden) PLUS Gegen-Assert (Flag
 * false => Zeile fehlt), damit @root-/Context-Regressionen wie der
 * MM-2a-v1.2-Kartenbug (unpraefixierte Pfade in #each-Blocken) beim
 * Raendern auffallen, ohne dass kosmetische HTML-Details den Test
 * rot machen. Foundry-Helper sind Stubs (removeMarkup/removeStyling
 * Passthrough, localize Key-Passthrough); {{{...}}}-Tripel sind
 * reine Felder (diceBreakdown, damageText, enrichedName) und brauchen
 * keinen Stub. Laeuft nur in der echten Suite (vitest loest
 * "handlebars" aus den Repo-node_modules auf); node --check deckt
 * die Syntax serverseitig ab.
 */
import { describe, it, expect } from "vitest";
import { repoPath } from "../helpers/repo-paths.mjs";
import { readFileSync } from "node:fs";
import Handlebars from "handlebars";

const readTpl = (name) => readFileSync(repoPath("template", "chat", name), "utf8");

/* Frische Instanz statt globalem Handlebars (keine Verseuchung). */
const hbs = Handlebars.create();
hbs.registerHelper("removeMarkup", (value) => value);
hbs.registerHelper("removeStyling", (value) => value);
hbs.registerHelper("localize", (key) => key);

const render = (templateName, fixture) => hbs.compile(readTpl(templateName))(fixture);

describe("Golden-Render combat.hbs", () => {
  const voll = {
    introImg: "intro-img.png",
    introText: "Angriff mit Langschwert",
    hasTarget: true,
    targetData: { actor: { img: "target-img.png", name: "Ork" } },
    targetText: "gegen Ork",
    subText: "Langschwert +1",
    subImg: "sub-img.png",
    hasRoll: true,
    resistRoll: true,
    resistRollText: "Widerstand misslungen",
    id: "item-kmpf-001",
    rollString: "1d20: 15",
    rollData: [
      {
        rollResult: "1d20 (15)",
        toolTip: "Wurf-Details",
        resultText: "Treffer",
        hasDamage: true,
        dmgFormula: "2W8+2",
        damageText: "12",
        damageTooltip: "Schadens-Details",
      },
    ],
    hasDamage: true,
    damageFinalText: "Gesamtschaden 12",
    hasCorruption: true,
    corruptionText: "1 Korruption",
  };
  it("rendert Ziel-, Wuerfel-, Schadens- und Korruptionszeilen der Voll-Fixture", () => {
    const out = render("combat.hbs", voll);
    expect(out).toContain("Angriff mit Langschwert");
    expect(out).toContain("target-img.png");
    expect(out).toContain("gegen Ork");
    expect(out).toContain('data-item-id="item-kmpf-001"');
    expect(out).toContain("1d20: 15");
    expect(out).toContain("Widerstand misslungen");
    expect(out).toContain("Treffer");
    expect(out).toContain("2W8+2");
    expect(out).toContain("Schadens-Details");
    expect(out).toContain("Gesamtschaden 12");
    expect(out).toContain("1 Korruption");
  });
  it("laesst HTML-Kommentare und die Rueckbau-Marker der v1.3 weg", () => {
    const out = render("combat.hbs", voll);
    expect(out).not.toContain("MM-2a v1.3");
    expect(out).not.toContain("damageRollMod");
    expect(out).not.toContain("hasDmgMod");
  });
  it("rendert bei ausgeschalteten Flags keine der Gegen-Zeilen", () => {
    const out = render("combat.hbs", {
      introImg: "x.png",
      introText: "Kampf",
      hasTarget: false,
      subText: "",
      subImg: "x.png",
      hasRoll: false,
      rollData: [],
      hasDamage: false,
      hasCorruption: false,
      printPoison: false,
      printAcid: false,
    });
    expect(out).not.toContain("gegen Ork");
    expect(out).not.toContain("Treffer");
    expect(out).not.toContain("Gesamtschaden 12");
    expect(out).not.toContain("1 Korruption");
    expect(out).not.toContain("COMBAT.CHAT_ACID_CARRIER_RISK");
  });
  it("rendert Gift- und Saeure-Zusaetze nur bei gesetzten Flags", () => {
    const gift = render("combat.hbs", {
      ...voll,
      printPoison: true,
      poisonChatIntro: "Gift-Intro",
      poisonRollString: "Gift-Wurf",
      poisonChatResult: "Gift-Ergebnis",
      printAcid: true,
      acidCarrierRisk: true,
      acidChat: "Saeure-Schaden",
    });
    expect(gift).toContain("Gift-Intro");
    expect(gift).toContain("Gift-Wurf");
    expect(gift).toContain("Gift-Ergebnis");
    expect(gift).toContain("Saeure-Schaden");
    expect(gift).toContain("COMBAT.CHAT_ACID_CARRIER_RISK");
    const ohne = render("combat.hbs", voll);
    expect(ohne).not.toContain("Gift-Intro");
    expect(ohne).not.toContain("COMBAT.CHAT_ACID_CARRIER_RISK");
  });
  it("rendert die Blitzschnell-Hinweis-Taste nur im Swift-Block", () => {
    const out = render("combat.hbs", {
      ...voll,
      mm2SwiftHint: true,
      mm2SwiftHintText: "Blitzschnell-Hinweis",
      mm2SwiftButton: true,
    });
    expect(out).toContain("Blitzschnell-Hinweis");
    expect(out).toContain("TRAIT_SWIFT.FA_BUTTON");
    expect(render("combat.hbs", voll)).not.toContain("TRAIT_SWIFT.FA_BUTTON");
  });
});

describe("Golden-Render ability.hbs", () => {
  const voll = {
    introImg: "ability-img.png",
    introText: "Feuerball",
    hasTarget: true,
    targetData: { actor: { img: "ziel-img.png", name: "Ork" } },
    targetText: "gegen Ork",
    subText: "Mystische Kraft",
    subImg: "sub-img.png",
    hasRoll: true,
    resistRoll: true,
    resistRollText: "Widerstand misslungen",
    id: "item-ability-001",
    rollString: "1d20: 18",
    rollResult: "1d20 (18)",
    rollToolTip: "Wurf-Details",
    rigged: "18",
    resultText: "Machtvoll",
    finalText: "Zauber wirkt",
    hasDamage: true,
    dmgFormula: "4W4",
    damageText: "9",
    damageTooltip: "Schadens-Details",
    damageFinalText: "Gesamtschaden 9",
    haveCorruption: true,
    corruptionText: "1 Korruption",
    trollReroll: true,
  };
  it("rendert Wurf-, Rig-, Schadens- und Trollsingen-Zeilen der Voll-Fixture", () => {
    const out = render("ability.hbs", voll);
    expect(out).toContain("Feuerball");
    expect(out).toContain("ziel-img.png");
    expect(out).toContain("1d20: 18");
    expect(out).toContain("Widerstand misslungen");
    expect(out).toContain("RIG.CHAT_LINE");
    expect(out).toContain("4W4");
    expect(out).toContain("Gesamtschaden 9");
    expect(out).toContain("TROLLSINGING.REROLL_BUTTON");
  });
  it("rendert das Ziel nur bei hasTarget und den Wurf nur bei hasRoll", () => {
    const out = render("ability.hbs", { ...voll, hasTarget: false, hasRoll: false });
    expect(out).not.toContain("ziel-img.png");
    expect(out).not.toContain("1d20: 18");
    expect(out).toContain("Feuerball");
    const mit = render("ability.hbs", voll);
    expect(mit).toContain('data-item-id="item-ability-001"');
  });
  it("rendert Schaden und Korruption nur bei gesetzten Flags", () => {
    const out = render("ability.hbs", { ...voll, hasDamage: false, haveCorruption: false, trollReroll: false, rigged: null });
    expect(out).not.toContain("4W4");
    expect(out).not.toContain("1 Korruption");
    expect(out).not.toContain("TROLLSINGING.REROLL_BUTTON");
    expect(out).not.toContain("RIG.CHAT_LINE");
  });
});

describe("Golden-Render item.hbs", () => {
  const waffe = {
    name: "Langschwert",
    id: "item-waffe-001",
    img: "waffe-img.png",
    enrichedName: "Langschwert des Zorns",
    system: {
      isWeapon: true,
      isArtifact: false,
      Weapon: true,
      reference: "Nahkampfwaffe",
      baseDamage: "2W8",
      cost: "8 Orteg",
      description: "Eine Klinge.",
    },
  };
  it("rendert die Waffen-Karte mit Referenz, Schaden, Kosten und Beschreibung", () => {
    const out = render("item.hbs", waffe);
    expect(out).toContain("Langschwert des Zorns");
    expect(out).toContain("waffe-img.png");
    expect(out).toContain("ITEM.WEAPON");
    expect(out).toContain("Nahkampfwaffe");
    expect(out).toContain("2W8");
    expect(out).toContain("Eine Klinge.");
    expect(out).not.toContain("ITEM.ABILITY");
    expect(out).not.toContain("ARTIFACT.TITLE");
  });
  it("rendert die Merkmals-Karte mit den drei Stufen-Blocks", () => {
    const out = render("item.hbs", {
      name: "Natuerliche Waffe",
      id: "item-merkmal-001",
      enrichedName: "Natuerliche Waffe",
      system: {
        isTrait: true,
        Trait: true,
        novice: { action: "Passiv", description: "Novizen-Stufe" },
        adept: { action: "Passiv", description: "Adepten-Stufe" },
        master: { action: "Aktiv", description: "Meister-Stufe" },
        description: "Klauen und Zaehne.",
      },
    });
    expect(out).toContain("ITEM.TRAIT");
    expect(out).toContain("TITLE.NOVICE");
    expect(out).toContain("Novizen-Stufe");
    expect(out).toContain("TITLE.ADEPT");
    expect(out).toContain("Adepten-Stufe");
    expect(out).toContain("TITLE.MASTER");
    expect(out).toContain("Meister-Stufe");
  });
  it("rendert Artefakt-Kraefte als each-Block", () => {
    const out = render("item.hbs", {
      name: "Runenklinge",
      id: "item-artefakt-001",
      enrichedName: "Runenklinge",
      system: {
        isWeapon: true,
        isArtifact: true,
        Weapon: true,
        reference: "Nahkampfwaffe",
        baseDamage: "2W8",
        cost: "12 Orteg",
        description: "Artefakt.",
        power: [
          { name: "Feuerklinge", description: "1W4 Feuerschaden." },
          { name: "Blutdurst", description: "Heilt 1 Z." },
        ],
      },
    });
    expect(out).toContain("ARTIFACT.TITLE");
    expect(out).toContain("Feuerklinge");
    expect(out).toContain("1W4 Feuerschaden.");
    expect(out).toContain("Blutdurst");
  });
  it("rendert bei einer leeren Fixture keine Typ-Labels", () => {
    const out = render("item.hbs", { name: "Unbekannt", system: {} });
    expect(out).not.toContain("ITEM.WEAPON");
    expect(out).not.toContain("ITEM.TRAIT");
    expect(out).not.toContain("ITEM.ABILITY");
    expect(out).not.toContain("ITEM.MYSTICAL_POWER");
    expect(out).not.toContain("ARTIFACT.TITLE");
  });
});

describe("Golden-Render roll.hbs", () => {
  const erfolg = {
    subImg: "akteur-img.png",
    name: "Ambrosia",
    resultLevelLabel: "Erfolg",
    diceResult: 15,
    margin: 4,
    diceBreakdown: "d20: 15",
    diceTarget: 11,
    hasSucceed: true,
    hasWeapon: true,
    critFail: false,
    critSuccess: false,
    rigged: null,
    weapon: { img: "waffe.png", id: "waffe-001", name: "Streitkolben", value: "1W8+1", diceBreakdown: "d8: 6" },
  };
  it("rendert den Erfolgs-Zweig mit Waffenblock und Margin", () => {
    const out = render("roll.hbs", erfolg);
    expect(out).toContain("Ambrosia");
    expect(out).toContain("Erfolg");
    expect(out).toContain("d20: 15");
    expect(out).toContain("CHAT.MARGIN");
    expect(out).toContain("Streitkolben");
    expect(out).toContain("WEAPON.DAMAGE");
    expect(out).toContain("1W8+1");
    expect(out).toContain("symba-rolls roll d20 success");
    expect(out).not.toContain("symba-rolls roll d20 failure");
  });
  it("rendert den Misserfolgs-Zweig mit Ruestungsblock und Krit-Etiketten", () => {
    const out = render("roll.hbs", {
      subImg: "akteur-img.png",
      name: "Ambrosia",
      resultLevelLabel: "Misserfolg",
      diceResult: 3,
      margin: -8,
      diceBreakdown: "d20: 3",
      diceTarget: 11,
      hasSucceed: false,
      hasArmor: true,
      critSuccess: true,
      critFail: false,
      armor: { img: "ruestung.png", id: "ruestung-001", name: "Kettenhemd", value: "4", diceBreakdown: "d6: 2" },
    });
    expect(out).toContain("symba-rolls roll d20 failure");
    expect(out).toContain("ARMOR.PROTECTION");
    expect(out).toContain("Kettenhemd");
    expect(out).toContain("CHAT.CRITICAL_FREEATTACK");
    expect(out).not.toContain("WEAPON.DAMAGE");
  });
  it("rendert Krit-Fehl-/Schadens-Etiketten nur in ihren Kombinationen", () => {
    const waffeKritFail = render("roll.hbs", { ...erfolg, critFail: true });
    expect(waffeKritFail).toContain("CHAT.CRITICAL_FAILURE_FREEATTACK");
    const ruestungKritFail = render("roll.hbs", {
      ...erfolg,
      hasSucceed: false,
      hasWeapon: false,
      hasArmor: true,
      critSuccess: false,
      critFail: true,
      armor: { img: "r.png", id: "r1", name: "Lederruestung", value: "2", diceBreakdown: "d6: 1" },
    });
    expect(ruestungKritFail).toContain("CHAT.CRITICAL_PLUS3DAMAGE");
    expect(render("roll.hbs", erfolg)).not.toContain("CHAT.CRITICAL_FAILURE_FREEATTACK");
    expect(render("roll.hbs", erfolg)).not.toContain("CHAT.CRITICAL_PLUS3DAMAGE");
  });
  it("rendert die optionale Titelzeile (Hungerprobe) nur bei gesetztem introText", () => {
    const mit = render("roll.hbs", { ...erfolg, introText: "Ambrosia macht eine Hungerprobe" });
    expect(mit).toContain("symb-roll-intro");
    expect(mit).toContain("Ambrosia macht eine Hungerprobe");
    expect(render("roll.hbs", erfolg)).not.toContain("symb-roll-intro");
  });
  it("rendert die Rig-Hinweiszeile nur bei gesetztem rigged", () => {
    const mit = render("roll.hbs", { ...erfolg, rigged: "15" });
    expect(mit).toContain("RIG.CHAT_LINE");
    expect(render("roll.hbs", erfolg)).not.toContain("RIG.CHAT_LINE");
  });
});

describe("Golden-Render death.hbs", () => {
  const basis = {
    actor: { name: "Ambrosia" },
    rollResult: "1d20: 12",
    diceBreakdown: "d20: 12",
    deathModLabel: null,
    rigged: null,
    healing: "2",
    nbrOfFailure: 1,
  };
  it("rendert den kritischen Erfolg mit Heilung", () => {
    const out = render("death.hbs", { ...basis, isCriticalSuccess: true });
    expect(out).toContain("CHAT.DEATH_ROLL");
    expect(out).toContain("d20: 12");
    expect(out).toContain("CHAT.CRITICAL_SUCCESS");
    expect(out).toContain("CHAT.RECOVER");
    expect(out).toContain("CHAT.TOUGHNESS");
    expect(out).not.toContain("CHAT.STAY_ALIVE");
    expect(out).not.toContain("CHAT.DEAD");
  });
  it("rendert Bleib-am-Leben im Erfolg-Zweig", () => {
    const out = render("death.hbs", { ...basis, hasSucceed: true });
    expect(out).toContain("CHAT.STAY_ALIVE");
    expect(out).not.toContain("CHAT.CRITICAL_SUCCESS");
    expect(out).not.toContain("CHAT.NEAR_DEATH");
  });
  it("rendert Tod im kritischen Misserfolg und Notfall im Rest-Zweig", () => {
    expect(render("death.hbs", { ...basis, isCriticalFailure: true })).toContain("CHAT.DEAD");
    const rest = render("death.hbs", basis);
    expect(rest).toContain("CHAT.NEAR_DEATH");
    expect(rest).toContain("(1/3)");
    expect(rest).not.toContain("CHAT.DEAD");
  });
  it("rendert Zwangsgunst- und Rig-Zeilen nur bei gesetzten Werten", () => {
    const mit = render("death.hbs", { ...basis, hasSucceed: true, deathModLabel: "Zwangsgunst wirksam", rigged: "20" });
    expect(mit).toContain("Zwangsgunst wirksam");
    expect(mit).toContain("RIG.CHAT_LINE");
    const ohne = render("death.hbs", { ...basis, hasSucceed: true });
    expect(ohne).not.toContain("RIG.CHAT_LINE");
  });
  it("haelt den else-if-Block sauber getrennt (keine Doppel-Zeilen)", () => {
    const out = render("death.hbs", { ...basis, isCriticalSuccess: true });
    expect(out.split("CHAT.CRITICAL_SUCCESS").length - 1).toBe(1);
    const nah = render("death.hbs", basis);
    expect(nah.split("CHAT.NEAR_DEATH").length - 1).toBe(1);
  });
});
