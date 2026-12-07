/*
 * MM-2a v1.3-Hotfix statischer Riegel (Rudolfs Freigabe 06.12.2026):
 * A dialog.js IGN_ARMOR-Anhang im Normalisierungs-Muster (Komma-Fix),
 * B Zerstoernd-Vereinheitlichung (Konsumer wreckingActive: Waffen-
 *    qualitaet ODER Zerstoerer-Meister mit natuerlichem Angriff; gegen
 *    normale Ziele ignoreArm, gegen Objekte objectWrecking; Label-Paket
 *    fuer Waffen mit der Qualitaet Zerstoernd),
 * C Rueckbau der Schadensmodifikator-Zeile (item.js/combat.hbs frei von
 *    damageRollMod/hasDmgMod; Panzerbrechend-Etikett gegen Objekte im
 *    subText-Kanal roll.js),
 * D Gebaeude-Befestigungen (Ruestungs-Items) im state active,
 * E Form-Grants uebernehmen das Icon der Gestaltwandel-Kraft.
 * Statisch im Stil von hotfix-v12.spec.mjs; die behaviorale Abdeckung
 * von E lebt in rootwall-form.spec.mjs (Grant-Test mit powerItem.img).
 *
 * Objekt-Schutz-Paket (Rudolfs Freigabe 08.12.): Teil 1 Glyphen-Delete-
 * Fix (toter Synthetic-Actor nach Token-Delete), Teil 2 Heil-Blockade
 * (statische Verdrahtung + i18n-Paritaet; die behaviorale Heil-Gate-
 * Matrix lebt in object-engine.spec.mjs), Teil 3 Prototyp-Kontextmenue
 * im Aktor-Verzeichnis (V14-Core hat KEINE Prototyp-Eintraege).
 *
 * Ziel-Typ-Engine-Paket (Rudolfs Freigabe 08.12., Konzept "Target type
 * engine"): EINE kanonische Funktion objectEffectBlocked (Umbenennung
 * von objectHealingBlocked) bewertet Heilung (immer blockiert),
 * Schaden (ungeprueft) und Conditions (nur mit Whitelist-Eintrag,
 * config.js OBJECT_CONDITION_WHITELIST v1 = ruins + dead) an vier
 * Pruefpunkten: (a) Dialog-Preflight + Heil-Gate in modifierDialog,
 * (b) Kandidaten-Sammlung (Auren/Hymnen/Zonen), (c) GM-Anwenden-
 * Handler je Karteneintrag, (d) mm2-Einstiegschecks.
 */
import { describe, it, expect } from "vitest";
import { repoPath } from "../helpers/repo-paths.mjs";
import { readFileSync, readdirSync } from "node:fs";

const readSrc = (rel) => readFileSync(repoPath(rel), "utf8");

