
/* Automatisierungspaket 1 (Rudolf, 28.10.): 6-stufige Wurf-Ergebnisbenennung.
   Reine BENENNUNG - die Wurf-Mechanik (inklusive Bestätigungsnachwurf bei
   "Seltenen kritischen Würfen") bleibt unverändert. Die Wirkungsstufe wird
   aus den bereits bestehenden Flags abgeleitet:
   - Erfolg / Fehlschlag                    (normales Ergebnis)
   - Kritischer Erfolg / Kritischer Patzer  (1/20 MIT Effekten: Krits an,
                                             oder seltene Krits bestätigt)
   - Außergewöhnlicher Erfolg / Patzer      (1/20 OHNE Effekte: seltene
                                             Krits an, Nachwurf nicht
                                             bestätigt)
   resistRoll dreht die Perspektive: critSuccess/critFail sind angreifer-
   bezogen, das Etikett gehört aber dem Würfelnden (bei resistRoll ist das
   der Verteidiger) - deshalb werden die Flags gespiegelt. */
export function getRollResultLevelKey(rollResult, resistRoll = false) {
  const rareCrit = game.settings.get('symbaroum', 'optionalRareCrit');
  const critOk = resistRoll ? !!rollResult.critFail : !!rollResult.critSuccess;
  const critBad = resistRoll ? !!rollResult.critSuccess : !!rollResult.critFail;
  if (rollResult.hasSucceed) {
    if (critOk) return 'CHAT.CRITICAL_SUCCESS';
    if (rareCrit && rollResult.diceResult === 1) return 'CHAT.OUTSTANDING_SUCCESS';
    return 'CHAT.SUCCEED';
  }
  if (critBad) return 'CHAT.CRITICAL_FAILURE';
  if (rareCrit && rollResult.diceResult === 20) return 'CHAT.FUMBLE';
  return 'CHAT.FAILED';
}

import { formatModifierChain, getDeathTestFavour, hasEpilepsy } from './boon.js';
import { applyCardAudience } from './cardVisibility.js';

export async function rollAttribute(actor, actingAttributeName, targetActor, targetAttributeName, favour, modifier, armor, weapon, advantage, damModifier, chainData = null) {
  const api = game.symbaroum.api;
  let dam = "";	

  let hasWeapon = weapon != null;
  let weaponResults = {
    value:0,
    name: "",
    message: "",
    diceBreakdown: "",
    img: ""

  };
  let hasArmor = armor != null;
  let armorResults = {
    value: 0,
    name: "",
    message: "",
    diceBreakdown: "",
    img: ""
  };

	if(hasWeapon && advantage ) { modifier +=2 }
  else if (hasArmor && advantage) { modifier -=2; }
  
  let rollResults = await baseRoll(actor, actingAttributeName, targetActor, targetAttributeName, favour, modifier, false);
  let rolls = rollResults.rolls;

  if (hasArmor && !rollResults.hasSucceed) {
    if (armor.protectionPc !== '') {
      let prot = armor.protectionPc;
      let armorRoll = await new Roll(prot, {}).evaluate();
      rolls.push(armorRoll);
    
      armorResults.id = armor.id;
      armorResults.name = armor.name;
      armorResults.value = armorRoll.total;
      armorResults.diceBreakdown = await armorRoll.getTooltip();
      armorResults.img = armor.img;
    }
  }

  if (hasWeapon && rollResults.hasSucceed) {
    dam = `${weapon.damage.base}[${weapon.name}]`;
    if (dam !== '') {
      if ( advantage ) { dam += "+1d4["+game.i18n.localize('ROLL.ADVANTAGESHORT')+"]"; }
      if ( rollResults.critSuccess ) { dam += "+1d6["+game.i18n.localize('ROLL.CRITSHORT')+"]"; }
      if( damModifier !== '') { dam = dam+"+"+damModifier; }
      

      let weaponRoll = await new Roll(dam, {}).evaluate();
      rolls.push(weaponRoll);
      
      let tooltip = await weaponRoll.getTooltip();
      
      weaponResults.id = weapon.id;
      weaponResults.value = weaponRoll.total;
      weaponResults.name = weapon.name; 
      weaponResults.diceBreakdown = tooltip;

      weaponResults.img = weapon.img;
    }
  }
  

  if( !hasWeapon && !hasArmor && !game.settings.get('symbaroum', 'critsApplyToAllTests') ) {
    rollResults.critSuccess = rollResults.critFail = false;
  } 
  // Automatisierungspaket 1: 6-stufige Benennung - das Etikett wird NACH
  // dem critsApplyToAllTests-Clearing abgeleitet, damit die Anzeige exakt
  // der Mechanik folgt (Plain-Proben ohne Krit-Flag heißen schlicht Erfolg/
  // Fehlschlag, selbst bei roher 1/20)
  const resultLevelLabel = game.i18n.localize(getRollResultLevelKey(rollResults, false));
  
  let finalMod = modifier - getAttributeValue(targetActor, targetAttributeName) + 10;

  /* S2.1 (P5+P9, Rudolfs Freigabe 06.11.2026): einheitliche Wurfzeile.
     Ohne Ziel entfällt der Opposed-Anhang GANZ (behebt „⬅ Variabel (1)":
     der rollAttribute-Fallback des Eigenschafts-Dialogs liefert kein
     Ziel, targetAttributeName defaultet aber auf 'custom' — Variabel war
     nur ein Anzeige-Artefakt, der Bonus war mechanisch korrekt).
     Mit Ziel behält der Wurf „⬅ {Zielattr} ({finalMod})". Die Modifikator-
     Kette „+ 1 (Modifikator) + 1 (Archivar)" setzt VOR dem Opposed-Anhang
     an; ohne chainData gilt der modifier-Parameter als freier Modifikator
     (Makro-/Direktaufrufe ohne Dialog). */
  const effectiveChain = chainData ?? { freeModifier: modifier, boonLineChain: [] };
  let rollName = `${game.symbaroum.api.getAttributeLabel(actor, actingAttributeName)} (${getAttributeValue(actor, actingAttributeName)})`;
  rollName += formatModifierChain(effectiveChain.freeModifier, effectiveChain.boonLineChain);
  if (targetActor) {
    rollName += ` ⬅ ${game.symbaroum.api.getAttributeLabel(targetActor, targetAttributeName)} (${finalMod})`;
  }

  let actingToken = api.getActorToken(actor);
  let actingCharName= actingToken?.name ?? actor.name;
  let actingCharImg= actingToken?.document?.actorLink ? actor.img : actingToken?.document?.texture.src ?? actor.img;
  let rollData = {
    subImg: actingCharImg,
    name: rollName,
    /* v1.5 (Rudolfs Punkt 2, Hungerprobe): Optionale Titelzeile über
       der Wurfzeile — nur gesetzt, wenn der Aufrufer (dialog.js,
       Hunger-Kontext) sie mitgibt; alle anderen Würfe unverändert. */
    introText: effectiveChain.introText ?? null,
    margin: (rollResults.diceTarget - rollResults.diceResult),
    hasSucceed: rollResults.hasSucceed,
    diceResult: rollResults.diceResult,
    diceBreakdown: rollResults.diceBreakdown,
    diceTarget: rollResults.diceTarget,
    hasArmor: hasArmor,
    hasWeapon: hasWeapon,
    armor: armorResults,
    weapon: weaponResults,
    critSuccess: rollResults.critSuccess,
    critFail: rollResults.critFail,
    resultLevelLabel: resultLevelLabel,
    rigged: rollResults.rigged ?? 0
  };
  const html = await foundry.applications.handlebars.renderTemplate('systems/symbaroum/template/chat/roll.hbs', rollData);

  let chatData = {
    user: game.user.id,
    speaker: ChatMessage.getSpeaker({ 
      alias: actingCharName,
      actor: actor.id
    }),
    rolls: [createRollData(rolls)],
    rollMode: game.settings.get('core', 'messageMode'),
    content: html,
  };
  if (['gm', 'blind'].includes(chatData.rollMode)) {
    chatData.whisper = ChatMessage.getWhisperRecipients('GM');
  } else if (chatData.rollMode === 'self') {
    chatData.whisper = [game.user];
  }
  ChatMessage.applyMode(chatData, "public");
  /* Karten-Sichtbarkeit Schritt 1: Handelnder + Ziel (+ Reisegruppe). */
  applyCardAudience(chatData, { actor, affected: [targetActor] });
  ChatMessage.create(chatData);
  return(rollData);
}

