import { SYMBAROUM } from './config.js';

export const initializeHandlebars = () => {
  registerHandlebarsHelpers();
  preloadHandlebarsTemplates();
};

function preloadHandlebarsTemplates() {
  const templatePaths = [
    'systems/symbaroum/template/sheet/player.hbs',
    'systems/symbaroum/template/sheet/tab/player-main.hbs',
    'systems/symbaroum/template/sheet/tab/player-gear.hbs',
    'systems/symbaroum/template/sheet/tab/player-bio.hbs',
    'systems/symbaroum/template/sheet/tab/player-note.hbs',
    'systems/symbaroum/template/sheet/trait.hbs',
    'systems/symbaroum/template/sheet/ability.hbs',
    'systems/symbaroum/template/sheet/mystical-power.hbs',
    'systems/symbaroum/template/sheet/ritual.hbs',
    'systems/symbaroum/template/sheet/burden.hbs',
    'systems/symbaroum/template/sheet/boon.hbs',
    'systems/symbaroum/template/sheet/weapon.hbs',
    'systems/symbaroum/template/sheet/armor.hbs',
    'systems/symbaroum/template/sheet/equipment.hbs',
    'systems/symbaroum/template/sheet/artifact.hbs',
    // Brauen v1 (02.11.): Item-Blatt des neuen Typs „rezeptur“ (Wurzel-
    // Template mit klassisch/modern-Zweig, Pflicht-Preload wie trait.hbs).
    'systems/symbaroum/template/sheet/rezeptur.hbs',
    // Behältersystem: Item-Blatt des Typs "container" (wird zusätzlich
    // beim ersten Öffnen automatisch gecacht, hier aus Konsistenzgründen)
    'systems/symbaroum/template/sheet/container.hbs',
    'systems/symbaroum/template/sheet/tab/bonus.hbs',
    'systems/symbaroum/template/sheet/tab/artifact.hbs',
    // Elixier-Automatisierung v1: GM-only Wirkungsfelder (system.elixirEffect)
    // als gemeinsames Partial der klassischen und modernen Ausrüstungsblätter
    // (Foundry registriert Partials NICHT automatisch - LERNWEIS v1.1)
    'systems/symbaroum/template/sheet/tab/elixir-effect.hbs',
    // Status-Tab v1 (02.11.): GM-only Status-Tab-Inhalt der klassischen
    // Ausrüstungsblätter (gleiche Pflicht-Registrierung wie oben - der
    // v1.0-Lieferfehler war genau diese fehlende Zeile: "partial ... could
    // not be found" beim Öffnen des Gear-Item-Blatts; Fix v1.0.1).
    'systems/symbaroum/template/sheet/tab/status.hbs',
    'systems/symbaroum/template/sheet/attributes.hbs',
    'systems/symbaroum/template/chat/item.hbs',
    'systems/symbaroum/template/chat/ability.hbs',
    'systems/symbaroum/template/chat/combat.hbs',
    'systems/symbaroum/template/chat/applyEffectsButton.hbs',
    // A6: Partials der modernisierten Blatt-Ansicht (Foundry registriert
    // Partials NICHT automatisch - die Liste hier ist Pflicht; die
    // Dialog-Templates attributes-dialog/experience-dialog werden per
    // renderTemplate on-demand geladen und brauchen kein Preload).
    'systems/symbaroum/template/sheet/modern/player-modern.hbs',
    'systems/symbaroum/template/sheet/modern/sidebar.hbs',
    'systems/symbaroum/template/sheet/modern/tab/combat.hbs',
    // EFFEKTE-TAB v1 (30.11.): 6. Reiter-Partial - gleiche Pflicht-
    // Registrierung (Foundry registriert Partials NICHT automatisch).
    'systems/symbaroum/template/sheet/modern/tab/effects.hbs',
    'systems/symbaroum/template/sheet/modern/tab/powers.hbs',
    'systems/symbaroum/template/sheet/modern/tab/gear.hbs',
    'systems/symbaroum/template/sheet/modern/tab/bio.hbs',
    'systems/symbaroum/template/sheet/modern/tab/notes.hbs',
    // Item-Sheet-Modernisierung v1: Partials der modernen Item-Blätter
    // (gleiche Pflicht-Registrierung wie der A6-Block oben - Foundry
    // registriert Partials NICHT automatisch; ohne diese Zeilen bricht
    // das Rendering mit "partial ... could not be found").
    'systems/symbaroum/template/sheet/modern/item/header.hbs',
    'systems/symbaroum/template/sheet/modern/item/ability.hbs',
    'systems/symbaroum/template/sheet/modern/item/armor.hbs',
    'systems/symbaroum/template/sheet/modern/item/artifact.hbs',
    'systems/symbaroum/template/sheet/modern/item/boon.hbs',
    'systems/symbaroum/template/sheet/modern/item/burden.hbs',
    'systems/symbaroum/template/sheet/modern/item/container.hbs',
    'systems/symbaroum/template/sheet/modern/item/equipment.hbs',
    'systems/symbaroum/template/sheet/modern/item/mystical-power.hbs',
    'systems/symbaroum/template/sheet/modern/item/ritual.hbs',
    // Brauen v1 (02.11.): modernes Rezeptur-Blatt (Partial des Wurzel-
    // Templates, Pflicht-Registrierung - ohne diese Zeile bricht das
    // Rendering mit „partial ... could not be found“).
    'systems/symbaroum/template/sheet/modern/item/rezeptur.hbs',
    'systems/symbaroum/template/sheet/modern/item/trait.hbs',
    'systems/symbaroum/template/sheet/modern/item/weapon.hbs',
    // ItemSheets v2.1: modernisierter Bonus-Tab (Modifikatoren-Zweispalter)
    'systems/symbaroum/template/sheet/modern/item/tab-bonus.hbs',
    // Status-Tab v1 (02.11.): GM-only Status-Tab-Inhalt der modernen
    // Ausrüstungsblätter (Pflicht-Registrierung, siehe klassischer Block).
    'systems/symbaroum/template/sheet/modern/item/tab-status.hbs',
    // Traditionen v1 (03.11.): Partials des „Traditionen“-Pakets (gleiche
    // Pflicht-Registrierung wie oben; der Traditions-DIALOG
    // tradition-dialog.hbs und die Settings-App traditionsKnownSettings.hbs
    // laden per renderTemplate/PARTS on-demand und brauchen KEIN Preload).
    'systems/symbaroum/template/sheet/tab/traditions.hbs',
    'systems/symbaroum/template/sheet/tab/traditions-field.hbs',
    'systems/symbaroum/template/sheet/tab/traditions-display.hbs',
    'systems/symbaroum/template/sheet/modern/item/tab-traditions.hbs',
    // Konzept Runde 4 (Commit A, Master-Item-Sheet): neue Master-Partials
    // (gleiche Pflicht-Registrierung wie alle Blatt-Partials oben - die
    // 11 Typ-Dateien modern/item/*.hbs sind duenne Includes auf das
    // Geruest; ohne diese Zeilen bricht das Rendering mit
    // "partial ... could not be found").
    'systems/symbaroum/template/sheet/modern/item/master/item-master.hbs',
    'systems/symbaroum/template/sheet/modern/item/master/tab-qualities.hbs',
    'systems/symbaroum/template/sheet/modern/item/master/tab-weapon-stats.hbs',
    'systems/symbaroum/template/sheet/modern/item/master/tab-armor-stats.hbs',
    'systems/symbaroum/template/sheet/modern/item/master/tab-zone.hbs',
    'systems/symbaroum/template/sheet/modern/item/master/tab-rezeptur.hbs',
  ];
  return foundry.applications.handlebars.loadTemplates(templatePaths);
}
function registerHandlebarsHelpers() {
  Handlebars.registerHelper('removeMarkup', function (text) {
    const markup = /<(.*?)>/gi;
    /* Hymnen 1.7 (P10): (text ?? "") haertet den Helper gegen
       undefined ab - vorher warf removeMarkup bei fehlendem Feld
       (Gift-Abkuerzungspfade) einen TypeError und brach das Rendern
       der kompletten Chat-Karte ab. */
    return new Handlebars.SafeString((text ?? "").replace(markup, ''));
  });
    
  Handlebars.registerHelper('removeStyling', function (text) {
    if(!text) {
      return '';
    }
    const styling = /style="[^"]+"/gi;    
    return new Handlebars.SafeString(text.replace(styling, ''));
  });

  Handlebars.registerHelper('keepMarkup', function (text) {  
    return new Handlebars.SafeString(text);
  });

  Handlebars.registerHelper('localizeabbr', function (text) {  
    return game.i18n.localize(text+"ABBR");
  });

  Handlebars.registerHelper('qualitylocalize', function (text) {  
    return game.i18n.localize(`QUALITY.${text.toUpperCase()}`);
  });


  Handlebars.registerHelper('getProperty', function (item, prop) {
    return foundry.utils.getProperty(item, prop);
  });

  // Ifis not equal
  Handlebars.registerHelper('ifne', function (v1, v2, options) {
    if (v1 !== v2) return options.fn(this);
    else return options.inverse(this);
  });
  // if not
  Handlebars.registerHelper('ifn', function (v1, options) {
    if (!v1) return options.fn(this);
    else return options.inverse(this);
  });
  // if equal
  Handlebars.registerHelper('ife', function (v1, v2, options) {
    if (v1 === v2) return options.fn(this);
    else return options.inverse(this);
  });
  // if equal
  Handlebars.registerHelper('ifgt', function (v1, v2, options) {
    if (v1 > v2) return options.fn(this);
    else return options.inverse(this);
  });
  // if all true
  Handlebars.registerHelper('ifat', function (...args) {
    // remove handlebar options
    let options = args.pop();
    return args.indexOf(false) === -1 ? options.fn(this) : options.inverse(this);
  });    
  Handlebars.registerHelper('keyIndex', function (str) {
    return 'system.power.' + str + '.description';
  });
  Handlebars.registerHelper('addOne', function (v1) {
    let newOne = parseInt(v1) + 1;
    return newOne;
  });
  Handlebars.registerHelper('ifSetting', function (v1, options) {
    if(game.settings.get('symbaroum',v1) ) return options.fn(this);
      else return options.inverse(this);
  });  
  Handlebars.registerHelper('toFixed', function (v1, v2) {
    return v1.toFixed(v2);  
  });

  // Times
  Handlebars.registerHelper('times', function(n, block) {
    var accum = '';
    for(var i = 0; i < n; ++i)
        accum += block.fn(i);
    return accum;
  });  

  // ifNotLimited to return whether permissions are not set to Limited or if the user is a GM
  Handlebars.registerHelper('ifNotLimited', function (v1, options) {
    if (v1.getUserLevel(game.user) > CONST.DOCUMENT_OWNERSHIP_LEVELS.LIMITED || game.user.isGM) return options.fn(this);
    else return options.inverse(this);
  });

  Handlebars.registerHelper('if_even', function(conditional, options) {
    if((conditional % 2) == 0) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  });

  Handlebars.registerHelper('if_empty', function(conditional, options) {
    if(Handlebars.Utils.isEmpty(conditional)) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  });  

  Handlebars.registerHelper('if_nempty', function(conditional, options) {
    if(!Handlebars.Utils.isEmpty(conditional)) {
      return options.fn(this);
    } else {
      return options.inverse(this);
    }
  });  

  Handlebars.registerHelper('loud', function (aString) {
    return aString.toUpperCase();
  });

  // A38 Währungssystem / Teil 3 Preisbasis: Helper für die Item-Sheets
  // (weapon/armor/equipment/container). priceExists entscheidet, ob das
  // Geld-Element (Basis-Integer) gerendert wird oder der Migrationshinweis
  // (schützt Items ohne Preisfeld und Items im Altformat {value,
  // denomination} vor stillschweigender Umstellung beim normalen
  // Abspeichern - die Konvertierung macht das GM-Makro).
  Handlebars.registerHelper('priceExists', function (item) {
    const price = item?.system?.price;
    return typeof price === 'number' || typeof price === 'string';
  });

  // A39 Belastungssystem (Runde-1-Wunsch): die Gewicht-Zeile wird auf den
  // Item-Blättern IMMER gerendert und ist direkt wählbar - Alt-Items ohne
  // Gewichtsangabe starten auf "Keine Angabe" (Nullwert). Der frühere
  // weightExists-Helfer (Migrationshinweis statt Auswahl) ist damit entfallen.

  // Baut die <option>-Einträge für die Gewichtskategorie-Auswahl (Reihenfolge
  // aus der Config, Labels aus den Sprachdateien); Ausgabe als SafeString.
  Handlebars.registerHelper('weightOptions', function (item) {
    const current = typeof item?.system?.weight === 'string' ? item.system.weight : 'none';
    const optionsHtml = SYMBAROUM.weightOrder.map(
      (id) =>
        `<option value="${id}"${id === current ? ' selected' : ''}>${game.i18n.localize(SYMBAROUM.weight[id].label)}</option>`
    ).join('');
    return new Handlebars.SafeString(optionsHtml);
  });


}