describe("MM-2a v1.3 A: IGN_ARMOR-Anhang im Normalisierungs-Muster (Komma-Fix)", () => {
  const src = readSrc("script/common/dialog.js");
  it("haengt das Etikett hinter der ign-arm-Checkbox ueber die ternary-Normalisierung an", () => {
    const line = src.split("\n").find((entry) => entry.includes("CHAT_DMG_PARAMS_IGN_ARMOR"));
    expect(line).toBeDefined();
    expect(line).toContain("if(ignoreArm && !isObjectActor(ecData.targetData?.actor))");
    expect(line).toContain("ecData.autoParams = (ecData.autoParams ?");
    expect(line).toMatch(/replace\(\/\[,\\s\]\+\$\//);
  });
  it("referenziert das Etikett in dialog.js genau einmal (kein zweiter Anhang)", () => {
    expect(src.split("CHAT_DMG_PARAMS_IGN_ARMOR").length - 1).toBe(1);
  });
});

describe("MM-2a v1.3 B: Zerstoernd-Vereinheitlichung (Ruestung UND Befestigung ignorieren)", () => {
  const src = readSrc("script/common/item.js");
  it("vereinheitlicht den Konsumer und ignoriert gegen normale Ziele die Ruestung", () => {
    expect(src).toContain(
      "const wreckingActive = wreckingQuality === true || wreckerMasterNatural;",
    );
    expect(src).toContain(
      'getActorAbilityLevel(functionStuff.actor, "wrecker") >= 3 && isNaturalAttack(functionStuff.weapon)',
    );
    expect(src).toContain(
      "functionStuff.weapon?.system?.qualities?.wrecking ?? functionStuff.weapon?.qualities?.wrecking ?? false",
    );
    expect(src).toContain("functionStuff.objectWrecking = wreckingActive;");
    expect(src).toContain("} else if (wreckingActive) {");
    expect(src).toContain("functionStuff.ignoreArm = true;");
  });
  it("verguenstigt Waffen mit der Qualitaet Zerstoerend um das Label-Paket", () => {
    expect(src).toContain("if (this.system.qualities.wrecking) {");
    expect(src).toContain('pack.mm2TraitRef = "wreckerquality";');
  });
});

describe("MM-2a v1.3 C: Rueckbau der Schadensmodifikator-Zeile", () => {
  it("item.js und combat.hbs enthalten keine Plumbings mehr (damageRollMod/hasDmgMod)", () => {
    expect(readSrc("script/common/item.js")).not.toContain("damageRollMod");
    expect(readSrc("script/common/item.js")).not.toContain("hasDmgMod");
    expect(readSrc("template/chat/combat.hbs")).not.toContain("damageRollMod");
    expect(readSrc("template/chat/combat.hbs")).not.toContain("hasDmgMod");
  });
  it("traegt das Panzerbrechend-gegen-Objekte-Etikett im subText-Kanal (roll.js autoParams)", () => {
    const roll = readSrc("script/common/roll.js");
    expect(roll).toContain("CHAT_DMG_PARAMS_OBJECT_NO_PIERCE");
    expect(roll).toContain("functionStuff.autoParams = (functionStuff.autoParams ?");
  });
});

describe("MM-2a v1.3 D: Befestigungen der Gebaeude-Packs sind nach Import aktiv", () => {
  it("alle 9 Gebaeude-JSONs: parsebar, Ruestungs-Item in state active", () => {
    /* Variante A (Rudolfs Freigabe 09.12., Commit 1f321bab): Quelle der
       Wahrheit sind die cli-extrahierten Dokumente in src/packs/buildings,
       die losen JSONs in packs/buildings sind entfallen; jedes Dokument
       traegt den cli-Pack-Vertrag _key = "!actors!<id>". */
    const dir = repoPath("src/packs/buildings");
    const files = readdirSync(dir).filter((entry) => entry.endsWith(".json"));
    expect(files.length).toBe(9);
    for (const file of files) {
      const doc = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
      expect(doc._key?.startsWith("!actors!")).toBe(true);
      const armors = doc.items.filter((entry) => entry.type === "armor");
      expect(armors.length).toBeGreaterThanOrEqual(1);
      for (const armor of armors) {
        expect(armor.system.state).toBe("active");
      }
    }
  });
});

describe("MM-2a v1.3 E: Form-Grants zeigen das Icon der Gestaltwandel-Kraft", () => {
  it("uebernimmt powerItem.img im Grant-Bau (shapeshiftGrantFormItems)", () => {
    expect(readSrc("script/common/item.js")).toContain("img: powerItem?.img,");
  });
});

/* ------------------------------------------------------------------ */
/* Objekt-Schutz-Paket (Rudolfs Freigabe 08.12.): Teil 1 Glyphen-      */
/* Delete-Fix, Teil 2 Heil-Blockade, Teil 3 Kontextmenue Prototyp.     */
/* Objekt-Schutz 2 (gleiche Freigabe): Teil A Heil-Dialog-Gate,        */
/* Teil B Zonen-Kandidaten-Filter (Aura + generische Zonenaktivierung). */
/* ------------------------------------------------------------------ */

describe("Objekt-Schutz Teil 1: glypheTokenDeleted laeuft nach Token-Delete nicht mehr auf toter Synthetic-Adresse", () => {
  const src = readSrc("script/common/item.js");
  it("holt den echten Welt-Akteur fuer Flags und Effekt-Loeschungen (game.actors.get)", () => {
    expect(src).toContain("export async function glypheTokenDeleted(tokenDoc) {");
    expect(src).toContain("const tokenActor = tokenDoc?.actor ?? null;");
    expect(src).toContain("const actor = game.actors.get(tokenActor.id) ?? null;");
  });
  it("bewacht Effekt- und Flag-Bestand vor jeder Loesch-Operation (endActiveHymns-Muster)", () => {
    const fn = src.slice(src.indexOf("export async function glypheTokenDeleted"));
    const body = fn.slice(0, fn.indexOf("/* Hymnen-Anhang v1.1"));
    expect(body).toContain("if (!fd || fd.caster !== actor.id || !glyphRefs.includes(fd.ability)) continue;");
    expect(body).toContain("if (!actor.getFlag(game.system.id, `glyphzone.${ref}`)) continue;");
    expect(body).not.toContain("for (const ref of glyphRefs) {\n    if (actor.getFlag(game.system.id, `glyphzone.${ref}`)) changed = true;");
  });
});

describe("Objekt-Schutz Teil 2: Heil-Blockade ist zentral verdraeht", () => {
  it("Gate in healing() + Aura-Skip + Elixier-Gate + A35-Tick-Gate", () => {
    expect(readSrc("script/common/item.js")).toContain("if (objectEffectBlocked(targetToken?.actor, { heal: true })) {");
    expect(readSrc("script/common/item.js")).toContain(
      'skipLines.push(`<p>${game.i18n.format("POWER_HOLYAURA.CHAT_ALLY_IS_OBJECT", { targetname: nextToken.name })}</p>`);'
    );
    expect(readSrc("script/common/elixirs.js")).toContain("const healBlocked = objectEffectBlocked(targetActor, { heal: true });");
    expect(readSrc("script/common/hooks.js")).toContain(
      "if (dot.resource === 'heal' && objectEffectBlocked(actor, { heal: true })) continue;"
    );
  });
  it("kennt die Hinweiszeile in beiden Sprachen (i18n-Paritaet)", () => {
    const de = JSON.parse(readSrc("lang/de.json"));
    const en = JSON.parse(readSrc("lang/en.json"));
    expect(de["OBJECT.HEALING_BLOCKED"]).toBeTruthy();
    expect(en["OBJECT.HEALING_BLOCKED"]).toBeTruthy();
    expect(de["POWER_HOLYAURA.CHAT_ALLY_IS_OBJECT"]).toBeTruthy();
    expect(en["POWER_HOLYAURA.CHAT_ALLY_IS_OBJECT"]).toBeTruthy();
    /* Ziel-Typ-Engine: Block-Notification + Skip-Zeile. */
    expect(de["OBJECT.EFFECT_BLOCKED"]).toBeTruthy();
    expect(en["OBJECT.EFFECT_BLOCKED"]).toBeTruthy();
    expect(de["OBJECT.EFFECT_SKIP_LINE"]).toBeTruthy();
    expect(en["OBJECT.EFFECT_SKIP_LINE"]).toBeTruthy();
  });
});

describe("Objekt-Schutz Teil 3: Prototyp-Kontextmenue im Aktor-Verzeichnis", () => {
  const src = readSrc("script/common/hooks.js");
  it("registriert beide Eintraege im init am verifizierten V14-Hook (getActorContextOptions)", () => {
    expect(src).toContain("Hooks.on('getActorContextOptions', (app, menuItems) => {");
    expect(src).toContain("game.i18n.localize('TOKEN.TitlePrototype')");
    expect(src).toContain("game.i18n.localize('SYMBAROUM.CONTEXT_PROTOTYPE_IMAGE')");
    expect(src).toContain("new CONFIG.Token.prototypeSheetClass({ prototype: actor.prototypeToken })");
  });
  it("Bild-Sync wirkt nur auf die AKTUELLE Szene und nur mit dort platzierten Tokens", () => {
    expect(src).toContain("return scene.tokens.some((t) => t.actorId === actor.id);");
    expect(src).toContain("if (updates.length === 0) return;");
    expect(src).toContain("await scene.updateEmbeddedDocuments('Token', updates);");
    expect(src).toContain("scene.updateEmbeddedDocuments");
    expect(src).not.toContain("for (const scene of game.scenes)");
  });
});

/* ------------------------------------------------------------------ */
/* Objekt-Schutz 2 (Rudolfs Freigabe 08.12.): Teil A Heil-Dialog-Gate,*/
/* Teil B Zonen-Kandidaten-Filter (Aura + generische Zonenaktivierung).*/
/* ------------------------------------------------------------------ */

describe("Objekt-Schutz 2 Teil A: Heil-Dialog-Gate blockiert Einzelziel-Heilkraefte am Objekt VOR dem Wuerfeldialog", () => {
  const src = readSrc("script/common/item.js");
  it("Gate sitzt am Kopf von modifierDialog (vor hasTarget) mit OBJECT.HEALING_BLOCKED-Notification", () => {
    const fn = src.slice(src.indexOf("export async function modifierDialog(functionStuff) {"));
    const gatePos = fn.indexOf("objectEffectBlocked(healGateActor, { heal: true })");
    const hasTargetPos = fn.indexOf("let hasTarget = functionStuff.targetData.hasTarget;");
    expect(gatePos).toBeGreaterThan(-1);
    expect(hasTargetPos).toBeGreaterThan(gatePos);
    expect(src).toContain("const healGateActor =");
    expect(src).toContain('ui.notifications.warn(game.i18n.localize("OBJECT.HEALING_BLOCKED"));');
  });
  it("WIRKER-Heilungen (Erholung/Regeneration) pruefen den Wirker, ZIEL-Heilungen das Ziel (A3-Spiegel)", () => {
    expect(readSrc("script/common/item.js")).toContain(
      "functionStuff.healedToken === game.symbaroum.config.TARGET_TOKEN ? functionStuff.targetData?.actor : functionStuff.actor;"
    );
  });
  it("das Gate ist still fuer Nicht-Heil-Kraefte (healFormulaSucceed als kanonisches Heil-Merkmal)", () => {
    expect(readSrc("script/common/item.js")).toContain(
      "if (functionStuff.healFormulaSucceed && objectEffectBlocked(healGateActor, { heal: true })) {"
    );
  });
});

describe("Objekt-Schutz 2 Teil B: Objekte sind keine Zonen-Kandidaten fuer Heilwege", () => {
  const src = readSrc("script/common/item.js");
  it("Erstgesangs-Rahmen filtert optional, die Heilige Aura uebergibt den Objekt-Filter", () => {
    expect(src).toContain(
      "const collected = region ? hymnRegionTokens(region).filter((t) => (opts?.collectFilter ? opts.collectFilter(t) : true)) : [];"
    );
    expect(src).toContain('collectFilter: (t) => !objectEffectBlocked(t?.actor, "holyaura"),');
  });
  it("genau vier collectFilter-Vorkommen (Options-Doku, Sammel-Filter, beide Aura-Aufrufe)", () => {
    expect(src.split("collectFilter").length - 1).toBe(4);
  });
  it("executeZonePower filtert Objekt-Token bei Zonen-Heilkraeften (healFormulaSucceed + TARGET_TOKEN)", () => {
    expect(src).toContain("if (stuff.healFormulaSucceed && stuff.healedToken === game.symbaroum.config.TARGET_TOKEN) {");
    expect(src).toContain("targetTokens = targetTokens.filter((tokenDoc) => !objectEffectBlocked(tokenDoc?.actor, { heal: true }));");
  });
});

/* ------------------------------------------------------------------ */
/* Ziel-Typ-Engine (Rudolfs Freigabe 08.12., Konzept "Target type      */
/* engine"): Umbenennung objectHealingBlocked -> objectEffectBlocked,  */
/* Whitelist in config.js, Pruefpunkte (a) Dialog-Preflight,           */
/* (b) Kandidaten-Sammlung, (c) GM-Anwenden-Handler, (d) mm2-Checks.   */
/* ------------------------------------------------------------------ */

describe("Ziel-Typ-Engine: kanonische Funktion + Whitelist", () => {
  it("objectEffectBlocked ersetzt objectHealingBlocked im Produktivcode komplett", () => {
    for (const rel of ["script/common/item.js", "script/common/hooks.js", "script/common/elixirs.js"]) {
      expect(readSrc(rel)).not.toContain("objectHealingBlocked");
    }
    expect(readSrc("script/common/item.js")).toContain("export function objectEffectBlocked(actor, payload) {");
  });
  it("Whitelist v1 = nur ruins + dead (config.js, nach systemConditionEffects)", () => {
    expect(readSrc("script/common/config.js")).toContain(
      'SYMBAROUM.OBJECT_CONDITION_WHITELIST = new Set(["ruins", "dead"]);'
    );
  });
});

describe("Ziel-Typ-Engine (a): Dialog-Preflight fuer reine Condition-Kraefte", () => {
  const src = readSrc("script/common/item.js");
  it("Preflight sitzt hinter dem Heil-Gate und VOR hasTarget", () => {
    const fn = src.slice(src.indexOf("export async function modifierDialog(functionStuff) {"));
    const healGatePos = fn.indexOf("objectEffectBlocked(healGateActor, { heal: true })");
    const preflightPos = fn.indexOf("objectEffectBlocked(functionStuff.targetData?.actor, effectGateEntry.id)");
    const hasTargetPos = fn.indexOf("let hasTarget = functionStuff.targetData.hasTarget;");
    expect(healGatePos).toBeGreaterThan(-1);
    expect(preflightPos).toBeGreaterThan(healGatePos);
    expect(hasTargetPos).toBeGreaterThan(preflightPos);
  });
  it("blockt nur reine Condition-Kraefte (kein Heil-Merkmal, kein Schaden) mit Notification", () => {
    expect(src).toContain("!functionStuff.healFormulaSucceed &&");
    expect(src).toContain("!functionStuff.hasDamage &&");
    expect(src).toContain("!functionStuff.damageDice &&");
    expect(src).toContain('ui.notifications.warn(game.i18n.format("OBJECT.EFFECT_BLOCKED", { effektname: effectGateLabel }));');
  });
});

describe("Ziel-Typ-Engine (b): Kandidaten-Sammlung fragt die Engine", () => {
  const src = readSrc("script/common/item.js");
  it("beide Auren-Erstgesaenge uebergeben den Engine-Filter", () => {
    expect(src).toContain('collectFilter: (t) => !objectEffectBlocked(t?.actor, "holyaura"),');
    expect(src).toContain('collectFilter: (t) => !objectEffectBlocked(t?.actor, "unholyaura"),');
  });
  it("Hymnen: beide Pfade des Verbundeten-Scan, Feind-Scan und Joiner fragen die Engine", () => {
    expect(src).toContain("const hymnAbilityRef = functionStuff.ability?.reference;");
    expect(src.split("objectEffectBlocked(token.actor, hymnAbilityRef)").length - 1).toBe(3);
    expect(src).toContain("if (objectEffectBlocked(token.actor, abilityRef)) continue;");
  });
});

describe("Ziel-Typ-Engine (c): GM-Anwenden-Handler filtert Karteneintraege", () => {
  it("Engine-Check am Kopf des addEffect-Zweigs mit Skip-Chat-Zeile, KEIN continue", () => {
    const src = readSrc("script/common/hooks.js");
    expect(src).toContain("const effectGateBlocked = objectEffectBlocked(actor, flagData.addEffect.id);");
    expect(src).toContain("game.i18n.format('OBJECT.EFFECT_SKIP_LINE', { targetname: effectSkipName })");
    expect(src).toContain("if (!effectGateBlocked && flagData.addEffect.id === 'dead' && flagData.overlay) {");
    expect(src).toContain("} else if (!effectGateBlocked) {");
  });
});

describe("Ziel-Typ-Engine (d): mm2-Einstiegschecks sind still am Objekt", () => {
  it("Fangend-Zug, Netz-Eintritt, Verschlingen (sofort + Zugbeginn) mit bind-Fruehcheck", () => {
    const src = readSrc("script/common/item.js");
    expect(src).toContain('if (objectEffectBlocked(movedToken?.actor, "bind")) return false;');
    expect(src.split('if (objectEffectBlocked(victimActor, "bind")) return;').length - 1).toBe(2);
    expect(src).toContain('if (objectEffectBlocked(victim?.actor, "bind")) return;');
  });
});

/* ------------------------------------------------------------------ */
/* Ziel-Typ-Engine v1.1 (Rudolfs Freigabe 08.12.): mm2-Anker der        */
/* roten Testpunkte 7a + 7b -                                          */
/* 7a: Verschlingen wirft am Objekt-Ziel keine wirkungslose Probe      */
/*     (Meister) und keinen bind-Antrag (Novize/Adept-Pending) mehr,  */
/*     sichtbare Skip-Zeile auf der Reaktionskarte;                    */
/* 7b: Der Meister-Netzgeschoss-Loop verbrennt am Objekt-Ziel kein    */
/*     Geschoss mehr (Gate am Loop-Kopf VOR Verbrauch und             */
/*     alreadyWebBound-Check, Notification mit Netz-Label).           */
/* Die Anker zu 3a/3b/3c (Kraft-Schaden, Setup-Fix, Ergebnis-Karte)   */
/* liegen im v1.1-Block von object-engine.spec.mjs.                   */
/* ------------------------------------------------------------------ */
describe("Ziel-Typ-Engine v1.1 (7a/7b): Verschlingen-Fruehcheck und Netz-Loop-Gate", () => {
  const src = readSrc("script/common/item.js");
  it("7a: Devour-Trigger-Block prueft das Objekt-Ziel am Kopf, Skip-Zeile auf der Reaktionskarte", () => {
    expect(src).toContain('const devourObjectBlocked = objectEffectBlocked(victim?.actor, "bind");');
    expect(src).toContain(
      'if (devourLvl > 0 && traitWanted("devour") && isUnarmed && anyHit && !targetDies && !functionStuff.freeAttack && !devourObjectBlocked) {'
    );
    expect(src).toContain('lines.push(bindLabelLine(devourSkipLabel, "OBJECT.EFFECT_SKIP_LINE", { targetname: victim.name }));');
  });
  it("7b: Netz-Loop-Gate sitzt am Loop-Kopf, verbraucht kein Geschoss und notifiziert mit dem Netz-Label", () => {
    expect(src).toContain('if (objectEffectBlocked(tokenDoc?.actor, "bind")) {');
    expect(src).toContain('ui.notifications?.warn(game.i18n.format("OBJECT.EFFECT_BLOCKED", { effektname: traitsLabel }));');
    const loopHead = src.indexOf("while (counter.used < shotsMax) {");
    const gatePos = src.indexOf('if (objectEffectBlocked(tokenDoc?.actor, "bind")) {');
    const consumePos = src.indexOf("counter.used += 1;");
    const alreadyBoundPos = src.indexOf("const alreadyWebBound =");
    expect(loopHead).toBeGreaterThan(-1);
    expect(gatePos).toBeGreaterThan(loopHead);
    expect(alreadyBoundPos).toBeGreaterThan(gatePos);
    expect(consumePos).toBeGreaterThan(gatePos);
  });
});