export function createRollData(rolls) 
{
  // game.symbaroum.log(rolls); // TODO
  let finalRolls = [];
  let rollCount = 1;
  for(let i = 0; i < rolls.length; i++) {
    if( rolls[i] === undefined || rolls[i] === null)
    {
      continue;
    }
    for(let j = 0; j < rolls[i].dice.length; j++) {
      rolls[i].dice[j].options.rollOrder = rollCount;
    }
    finalRolls.push(rolls[i]);  
    rollCount++;
  }
  let pool = foundry.dice.terms.PoolTerm.fromRolls(finalRolls);
  // game.symbaroum.log(pool); // TODO
  return Roll.fromTerms([pool]);
}

export async function rollDeathTest(actor, withFavour, modifier, manualFavour = false) {
  /* S3 (Rudolfs Festlegungen 1–3, 07.11.) → P26-fix1 (Rudolfs Testrunde,
     P26-02): Zäh stellt Gunst vorausgewählt, Kränklich Missgunst, beide
     zusammen netto neutral (ein Würfel). Diese Prüfung läuft — vor dem
     Wurf — nur noch für Aufrufe OHNE Dialog-Flag (Makros), damit ein
     Makro die Zwangsgunst behält; der Dialog (P26-fix1) übergibt
     manualFavour=true und seine Vorauswahl — auch die manuell geänderte
     Auswahl — gewinnt. Ohne Zäh/Kränklich bleibt alles beim übergebenen
     withFavour. Die Todeskarte bekommt eine Etikett-Zeile
     (deathModLabel), wenn ein Segen/Last am Werk war. */
  const deathMod = getDeathTestFavour(actor);
  if (deathMod.forced && !manualFavour) {
    withFavour = String(deathMod.favour);
  }
  let rolls = [];
  let death = await new Roll('1d20', {}).evaluate();
  let favour = 0;
  let dicesResult;
  if( withFavour === "1") {
    favour = 1;
    death = await new Roll('2d20kl', {}).evaluate();
    // await death.evaluate();
    dicesResult= [death.terms[0].results[0].result, death.terms[0].results[1].result];
  } else if( withFavour === "-1") {
    favour = -1;
    death = await new Roll('2d20kh', {}).evaluate();
    dicesResult= [death.terms[0].results[0].result, death.terms[0].results[1].result];
  }

  /* Geistform-Paket v1.4 (Rudolfs 5-Entscheid aus der v1.3-Testrunde):
     Test-Rig auch fuer die Todesprobe. /rig (brewing.js) setzt
     game.symbaroum.riggedDie; doBaseRoll verzehrt den Wert am naechsten
     Basiswurf - die Todesprobe wuerfelte eigenstaendig und blieb bewusst
     rig-frei, Wurf 1/20 und 3-Fehlschlaege waren damit live nur schwer
     testbar. Ab v1.4 verzehrt auch rollDeathTest den Wert NACH dem
     echten Wurf und VOR den Auswertungen: Die lokale Variable
     deathTotal bekommt den erzwungenen Wert, alle Ausgaenge (Erfolg,
     Wurf 1, 20, 3 Fehlschlaege samt Sterbend-Aufloesung) laufen darauf.
     Geistform-Paket v1.4.1 (Rudolfs F12-Beweis "Cannot set property
     total"): Roll#total ist ein Getter ohne Setter, das direkte
     Schreiben warf im Strict Mode. Ab v1.4.1 wird nur die Lokalvariable
     gesetzt - die Roll-Instanz bleibt unveraendert. dicesResult und
     diceBreakdown bleiben ECHT (S3-Transparenzmuster des Rigs), der
     Tooltip zeigt die realen Wuerfe; rollData.rigged traegt den Wert fuer
     die Test-Rig-Zeile der Todeskarte (death.hbs). Der Erholungswurf
     bei Wurf 1 (baseHealDeathRollRecovery, unten) bleibt bewusst
     unrigged - nur der Todeswurf zaehlt. */
  let deathTotal = death.total;
  let riggedDeath = 0;
  const forcedDeath = Number(game.symbaroum?.riggedDie) || 0;
  if (forcedDeath > 0) {
    game.symbaroum.riggedDie = 0;
    riggedDeath = forcedDeath;
    deathTotal = forcedDeath;
  }
  rolls.push(death);
  let hasSucceed = deathTotal <= 10+modifier;
  let finalMod = game.settings.get('symbaroum', 'enhancedDeathSaveBonus') ? modifier:0;
  let isCriticalSuccess = deathTotal <= (1+finalMod);
  let heal = null;
  let nbrOfFailedDeathRoll = actor.system.nbrOfFailedDeathRoll ?? 0;
  let rollResult = game.symbaroum.api.formatRollResult({favour: favour, diceResult: deathTotal, dicesResult: dicesResult});
  if (!hasSucceed) nbrOfFailedDeathRoll = Math.min(3, nbrOfFailedDeathRoll+1);
  if (isCriticalSuccess) {
    nbrOfFailedDeathRoll = 0;
    heal = await new Roll(game.symbaroum.config.baseHealDeathRollRecovery, {}).evaluate();
    rolls.push(heal);
  }
  /* Geistform-Paket v1.3 (Rudolfs 5a/5b-Befund, Testrunde v1.2.1, F12-
     Konsolenbeweis "ReferenceError: isCriticalFailure is not defined"):
     Der v1.2-Sterbend-Block unten pruefte "else if (isCriticalFailure)"
     mit dem NACKTEN Bezeichner - isCriticalFailure war bis dahin nur eine
     EIGENSCHAFT von rollData, keine deklarierte Variable. Folge: Der
     Wurf-1-Zweig lief (isCriticalSuccess ist eine echte Variable), JEDE
     andere Todesprobe eines Sterbenden warf den ReferenceError, brach den
     DialogV2-Submit ab (kein Auto-Close, keine zweite Ausloesung per
     Button) und liess das Tot-Overlay ungesetzt (Rudolfs 5a + 5b in
     einem Ursprung). Ab v1.3 ist der Wert EINE deklarierte Variable
     VOR rollData; rollData und der Ausgangs-Block lesen dieselbe. */
  const isCriticalFailure = deathTotal === 20 || nbrOfFailedDeathRoll >= 3;
  let diceBreakdown = formatDice(death.terms,"+");
  let rollData = {
    actor: actor,
    isCriticalSuccess: isCriticalSuccess,
    rollResult: rollResult,
    modifier: finalMod,
    healing: heal?.total,
    isCriticalFailure: isCriticalFailure,
    hasSucceed: hasSucceed,
    nbrOfFailure: nbrOfFailedDeathRoll,
    diceBreakdown: diceBreakdown,
    rigged: riggedDeath,
    deathModLabel: deathMod.forced ? game.i18n.localize(deathMod.labelKey) : null
  };
  const html = await foundry.applications.handlebars.renderTemplate('systems/symbaroum/template/chat/death.hbs', rollData);
  let chatData = {
    user: game.user.id,
    speaker: {
			actor: actor.id
    },
    rolls: createRollData(rolls),
    rollMode: game.settings.get('core', 'messageMode'),
    content: html,
  };
  if (['gm', 'blind'].includes(chatData.rollMode)) {
    chatData.whisper = ChatMessage.getWhisperRecipients('GM');
  } else if (chatData.rollMode === 'self') {
    chatData.whisper = [game.user];
  }
  ChatMessage.applyMode(chatData, "public");
  /* Karten-Sichtbarkeit Schritt 1: Todesprobe = Aktionskarte des Akteurs. */
  applyCardAudience(chatData, { actor });
  ChatMessage.create(chatData);
  if(actor.system.nbrOfFailedDeathRoll != nbrOfFailedDeathRoll) {
    await actor.update({"system.nbrOfFailedDeathRoll":nbrOfFailedDeathRoll });
  }
  /* Geistform-Paket v1.2 (Rudolfs Sterbend-Freigabe 02.12., Vault-RAW
     "Sterbende Charaktere"): Ausgaenge der Todesprobe an der Bedingung
     "Sterbend" (Condition "dying", beide Todespfade). Kritischer
     Erfolg (1): Der Charakter waecht auf - Sterbend verschwindet (der
     Marker-Reset laeuft bereits oben). 20 oder 3 Fehlschlaege: Das
     Opfer stirbt - Sterbend wird gegen das Tot-Overlay getauscht
     (inline wie applyDeadOverlay/A25 F11, weil roll.js den hooks.js-
     Helfer nicht importieren kann, ohne einen Zirkelbezug zu bauen).
     Bestandsschutz: Ohne Bedingung "Sterbend" (manueller Todeswurf
     am Blattkopf, NPCs, Altlasten) aendert sich nichts. */
  if (actor.hasCondition?.('dying')) {
    if (isCriticalSuccess) {
      await actor.removeCondition('dying');
    } else if (isCriticalFailure) {
      await actor.removeCondition('dying');
      const existingDead = actor.effects.find((e) => e.statuses.has('dead') && e.getFlag('core', 'overlay') !== true);
      if (existingDead) await existingDead.delete();
      await actor.toggleStatusEffect('dead', { active: true, overlay: true });
    }
  }
}

//this function returns the value of the attribute, modified by the its bonus, and also accept defense.
export function getAttributeValue(actor, attributeName) {
  if (attributeName === 'custom') {
    return 10;
  }
  if (attributeName === 'defense') {    
    return actor.system.combat.defense;
  } else {
    return actor.system.attributes[attributeName].total;
  }
}

/* Get the Players owning an actor, that is not a GM and that is connected */
export async function getOwnerPlayer(actor){
    let permissions = Object.entries(actor.ownership);
    let ownerIds = permissions.reduce((idValue, e) => {
        if(e[1] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) {
            idValue.push(e[0]);
        }
        return idValue
    },[])
    let owningPlayers = game.users.filter(user => user.active && !user.isGM && ownerIds.includes(user.id));
    // game.symbaroum.log(owningPlayers);
    return(owningPlayers)
}

/*Base roll, to be use for self rolls, resisted rolls, attack rolls, defense rolls...
* @param {actor object} actor is the actor that do the roll (usually a PC)
* @param {string} actingAttribute is the name of the attribute used for action, and can also be "defense"
* @param {actor object} targetactor is the resisting actor, or null for a self roll
* @param {string} targetAttribute is the attribute used for resisting, and can also be defense, or null for a self roll.
* @param {number} Favour is for situation where you roll 2d20 and keep one:
    favour < 0 means keep the worst (for example, actor is cursed)
    favour > 0 means keep the best (for exemple, actor uses hunter's instinct, or target is cursed)
    favour = 0 is the usual situation, just roll 1d20
* @param {number} modifier is the modifier to the roll. A negative modifier is an hindrance, a positive one is a boon*/
/*@returns:
  {number}   actingAttributeValue, //final acting attribute value
  {string}  actingAttributeLabel   //
  {number}   resistAttributeValue, //final opposing attribute value or 0
  {string}  targetAttributeLabel
  {boolean}   hasSucceed,  // true = success
  {number}   diceResult,  // the result of the kept dice
  {number}   diceTarget, // The final target
  {number}   favour (same as @Params)
  {number}   modifier (same as @Param)
  {array}   dicesResult,  //if favour/unfavour, an array of the results of the 2 thrown dice, or null
  {string}  diceBreakdown, //HTML formatted string
  {boolean}  critSuccess,
  {boolean}  critFail, */
export async function baseRoll(actor, actingAttributeName, targetActor, targetAttributeName, favour, modifier = 0, resistRoll = false) {
  // console.log('...baseroll', ...arguments);
  
  if(resistRoll)
  {
    return(await doBaseRoll(targetActor, targetAttributeName, actor, actingAttributeName, -1*favour, -1*modifier, resistRoll));
  } else {
    return(await doBaseRoll(actor, actingAttributeName, targetActor, targetAttributeName, favour, modifier, resistRoll));
  }
}

async function doBaseRoll(actor, actingAttributeName, targetActor, targetAttributeName, favour, modifier, resistRoll){
  let d20str = "1d20";
  let rolls = [];

  let hasSucceed = false;
  let trueActorSucceeded = resistRoll;
  let critGood = false;
  let critBad = false;
  let diceBreakdown = "";
	if(favour > 0) d20str="2d20kl";
	else if(favour < 0) d20str="2d20kh";
  
  let attributeRoll = await new Roll(d20str).evaluate();
  rolls.push(attributeRoll); // add the first attribute roll
  let dicesResult;
  if(favour != 0){ 
    dicesResult = [attributeRoll.terms[0].results[0].result, attributeRoll.terms[0].results[1].result]
  };
  
  diceBreakdown = formatDice(attributeRoll.terms,"+");

  let actingAttributeValue = getAttributeValue(actor, actingAttributeName);
  let actingAttributeLabel = game.symbaroum.api.getAttributeLabel(actor, actingAttributeName);

  let diceTarget = actingAttributeValue + modifier;
  
  let targetAttributeLabel;
  let resistAttributeValue = 0;

  if(targetActor && targetAttributeName){
    resistAttributeValue = getAttributeValue(targetActor, targetAttributeName);
    targetAttributeLabel = game.symbaroum.api.getAttributeLabel(targetActor, targetAttributeName);
    diceTarget += (10 - resistAttributeValue);
  }

  if(game.settings.get('symbaroum', 'alwaysSucceedOnOne') || game.settings.get('symbaroum', 'optionalCrit') || game.settings.get('symbaroum', 'optionalRareCrit')  ) {
    diceTarget = Math.min(Math.max(1,diceTarget), 19);
  }  

  if(attributeRoll.total <= diceTarget){
    hasSucceed = true;
    //trueActorSucceded is boolean, success from the attacker perspective. When a defending PC succeeds, trueActorSucceded === false
    trueActorSucceeded = !resistRoll;
  }

  diceBreakdown = formatDice(attributeRoll.terms,"+", hasSucceed ? "normal":"failure");
  let secondRollResult;
  // Check option - always succeed on 1, always fail on 20
	if(game.settings.get('symbaroum', 'optionalCrit') || game.settings.get('symbaroum', 'optionalRareCrit') ) {     
    if( attributeRoll.total === 1 || attributeRoll.total === 20 ) {
      //critGood and critBad below are from the attacker perspective. Hence a defending PC rolling 20 is a critGood
      if( game.settings.get('symbaroum', 'optionalCrit') ) {
          critBad = (attributeRoll.total === 20 && !resistRoll) || (attributeRoll.total === 1 && resistRoll);
          critGood = !critBad;
          let css = `${critGood?"critical":critBad?"fumble":"normal"}`;
          diceBreakdown = formatDice(attributeRoll.terms,"+", css);
      }    
      if( game.settings.get('symbaroum', 'optionalRareCrit') ) {
        //optional rare crit do a second roll.
        let secondRoll = await new Roll("1d20").evaluate();
        rolls.push(secondRoll);
        secondRollResult = secondRoll.total;
        //critGood and critBad below are again from the attacker perspective.
        // Automatisierungspaket "Zweihandkraft" v1.1 (Rudolfs Testrunde 1,
        // Befund 8): die Bestaetigung ist RAW (APG "seltene Kritische
        // Ergebnisse") eine ERNEUTE natuerliche 1 bzw. 20 - nicht
        // "Zweitwurf schlaegt die Zielschwelle" (die bisherige Formel
        // bestaetigte z.B. eine Nat-1 mit dem Zweitwurf 2). Kritischer
        // Erfolg: nur zweite 1; Kritischer Patzer: nur zweite 20 - jeweils
        // aus der Perspektive des Wuerfelnden (im resistRoll-Fluss wuerfelt
        // der Verteidiger: dort ist "gut" die 20, "schlecht" die 1)
        critGood = (critGood && secondRoll.total === 1 && !resistRoll) || (critGood && secondRoll.total === 20 && resistRoll);
        critBad = (critBad && secondRoll.total === 20 && !resistRoll) || (critBad && secondRoll.total === 1 && resistRoll);
        let css = `${critGood?"critical":critBad?"fumble":"normal"}`;
        diceBreakdown = formatDice(attributeRoll.terms,"+", css);
        diceBreakdown = `${diceBreakdown} &amp; <span class="symba-rolls roll d20 ${css}">${secondRoll.total}</span>`;
      }
    }
  }

  // Automatisierungspaket 1: 6-stufige Benennung - der abgeleitete i18n-Key
  // (Wirkungsstufe aus Nat-Wurf x Bestätigungsflag, Perspektive des
  // Würfelnden) reist als additives Feld mit; formatRollResult hängt das
  // Etikett an die Wurf-Ergebniszeile der Karten an
  const resultLevelKey = getRollResultLevelKey(
    {hasSucceed: hasSucceed, diceResult: attributeRoll.total, critSuccess: critGood, critFail: critBad},
    resistRoll
  );

  /* S3 „Todesprobe & Reaktion" (Rudolfs Freigabe 07.11.2026): Der
     gemeinsame Wurf-Kern bekommt ZWEI additive Nachschalte-Schritte,
     bevor das Ergebnis an die Konsumenten geht:

     (a) Test-Rig /rig (Rudolfs Erweiterungswunsch: das Alchemie-Rig
         muss auch Epilepsie-Tests und Attributs-/Angriffswürfe
         erzwingen können). Der Rig-Zustand liegt in
         game.symbaroum.riggedDie (Bridge statt roll.js→brewing.js-
         Import, um den ES-Modul-Zyklus nicht zu erweitern — brewing.js
         importiert roll.js bereits) und verzehrt sich hier am NÄCHSTEN
         Basiswurf des Clients. Damit läuft der Abgriff für ALLE
         Konsumenten von baseRoll/doBaseRoll: Attributsdialog,
         Waffen-/Zauberwürfe (modifierDialog), EC-Dialog, Resist- und
         Verteidigungswürfe UND die Alchemie-Proben (alchemyProbe in
         brewing.js ruft baseRoll — ihre eigene Konsumptionsstelle ist
         dorthin entsorgt, Duplikat entfernt). Konsistenz-Muster
         applyRigToProbe: Auswertung (Erfolg/KritErf/Patzer,
         Perspektive bei resistRoll) folgt dem erzwungenen Wert, der
         ECHTE Wurf bleibt in dicesResult/rolls/toolTip/diceBreakdown
         erhalten (Transparenz), probe.rigged schaltet die
         „Test-Rig"-Zeile der Karten (roll.hbs, ability.hbs über
         attackResult/standardPowerResult, Alchemie-Karten). Die
         Todesprobe (rollDeathTest) würfelt eigenständig OHNE
         doBaseRoll und bleibt bewusst rig- und trigger-frei.

     (b) Epilepsie-Trigger (Last Epileptisch, Referenz 'epileptic'):
         Eine natürliche 20 auf Attributs- UND Angriffsproben des
         Würfelnden — inklusive Verteidigungs-/Resistenzwürfe, die
         über dieselbe Pipeline laufen (bei resistRoll ist der erste
         Parameter der KÖRPERLICHE Würfelnde) — löst den Anfall aus
         (triggerEpilepticFit). Auch ein per Rig erzwungenes 20
         zündet (der Typ-Anwendungsfall von /rig für Epilepsie-
         Tests). Der 20-Check läuft NACH der Rig-Anwendung auf dem
         finalen diceResult. */
  let result = {
    actingAttributeValue: actingAttributeValue,
    actingAttributeLabel: actingAttributeLabel,
    resistAttributeValue: resistAttributeValue,
    targetAttributeLabel: targetAttributeLabel,
    trueActorSucceeded: trueActorSucceeded,
    hasSucceed: hasSucceed,
    diceTarget: diceTarget,
    diceResult: attributeRoll.total,
    hasDamage: false,
    favour: favour,
    modifier: modifier,
    dicesResult: dicesResult,
    rollResult: game.symbaroum.api.formatRollResult({favour: favour, diceResult: attributeRoll.total, dicesResult: dicesResult, secondRollResult: secondRollResult, resultLevelKey: resultLevelKey}),
    rolls: rolls,
    toolTip: new Handlebars.SafeString(await attributeRoll.getTooltip()),
    diceBreakdown: diceBreakdown,    
    critSuccess: critGood,
    critFail: critBad,
    resultLevelKey: resultLevelKey
  };
  const forced = Number(game.symbaroum?.riggedDie) || 0;
  if (forced > 0) {
    game.symbaroum.riggedDie = 0;
    applyRigToBaseRoll(result, forced, resistRoll);
  }
  if (result.diceResult === 20 && hasEpilepsy(actor)) {
    await triggerEpilepticFit(actor);
  }
  return result;
}

/* S3: Rig-Anwendung auf einen doBaseRoll-Ergebnis-Satz — Neufassung
 * des Alchemie-Musters applyRigToProbe (brewing.js, dort entfernt)
 * mit der resistRoll-Perspektiv-Logik des Originals: Bei einem
 * Resistenzwurf würfelt der VERTEIDIGER physisch — dort ist die 20
 * der gute (kritische) und die 1 der schlechte Wurf, kritische
 * Ergebnisse kehren sich um. critsOn = optionale Kritische
 * Ergebnisse (optionalCrit) oder seltene (optionalRareCrit, mit
 * erzwungener Bestätigung des Zwitterwurfs — secondRollResult =
 * forced); die Erfolgsschwelle diceTarget ist in doBaseRoll bereits
 * auf [1,19] geklemmt, wenn eine der Kanten-Optionen aktiv ist,
 * deshalb genügt der schlichte Vergleich. trueActorSucceeded kehrt
 * bei resistRoll die Perspektive um (Muster doBaseRoll). dicesResult/
 * rolls/toolTip/diceBreakdown bleiben ECHT (Transparenz im Tooltip),
 * result.rigged schaltet die Karten-Hinweiszeile. */
function applyRigToBaseRoll(result, forced, resistRoll) {
  const critsOn =
    game.settings.get('symbaroum', 'optionalCrit') || game.settings.get('symbaroum', 'optionalRareCrit');
  result.diceResult = forced;
  result.hasSucceed = forced <= result.diceTarget;
  result.critSuccess = false;
  result.critFail = false;
  let secondRollResult;
  if (critsOn && (forced === 1 || forced === 20)) {
    const critBad = (forced === 20 && !resistRoll) || (forced === 1 && resistRoll);
    result.critFail = critBad;
    result.critSuccess = !critBad;
    secondRollResult = forced;
  }
  result.trueActorSucceeded = result.hasSucceed ? !resistRoll : resistRoll;
  result.resultLevelKey = getRollResultLevelKey(result, resistRoll);
  result.rollResult = game.symbaroum.api.formatRollResult({
    favour: result.favour,
    diceResult: forced,
    dicesResult: result.dicesResult,
    secondRollResult: secondRollResult,
    resultLevelKey: result.resultLevelKey,
  });
  result.rigged = forced;
  return result;
}

/* S3 (Last Epileptisch, Rudolfs Festlegung 4 — RAW-Zweitphasen-
 * Modell, Vault-Notiz Epileptisch): Die natürliche 20 löst einen
 * Anfall aus — Phase 1 „Gelähmt" für 1W6 Runden, Phase 2 danach −1
 * auf alle Erfolgsproben bis zum Szenenende. Ablauf:
 *  1. Öffentliche Anfalls-Karte (epilepsy-fit.hbs) mit dem 1W6-
 *     Rundenwurf — jeder am Tisch sieht WAS passiert ist (die 20
 *     steht ohnehin auf der Probe-Karte daneben).
 *  2. GM-Anwendungskarte (createModifyTokenChatButton, Muster
 *     Musikant „Beruhigt"/Fliehende): Klick wendet an —
 *     (a) Condition „paralysis" mit turnEnd:true + effectDuration:
 *         1W6-Ergebnis + conditionData {} → die A34-Zugende-Engine
 *         (hooks.js updateCombat) tickt die Runden im Kampf und
 *         entfernt automatisch; conditionData {} + turnEnd lässt die
 *         v1.3-Logik den skipFirstTurnEnd-Marker setzen, wenn die
 *         Anwendung IN DEN EIGENEN Zug fällt (Anfall im eigenen Zug
 *         verliert keine Runde).
 *     (b) Condition „epilepsy" (Erschöpfung −1) OHNE turnEnd/
 *         conditionData → permanent, Muster getEpilepsyPenalty liest
 *         sie für die Dialog-Vorbelegung. Das Szenenende verfolgt
 *         das System nicht — manueller Reset durch die SL
 *         (Hinweiszeile auf der Karte, dokumentierte Begrenzung).
 * Außerhalb des Kampfes tickt die A34-Engine nicht: Auch „paralysis"
 * bleibt dann stehen und die SL entfernt beide Symbole manuell —
 * identische Handhabung wie bei den Zugende-Elixieren. */
async function triggerEpilepticFit(actor) {
  const fitRoll = await new Roll('1d6', {}).evaluate();
  const rounds = fitRoll.total;
  const diceBreakdown = formatDice(fitRoll.terms, '+');
  const html = await foundry.applications.handlebars.renderTemplate('systems/symbaroum/template/chat/epilepsy-fit.hbs', {
    name: actor.name,
    img: actor.img,
    rounds: rounds,
    diceBreakdown: diceBreakdown,
  });
  ChatMessage.create({
    user: game.user.id,
    speaker: ChatMessage.getSpeaker({
      actor: actor.id,
    }),
    rolls: [createRollData([fitRoll])],
    rollMode: game.settings.get('core', 'messageMode'),
    content: html,
  });
  const paralysisEffect = foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'paralysis'));
  const exhaustionEffect = foundry.utils.duplicate(CONFIG.statusEffects.find((e) => e.id === 'epilepsy'));
  /* Effekte-Tab v1.5 (Paket 1, B8): Quelle beider Anfall-Symbole ist die
     Last selbst - der Tab zeigt "Quelle: Epileptisch" statt nackter
     Statuszeilen. Die Erschoepfung bekommt damit ERSTMALS ein
     conditionData-Feld (reine Anzeige-Daten: ohne turnEnd/dot bleibt
     das Symbol permanent, die Engine-Pfade lesen es nicht). */
  const burdenLabel = game.i18n.localize('BURDEN_LABEL.EPILEPTIC');
  await createModifyTokenChatButton([
    { actorId: actor.id, addEffect: paralysisEffect, turnEnd: true, effectDuration: rounds, conditionData: { sourceLabel: burdenLabel } },
    { actorId: actor.id, addEffect: exhaustionEffect, conditionData: { sourceLabel: burdenLabel } },
  ]);
}

/*chatMessage that contain a button for the GM to apply status icons or damage to a token.
will be intercepted by a hook (see hook.js)
The actions to do on the token and its actor have to be detailled in the actionsData object:
* @param actionsDataArray is an array of actionData
ActionData = {
    tokenId: {string} the id of the token that will be modified (ex: token.id),
    
To add a status effect    
    addEffect: {string}  Path to the icon (ex:"icons/svg/daze.svg"),
    effectDuration: (number)  Duration of the effect (default: 1),

To remove a status effect    
    removeEffect: {string}  Path to the icon (ex:"icons/svg/daze.svg"),

To apply damage or healing on the token
    toughnessChange: {number}   the value to add to toughness: >0 for healing, <0 for damage

To apply temporary corruption on the token
    corruptionChange: {number}   the value to add to temporary corruption
}
*/
/* v2.7 (Testrunde 7, Rudolfs v2.7-Spec „EINE GM-Karte pro Vorgang"):
   Sammel-Modus für GM-Anwendungskarten. beginGmCardCollection hält ALLE
   createModifyTokenChatButton-Aufrufe eines Vorgangs (z. B. Bannsiegel-
   Kette: Korruption + Bannsiegel-Symbol + Schadenskarten + Verängstigt)
   in einem Array zurück, flushGmCardCollection versendet sie als EINE
   GM-Karte mit sichtbarer Eintrags-Liste. Ohne aktiven Collector bleibt
   das Verhalten unverändert (eine Karte je Aufruf). */
let _gmCardCollector = null;

export function beginGmCardCollection() {
  _gmCardCollector = [];
}

export async function flushGmCardCollection() {
  const collected = _gmCardCollector;
  _gmCardCollector = null;
  if (!collected || collected.length === 0) return;
  await game.symbaroum.emit({
    type: "GMMessage",
    data: collected,
  });
}

export async function createModifyTokenChatButton(actionsDataArray){
  if (_gmCardCollector !== null) {
    /* v2.7: Sammel-Modus aktiv - Einträge sammeln, Karte kommt mit
       flushGmCardCollection (ein Aufrufer pro Vorgang, keine
       Verschachtelung). */
    _gmCardCollector.push(...actionsDataArray);
    return;
  }
  game.symbaroum.emit(
    {
      type: "GMMessage",
      data: actionsDataArray
    });
}

/* v2.7 F40 (Rudolfs Freigabe 21.11.: "Symbole beim Zonen-Ende sofort
   automatisch ohne GM-Karte raeumen, gilt fuer alle Zonentypen"):
   Zonen-ENDE-Raeumungen laufen ueber die eigene Socket-Nachricht
   GMMessageAuto statt ueber die GM-Anwenden-Karte - der GM-Client
   (symbcomms.js, Muster der a29-doomed-Schleife in hooks.js) fuehrt
   die removeEffect-Eintraege DIREKT aus, keine Karte, kein Klick.
   Bewusst NUR fuer Raeumungen (removeEffect): Adds, Schaden und
   Korruption bleiben auf der GM-Karte (createModifyTokenChatButton),
   damit die SL Neuanwendungen bewusst prueft. */
export async function createModifyTokenAutoApply(actionsDataArray){
  game.symbaroum.emit(
    {
      type: "GMMessageAuto",
      data: actionsDataArray
    });
}

export async function createResistRollChatButton(functionStuff){
  //inform the GM
  const html = await foundry.applications.handlebars.renderTemplate("systems/symbaroum/template/chat/chatInfoMessage.hbs", {
    infoText: functionStuff.targetUserName + game.i18n.localize("CHAT.GM_INFO_RESIST")
  });
  const chatData = {
      speaker: ChatMessage.getSpeaker({alias:game.i18n.localize("DIALOG.SYSTEM_MESSAGE")}),
      whisper: [game.user],
      content: html
  };
  ChatMessage.create(chatData);
  //send data message to the player session
  
  const emitData = Object.assign({}, functionStuff);
  emitData.mainText= functionStuff.targetData.name + game.i18n.localize("CHAT.RESIST_TEXT_BUTTON") + game.symbaroum.api.getAttributeLabel(functionStuff.targetData.actor, functionStuff.targetData.resistAttributeName);
  emitData.actor = null;
  emitData.token = null;
  emitData.targetData.token = null;
  emitData.targetData.actor = null;
  game.symbaroum.emit({ 
      type: "ResistRoll",
      data: emitData
    });
}

/*formatDice produces a string of any rolls with any ignored dice within a css class of .strike
@param diceResults is the dice terms containing all the dice rolled, including rare crit notifier
@param separator the chosen separator to use between dice

*/
function formatDice(diceResult, separator, css = "normal") {
	let rolls = "";
  
	for( let dd of diceResult ) {
    if (typeof dd === 'string' || Number.isInteger(dd) ) {
			rolls += dd;
    } else if( dd instanceof foundry.dice.terms.OperatorTerm) {
        rolls += dd.operator;
    } else if( dd instanceof foundry.dice.terms.NumericTerm) {
        rolls += dd.number;
		} else {
      if( dd.modifiers === undefined || dd.modifiers === null ) {
        continue;
      }
      let tmpSep = separator;
      
      if( dd.modifiers.includes("kl") || dd.modifiers.includes("kh") ) {
        tmpSep = " | ";
      }
			let j = 0;
			for( let diceDetails of dd.results) {
				if( j > 0 && tmpSep != null) {
					rolls += tmpSep;
				}
				if(diceDetails.active ) {
          rolls += `<span class="symba-rolls roll d20 ${css}">${diceDetails["result"]}</span>`;	
				} else {
					rolls += `<span class='symba-rolls roll d20 strike'>${diceDetails["result"]}</span>`;
				}
				j++;
			}
		}
		
	}
	return rolls;
}

/*function for evaluating Damage

it works for PC and NPC
for the PC, it builds the damage formula with tags: 1d8+1d4[advantage]+1d4[leader target]... than roll and substract NPC fixed armor
for the NPC side, it will first sum up the fixed damage 4+2+2 than roll armor and substract
It will also use parameters like ignore armor, damage favour / unfavour from weapon qualities...
*/

export async function damageRollWithDiceParams(functionStuff, critSuccess, attackNumber){
  let newRollDmgString = "";
  let damageAutoParams = functionStuff.autoParams;
  let damageModFormula = functionStuff.dmgModifier;
  let damageModNPC = functionStuff.dmgModifierNPC ?? 0;
  if(attackNumber>1){
    damageModFormula = functionStuff.dmgModifierAttackSupp;
    damageModNPC = functionStuff.dmgModifierAttackSuppNPC ?? 0;
  }
  if(functionStuff.hasAdvantage){
    damageModFormula += " +1d4"+game.i18n.localize("COMBAT.CHAT_DMG_PARAMS_ADVANTAGE");
    damageAutoParams += ", " +game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_ADVANTAGE');
    damageModNPC += 2;
  }
  if(functionStuff.targetData.leaderTarget){
    damageModFormula += " +1d4" + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_LEADER');
    damageAutoParams += ", " + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_LEADER');
    damageModNPC += 2;
  }
  // A36-Verbraucher (Geweiht, APG): a hallowed weapon that wounded a
  // corruption-affected creature adds +1d4 to the damage roll - the flag is
  // set by the corruption probe in attackResult (auto-fail for thoroughly
  // corrupt targets, auto-pass at zero corruption, otherwise 1d20 <= total
  // corruption). NPC attackers get the fixed +2 like the other damage mods.
  if(functionStuff.hallowedBonus){
    damageModFormula += " +1d4" + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_HALLOWED');
    damageAutoParams += ", " + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_HALLOWED');
    damageModNPC += 2;
  }
  // Bestienkunde v1 (Rudolfs Freigabe 28.10.): Adept/Meister-Bonus, gesetzt
  // in attackResult nur gegen die gewaehlte Kategorie des Ziels; NPC
  // statisch (Adept +2 / Meister +3). Gilt fuer jeden Angriff der Aktion
  // (auch Angriff 2+, anders als dmgModifierAttackSupp).
  if(functionStuff.beastloreDamageMod){
    damageModFormula += " " + functionStuff.beastloreDamageMod + "[" + game.i18n.localize("ABILITY_LABEL.BEAST_LORE") + "]";
    damageAutoParams += ", " + functionStuff.beastloreLabel;
    damageModNPC += functionStuff.beastloreDamageModNPC;
  }
  // Axtkünstler v1.1 (Meister, Rudolfs Testrunde 1 Punkt 5): +1d4 auf den
  // ersten TREFFER der Kampfaktion — egal welcher Technik-Schlag trifft
  // (Einfach, Kurzer-Hieb-Pur, Doppelschlag-Schlag 1 oder 2, wenn Schlag 1
  // verfehlt). Der Verbraucher laeuft nur bei Treffern, daher markiert der
  // Consumed-Flag hier den ersten Treffer; functionStuff ist das mutierbare
  // Shared-Objekt, alle spaeteren Klonaufrufe (FA, 2. Doppelschlag-Schlag)
  // erben den Marker und gehen leer aus. Rohling 1/10: einmal pro Aktion.
  if(functionStuff.axeArtistDamageMod && !functionStuff.axeArtistDamageConsumed){
    damageModFormula += " +1d4[" + game.i18n.localize("ABILITY_LABEL.AXE_ARTIST") + "]";
    damageAutoParams += ", " + game.i18n.localize("COMBAT.CHAT_DMG_PARAMS_AXEARTIST");
    damageModNPC += functionStuff.axeArtistDamageModNPC ?? 2;
    functionStuff.axeArtistDamageConsumed = true;
  }
  if(critSuccess) {
    //critSuccess is in the attackers perspective, so it always add damage.
    damageModFormula += " +1d6[crit.]";
    damageAutoParams += ", " + game.i18n.localize('CHAT.CRITICAL_SUCCESS');
    damageModNPC += 3;
  }
  if(functionStuff.ignoreArm){
    damageAutoParams += ", " + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_IGN_ARMOR');
  }
    // If the attack is made by a PC, roll damage and substract static value for armor (=max armor/2)
    if(functionStuff.attackFromPC || functionStuff.targetData.actor.type === "monster"){  
      //build roll string
      newRollDmgString = functionStuff.weapon.damage.base;
      if(damageModFormula != ""){
        newRollDmgString += damageModFormula
      }
      // MM-2a Commit 1 (Rudolfs Bau-Freigabe 05.12.2026): Objekt-Engine -
      // Befestigung = Ruestung des Objekts (Vault "Schaden an Gebaeu-
      // den"): Zerstoerende Angriffe (objectWrecking, gesetzt in
      // attackResult: Waffenqualitaet 'wrecking' oder Zerstoerer-
      // Meister mit natuerlichem Angriff) ignorieren sie KOMPLETT,
      // alle anderen Angriffe ziehen sie IMMER ab - auch panzer-
      // brechende (ignoreArm) wirken gegen Objekte nicht (RAW), der
      // No-Op bekommt sein eigenes Etikett.
      if(functionStuff.targetIsObject){
        if(functionStuff.objectWrecking){
          damageAutoParams += ", " + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_WRECKING');
        }
        else{
          newRollDmgString += " - " + functionStuff.targetData.actor.system.combat.protectionNpc.toString();
          if(functionStuff.ignoreArm){
            /* MM-2a v1.3 (Teil C, Rudolfs Freigabe 06.12.): das reine
               Info-Etikett (kein Formelterm) wandert in den subText-
               Kanal hinter den Waffennamen (functionStuff.autoParams,
               Merge item.js) - die Schadensmodifikator-Zeile ist
               zurueckgebaut; Komma-Normalisierung nach dem Dialog-
               Muster (dialog.js 778/855). */
            functionStuff.autoParams = (functionStuff.autoParams ? functionStuff.autoParams.replace(/[,\s]+$/, "") + ", " : "") + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_OBJECT_NO_PIERCE');
          }
        }
      }
      else if(!functionStuff.ignoreArm){
        newRollDmgString += " - " + functionStuff.targetData.actor.system.combat.protectionNpc.toString();
      }
    }
    else{
      // If the attack is made by a NPC, evaluate static value for damage (=max damage/2) then roll armor and substract
     //build roll string
      newRollDmgString = (functionStuff.weapon.damage.npcBase + damageModNPC).toString();
      if(!functionStuff.ignoreArm && functionStuff.targetData.actor.system.combat.protectionPc != 0){
        if(functionStuff.weapon.damage.damageFavour){
          newRollDmgString += " - (" + functionStuff.targetData.actor.system.combat.unfavourPcProt + ")";
        }
        else newRollDmgString += " - (" + functionStuff.targetData.actor.system.combat.protectionPc + ")";
      }
      else newRollDmgString += " - 0";
    }
    // final damage
    //console.log(newRollDmgString);
    let dmgRoll= await new Roll(newRollDmgString).evaluate();

    return{
    roll : dmgRoll,
    diceResult: dmgRoll.total,
    autoParams : damageAutoParams,
    favour: 0
  }
}

/* like damageRollWithDiceParams, but for spell damage and such */
export async function simpleDamageRoll(functionStuff, damageFormula){
  if(functionStuff.dmgModifier != ""){
    damageFormula += functionStuff.dmgModifier;
  }
  if(functionStuff.hasAdvantage){
    damageFormula += " + 1d4"+game.i18n.localize("COMBAT.CHAT_DMG_PARAMS_ADVANTAGE");
  }
  if(functionStuff.targetData.leaderTarget){
    damageFormula += " + 1d4" + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_LEADER');
  }
  // If the attack is made by a PC, roll damage and substract static value for armor (=max armor/2)
  let newRollDmgString = "";
  if(functionStuff.attackFromPC || functionStuff.targetData.actor.type === "monster"){
    newRollDmgString = damageFormula;
    //build roll string
    /* Ziel-Typ-Engine v1.1 (3a, Rudolfs Freigabe 08.12.): Objekt-Zweig
       nach dem Waffen-Vorbild (damageRollWithDiceParams) - Kraft-
       Schaden zieht die Befestigung eines Objekt-Ziels IMMER ab
       (Rudolfs Entscheidung: keine Zerstoerend-Ausnahme, kein
       Zerstoerend-Aequivalent bekannt, objectWrecking bleibt als
       Ausnahme-Kanal offen); "Ruestung ignorieren" (mysticIgnArm-
       Kraefte) ist am Objekt ein No-Op und bekommt dasselbe Etikett
       wie im Waffen-Pfad (Kanal functionStuff.autoParams, Merge in
       standardPowerResult). targetIsObject setzt der Kraft-Ergebnis-
       Pfad in item.js (standardPowerResult). */
    if(functionStuff.targetIsObject){
      if(functionStuff.objectWrecking){
        // future-proof: a wrecking power would bypass the fortification
      }
      else{
        newRollDmgString += " - " + functionStuff.targetData.actor.system.combat.protectionNpc.toString();
        if(functionStuff.ignoreArm){
          functionStuff.autoParams = (functionStuff.autoParams ? functionStuff.autoParams.replace(/[,\s]+$/, "") + ", " : "") + game.i18n.localize('COMBAT.CHAT_DMG_PARAMS_OBJECT_NO_PIERCE');
        }
      }
    }
    else if(!functionStuff.ignoreArm){
      newRollDmgString += " - " + functionStuff.targetData.actor.system.combat.protectionNpc.toString();
    }
  }
  else{
    // If the attack is made by a NPC, evaluate static value for damage (=max damage/2) then roll armor and substract
    let weaponRoll= await new Roll(damageFormula).evaluate({maximize: true});
    let weaponDmgValue = Math.ceil(weaponRoll.total/2);

   //build roll string
    newRollDmgString = weaponDmgValue.toString();
    if(!functionStuff.ignoreArm){
      newRollDmgString += " - (" + functionStuff.targetData.actor.system.combat.protectionPc + ")";
    }
  }
  // final damage
  let dmgRoll= await new Roll(newRollDmgString).evaluate();

  return{
    roll : dmgRoll,
    diceResult: dmgRoll.total,
    autoParams : "",
    favour: 0
  }
}

export function upgradeDice(formula, level){
  let formulaArray = formula.split("d");
  if(formulaArray.length != 2)
  {
    return(formula)
  }
  let formula2ndArray = formulaArray[1].split("k");
  let diceValue = parseInt(formula2ndArray[0], 10);
  diceValue += 2*level;
  let NewFormula = formulaArray[0] + "d" + diceValue.toString();
  if(formula2ndArray.length > 1){
    NewFormula += "k" + formula2ndArray[1]
  }
  return(NewFormula)
}
