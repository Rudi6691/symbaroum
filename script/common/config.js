// Namespace Configuration Values
export const SYMBAROUM = {};

SYMBAROUM.namespace = "symbaroum";

SYMBAROUM.attributes = ["accurate", "cunning", "discreet", "persuasive", "quick", "resolute", "strong", "vigilant"];

SYMBAROUM.attributeLabels = {
  accurate: "ATTRIBUTE.ACCURATE",
  cunning: "ATTRIBUTE.CUNNING",
  discreet: "ATTRIBUTE.DISCREET",
  persuasive: "ATTRIBUTE.PERSUASIVE",
  quick: "ATTRIBUTE.QUICK",
  resolute: "ATTRIBUTE.RESOLUTE",
  strong: "ATTRIBUTE.STRONG",
  vigilant: "ATTRIBUTE.VIGILANT",
};

SYMBAROUM.attributeImages = {
  accurate: "arrow-scope.svg",
  cunning: "think.svg",
  discreet: "hooded-figure.svg",
  persuasive: "discussion.svg",
  quick: "fire-dash.svg",
  resolute: "rear-aura.svg",
  strong: "biceps.svg",
  vigilant: "dead-eye.svg",
};

SYMBAROUM.imageRef = "systems/symbaroum/asset/image/{filename}";

SYMBAROUM.itemSortOrder = ["ability", "trait", "mysticalPower", "ritual", "boon", "burden", "armor", "weapon", "equipment", "container", "artifact", "rezeptur"];

SYMBAROUM.itemImages = {
  ability: "ability.png",
  trait: "trait.png",
  mysticalPower: "mysticalPower.png",
  ritual: "ritual.png",
  boon: "trait.png",
  burden: "trait.png",
  armor: "armor.png",
  weapon: "weapon.png",
  equipment: "equipment.png",
  artifact: "artifact.png",
  container: "container.svg",
  /* Brauen v1.3 (Rudolfs Icon-Commits, 03.11.): Standard-Icon der Rezeptur
     = eigene Scroll-Quill-Grafik (asset/image/scroll-quill.svg, Rudolfs
     Repo-Commit) - loest den v1.1-Platzhalter ritual.png ab ("kein eigener
     Asset im System" ist damit entfallen); GM aenderbar. */
  rezeptur: "scroll-quill.svg",
};

// Deprecated item types
SYMBAROUM.itemDeprecated = ["artifact"];
/* Brauen v1.1 (Rudolfs Testrunde 1, Punkt 15): rezeptur NEU in der Gültigkeits-
   liste - SymbaroumItem.createDialog (item.js) überschreibt die Typ-Auswahl
   des Neuanlage-Dialogs mit diesem Filter; ohne den Eintrag erschien der Typ
   rezeptur NIE im Auswahlfeld (blockierte auch den Drag&drop-Test, Punkt 4). */
SYMBAROUM.itemValid = [ "ability", "armor", "boon", "burden", "container", "equipment", "mysticalPower", "rezeptur", "ritual", "trait", "weapon" ];
// Ability definitions
SYMBAROUM.abilitiesList = {
  none: "ABILITY_LABEL.DEFAULT",
  acrobatics: "ABILITY_LABEL.ACROBATICS",
  alchemy: "ABILITY_LABEL.ALCHEMY",
  agilecombat: "ABILITY_LABEL.AGILE_COMBAT",
  armoredmystic: "ABILITY_LABEL.ARMORED_MYSTIC",
  arrowjab: "ABILITY_LABEL.ARROW_JAB",
  artifactcrafting: "ABILITY_LABEL.ARTIFACT_CRAFTING",
  axeartist: "ABILITY_LABEL.AXE_ARTIST",
  backstab: "ABILITY_LABEL.BACKSTAB",
  beastlore: "ABILITY_LABEL.BEAST_LORE",
  berserker: "ABILITY_LABEL.BERSERKER",
  blacksmith: "ABILITY_LABEL.BLACKSMITH",
  bloodcombat: "ABILITY_LABEL.BLOOD_COMBAT",
  bodyguard: "ABILITY_LABEL.BODYGUARD",
  channeling: "ABILITY_LABEL.CHANNELING",
  cheapshot: "ABILITY_LABEL.CHEAP_SHOT",
  dominate: "ABILITY_LABEL.DOMINATE",
  ensnare: "ABILITY_LABEL.ENSNARE",
  equestrian: "ABILITY_LABEL.EQUESTRIAN",
  exceptionalattribute: "ABILITY_LABEL.EX_ATTRIBUTE",
  featofstrength: "ABILITY_LABEL.FEAT_STRENGTH",
  feint: "ABILITY_LABEL.FEINT",
  flailer: "ABILITY_LABEL.FLAILER",
  hammerrhythm: "ABILITY_LABEL.HAMMER_RHYTHM",
  huntersinstinct: "ABILITY_LABEL.HUNTER_INSTINCT",
  ironfist: "ABILITY_LABEL.IRON_FIST",
  knifeplay: "ABILITY_LABEL.KNIFE_PLAY",
  leader: "ABILITY_LABEL.LEADER",
  loremaster: "ABILITY_LABEL.LOREMASTER",
  manatarms: "ABILITY_LABEL.MAN-AT-ARMS",
  mantledance: "ABILITY_LABEL.MANTLE_DANCE",
  marksman: "ABILITY_LABEL.MARKSMAN",
  medicus: "ABILITY_LABEL.MEDICUS",
  naturalwarrior: "ABILITY_LABEL.NATURAL_WARRIOR",
  opportunist: "ABILITY_LABEL.OPPORTUNIST",
  poisoner: "ABILITY_LABEL.POISONER",
  polearmmastery: "ABILITY_LABEL.POLEARM_MASTERY",
  pyrotechnics: "ABILITY_LABEL.PYROTECHNICS",
  quickdraw: "ABILITY_LABEL.QUICK_DRAW",
  rapidfire: "ABILITY_LABEL.RAPID_FIRE",
  rapidreflexes: "ABILITY_LABEL.RAPID_REFLEXES",
  recovery: "ABILITY_LABEL.RECOVERY",
  ritualist: "ABILITY_LABEL.RITUALIST",
  runetattoo: "ABILITY_LABEL.RUNE_TATTOO",
  shieldfighter: "ABILITY_LABEL.SHIELD_FIGHTER",
  siegeexpert: "ABILITY_LABEL.SIEGE_EXPERT",
  sixthsense: "ABILITY_LABEL.SIXTH_SENSE",
  sorcery: "ABILITY_LABEL.SORCERY",
  stafffighting: "ABILITY_LABEL.STAFF_FIGHTING",
  staffmagic: "ABILITY_LABEL.STAFF_MAGIC",
  steadfast: "ABILITY_LABEL.STEADFAST",
  steelthrow: "ABILITY_LABEL.STEEL_THROW",
  strangler: "ABILITY_LABEL.STRANGLER",
  stronggift: "ABILITY_LABEL.STRONG_GIFT",
  swordsaint: "ABILITY_LABEL.SWORD_SAINT",
  symbolism: "ABILITY_LABEL.SYMBOLISM",
  tactician: "ABILITY_LABEL.TACTICIAN",
  theurgy: "ABILITY_LABEL.THEURGY",
  trapper: "ABILITY_LABEL.TRAPPER",
  trickarchery: "ABILITY_LABEL.TRICK_ARCHERY",
  trollsinging: "ABILITY_LABEL.TROLL_SINGING",
  twinattack: "ABILITY_LABEL.TWIN_ATTACK",
  twohandedforce: "ABILITY_LABEL.2HANDED_FORCE",
  witchcraft: "ABILITY_LABEL.WITCHCRAFT",
  witchsight: "ABILITY_LABEL.WITCHSIGHT",
  wizardry: "ABILITY_LABEL.WIZARDRY",
  whipfighter: "ABILITY_LABEL.WHIPFIGHTER",
  wrestling: "ABILITY_LABEL.WRESTLING",
  twohandedfinesse: "ABILITY_LABEL.2HANDED_FINESSE",
  blessings: "ABILITY_LABEL.BLESSINGS",
};

SYMBAROUM.powersList = {
  none: "ABILITY_LABEL.DEFAULT",
  anathema: "POWER_LABEL.ANATHEMA",
  banishingseal: "POWER_LABEL.BANISHING_SEAL",
  bendwill: "POWER_LABEL.BEND_WILL",
  blackbolt: "POWER_LABEL.BLACK_BOLT",
  blackbreath: "POWER_LABEL.BLACK_BREATH",
  blessedshield: "POWER_LABEL.BLESSED_SHIELD",
  blindingsymbol: "POWER_LABEL.BLINDING_SYMBOL",
  brimstonecascade: "POWER_LABEL.BRIMSTONE_CASCADE",
  combathymn: "POWER_LABEL.COMBAT_HYMN",
  confusion: "POWER_LABEL.CONFUSION",
  curse: "POWER_LABEL.CURSE",
  dancingweapon: "POWER_LABEL.DANCING_WEAPON",
  drainingglyph: "POWER_LABEL.DRAINING_GLYPH",
  entanglingvines: "POWER_LABEL.ENTANGLING_VINES",
  exorcize: "POWER_LABEL.EXORCIZE",
  firesoul: "POWER_LABEL.FIRE_SOUL",
  flamewall: "POWER_LABEL.FLAME_WALL",
  heroichymn: "POWER_LABEL.HEROIC_HYMN",
  holyaura: "POWER_LABEL.HOLY_AURA",
  illusorycorrection: "POWER_LABEL.ILLUSORY_CORRECTION",
  inheritwound: "POWER_LABEL.INHERIT_WOUND",
  larvaeboils: "POWER_LABEL.LARVAE_BOILS",
  layonhands: "POWER_LABEL.LAY_ON_HANDS",
  levitate: "POWER_LABEL.LEVITATE",
  lifegiver: "POWER_LABEL.LIFEGIVER",
  maltransformation: "POWER_LABEL.MALTRANSFORMATION",
  mindthrow: "POWER_LABEL.MIND-THROW",
  mirroring: "POWER_LABEL.MIRRORING",
  naturesembrace: "POWER_LABEL.NATURES_EMBRACE",
  priosburningglass: "POWER_LABEL.PRIOS_BURNING_GLASS",
  protectiverunes: "POWER_LABEL.PROTECTIVE_RUNES",
  psychicthrust: "POWER_LABEL.PSYCHIC_THRUST",
  purgatory: "POWER_LABEL.PURGATORY",
  retribution: "POWER_LABEL.RETRIBUTION",
  revenantstrike: "POWER_LABEL.REVENANT_STRIKE",
  shapeshift: "POWER_LABEL.SHAPESHIFT",
  sphere: "POWER_LABEL.SPHERE",
  spiritwalk: "POWER_LABEL.SPIRIT_WALK",
  staffprojectile: "POWER_LABEL.STAFF_PROJECTILE",
  stormarrow: "POWER_LABEL.STORM_ARROW",
  teleport: "POWER_LABEL.TELEPORT",
  thorncloak: "POWER_LABEL.THORN_CLOAK",
  tormentingspirits: "POWER_LABEL.TORMENTING_SPIRITS",
  trueform: "POWER_LABEL.TRUE_FORM",
  unholyaura: "POWER_LABEL.UNHOLY_AURA",
  unnoticeable: "POWER_LABEL.UNNOTICEABLE",
  weakeninghymn: "POWER_LABEL.WEAKENING_HYMN",
  wildhunt: "POWER_LABEL.WILD_HUNT",
  battlesymbol: "POWER_LABEL.BATTLE_SYMBOL",
  earthbinding: "POWER_LABEL.EARTH_BINDING",
  markoftorment: "POWER_LABEL.MARK_OF_TORMENT",
  serenity: "POWER_LABEL.SERENITY",
  earthshot: "POWER_LABEL.EARTH_SHOT",
  witchhammer: "POWER_LABEL.WITCH_HAMMER",
};

SYMBAROUM.traitsList = {
  acidicattack: "TRAIT_LABEL.ACIDICATTACK",
  acidicblood: "TRAIT_LABEL.ACIDICBLOOD",
  alternativedamage: "TRAIT_LABEL.ALTERNATIVEDAMAGE",
  amphibian: "TRAIT_LABEL.AMPHIBIAN",
  armored: "TRAIT_LABEL.ARMORED",
  avengingsuccessor: "TRAIT_LABEL.AVENGINGSUCCESSOR",
  bloodlust: "TRAIT_LABEL.BLOODLUST",
  /* MM-Paket 2 Cross-Flag-Waffen (Konzept Runde 3, Teil A - Commit 1,
     Rudolfs Freigabe 25.11.2026): Knochengeschoss ist ein NEUES
     Merkmal (Vault-Steckbrief, Rudolfs Welt-Item xs15Ci5sf3kML5FM) -
     Kanonik-Stelle des Merkmals-Labels. */
  boneprojectile: "TRAIT_LABEL.BONEPROJECTILE",
  carapace: "TRAIT_LABEL.CARAPACE",
  collectivepower: "TRAIT_LABEL.COLLECTIVEPOWER",
  colossal: "TRAIT_LABEL.COLOSSAL",
  companions: "TRAIT_LABEL.COMPANIONS",
  corruptingattack: "TRAIT_LABEL.CORRUPTINGATTACK",
  corruptionhoarder: "TRAIT_LABEL.CORRUPTIONHOARDER",
  corruptionsensitive: "TRAIT_LABEL.CORRUPTIONSENSITIVE",
  crushingembrace: "TRAIT_LABEL.CRUSHINGEMBRACE",
  deadlybreath: "TRAIT_LABEL.DEADLYBREATH",
  deathstruggle: "TRAIT_LABEL.DEATHSTRUGGLE",
  devour: "TRAIT_LABEL.DEVOUR",
  diminutive: "TRAIT_LABEL.DIMINUTIVE",
  enthrall: "TRAIT_LABEL.ENTHRALL",
  earthbound: "TRAIT_LABEL.EARTHBOUND",
  freespirit: "TRAIT_LABEL.FREESPIRIT",
  /* MM-Paket 3 „Flaechen & Auren“ (Rudolfs Freigabe 09.12.2026):
     Feueratem ist ein NEUES Merkmal (WoW/TWH, Vault-Notiz) - Kanonik-
     Stelle des Merkmals-Labels. */
  firebreath: "TRAIT_LABEL.FIREEBREATH",
  grapplingtongue: "TRAIT_LABEL.GRAPPLINGTONGUE",
  gravelycold: "TRAIT_LABEL.GRAVELYCOLD",
  harmfulaura: "TRAIT_LABEL.HARMFULAURA",
  haunting: "TRAIT_LABEL.HAUNTING",
  infectious: "TRAIT_LABEL.INFECTIOUS",
  infestation: "TRAIT_LABEL.INFESTATION",
  invisibility: "TRAIT_LABEL.INVISIBILITY",
  leap: "TRAIT_LABEL.LEAP",
  lifesense: "TRAIT_LABEL.LIFESENSE",
  manifestation: "TRAIT_LABEL.MANIFESTATION",
  "many-headed": "TRAIT_LABEL.MANYHEADED",
  metamorphosis: "TRAIT_LABEL.METAMORPHOSIS",
  mysticalresistance: "TRAIT_LABEL.MYSTICALRESISTANCE",
  naturalweapon: "TRAIT_LABEL.NATURALWEAPON",
  nightperception: "TRAIT_LABEL.NIGHTPERCEPTION",
  observant: "TRAIT_LABEL.OBSERVANT",
  paralyzingvenom: "TRAIT_LABEL.PARALYZINGVENOM",
  piercingattack: "TRAIT_LABEL.PIERCINGATTACK",
  poisonous: "TRAIT_LABEL.POISONOUS",
  poisonspit: "TRAIT_LABEL.POISONSPIT",
  prehensileclaws: "TRAIT_LABEL.PREHENSILECLAWS",
  rampage: "TRAIT_LABEL.RAMPAGE",
  regeneration: "TRAIT_LABEL.REGENERATION",
  robust: "TRAIT_LABEL.ROBUST",
  rootwall: "TRAIT_LABEL.ROOTWALL",
  shapeshifter: "TRAIT_LABEL.SHAPESHIFTER",
  spiritform: "TRAIT_LABEL.SPIRITFORM",
  sturdy: "TRAIT_LABEL.STURDY",
  summoner: "TRAIT_LABEL.SUMMONER",
  survivalinstinct: "TRAIT_LABEL.SURVIVALINSTINCT",
  swarm: "TRAIT_LABEL.SWARM",
  swift: "TRAIT_LABEL.SWIFT",
  terrify: "TRAIT_LABEL.TERRIFY",
  tunneler: "TRAIT_LABEL.TUNNELER",
  undead: "TRAIT_LABEL.UNDEAD",
  web: "TRAIT_LABEL.WEB",
  wings: "TRAIT_LABEL.WINGS",
  wisdomages: "TRAIT_LABEL.WISDOM_AGES",
  wrecker: "TRAIT_LABEL.WRECKER",
};

SYMBAROUM.boonsList = {
  absolutememory: "BOON_LABEL.ABSOLUTE_MEMORY",
  archivist: "BOON_LABEL.ARCHIVIST",
  augur: "BOON_LABEL.AUGUR",
  beasttongue: "BOON_LABEL.BEAST_TONGUE",
  boatman: "BOON_LABEL.BOATMAN",
  bloodties: "BOON_LABEL.BLOODTIES",
  bloodhound: "BOON_LABEL.BLOODHOUND",
  bornlucky: "BOON_LABEL.BORN_LUCKY",
  bushcraft: "BOON_LABEL.BUSHCRAFT",
  cartographer: "BOON_LABEL.CARTOGRAPHER",
  catburglar: "BOON_LABEL.CAT_BURGLAR",
  cheat: "BOON_LABEL.CHEAT",
  commandingvoice: "BOON_LABEL.COMMANDING_VOICE",
  conartist: "BOON_LABEL.CON_ARTIST",
  contacts: "BOON_LABEL.CONTACTS",
  darkblood: "BOON_LABEL.DARKBLOOD",
  dexterous: "BOON_LABEL.DEXTEROUS",
  "double-tongue": "BOON_LABEL.DOUBLE_TONGUE",
  enduringmarch: "BOON_LABEL.ENDURING_MARCH",
  enterprise: "BOON_LABEL.ENTERPRISE",
  escapeartist: "BOON_LABEL.ESCAPE_ARTIST",
  falseidentity: "BOON_LABEL.FALSE_IDENTITY",
  fireforged: "BOON_LABEL.FIRE_FORGED",
  "fleet-footed": "BOON_LABEL.FLEET_FOOTED",
  forbiddenknowledge: "BOON_LABEL.FORBIDDEN_KNOWLEDGE",
  gambler: "BOON_LABEL.GAMBLER",
  greenthumb: "BOON_LABEL.GREEN_THUMB",
  hardlife: "BOON_LABEL.HARD_LIFE",
  heirloom: "BOON_LABEL.HEIRLOOM",
  hideouts: "BOON_LABEL.HIDEOUTS",
  horrifying: "BOON_LABEL.HORRIFYING",
  impressionist: "BOON_LABEL.IMPRESSIONIST",
  "long-lived": "BOON_LABEL.LONGLIVED",
  manipulator: "BOON_LABEL.MANIPULATOR",
  marshrunner: "BOON_LABEL.MARSHRUNNER",
  medium: "BOON_LABEL.MEDIUM",
  mirage: "BOON_LABEL.MIRAGE",
  mountainman: "BOON_LABEL.MOUNTAIN_MAN",
  musician: "BOON_LABEL.MUSICIAN",
  "pack-mule": "BOON_LABEL.PACK_MULE",
  pathfinder: "BOON_LABEL.PATHFINDER",
  pet: "BOON_LABEL.PET",
  poisonresilient: "BOON_LABEL.POISON_RESILIENT",
  priviledged: "BOON_LABEL.PRIVILEDGED",
  profession: "BOON_LABEL.PROFESSION",
  sealegs: "BOON_LABEL.SEA_LEGS",
  servant: "BOON_LABEL.SERVANT",
  shadowspawn: "BOON_LABEL.SHADOW_SPAWN",
  soulmate: "BOON_LABEL.SOULMATE",
  streethome: "BOON_LABEL.STREET_HOME",
  storyteller: "BOON_LABEL.STORYTELLER",
  telltale: "BOON_LABEL.TELLTALE",
  treeclimber: "BOON_LABEL.TREE_CLIMBER",
  tough: "BOON_LABEL.TOUGH",
  watersedge: "BOON_LABEL.WATERS_EDGE",
  welltraveled: "BOON_LABEL.WELL_TRAVELED",
};

SYMBAROUM.burdensList = {
  addiction: "BURDEN_LABEL.ADDICTION",
  archenemy: "BURDEN_LABEL.ARCHENEMY",
  bestial: "BURDEN_LABEL.BESTIAL",
  bloodthirst: "BURDEN_LABEL.BLOODTHIRST",
  codeofhonor: "BURDEN_LABEL.CODE_OF_HONOR",
  darksecret: "BURDEN_LABEL.DARK_SECRET",
  elderly: "BURDEN_LABEL.ELDERLY",
  epileptic: "BURDEN_LABEL.EPILEPTIC",
  impulsive: "BURDEN_LABEL.IMPULSIVE",
  mysticalmark: "BURDEN_LABEL.MYSTICAL_MARK",
  nightmares: "BURDEN_LABEL.NIGHTMARES",
  pariah: "BURDEN_LABEL.PARIAH",
  protege: "BURDEN_LABEL.PROTEGE",
  "short-lived": "BURDEN_LABEL.SHORTLIVED",
  sickly: "BURDEN_LABEL.SICKLY",
  slow: "BURDEN_LABEL.SLOW",
  wanted: "BURDEN_LABEL.WANTED",
};

SYMBAROUM.meleeWeapons = ["1handed", "short", "long", "shield", "unarmed", "heavy"];

SYMBAROUM.rangeWeapons = ["ranged", "thrown"];

SYMBAROUM.baseHealDeathRollRecovery = '1d4';

SYMBAROUM.baseDamage = "1d8";
SYMBAROUM.baseProtection = "1d4";

SYMBAROUM.powersList = {
  none: "ABILITY_LABEL.DEFAULT",
  anathema: "POWER_LABEL.ANATHEMA",
  banishingseal: "POWER_LABEL.BANISHING_SEAL",
  bendwill: "POWER_LABEL.BEND_WILL",
  blackbolt: "POWER_LABEL.BLACK_BOLT",
  blackbreath: "POWER_LABEL.BLACK_BREATH",
  blessedshield: "POWER_LABEL.BLESSED_SHIELD",
  blindingsymbol: "POWER_LABEL.BLINDING_SYMBOL",
  brimstonecascade: "POWER_LABEL.BRIMSTONE_CASCADE",
  combathymn: "POWER_LABEL.COMBAT_HYMN",
  confusion: "POWER_LABEL.CONFUSION",
  curse: "POWER_LABEL.CURSE",
  dancingweapon: "POWER_LABEL.DANCING_WEAPON",
  drainingglyph: "POWER_LABEL.DRAINING_GLYPH",
  entanglingvines: "POWER_LABEL.ENTANGLING_VINES",
  exorcize: "POWER_LABEL.EXORCIZE",
  firesoul: "POWER_LABEL.FIRE_SOUL",
  flamewall: "POWER_LABEL.FLAME_WALL",
  heroichymn: "POWER_LABEL.HEROIC_HYMN",
  holyaura: "POWER_LABEL.HOLY_AURA",
  illusorycorrection: "POWER_LABEL.ILLUSORY_CORRECTION",
  inheritwound: "POWER_LABEL.INHERIT_WOUND",
  larvaeboils: "POWER_LABEL.LARVAE_BOILS",
  layonhands: "POWER_LABEL.LAY_ON_HANDS",
  levitate: "POWER_LABEL.LEVITATE",
  lifegiver: "POWER_LABEL.LIFEGIVER",
  maltransformation: "POWER_LABEL.MALTRANSFORMATION",
  mindthrow: "POWER_LABEL.MIND-THROW",
  mirroring: "POWER_LABEL.MIRRORING",
  naturesembrace: "POWER_LABEL.NATURES_EMBRACE",
  priosburningglass: "POWER_LABEL.PRIOS_BURNING_GLASS",
  protectiverunes: "POWER_LABEL.PROTECTIVE_RUNES",
  psychicthrust: "POWER_LABEL.PSYCHIC_THRUST",
  purgatory: "POWER_LABEL.PURGATORY",
  retribution: "POWER_LABEL.RETRIBUTION",
  revenantstrike: "POWER_LABEL.REVENANT_STRIKE",
  shapeshift: "POWER_LABEL.SHAPESHIFT",
  sphere: "POWER_LABEL.SPHERE",
  spiritwalk: "POWER_LABEL.SPIRIT_WALK",
  staffprojectile: "POWER_LABEL.STAFF_PROJECTILE",
  stormarrow: "POWER_LABEL.STORM_ARROW",
  teleport: "POWER_LABEL.TELEPORT",
  thorncloak: "POWER_LABEL.THORN_CLOAK",
  tormentingspirits: "POWER_LABEL.TORMENTING_SPIRITS",
  trueform: "POWER_LABEL.TRUE_FORM",
  unholyaura: "POWER_LABEL.UNHOLY_AURA",
  unnoticeable: "POWER_LABEL.UNNOTICEABLE",
  weakeninghymn: "POWER_LABEL.WEAKENING_HYMN",
  wildhunt: "POWER_LABEL.WILD_HUNT",
  battlesymbol: "POWER_LABEL.BATTLE_SYMBOL",
  earthbinding: "POWER_LABEL.EARTH_BINDING",
  markoftorment: "POWER_LABEL.MARK_OF_TORMENT",
  serenity: "POWER_LABEL.SERENITY",
  earthshot: "POWER_LABEL.EARTH_SHOT",
  witchhammer: "POWER_LABEL.WITCH_HAMMER",
};

SYMBAROUM.scriptedAbilities = [
  "alchemy",
  "acrobatics",
  "artifactcrafting",
  "axeartist",
  // Pfeil-Stoß v1 (Rudolfs Freigabe 29.10., Auswahlrunde): Skript-Badge für
  // die APG-Fähigkeit "Arrow Jab" — reine Reaktionsfähigkeit auf alle drei
  // Stufen (kein Dialog-Radio, kein Button): Pfeil-Stich nach jedem
  // Nahkampfangriff gegen den Charakter, Meister mit Freiem Bogen-Angriff
  "arrowjab",
  "beastlore",
  "berserker",
  "blacksmith",
  // Dreckiger Kampf v1 (Rudolfs Freigabe 29.10.): Skript-Badge für die
  // APG-Fähigkeit "Cheap Shot" (Novizen-Technik-Radio im Würfeldialog,
  // Adept-Stolpern, Meister-Riposte)
  "cheapshot",
  "dominate",
  "leader",
  "loremaster",
  "medicus",
  "poisoner",
  "quickdraw",
  "recovery",
  "strangler",
  "witchsight",
  "anathema",
  "banishingseal",
  "battlesymbol",
  "brimstonecascade",
  "bendwill",
  "blackbolt",
  "blackbreath",
  "blessedshield",
  "blindingsymbol",
  // Hymnen v1 (Rudolfs Testrunde 17.11., Befund 1): Skript-Badges für die
  // in v1 gescripteten Trollgesang-Hymnen - das Sheet-Badge kommt aus
  // DIESER Liste (actor.js hasScript/script), nicht aus dem Setup-Flag
  "combathymn",
  "confusion",
  "curse",
  "dancingweapon",
  "drainingglyph",
  "earthbinding",
  "earthshot",
  "entanglingvines",
  "flamewall",
  // Kräfte-Paket 1 (Rudolfs Baufreigabe 21.11.): Feuerseele als
  // dauerhafte Reaktions-Aura gescriptet (NK-Rückstoß, Feuer-Rüstung/
  // Heilung, Meister-Distanz-Vergeltung) - Badge aus dieser Liste
  "firesoul",
  // Hymnen v1 (siehe combathymn)
  "heroichymn",
  // Hymnen-Paket 1.5 (Rudolfs Startsignal 17.11.2026): Skript-Badges
  // für die beiden Paket-2-Kräfte (Schwächende Hymne, Dornenmantel)
  "thorncloak",
  "weakeninghymn",
  "holyaura",
  "inheritwound",
  // Kräfte-Paket 1 v1.3 (Rudolfs Baufreigabe 22.11.): Illusorische
  // Korrektur - die Kachel ist ab v1.3 klickbar (Setup, manueller Pfad
  // fuer ALLE Stufen) und der Novize hat zusaetzlich den automatisierten
  // Dialog nach misslungener Verteidigung; das Skript-Badge kommt aus
  // dieser Liste (actor.js hasScript/script)
  "illusorycorrection",
  // v2.13 (Rudolfs Testrunde 12, P10b): isScripted-Badge für die drei in
  // v2.12 neu gescripteten Gruppe-C-Kräfte - das Sheet-Badge kommt aus
  // DIESER Liste (actor.js hasScript/script), nicht aus den Setups
  "larvaeboils",
  "layonhands",
  "lifegiver",
  "levitate",
  "maltransformation",
  "markoftorment",
  "mindthrow",
  "priosburningglass",
  "protectiverunes",
  "purgatory",
  "revenantstrike",
  "sphere",
  "staffprojectile",
  // Kräfte-Paket 2 v3 (Rudolfs Korrekturwunsch 1, Testrunde v2): die
  // klassischen isScripted-Badges für die beiden Paket-2-Kräfte -
  // Sturmpfeil (Dauer-Aktionsdialog) und Teleport (Einwurf-Ver-
  // einigung) sind gescriptete Krafte; die Liste treibt via actor.js
  // markScripted das Standard-Badge (script-Flag ohne Nebenwirkung),
  // anstelle des in v2 irrtuemlich gebauten vierten Kachel-Badges.
  "stormarrow",
  "teleport",
  "tormentingspirits",
  "trueform",
  "unholyaura",
  "unnoticeable",
  "poisonous",
  /* MM-Paket 2 v1 (Rudolfs Baufreigabe 24.11.2026, Konzept Rev. 2):
     Die AKTIVEN Kampfkontroll-Merkmale als KLICKBARE Traits (Baustein 6,
     Giftspucke-Präzedenz): Netz (Netzkarte mit Verfangen-Buttons je
     Ziel-Token; Zonen-Redesign folgt im Commit 2), Greifzunge und
     Greifklauen (öffnen den Waffendialog der natürlichen Waffe mit
     MM2-Presets), Rammen (SL-Kettendialog) und
     Blitzschnell (Hinweiskarte - die eigentliche Reaktion läuft als
     Hinweiszeile + Button auf der Angriffs-Ergebniskarte). Die
     REAKTIONS-Merkmale (Erdrückende Umarmung, Verschlingen, Zerstörer)
     bewusst NICHT hier: sie laufen als Checkbox-Pakete am Waffendialog
     (v1.1-Muster) und tragen das isIntegrated-Badge. */
  "web",
  /* MM-Paket 2 v1.2 Cross-Flag-Waffen (Konzept Runde 3, Teil A):
     Greifzunge/Greifklauen/Giftspucke bleiben Klickbar, aber der
     Kachel-Klick oeffnet den STANDARD-Waffendialog der Cross-Waffe
     (keine eigene Karten-/Wurfmaschine mehr); Knochengeschoss ist als
     vierte Cross-Waffe mit dabei. */
  "grapplingtongue",
  "prehensileclaws",
  "poisonspit",
  "boneprojectile",
  /* MM-Paket 3 „Flaechen & Auren“ (Rudolfs Freigabe 09.12.2026): die
     vier neu automatisierten Merkmale tragen das Integriert-Badge
     (Knochengeschoss-Präzedenz). Schaedliche Aura/Grabeskaelte laufen
     als Zugbeginn-Sweeps ueber angehaengte Kreis-Regionen (mm3.js),
     Toedlicher Atem/Feueratem als Kachel-Maschinen mit RAW-Kette. */
  "harmfulaura",
  "gravelycold",
  "deadlybreath",
  "firebreath",
  /* MM-Paket 5 "Mental" v1 (Rudolfs Bau-Freigabe 11.12.2026): Integriert-
     Badge fuer Verängstigen und Fesseln (traitMental.js). */
  "terrify",
  "enthrall",
  /* MM-5 v1.1 Badge-Regel: Blutrausch ist eine Kachel-Probe (Klick-
     Badge); Todeskampf/Raechender Nachfolger tragen isIntegrated. */
  "bloodlust",
  "rampage",
  "swift",
  "regeneration",
  "shapeshifter",
  "wisdomages",
  "witchhammer",
];

/* Hymnen v1.1: gemeinsame Referenz-Liste der Gesänge - benutzt von
   item.js (Hymnen-Engine: Ende-Hook, Re-Scan), hooks.js (A29-"Nein"-
   Abräumen) und aoe.js (Hymnen sind von der Zonen-Auswahl ausgenommen,
   sie platzieren ihren eigenen Gesangsbereich). Single Source statt
   doppelter Konstanten.
   Hymnen-Paket 1.5: + "weakeninghymn" (Schwächende Hymne, Paket 2) -
   Erstgesang mit je-Feind-Proben in der Gesangsfläche, Maintain-Runde
   WURFLOS still (kein Re-Scan - Rudolfs Entscheidung), Missgunst-
   Marker auf den betroffenen Feinden. */
SYMBAROUM.HYMN_REFERENCES = ["combathymn", "heroichymn", "weakeninghymn"];

/* v2 (Rudolfs Freigabe 20.11.): Heilige und Unheilige Aura laufen ueber
   die Hymnen-Zonen-Maschine (angehaengte Sicht-Region fixer Sichtweite,
   Join/Leave je Runde per Rescan). HYMN_REFERENCES selbst bleibt
   semantisch auf die Gesaenge beschraenkt - die Auren lesen diese
   eigene Liste (F9). */
SYMBAROUM.AURA_REFERENCES = ["holyaura", "unholyaura"];

/* v2.1 F22 (Rudolfs G4/G5-Freigabe 21.11., "denselben Ablauf wie bei
   den Hymnen; auch die anderen Glyphen (Bannsiegel etc.) sollen so
   funktionieren"): Dauerhafte Glyphen-Zonen-Kreise - die Entkraef-
   tende Glyphe laeuft mit Join/Leave je Runde (glypheRegionRescan),
   Icon-Abbruch (endActiveGlyph) und Token-Loeschungs-Raeumung
   (glypheTokenDeleted) wie die Hymnen. v2.2 bekommt die weiteren
   Symbolismus-Zonen-Kraefte (Bannsiegel etc.) in dieselbe Liste. */
SYMBAROUM.GLYPH_ZONE_REFERENCES = ["drainingglyph"];

/* v2.2 F25 (Rudolfs Testrunde v2.1, rote A-Serie + G4/G5/G6 + R2):
   MASTERLISTE der Kraefte mit EIGENER Zonen-Maschine (Dornenmantel,
   Heilige/Unheilige Aura, Entkraftende Glyphe). Fuer diese refs
   schweigt die GENERISCHE Zonen-Engine komplett (Zonen-Tab-Ausfuehrungs-
   dialog maybeZoneExecutionChoice, Platzieren-Knopf placeZoneFromItem,
   A29-Zonen-Maintain-Runde im Erinnerungs-Dialog): der Zonen-Tab ist
   fuer sie reiner Datenspeicher (Radius/autoplace/hidden) fuer die
   eigene Maschine - das F15-Muster des Dornenmantels, zentralisiert.
   Die v2.1-Testrunde zeigte die Folge des punktuellen Ausschlusses:
   bei konfiguriertem Tab lief die generische Maschine PARALLEL
   (zweite fixierte Nutzerfarben-Region mit eigener Zone-beenden-
   Karte, falsche Auswerte-Region, blockierte Leerplatzierung G5,
   fehlender Abbruch-Dialog G4, A29-Doppelfeuer R2). Hymnen bleiben
   separat ueber HYMN_REFERENCES (eigener Dialog-Block). v2.2-Fix-
   reihen: die G7-Sweep-Zonen-Kraefte erweitern diese Liste erst mit
   ihrem Paket. */
SYMBAROUM.OWN_ZONE_REFERENCES = ["thorncloak", "holyaura", "unholyaura", "drainingglyph"];
/* v2.3 F30 (Rudolfs Auswahlrunde nach der v2.2-Testrunde): Symbolzonen -
   Kraft-Aktivierung bekommt den EIGENEN Ausfuehrungsdialog (Manuell |
   Zone platzieren | Abbrechen) mit Picker-Pflicht (nie Autoplatzierung,
   Objektbindung). Aktuell die Glyphe; die G7-Symbole (Bannsiegel,
   Blendendes Symbol, Zeichen der Pein, Kampfsymbol) ergaenzen die Liste
   mit ihrem v2.4-Paket. Der generische Weg bleibt fuer ALLE OWN-refs
   stumm. */
SYMBAROUM.SYMBOL_ZONE_REFERENCES = ["drainingglyph"];

/* v2.8.1 G7 (Rudolfs v2.8-Testrunde, Option B und Glyphe-Paritaets-
   Runde, Freigabe 21.11.): Die vier Symbolkraefte sind KEINE generi-
   schen Zonen-Kraefte mehr - sie laufen GLEICH WIE DIE GLYPHE:
   Erstzauber ueber das Icon (Abbruch-Dialog bei laufender Zone),
   Picker-Platzierung im Zauberlauf (aoe.js placeSymbolZone, eigenes
   Region-Flag symbolzone), Erstgesang je Feind mit voller Standard-
   Karte und opposed Probe (item.js symbolZoneResult, Korruption
   EINMAL je Zauber, A16-Engine), Joiner/Leaver je Stufe sofort
   (SYMBOL_ZONE_IMMEDIATE_LEVELS, stille Probe plus Sammelkarte)
   oder im Maintain-Runden-Rescan (symbolZoneRescan, Glyphe-
   Muster). Verlassen: sofort-Stufen verlieren ihre Marker, Blendend
   ab Adept haelt bis Heilung (Rudolfs Anmerkung). Ende: nur Icon-
   Abbruch/A29/Wirker-Token-Loeschung - Zonen-Karten und End-Tasten
   entfallen komplett (kein aoe-Flag mehr an der Region). */
SYMBAROUM.SYMBOL_ZONE_POWERS = ["banishingseal", "battlesymbol", "blindingsymbol", "markoftorment"];

/* v2.8.1 G7 (Rudolfs v2.8-Testrunde + Option B, Freigabe 21.11.):
   Die vier Symbolkraefte laufen ab sofort GLEICH WIE DIE GLYPHE
   (Familie Symbolismus, Rudolf: "alle fuenf so aehnlich wie
   moeglich"): Icon-Zauber ohne Zielzwang mit Picker-Platzierung
   im Zauberlauf (item.js symbolZoneResult, aoe.js placeSymbolZone),
   dauerhafte Region unter EIGENEM Region-Flag flags.symbaroum.
   symbolzone - unsichtbar fuer die generische Zonen-Maschine
   (getZoneConfig null, Zone-Tab-Platzierknopf entfaellt). Die
   SOFORT-Stufen (Joiner/Leaver je Bewegung, stille Probe plus
   Sammelkarte) stehen in der Map unten; alle anderen Stufen
   wertet der Maintain-Runden-Rescan aus (item.js symbolZone-
   Rescan, Glyphe-Muster). */
SYMBAROUM.SYMBOL_ZONE_IMMEDIATE_LEVELS = {
  banishingseal: [1, 2, 3],
  battlesymbol: [1],
  blindingsymbol: [1],
  markoftorment: [3],
};

/* v2.8.1 G7: Marker-Status je Kraft fuer Zonen-Ausloesungen
   (Sofort-Joiner und Maintain-Rescan; der Erstgesang wirkt ueber
   die Setup-Engine standardPowerResult). */
SYMBAROUM.SYMBOL_ZONE_MARKER = {
  banishingseal: "banishingseal",
  battlesymbol: "berserker",
  blindingsymbol: "blind",
  markoftorment: "stun",
};

// A16: powers that require an active weapon of quality "Long" ("Lang") to be cast
SYMBAROUM.staffMagicPowers = ["staffprojectile", "sphere"];

SYMBAROUM.steadFastNovResistList = ["drainingglyph", "entanglingvines", "larvaeboils", "mindthrow", "earthbinding", "poisoner", "poisonous"];

SYMBAROUM.steadFastAdeptResistList = [
  "anathema",
  "banishingseal",
  "bendwill",
  "blindingsymbol",
  "confusion",
  "exorcize",
  "maltransformation",
  "priosburningglass",
  "retribution",
  "trueform",
  "unnoticeable",
  "weakeninghymn",
  "battlesymbol",
  "markoftorment",
  "serenity",
];

/* MM-Paket 3 „Flaechen & Auren“: Feueratem tritt zur Feuerkaskade als
   blitzreflexen-widerstehbarer Atem hinzu (RAW-Basis identisch). */
SYMBAROUM.rapidReflexesResistList = ["brimstonecascade", "deadlybreath", "firebreath"];

SYMBAROUM.monsterTraitLevels = {
  0: "ABILITY.NOT_LEARNED",
  1: "I",
  2: "II",
  3: "III",
};

SYMBAROUM.systemTraits = ["nopainthreshold", "thoroughlycorrupt"];

SYMBAROUM.noArmorID = "NoArmorID";

SYMBAROUM.abilityArmor = ["armored"];

SYMBAROUM.weaponQualities = [
  "flexible",
  "bastard",
  "returning",
  "blunt",
  "short",
  "unwieldy",
  "wrecking",
  "concealed",
  "balanced",
  "deepImpact",
  "jointed",
  "ensnaring",
  "long",
  "massive",
  "precise",
  "bloodLetting",
  "areaMeleeRadius",
  "areaShortRadius",
  "areaCone",
  "acidcoated",
  "bane",
  "deathrune",
  "desecrated",
  "flaming",
  "hallowed",
  "poison",
  "thundering",
  "mystical",
];

SYMBAROUM.weaponCompatibilities = ["staffFightingCompatibility", "swordSaintCompatibility", "knifePlayCompatibility", "staffMagicCompatibility", "axeArtistCompatibility"];

// A30 (GO1, Rudolfs Wahl = Empfehlung): a bastard weapon wielded one-handed
// rolls its damage die one step down - W12→W10→W8→W6→W4, W4 is the floor.
// Official compendium precedent: "Bastard Sword, two-handed grip" 1W10 vs.
// "one hand grip" 1W8 - exactly one step, validating the stepped model.
// Odd/upgraded die sizes (DAM_DICEUPGRADE) fall back to sides-2, minimum W4.
SYMBAROUM.bastardGripDiceSteps = { 12: 10, 10: 8, 8: 6, 6: 4, 4: 4 };

// A30: the weapon qualities that are deactivated while a bastard weapon is
// wielded one-handed (Rudolfs rule; the quality members carry a qualityRef
// marker in item.js so the attack dialog can filter them out precisely)
SYMBAROUM.bastardOneHandedQualities = ["deepImpact", "precise", "massive"];

// Traditionen v1 (03.11.): „Vergeltend“/„Retributive“ (APG: RÜSTUNGS-Qualität,
// Rudolfs Klärung Konzeptrunde 1) — der Boolean existiert Upstream in
// template.json (armor.qualities.retributive), i18n-Qualität QUALITY.RETRIBUTIVE
// ebenfalls; hiermit wird die Qualität in den Rüstungs-Qualitäts-Tab gerendert.
SYMBAROUM.armorQualities = ["flexible", "reinforced", "concealed", "cumbersome", "desecrated", "flaming", "hallowed", "mystical", "retributive"];

SYMBAROUM.armorCompatibilities = [];

SYMBAROUM.equipmentQualities = [];

SYMBAROUM.equipmentCompatibilities = [];

SYMBAROUM.systemConditionEffects = [
  {
    // A28 Stufe 1: DoT condition for the acid-coated weapon quality - the
    // round/DoT engine (hooks.js updateCombat) ticks 1d4 acid damage at the
    // start of the victim's turn; core icon like the other HUD conditions
    id: "acid",
    label: "CONDITION.ACID",
    name: "CONDITION.ACID",
    icon: "icons/svg/acid.svg",
  },
  {
    id: "banishingseal",
    label: "POWER_LABEL.BANISHING_SEAL",
    name: "POWER_LABEL.BANISHING_SEAL",
    icon: "systems/symbaroum/asset/image/powers/banishingseal.svg",
  },
  {
    /* Hymnen-Paket v1 (Rudolfs Startsignal 16.11.): Kampfhymne-Symbol -
       liegt auf JEDEM besungenen Token (Sänger + Verbündete), solange
       der Gesang andauert; die Attributs-Boni (+1) laufen als
       attributeChanges im flagData mit (attrSymbol-Muster, Revert beim
       Entfernen über den deleteActiveEffect-Haken). */
    id: "combathymn",
    label: "POWER_LABEL.COMBAT_HYMN",
    name: "POWER_LABEL.COMBAT_HYMN",
    icon: "systems/symbaroum/asset/image/powers/combathymn.svg",
  },
  {
    id: "bendwill",
    label: "POWER_LABEL.BEND_WILL",
    name: "POWER_LABEL.BEND_WILL",
    icon: "systems/symbaroum/asset/image/puppet.png",
  },
  {
    id: "bind",
    label: "POWER_LABEL.BOUND",
    name: "POWER_LABEL.BOUND",
    icon: "systems/symbaroum/asset/image/powers/earthbinding.svg",
  },
  {
    id: "berserker",
    label: "ABILITY_LABEL.BERSERKER",
    name: "ABILITY_LABEL.BERSERKER",
    icon: "systems/symbaroum/asset/image/berserker.svg",
  },
  {
    /* MM-Paket 5 "Mental" v1 (Rudolfs Bau-Freigabe 11.12.2026): Status
       des Monstermerkmals Fesseln (enthrall) - Novize/Adept bis zum
       Ende des naechsten Zugs (A34 turnEnd), Meister bis zur gelungenen
       Probe oder Verletzung (traitMental.js). Eigenes Label "Gebannt",
       damit es nicht mit "Gebunden" (bind) verwechselt wird; Core-Icon. */
    id: "enthrall",
    label: "CONDITION.ENTHRALLED",
    name: "CONDITION.ENTHRALLED",
    icon: "icons/svg/sound.svg",
  },
  {
    id: "confusion",
    label: "POWER_LABEL.CONFUSION",
    name: "POWER_LABEL.CONFUSION",
    icon: "systems/symbaroum/asset/image/unknown-item.png",
  },
  {
    // Elixier-Automatisierung v1 (Nebelball): Benommen - Malus −1/−3/−5 je
    // Alchemie-Stufe auf alle Erfolgsproben für 1W4 Runden. Der Malus reitet
    // beim Anwenden in flags.symbaroum.flagData.dazedPenalty mit und wird
    // zur Laufzeit über getDazedPenalty() (elixirs.js) gelesen; handgesetzte
    // Symbole ohne flagData werfen nichts um (A28-Marker-Präzedenz).
    id: "dazed",
    label: "CONDITION.DAZED",
    name: "CONDITION.DAZED",
    icon: "icons/svg/stoned.svg",
  },
  {
    /* Geistform-Paket v1.2 (Rudolfs Freigabe 02.12., Vault-RAW "Sterbende
       Charaktere"): Bedingung "Sterbend" - ein SPIELERCHARAKTER, dessen
       Zaehigkeit ODER gebuchte Eigenschaft 0 erreicht, bricht zusammen
       und gilt als sterbend (kein Sofort-Totenschaedel mehr); die
       Todesprobe wird je Zug zum Zugbeginn angefordert (hooks.js
       updateCombat), bis eine Heilung stabilisiert oder der Wurf
       entscheidet. NPCs/Monster sterben weiterhin sofort (RAW). Icon:
       das Core-Ohnmacht-Symbol, der Totenschaedel bleibt "Tot"
       vorbehalten - bewusst nur garantierte Core-Assets, austauschbar. */
    id: "dying",
    label: "CONDITION.DYING",
    name: "CONDITION.DYING",
    icon: "icons/svg/unconscious.svg",
  },
  {
    // S3 „Todesprobe & Reaktion" (Rudolfs Freigabe 07.11.2026): Last
    // Epileptisch, Phase 1 — nach einer natürlichen 20 auf einer
    // Attributs-/Angriffsprobe ist der Charakter für 1W6 Runden
    // gelähmt. GM-Anwendungskarte setzt die Condition mit
    // turnEnd:true + effectDuration (1W6) + conditionData {} — die
    // A34-Zugende-Engine (hooks.js updateCombat) tickt die Runden im
    // Kampf und entfernt das Symbol automatisch (skipFirstTurnEnd-
    // Logik schützt Anwendungen im eigenen Zug); außerhalb des
    // Kampfes entfernt die SL manuell. Icon: biceps.svg (Muskelkrampf)
    // — bewusst nur garantierte System-Assets, austauschbar.
    id: "paralysis",
    label: "CONDITION.PARALYSIS",
    name: "CONDITION.PARALYSIS",
    icon: "systems/symbaroum/asset/image/biceps.svg",
  },
  {
    // Attribut-Anzeige v1 (Rudolfs Freigabe 02.12.2026): Hunger und Durst
    // als Reise-Condition-Chips im Effekte-Tab und am Token (Muster
    // Sterbend/Gelaehmt). Quelle der Wahrheit bleiben die Reise-Zaehler
    // (travel.js getTravelState); travel.js syncTravelConditionChips
    // legt/entfernt die Conditions idempotent nach, der X-Button im
    // Effekte-Tab ist fuer beide gesperrt (effectsTab.js NON_REMOVABLE_
    // STATUSES). Hunger traegt den Staerke-Malus (im Gesamt gebacken,
    // siehe actor.js), Durst ist rein visuell. Icons: bones.svg ist ein
    // erprobtes Kern-Asset; das v1-gewaehlte goblet.svg existiert NICHT
    // im Foundry-Kern (Token-Canvas: "Invalid Asset", Rudolfs v1-
    // Testrunde). v1.1 (Rudolfs Icon-Wahl 02.12.): Durst traegt das
    // Kern-Icon goblet-worn-white.webp aus dem containers-Set (V11+
    // Kern-Icons, webp canvas-tauglich). Bereits gelegte duersten-
    // ActiveEffects speichern das alte Icon - nach Update einmal
    // Zaehler unter/ueber Schwelle gehen, damit die Sync neu anlegt.
    id: "hungern",
    label: "CONDITION.HUNGER",
    name: "CONDITION.HUNGER",
    icon: "icons/svg/bones.svg",
  },
  {
    id: "duersten",
    label: "CONDITION.THIRST",
    name: "CONDITION.THIRST",
    icon: "icons/containers/kitchenware/goblet-worn-white.webp",
  },
  {
    // MM-Paket 1 v1.1 (Rudolfs Testrunde, Antwort auf Bewertungsfrage 3):
    // "Zwei Chancen zu scheitern" des Laehmenden Gifts wird als MISSGUNST
    // abgebildet, nicht mehr als Benommen-Malus: die Condition-traegende
    // Figur bekommt ihre Erfolgsproben mit Missgunst-VORBELEGUNG des
    // Gunst-Radios in BEIDEN Wuerfeldialogen (getMissgunstFavour/boon.js,
    // Muster Hunger/Durst + Schwaechende Hymne: Vorauswahl, NICHT
    // verriegelt, mit autoParams-Hinweiszeile). 1 Runde: gesetzt mit
    // turnEnd:true + effectDuration 1, die A34-Zugende-Engine raeumt ab
    // (Benommen-timing unveraendert uebernommen). Icon degen.svg (bewusst
    // nur garantiert vorhandene System-Assets; Nutzen mit Draining-Glyphe
    // geteilt, austauschbar).
    id: "missgunst",
    label: "CONDITION.MISSGUNST",
    name: "CONDITION.MISSGUNST",
    icon: "icons/svg/degen.svg",
  },
  {
    // S3 Phase 2: Erschöpfung nach dem Anfall — −1 auf alle
    // Erfolgsproben bis zum Szenenende (getEpilepsyPenalty/boon.js
    // liest die Condition für die Dialog-Vorbelegung). Bewusst OHNE
    // turnEnd/conditionData: permanent bis zum manuellen SL-Reset,
    // das System verfolgt keine Szenen (dokumentierte Begrenzung,
    // Hinweiszeile auf der Anfalls-Karte). Icon: weakeninghymn.svg
    // (unbenutzt in der Palette, Schwächung) — austauschbar.
    id: "epilepsy",
    label: "CONDITION.EPILEPSY",
    name: "CONDITION.EPILEPSY",
    icon: "systems/symbaroum/asset/image/powers/weakeninghymn.svg",
  },
  {
    id: "dancingweapon",
    label: "POWER_LABEL.DANCING_WEAPON",
    name: "POWER_LABEL.DANCING_WEAPON",
    icon: "systems/symbaroum/asset/image/powers/dancingweapon.svg",
  },
  {
    id: "drainingglyph",
    label: "POWER_LABEL.DRAINING_GLYPH",
    name: "POWER_LABEL.DRAINING_GLYPH",
    icon: "icons/svg/degen.svg",
  },
  {
    id: "entanglingvines",
    label: "POWER_LABEL.ENTANGLING_VINES",
    name: "POWER_LABEL.ENTANGLING_VINES",
    icon: "systems/symbaroum/asset/image/vines.png",
  },
  {
    /* Kräfte-Paket 2 v2 (Rudolfs Testrunde v1, Freigabe 23.11.2026):
       Sturmpfeil-Symbol - Kraftsymbol am Token, solange die Verzaube-
       rung aktiv ist; flagData {maintained, caster, ability: "storm-
       arrow", stormArrow: true} identifiziert Ursprung und Teilnahme
       an der A29-Maintain-Erinnerung (Kampf je Runde + Weltzeit alle
       15 Minuten ohne Kampf, Sphäre-Präzedenzfall v1.5); Räumung über
       den deleteActiveEffect-Hook (hooks.js) synchronisiert das
       stormArrow-Bestandsflag am Aktor. */
    id: "stormarrow",
    label: "POWER_LABEL.STORM_ARROW",
    name: "POWER_LABEL.STORM_ARROW",
    icon: "systems/symbaroum/asset/image/powers/stormarrow.svg",
  },
  {
    /* Hymnen-Paket v1 (Rudolfs Startsignal 16.11.): Heldenhafte-Hymne-
       Symbol - 1:1-Spiegel des Kampfhymne-Symbols (Sänger + Verbündete,
       Attributs-Boni als attributeChanges im flagData). */
    id: "heroichymn",
    label: "POWER_LABEL.HEROIC_HYMN",
    name: "POWER_LABEL.HEROIC_HYMN",
    icon: "systems/symbaroum/asset/image/powers/heroichymn.svg",
  },
  {
    /* Hymnen-Paket 1.5 (Rudolfs Startsignal 17.11.2026): Dornenmantel-
       Symbol - Toggle-Kraft (flagTest) am Mystiker, ab Adept zusätzlich
       auf den in Nahkampfreichweite gewebten Verbündeten; flagData.
       caster/ability identifizieren den Ursprung (Rescan, Räumung,
       Meister-Rückschlag), das zugehörige Rüstungs-Item folgt dem
       Symbol über den preDeleteActiveEffect-Hook (hooks.js). */
    id: "thorncloak",
    label: "POWER_LABEL.THORN_CLOAK",
    name: "POWER_LABEL.THORN_CLOAK",
    icon: "systems/symbaroum/asset/image/powers/thorncloak.svg",
  },
  {
    /* Hymnen-Paket 1.5: Schwächende-Hymne-Missgunst-Marker - liegt auf
       JEDEM vom Gesang geschwächten Feind (und zu Sichtbarkeit auf dem
       Sänger), solange der Gesang andauert; die -1-Missgunst-Vorbe-
       legung des Gunst-Radios lesen item.js (modifierDialog) und
       dialog.js über getWeakeningHymnFavour (boon.js). */
    id: "weakeninghymn",
    label: "POWER_LABEL.WEAKENING_HYMN",
    name: "POWER_LABEL.WEAKENING_HYMN",
    icon: "systems/symbaroum/asset/image/powers/weakeninghymn.svg",
  },
  {
    id: "holyaura",
    label: "POWER_LABEL.HOLY_AURA",
    name: "POWER_LABEL.HOLY_AURA",
    icon: "icons/svg/aura.svg",
  },
  {
    id: "larvaeboils",
    label: "POWER_LABEL.LARVAE_BOILS",
    name: "POWER_LABEL.LARVAE_BOILS",
    icon: "systems/symbaroum/asset/image/bug.png",
  },
  {
    // v2.12 (Rudolfs Freigabe 15.11.): Lebensspender-Meister (APG) ist eine
    // passive REAKTIONS-Aura - das Symbol markiert auf dem Mystiker-Token,
    // dass Verbündete in Sichtweite Kraft-/Artefakt-Korruption um 1d4
    // reduziert bekommen (applyCorruptionMasterReactions, item.js). Die SL
    // entfernt das Symbol, um die Aura zu deaktivieren.
    id: "lifegiver",
    label: "POWER_LABEL.LIFEGIVER",
    name: "POWER_LABEL.LIFEGIVER",
    icon: "systems/symbaroum/asset/image/powers/lifegiver.svg",
  },
  {
    // Kräfte-Paket 1 v1.3 (Rudolfs Baufreigabe 22.11.): Feuerseele wird zur
    // MANUELL aktivierbaren Reaktions-Aura analog Schutzrunen - dieses
    // Symbol ist der AKTIV-Marker (StandardPowerResult setzt/entfernt ihn
    // ueber flagTest), alle Wirkungen (NK-Rueckstoss, Feuerschutz/Heilung,
    // Distanz-Vergeltung, A28-DoT-Schutz) laufen nur, solange er steht.
    id: "firesoul",
    label: "POWER_LABEL.FIRE_SOUL",
    name: "POWER_LABEL.FIRE_SOUL",
    icon: "systems/symbaroum/asset/image/powers/firesoul.svg",
  },
  {
    /* MM-Paket 2 v1 (Rudolfs Baufreigabe 07.12.): Ruinen-Overlay fuer
       zerstoerbare Objekte (Gebaeude-Packs, isObjectActor) -
       applyObjectToughnessChange (item.js) setzt das Overlay ab
       Zaehigkeit 0 (Bresche wie Zerstoerung, Tot-Overlay-Muster mit
       overlay: true) und nimmt es bei Reparatur zurueck; Wurzelwand-
       Raeumung baut in Paket 3 darauf auf. */
    id: "ruins",
    label: "OBJECT.RUINS",
    name: "OBJECT.RUINS",
    icon: "icons/svg/ruins.svg",
  },
  {
    id: "maltransformation",
    label: "POWER_LABEL.MALTRANSFORMATION",
    name: "POWER_LABEL.MALTRANSFORMATION",
    icon: "systems/symbaroum/asset/image/frog.png",
  },
  {
    /* MM-Paket 2 v1 (Gestaltwandel-Baustein, Rudolfs Baufreigabe
       "Kern MIT Gestaltwandel bauen"): Form-Marker der Kraft Gestaltwandel -
       Feuerseele-Muster (mysticPowerSetupShapeshift: flagTest-Toggle,
       [Willenskraft]-Probe, 1W4 temporäre Korruption ergebnisunabhängig,
       Maintain-Tags auf dem Marker). Adept/Meister-Formqualitäten
       (Gepanzert/Natürliche Waffe/Regeneration/Robust) werden über
       getItemModifierShapeshift NUR im aktiven Zustand formgebunden
       freigeschaltet. */
    id: "shapeshift",
    label: "POWER_LABEL.SHAPESHIFT",
    name: "POWER_LABEL.SHAPESHIFT",
    icon: "systems/symbaroum/asset/image/powers/shapeshift.svg",
  },
  {
    id: "protectiverunes",
    label: "POWER_LABEL.PROTECTIVE_RUNES",
    name: "POWER_LABEL.PROTECTIVE_RUNES",
    icon: "systems/symbaroum/asset/image/powers/protectiverunes.svg",
  },
  {
    // v2.12 (Rudolfs Freigabe 15.11.): Fegefeuer-Meister (APG) ist eine
    // REAKTIONS-Aura - das Symbol markiert auf dem Mystiker-Token, dass
    // feindliche Korruptions-Empfänger in Sichtweite denselben Betrag als
    // körperlichen Schaden erleiden (applyCorruptionMasterReactions,
    // item.js). Die SL entfernt das Symbol, um die Aura zu deaktivieren.
    id: "purgatory",
    label: "POWER_LABEL.PURGATORY",
    name: "POWER_LABEL.PURGATORY",
    icon: "systems/symbaroum/asset/image/powers/purgatory.svg",
  },
  {
    id: "revenantstrike",
    label: "POWER_LABEL.REVENANT_STRIKE",
    name: "POWER_LABEL.REVENANT_STRIKE",
    icon: "systems/symbaroum/asset/image/powers/revenantstrike.svg",
  },
  {
    id: "sphere",
    label: "POWER_LABEL.SPHERE",
    name: "POWER_LABEL.SPHERE",
    icon: "systems/symbaroum/asset/image/powers/sphere.svg",
  },
  {
    id: "strangler",
    label: "ABILITY_LABEL.STRANGLER",
    name: "ABILITY_LABEL.STRANGLER",
    icon: "systems/symbaroum/asset/image/lasso.png",
  },
  {
    id: "tormentingspirits",
    label: "POWER_LABEL.TORMENTING_SPIRITS",
    name: "POWER_LABEL.TORMENTING_SPIRITS",
    icon: "systems/symbaroum/asset/image/ghost.svg",
  },
  {
    id: "trueform",
    label: "POWER_LABEL.TRUE_FORM",
    name: "POWER_LABEL.TRUE_FORM",
    icon: "icons/svg/eye.svg",
  },
  {
    // v2.12 (Rudolfs Freigabe 15.11.): Unheilige Aura (GRW Zauberei) - 1:1-
    // Spiegel der Heiligen-Aura-Schadenssymbole (A36-Verbraucher): DOT-Block
    // mit Resist-Marke gegen die gesnapshottete Willenskraft des Mystikers,
    // getickt über die A28-Engine am Beginn der Opfer-Züge, geräumt über
    // unholyAuraEndCleanup (item.js).
    id: "unholyaura",
    label: "POWER_LABEL.UNHOLY_AURA",
    name: "POWER_LABEL.UNHOLY_AURA",
    icon: "systems/symbaroum/asset/image/powers/unholyaura.svg",
  },
  {
    id: "unnoticeable",
    label: "POWER_LABEL.UNNOTICEABLE",
    name: "POWER_LABEL.UNNOTICEABLE",
    icon: "systems/symbaroum/asset/image/invisible.png",
  },
  {
    // Elixier-Automatisierung v1 (Lebenselixier): Carrier-Bedingung der
    // pro-Runde-Heilung (dot resource 'heal', durationRounds je Dosis) -
    // bewusst EIGENE Bedingung statt Wiederverwendung von 'regeneration':
    // der A35-Combatant-Hook prueft hasCondition('regeneration') und wuerde
    // bei einem aktiven Lebenselixier die Trait-Ausstattung ueberspringen.
    id: "elixirheal",
    label: "CONDITION.ELIXIR_HEAL",
    name: "CONDITION.ELIXIR_HEAL",
    icon: "systems/symbaroum/asset/image/powers/layonhands.svg",
  },
  {
    // Elixier-Automatisierung v1 (Lebenselixier): Carrier-Bedingung der
    // pro-Runde-temporaeren-Korruption (dot resource 'corruption') - die
    // A28-Engine liest genau EINEN dot-Block pro Effect, deshalb laufen
    // Heilung und Korruption in zwei getrennten Bedingungen.
    id: "elixirregress",
    label: "CONDITION.ELIXIR_CORRUPTION",
    name: "CONDITION.ELIXIR_CORRUPTION",
    icon: "systems/symbaroum/asset/image/powers/blackbreath.svg",
  },
  {
    // Elixier-Automatisierung v1.2 (Rudolfs Beschluss: alle anhaltenden
    // Effekte bekommen ein loeschbares Statussymbol): Traeger-Symbol fuer
    // Attribut-Verschiebungen (Kriegsbemalung, Wildpfriem). Die konkreten
    // Verschiebungen reiten in flagData.attributeChanges - Entfernen des
    // Symbols setzt die temporaryMod-Werte automatisch zurueck
    // (deleteActiveEffect-Haken in hooks.js).
    id: "elixirattr",
    label: "CONDITION.ELIXIR_ATTR",
    name: "CONDITION.ELIXIR_ATTR",
    icon: "icons/svg/aura.svg",
  },
  {
    // Segen & Lasten S2 (Rudolfs „Leg los“, 06.11.2026):
    // (Baustein C) Der Elixiere-v1.5-Zustand „Schlafend“ (id sleeping,
    // Drohnentau) ist ENTFERNT — ab jetzt liefert der Foundry-Core-
    // Zustand `sleep` (EN „Asleep“, DE „Schlafend“ über den A35-Namen-
    // Gürtel SYMBAROUM.STATUS_SLEEP; identisches Icon icons/svg/
    // sleep.svg). Drohnentau war AUSSCHLIESSLICH datengetrieben
    // (system.elixirEffect.condition "sleeping,dazed", Auflösung über
    // CONFIG.statusEffects in elixirs.js) — das Begleit-GM-Makro
    // „Schlafend-Migration“ (S2-Lieferung) überführt die Welt-Daten
    // ("sleeping" → "sleep"), der Zustands-Chip-Dialog des Status-Tabs
    // baut LIVE aus CONFIG.statusEffects und bietet den Core-Schlafend-
    // Eintrag automatisch an. Damit zeigt die Statuspalette „Schlafend“
    // nur noch EINMAL (Rudolfs Doppel-„Schlafend“-Befund der v1.2-
    // Testrunde: Core sleep + System sleeping, beide „Schlafend“).
    // (Baustein D) NEU stattdessen: „Beruhigt“ (id calmed) — gesetzt
    // per GM-Karte, wenn der Musikant erfolgreich eine Bestie beruhigt
    // (boon.js musicianResult); auch als wählbarer Elixier-Zustands-Chip
    // konfigurierbar (Rudolfs Korrektur meiner Ausschluss-Empfehlung)
    // und als Analyse-Spur „beruhigt“ (ANALYSE.CAT_CALMED). Bewusst
    // KEINE flagData und KEIN duration-Objekt: das Symbol ist permanent,
    // Rücksetzen ist reine SL-Sache (HUD) — keine Runden-Engine.
    id: "calmed",
    label: "CONDITION.CALMED",
    name: "CONDITION.CALMED",
    icon: "icons/svg/aura.svg",
  },
  {
    // A35: regeneration trait condition - engine-managed heal tick (resource
    // 'heal', no durationRounds: ticks at the carrier's turn start forever);
    // applied automatically when a trait carrier enters a combat (hooks.js)
    id: "regeneration",
    label: "TRAIT_LABEL.REGENERATION",
    name: "TRAIT_LABEL.REGENERATION",
    icon: "systems/symbaroum/asset/image/powers/lifegiver.svg",
  },
  {
    id: "witchhammer",
    label: "POWER_LABEL.WITCH_HAMMER",
    name: "POWER_LABEL.WITCH_HAMMER",
    icon: "systems/symbaroum/asset/image/powers/witchhammer.svg",
  },
  {
    // Gift v1 B3-Adept (Rudolfs Freigabe 08.11.2026): Traeger-Symbol der
    // aktiven Gift-BESCHICHTUNG eines Adept/Meister-Giftmischers - 1 Dosis
    // wirkt fuer die GANZE Kampfszene (RAW Adept), Grad reitet in
    // flagData.poisoncoat { grade }. Beiden Wuerfeldialogen als
    // voreingestellte Option angeboten, manuell aenderbar (Rudolfs
    // Wunsch). Keine duration, kein dot, kein turnEnd: das Symbol ist
    // permanent - Ruecksetzen nach dem Kampf ist reine SL-Sache (HUD),
    // analog calmed/Regeneration (Rudolfs Wortlaut: „analog zu
    // Regeneration"); die Engine loescht es NIE von selbst.
    id: "poisoncoat",
    label: "CONDITION.POISONCOAT",
    name: "CONDITION.POISONCOAT",
    icon: "systems/symbaroum/asset/image/poisoncoat.svg",
  },
];

/* Ziel-Typ-Engine (Rudolfs Freigabe 08.12., Konzept "Target type
   engine"): Whitelist der Conditions, die AUF Objekt-Akteure wirken
   duerfen. v1 = nur ruins (Ruinen-Overlay aus dem Objekt-Buchungspfad)
   und dead (Zerstoert-Overlay); alle Kreaturen-Mechaniken (bind,
   paralysis, fear, Hymnen-Symbole etc.) bleiben draussen. Kuenftige
   Abdeckung laeuft NUR ueber diese Liste (z.B. das spaetere
   Brandschaeden/Materialschaeden-Paket fuer acid/burning/firesoul
   inkl. DoT-Buchungspfad-Frage). Auswertung: item.js objectEffectBlocked. */
SYMBAROUM.OBJECT_CONDITION_WHITELIST = new Set(["ruins", "dead"]);

/* A34-Fix (Rudolf's test round, Befund 6): "durch und durch verdorben" for
   power evaluations is NOT the sheet flag system.isThoroughlyCorrupt - that
   flag only marks the NO_TRESHOLD monster trait "has no corruption
   threshold" and never looks at real corruption values. The corrupt
   evaluations instead compare the target's corruption against the
   corruption MAXIMUM (sheet field "Abso." = the full Resolute value).
   Monsters without a threshold keep their flag verdict; the max > 0 guard
   keeps actors without corruption data out. Local to the powers' corrupt
   evaluation - the sheet badge and the corruption-gain gate
   (_getCorruptionValues paths) keep their exact current behaviour.
   A36-Verbraucher (Rudolf, 24.10., Freigabe F1): the comparison now uses
   the TOTAL corruption (temporary + longterm + permanent) instead of the
   permanent value alone - his corrected reading of the APG wording
   ("Gesamtwert der Korruption"), which also makes the new hallowed
   weapon quality (Geweiht) evaluate consistently with Prios' Burning
   Glass and Fegefeuer: a creature carrying high temporary corruption
   already counts as thoroughly corrupt for these evaluations.
   A36V test round (Rudolf, 25.10.): the max > 0 guard silently disabled the
   evaluation for every sheet with an untended "Abso." field - corruption.max
   is DERIVED from Resolute and is > 0 on a maintained sheet, so a max of 0
   is a data artefact, not "no corruption data": the guard now assumes the
   default threshold 10 instead of returning false. */
SYMBAROUM.isThoroughlyCorruptTarget = function (actor) {
	if (actor?.system?.isThoroughlyCorrupt) return true;
	const corr = actor?.system?.health?.corruption;
	if (!corr) return false;
	let max = Number(corr.max);
	if (!(max > 0)) max = 10;
	const total = Number(corr.temporary ?? 0) + Number(corr.longterm ?? 0) + Number(corr.permanent ?? 0);
	return total >= max;
};

/* A36 (Rudolf, 24.10.): Creature category accessors. getCreatureCategory
   returns the stored selection id ("" = no category); isCreatureCategory is
   the predicate for scripted powers/items that work only against a certain
   category. Stored on system.creatureCategory / system.creatureSubtype,
   present on BOTH actor types (player and monster). */
SYMBAROUM.getCreatureCategory = function (actor) {
	return actor?.system?.creatureCategory ?? "";
};

/* v2.12 (Rudolfs Festlegung 13.11. + Freigabe 15.11.): Sichtweite = 100 m =
   Entfernungskategorie Extrem. Maßstab des Systems: kurze Distanz = 5
   Szenen-Einheiten (der Heilige-Aura-Regenerations-Hinweis), also
   1 Einheit = 2 m und Sichtweite = 50 Szenen-Einheiten. Weiches Gate für
   die Meister-Reaktionen (Fegefeuer/Lebensspender): über dieser Distanz
   zählt das Ziel als außer Sichtweite; ist die Distanzmessung nicht
   verfügbar (kein Grid/Makro-Kante), greift das SL-Urteil (wirkt). */
SYMBAROUM.SIGHT_RANGE_UNITS = 50;

/* Hymnen-Paket 1.6 (Rudolfs Testrunde v1.5, Punkt 5b): Die Konstante
   MELEE_RANGE_UNITS ist ENTFALLEN - die v1.5-Messung in Szenen-
   Einheiten (canvas.grid.measureDistance gegen 2) hing an der
   gridDistance-Einstellung der Szene und filterte in Rudolfs Test-
   szene jedes benachbarte Token aus. Die Nahkampfreichweite wird
   jetzt szenen-unabhaengig in item.js gemessen (thornCloakInMelee-
   Range: Chebyshev-Distanz der Token-Zentren gegen 1.5 Grid-Zellen
   = benachbarte Felder orthogonal und diagonal). */
SYMBAROUM.isCreatureCategory = function (actor, categoryId) {
	return !!categoryId && actor?.system?.creatureCategory === categoryId;
};

/* v2.13 (Rudolfs Testrunde 12, P6a + Entscheidungs-Runde): "unheilig" für die
   Brennglas-Bewertungen (Schadens-Bonus 1W8/1W12 und Meister-Betäubung) =
   Kreaturenkategorie undead/abomination ODER durch und durch verdorben
   (isThoroughlyCorruptTarget mit Abso.-Fallback). RAW nennt für den Bonus
   die Kategorien ("1W12 bei Abscheulichkeiten und Untoten", Vault GRW);
   das Korruptions-Kriterium bleibt daneben bestehen, weil die Kategorie
   bei Korruption, die im Spiel bis zum Maximum steigt, NICHT automatisch
   angepasst wird (Rudolfs Befund Testrunde 12): ein voll korrumpiertes
   Kulturwesen ohne Kategorie-Eintrag bleibt vom Bonus erreicht. Ein
   einheitliches Prädikat für Schadens-Bonus UND Betäubungs-Angebot -
   die Betäubung nennt RAW "alle durch und durch verdorbenen und untoten
   Feinde", die Bonus-Würfel "Abscheulichkeiten und Untote", mit dem
   gemeinsamen Prädikat deckt beides beide Kriterien ab. */
SYMBAROUM.isUnholyCreatureTarget = function (actor) {
	const category = SYMBAROUM.getCreatureCategory(actor);
	return category === "undead" || category === "abomination" || SYMBAROUM.isThoroughlyCorruptTarget(actor);
};

/* A33 (Rudolf's Adept redesign, 23.10.): Zeichen der Pein - Adept+ marks
   its stun symbol with the attackerFavour flag (both push sites in
   standardPowerResult, copied by the apply handler). While the mark lasts
   (maintained for novice/adept, the victim's current turn for master),
   every weapon attacker of the victim automatically attacks with favour -
   the GRW "reactive defense rolls twice, worse counts" is rule-equivalent
   to attacker favour (Rudolf's A31 decision). Stuns from other powers
   carry no flag and grant nothing. */
SYMBAROUM.markOfTormentFavour = function (actor) {
	if (!actor) return false;
	return (actor.effects ?? []).some((effect) => {
		if (!effect.statuses?.has?.("stun")) return false;
		const flagData = effect.getFlag?.(game.system.id, "flagData");
		return flagData?.ability === "markoftorment" && flagData?.attackerFavour === true;
	});
};

SYMBAROUM.traitManyHeaded = "many-headed";

SYMBAROUM.expCosts = {
  ritual: {
    free: 6,
    cost: 10,
  },
  burden: { cost: -5 },
  boon: { cost: 5 },
  power: {
    novice: 10,
    adept: 20,
    master: 30,
    nocost: [],
  },
};

SYMBAROUM.BONUS_FIELDS = [
  {
    label: "ARMOR.DEFENSE",
    name: "system.bonus.defense",
  },
  {
    label: "ATTRIBUTE.ACCURATE",
    name: "system.bonus.accurate",
  },
  {
    label: "ATTRIBUTE.CUNNING",
    name: "system.bonus.cunning",
  },
  {
    label: "ATTRIBUTE.DISCREET",
    name: "system.bonus.discreet",
  },
  {
    label: "ATTRIBUTE.PERSUASIVE",
    name: "system.bonus.persuasive",
  },
  {
    label: "ATTRIBUTE.QUICK",
    name: "system.bonus.quick",
  },
  {
    label: "ATTRIBUTE.RESOLUTE",
    name: "system.bonus.resolute",
  },
  {
    label: "ATTRIBUTE.STRONG",
    name: "system.bonus.strong",
  },
  {
    label: "ATTRIBUTE.VIGILANT",
    name: "system.bonus.vigilant",
  },
  {
    label: "HEALTH.TOUGHNESS_MAX",
    name: "system.bonus.toughness.max",
  },
  {
    label: "HEALTH.TOUGHNESS_THRESHOLD_MAX",
    name: "system.bonus.toughness.threshold",
  },
  {
    label: "HEALTH.CORRUPTION_THRESHOLD_MAX",
    name: "system.bonus.corruption.threshold",
  },
  {
    label: "HEALTH.CORRUPTION_MAX",
    name: "system.bonus.corruption.max",
  },
  {
    label: "EXPERIENCE",
    name: "system.bonus.experience.value",
  },
];

SYMBAROUM.BONUS_FIELDS_WEAPON = [];

SYMBAROUM.BONUS_FIELDS_EQUIPMENT = [];

SYMBAROUM.BONUS_FIELDS_ARMOR = [
  {
    label: "BONUS.IMPEDING_REDUCTION",
    name: "system.bonus.impeding",
  },
];

//combat mod types
SYMBAROUM.TYPE_ALTERNATIVE_DAMAGE = "alternative_damage";
SYMBAROUM.TYPE_FAVOUR = "favour";

SYMBAROUM.RAPIREFLEXINIBONUS = 20;

SYMBAROUM.DAM_FAVOUR = "damagefavour";
SYMBAROUM.STATUS_DOT = "statusDoT";
SYMBAROUM.TYPE_ATTRIBUTE = "attribute";
SYMBAROUM.TYPE_INITIATIVE = "initiative";
SYMBAROUM.TYPE_ATTACKINCREASE = "attackincrease";
SYMBAROUM.DAM_DICEUPGRADE = "diceupgrade";
SYMBAROUM.DAM_MOD = "damagemodifier";
SYMBAROUM.TYPE_ROLL_MOD = "attackrollmod";
SYMBAROUM.CORRUPTION_DAMAGE = "corruptingattack";
SYMBAROUM.DAM_CHECK = "checkdamage";
SYMBAROUM.DAM_RADIO = "radio";
SYMBAROUM.DAM_FIXED = "fixed";
SYMBAROUM.PACK_CHECKED = "checkpackage";
SYMBAROUM.DAM_BUILTIN = "builtin"; // builtin is for those that EC assumes are already calculated
SYMBAROUM.DAM_BUILTIN_REFERENCES = [];
SYMBAROUM.DAM_1STATTACK = "1stattack";
SYMBAROUM.DAM_NOTACTIVE = "not1stattack";
SYMBAROUM.DAM_ACTIVE = "active";
SYMBAROUM.DAM_ADVANTAGE = "advantage";

SYMBAROUM.SPECIAL_STRONG = "strong";
SYMBAROUM.SPECIAL_WEAK = "weak";
SYMBAROUM.SPECIAL_MIN_DEFENSE = "min_defense";

//combat mod package types
SYMBAROUM.PACK_DEFAULT = "default";
SYMBAROUM.PACK_CHECK = "checkbox";
SYMBAROUM.PACK_RADIO = "radio";

SYMBAROUM.SEC_ATT_BONUS = "secattributebonus";
SYMBAROUM.SEC_ATT_MULTIPLIER = "secattributemultiplier";
SYMBAROUM.THRESHOLD_MULTIPLIER = "tresholdmultiplier";
SYMBAROUM.NO_TRESHOLD = "nothreshold";

SYMBAROUM.CONSOLESTYLE = "font-weight: bold;";

//Mystic powers
SYMBAROUM.TRADITION = "tradition";
SYMBAROUM.TRAD_BLESSINGS = "blessings";
SYMBAROUM.TRAD_SORCERY = "sorcery";
SYMBAROUM.TRAD_STAFFM = "staffmagic";
SYMBAROUM.TRAD_SYMBOLISM = "symbolism";
SYMBAROUM.TRAD_THEURGY = "theurgy";
SYMBAROUM.TRAD_TROLLS = "trollsinging";
SYMBAROUM.TRAD_WITCHCRAFT = "witchcraft";
SYMBAROUM.TRAD_WIZARDRY = "wizardry";

/* Traditionen v1 (03.11., Rudolfs Startsignal „Leg los“): Kanonik-Liste
   aller 8 Traditionen — Single Source für Checkbox-Dialog, VW-Dropdown,
   Rezeptur-Select, Kräfte-Tab-Filter und Zugangsprüfung (tradition.js).
   Labels = neue TRADITION.*-Keys (de/en); die Reihenfolge entspricht der
   TRAD_*-Konstanten-Reihenfolge. */
SYMBAROUM.TRADITIONS_LIST = [
  { id: "blessings", label: "TRADITION.BLESSINGS" },
  { id: "sorcery", label: "TRADITION.SORCERY" },
  { id: "staffmagic", label: "TRADITION.STAFFMAGIC" },
  { id: "symbolism", label: "TRADITION.SYMBOLISM" },
  { id: "theurgy", label: "TRADITION.THEURGY" },
  { id: "trollsinging", label: "TRADITION.TROLLSINGING" },
  { id: "witchcraft", label: "TRADITION.WITCHCRAFT" },
  { id: "wizardry", label: "TRADITION.WIZARDRY" },
];

//temporary corruption gain for mystic powers
SYMBAROUM.TEMPCORRUPTION_NORMAL = "corrnormal"; // 1d4 (default)
SYMBAROUM.TEMPCORRUPTION_ONE = "corr1"; // 1
SYMBAROUM.TEMPCORRUPTION_TESTFORONE = "corrtestfor1"; // 1 if test against resolute
SYMBAROUM.TEMPCORRUPTION_FAVOUR = "corrfavour"; // 2dxkl
SYMBAROUM.TEMPCORRUPTION_NONE = "corrnone"; // 0
SYMBAROUM.TEMPCORRUPTION_D6 = "corrd6"; // 1d6

//impeding types
SYMBAROUM.IMPEDING_NOT = "impedingnot"; // no impeding malus (default)
SYMBAROUM.IMPEDING_MAGIC = "impedingmagic"; // no impeding malus for magic
SYMBAROUM.IMPEDING_MOVE = "impedingmov"; // impeding malus for movement

SYMBAROUM.IMPEDING_DEFAULTS = {
  stackable: 0,
  skin: 0,
  cumbersome: 1,
  flexible: -2,
  lightarmor: 2,
  mediumarmor: 3,
  heavyarmor: 4,
  superarmor: 4,
};

//1rst round of casting - for maintaining, see "maintain"
SYMBAROUM.CASTING = "casting"; // (default) the power is cast with castingAttribute, no resistance
SYMBAROUM.CASTING_NOT = "castingnot"; // the power success is automatic
SYMBAROUM.CASTING_RES = "castingresisted"; // the power is cast with castingAttribute and resisted with resistAttribute

//Maintain
SYMBAROUM.MAINTAIN_NOT = "notmaintain"; // (default) the power can't be maintained
SYMBAROUM.MAINTAIN = "maintainroll"; //the power can be maintained (simple casting attribute roll)
SYMBAROUM.MAINTAIN_RES = "maintainrollres"; //the power can be maintained (resisted roll)

SYMBAROUM.CHAIN = "chain"; //the power can do chain effect
SYMBAROUM.CHAIN_NOT = "chainnot"; //the power can't do chain effect

//Resisting
SYMBAROUM.TYPE_DMG_AVOIDING = "dmgavoiding"; // damage reduction like in rapid reflexes
SYMBAROUM.TYPE_ALT_RESIST_ATTR_RESOLUTE = "altresistatt"; //Alt resist attribute against mental alterations

//Healing
SYMBAROUM.TARGET_TOKEN = "targettoken";
SYMBAROUM.ACTING_TOKEN = "actingtoken";

SYMBAROUM.SYSTEM_MACRO_FOLDER = "Symbaroum System Macros";

// A38 - Währungssystem: Denominations-Definitionen. Die Multiplikatoren
// sind Defaults; die wirksamen Kurse kommen zur Laufzeit aus den
// Systemeinstellungen (currencyShillingOrteg / currencyThalerShilling,
// Default je 10 -> 1 Thaler = 10 Schilling = 100 Orteg). Namen sind fest
// (Rudolfs Entscheidung), currencyOrder = Anzeige von groß nach klein.
SYMBAROUM.currency = {
  orteg: {
    id: "orteg",
    label: "MONEY.ORTEG",
    abbreviation: "MONEY.ORTEG_ABBR",
  },
  shilling: {
    id: "shilling",
    label: "MONEY.SHILLING",
    abbreviation: "MONEY.SHILLING_ABBR",
  },
  thaler: {
    id: "thaler",
    label: "MONEY.THALER",
    abbreviation: "MONEY.THALER_ABBR",
  },
};
SYMBAROUM.currencyOrder = ["thaler", "shilling", "orteg"];

// A39 Belastungssystem (optionale APG-Regeln, Rudolfs Entscheidung 25.10.2026):
// grobe Gewichtskategorien statt kg - value = Gewichtseinheiten (GE) pro
// Gegenstand. "toolarge" ist nie tragbar (Belagerungsgerät, Reittiere) und
// geht nicht in die Lastsumme ein. Halbe GE sind erlaubt; die Stückzahl
// (system.number) multipliziert. 25 Winzige = Leicht, 50 Winzige = Normal
// (RAW: kleine Gegenstände zählen als ein Gegenstand pro 50 Stück).
SYMBAROUM.weight = {
  none: { id: "none", label: "WEIGHT.NONE", value: 0 },
  tiny: { id: "tiny", label: "WEIGHT.TINY", value: 0.02 },
  light: { id: "light", label: "WEIGHT.LIGHT", value: 0.5 },
  normal: { id: "normal", label: "WEIGHT.NORMAL", value: 1 },
  heavy: { id: "heavy", label: "WEIGHT.HEAVY", value: 2 },
  veryheavy: { id: "veryheavy", label: "WEIGHT.VERYHEAVY", value: 3 },
  toolarge: { id: "toolarge", label: "WEIGHT.TOOLARGE", value: null },
};
SYMBAROUM.weightOrder = ["none", "tiny", "light", "normal", "heavy", "veryheavy", "toolarge"];

// Kräfte-Paket 2, Block D (Rudolfs virtuelles Rationsgewicht, 23.11.2026):
// Kategorie-Defaults des Rationsgewichts in LE. essensration = null bedeutet
// PROPORTIONALES Vollgewicht (weight.value × Bestand / Kapazität, stückweise
// verzehrtes Wegbrot), wasserration = Behältermodell mit 0,5 LE (Leicht) je
// enthaltener Ration zuzüglich Leergewicht (weight.value, z. B. Winziger
// Wasserschlauch). Künftig größere Behälter (Wasserfass) folgen automatisch
// über dieselbe Modellogik, siehe getRationLoadGE in resources.js.
SYMBAROUM.rationWeightLE = {
  essensration: null,
  wasserration: 0.5,
};

SYMBAROUM.HOOKS = {
  symbaroumItemModifiersSetup: "symbaroumItemModifiersSetup",
};

SYMBAROUM.CONTEXT_MENU = {
  equipmentAddRemoveFlag: "equipmentAddRemove",
};

SYMBAROUM.ACTION_TYPES = {
  none: {
    id: "none",
    label: "-",
  },
  A: {
    id: "A",
    label: "ACTION.ACTIVE",
  },
  M: {
    id: "M",
    label: "ACTION.MOVEMENT",
  },
  T: {
    id: "T",
    label: "ACTION.FULL_TURN",
  },
  F: {
    id: "F",
    label: "ACTION.FREE",
  },
  P: {
    id: "P",
    label: "ACTION.PASSIVE",
  },
  R: {
    id: "R",
    label: "ACTION.REACTION",
  },
  S: {
    id: "S",
    label: "ACTION.SPECIAL",
  },
};

SYMBAROUM.ATTRIBUTE_SELECTION = {
  accurate: {
    id: "accurate",
    label: "ATTRIBUTE.ACCURATE",
  },
  cunning: {
    id: "cunning",
    label: "ATTRIBUTE.CUNNING",
  },
  discreet: {
    id: "discreet",
    label: "ATTRIBUTE.DISCREET",
  },
  quick: {
    id: "quick",
    label: "ATTRIBUTE.QUICK",
  },
  persuasive: {
    id: "persuasive",
    label: "ATTRIBUTE.PERSUASIVE",
  },
  resolute: {
    id: "resolute",
    label: "ATTRIBUTE.RESOLUTE",
  },
  strong: {
    id: "strong",
    label: "ATTRIBUTE.STRONG",
  },
  vigilant: {
    id: "vigilant",
    label: "ATTRIBUTE.VIGILANT",
  },
};

SYMBAROUM.ARMOR_PROTECTION_SELECTION = {
  "1d4": {
    id: "1d4",
    label: "1d4",
  },
  "1d6": {
    id: "1d6",
    label: "1d6",
  },
  "1d8": {
    id: "1d8",
    label: "1d8",
  },
  "1d10": {
    id: "1d10",
    label: "1d10",
  },
  0: {
    id: "0",
    label: "ARMOR.BONUS_ONLY",
  },
  "1d0": {
    id: "1d0",
    label: "ARMOR.SKIN",
  },
};

SYMBAROUM.WEAPON_TYPE_SELECTION = {
  "1handed": {
    id: "1handed",
    label: "WEAPON_CLASS.1HANDED",
  },
  short: {
    id: "short",
    label: "WEAPON_CLASS.SHORT",
  },
  long: {
    id: "long",
    label: "WEAPON_CLASS.LONG",
  },
  unarmed: {
    id: "unarmed",
    label: "WEAPON_CLASS.UNARMED",
  },
  heavy: {
    id: "heavy",
    label: "WEAPON_CLASS.HEAVY",
  },
  ranged: {
    id: "ranged",
    label: "WEAPON_CLASS.RANGED",
  },
  thrown: {
    id: "thrown",
    label: "WEAPON_CLASS.THROWN",
  },
  shield: {
    id: "shield",
    label: "WEAPON_CLASS.SHIELD",
  },
  other: {
    id: "other",
    label: "GEAR.OTHER",
  },
};

/* A36 (Rudolf, 24.10.): Creature categories from the GRW/Monster Codex
   ("Monsterkategorien" - vault "3.05a"): abomination, beast, flora,
   civilized (Kulturschaffende), phenomenon, undead. Single select plus a
   free subtype field (vault subgroups like Geister, Wandelnde Leiche,
   Spinnen, ...). Deliberately independent of the "undead" trait, which
   keeps driving its own damage reduction mechanics - the category is a
   query flag for powers/items that work only against a certain category.
   The empty id stands for "no category". Both actor types carry the fields
   (a PC can be an abomination or undead - vault "Als Abscheulichkeit
   weiterspielen"). Selection list pattern: WEAPON_TYPE_SELECTION above. */
SYMBAROUM.CREATURE_CATEGORY_SELECTION = {
  "": {
    id: "",
    label: "CREATURE_CATEGORY.NONE",
  },
  abomination: {
    id: "abomination",
    label: "CREATURE_CATEGORY.ABOMINATION",
  },
  beast: {
    id: "beast",
    label: "CREATURE_CATEGORY.BEAST",
  },
  flora: {
    id: "flora",
    label: "CREATURE_CATEGORY.FLORA",
  },
  civilized: {
    id: "civilized",
    label: "CREATURE_CATEGORY.CIVILIZED",
  },
  phenomenon: {
    id: "phenomenon",
    label: "CREATURE_CATEGORY.PHENOMENON",
  },
  undead: {
    id: "undead",
    label: "CREATURE_CATEGORY.UNDEAD",
  },
};

/* Segen & Lasten S2 (Rudolfs „Leg los“, 06.11.2026), Baustein B: die 7
   offiziellen Fraktionen des Kontakte-Segens (RAW GRW: Armee der
   Königin, Königliche Waldläufer, Hexen, Ordo Magica, Kirche von
   Prios, Adelshäuser, Schatzsucher) für das Single-Select am Kontakte-
   Item (system.contactGroup; dazu 'custom' + freies Textfeld
   system.contactGroupCustom für SL-eigene Gruppierungen, Rudolfs
   Entscheidung 1 der Scoping-Runde). Mehrfachkauf von Kontakte = Item
   je Gruppierung. Auswahl-Listen-Muster wie CREATURE_CATEGORY_SELECTION
   oben; die leer id '' (keine Gruppierung) steht im Sheet-Select, hier
   bewusst NICHT in der Liste (das Select ergänzt '', 'custom' selbst). */
SYMBAROUM.CONTACT_GROUP_SELECTION = {
  queenarmy: {
    id: "queenarmy",
    label: "BOON.CONTACT_GROUP.QUEENARMY",
  },
  royalrangers: {
    id: "royalrangers",
    label: "BOON.CONTACT_GROUP.ROYALRANGERS",
  },
  witches: {
    id: "witches",
    label: "BOON.CONTACT_GROUP.WITCHES",
  },
  ordomagica: {
    id: "ordomagica",
    label: "BOON.CONTACT_GROUP.ORDOMAGICA",
  },
  prioschurch: {
    id: "prioschurch",
    label: "BOON.CONTACT_GROUP.PRIOSCHURCH",
  },
  noblehouses: {
    id: "noblehouses",
    label: "BOON.CONTACT_GROUP.NOBLEHOUSES",
  },
  treasurehunters: {
    id: "treasurehunters",
    label: "BOON.CONTACT_GROUP.TREASUREHUNTERS",
  },
};

/* Segen & Lasten S2.1 (P25, Rudolfs Freigabe 06.11.2026): Maximalstufe
   der Segen-/Lasten-Stufe fuer die Caret-Stepper im Blattkopf (Mindest-
   stufe fest 1). „Max nach Beschreibung": Standard 3, Ausnahmen pro
   kanonischer Referenz hier pflegbar (z. B. ein Segen, der laut
   Beschreibung oefter kaufbar ist). Der Stepper klemmt darauf; XP-
   Abzug/-Rueckzahlung laeuft automatisch ueber die abgeleitete
   Erfahrungskette (5 XP je Stufe Segen, -5 je Stufe Last). */
SYMBAROUM.BOON_MAX_LEVEL = {
  // <referenz>: <maxStufe>,  // z. B. archivist: 3
};
SYMBAROUM.BOON_MAX_LEVEL_DEFAULT = 3;

/* Segen & Lasten S2.1 (P4 Feuer-Paket, Rudolfs Freigabe 06.11.2026):
   Kraefte mit Feuerschaden (RAW „feuerverbunden"). Nur diese - und das
   Stabgeschoss mit gewaehlter Rune Feuer - markieren functionStuff.
   damageType.fire, was den Feuergeschmiedet-Schutz (Math.max(0, Schaden-1))
   in mathDamageProt ausloest UND die Kontext-Zeile des WERFENDEN
   Feuergeschmiedeten im Wurf-Dialog freigibt (context.fire). */
SYMBAROUM.FIRE_DAMAGE_REFERENCES = ["brimstonecascade", "flamewall", "priosburningglass", "firebreath"];

/* Ressourcen v1 (Rudolfs Startsignal 31.10.): Item-Kategorisierung fuer den
   Ressourcenverbrauch - additives FELD system.resourceCategory (String,
   leer = keine) statt Boolean-Flags, Runde-2-Entscheidung: kategoriebasiertes
   statt namensbasiertes Matching (kulturell gefaerbte Arzneien funktionieren
   mit). v1-Kategorien: Kraeuterarznei (Medicus-Verbraucher) + Alchemiezutat
   (bewusst abstrakt, gesammelte UND gekaufte Braumaterialien; 1 Einheit :=
   1 ß Materialwert, Brau-Dialog des Oekonomie-Projekts kommt spaeter).
   Choices erweiterbar: Nahrung/Wasser/Munition folgen mit ihren Projekten.
   Selection-Listen-Muster wie CREATURE_CATEGORY_SELECTION oben (leere id =
   „keine"); A38-Lernweis: KEIN template.json-Default, Neuanlage ueber den
   preCreate-Item-Hook in hooks.js, Alt-Bestand ueber GM-Makro. */
SYMBAROUM.RESOURCE_CATEGORY_SELECTION = {
  "": {
    id: "",
    label: "RESOURCE_CATEGORY.NONE",
  },
  kraeuterarznei: {
    id: "kraeuterarznei",
    label: "RESOURCE_CATEGORY.HERBALCURE",
  },
  alchemiezutat: {
    id: "alchemiezutat",
    label: "RESOURCE_CATEGORY.ALCHEMY_INGREDIENT",
  },
  // Ressourcen v1.3 (Bandagen-Runde, 31.10.): Verbandsmaterial - notwendig
  // beim Behandeln von Wunden (Medicus-Automatik, volle Behandlung und
  // Erste Hilfe; fehlt es, −1 auf den Wurf). Tagging des Alt-Bestands ueber
  // das GM-Makro „Ressourcen-Tagging v2".
  verbandsmaterial: {
    id: "verbandsmaterial",
    label: "RESOURCE_CATEGORY.BANDAGE_MATERIAL",
  },
  // Munitionsverbrauch v1 (31.10.): Munitions-Kategorien - Stapeleinheit
  // der jeweiligen Waffengruppe. pfeilbolzen bewusst GEMEINSAM fuer Pfeile
  // und Bolzen (Welt-Item „10 Pfeile oder Bolzen - Regulaer", Rudolfs
  // Runde-1-Entscheidung); wurfspeer taggt die Wurfspeer-WAFFEN-Stapel
  // (Speerschleuder-Munition). Tagging des Alt-Bestands ueber das
  // GM-Makro „Ressourcen-Tagging v3".
  pfeilbolzen: {
    id: "pfeilbolzen",
    label: "RESOURCE_CATEGORY.PFEILBOLZEN",
  },
  feuerrohr: {
    id: "feuerrohr",
    label: "RESOURCE_CATEGORY.FEUERROHR",
  },
  ballista: {
    id: "ballista",
    label: "RESOURCE_CATEGORY.BALLISTA",
  },
  raketenbatterie: {
    id: "raketenbatterie",
    label: "RESOURCE_CATEGORY.RAKETENBATTERIE",
  },
  feuerrohrstationaer: {
    id: "feuerrohrstationaer",
    label: "RESOURCE_CATEGORY.FEUERROHR_STATIONAER",
  },
  schleuderstein: {
    id: "schleuderstein",
    label: "RESOURCE_CATEGORY.SCHLEUDERSTEIN",
  },
  blasrohrpfeil: {
    id: "blasrohrpfeil",
    label: "RESOURCE_CATEGORY.BLASROHRPFEIL",
  },
  wurfspeer: {
    id: "wurfspeer",
    label: "RESOURCE_CATEGORY.WURFSPEER",
  },
  // Segen & Lasten v1.1 (Rudolfs Testrunde, 06.11.2026): Essens- und
  // Wasserration als weitere Verbrauchs-Kategorien — additives Feld
  // system.resourceCategory wie bei den bestehenden Kategorien (KEIN
  // template.json-Default, A38-Lernweis; Alt-Tagging über GM-Makro).
  // Das Verbrauchs-Backend (Reise/Tag, Buschwissen-Ertrag als Quelle)
  // folgt mit Ausbaustufe S4.
  essensration: {
    id: "essensration",
    label: "RESOURCE_CATEGORY.FOOD_RATION",
  },
  wasserration: {
    id: "wasserration",
    label: "RESOURCE_CATEGORY.WATER_RATION",
  },
};

/* Munitionsverbrauch v1: Auswahl fuer das waffenseitige GM-Feld
   system.ammunition.category - bewusst NUR die Munitions-Kategorien
   (keine Kraeuterarznei/Alchemiezutat/Verbandsmaterial), gleiche
   Label-Keys wie RESOURCE_CATEGORY_SELECTION, gleiche Struktur
   (leere id = „kein Verbrauch"). */
SYMBAROUM.AMMO_CATEGORY_SELECTION = {
  "": {
    id: "",
    label: "AMMO.CATEGORY_NONE",
  },
  pfeilbolzen: {
    id: "pfeilbolzen",
    label: "RESOURCE_CATEGORY.PFEILBOLZEN",
  },
  feuerrohr: {
    id: "feuerrohr",
    label: "RESOURCE_CATEGORY.FEUERROHR",
  },
  ballista: {
    id: "ballista",
    label: "RESOURCE_CATEGORY.BALLISTA",
  },
  raketenbatterie: {
    id: "raketenbatterie",
    label: "RESOURCE_CATEGORY.RAKETENBATTERIE",
  },
  feuerrohrstationaer: {
    id: "feuerrohrstationaer",
    label: "RESOURCE_CATEGORY.FEUERROHR_STATIONAER",
  },
  schleuderstein: {
    id: "schleuderstein",
    label: "RESOURCE_CATEGORY.SCHLEUDERSTEIN",
  },
  blasrohrpfeil: {
    id: "blasrohrpfeil",
    label: "RESOURCE_CATEGORY.BLASROHRPFEIL",
  },
  wurfspeer: {
    id: "wurfspeer",
    label: "RESOURCE_CATEGORY.WURFSPEER",
  },
};

/* Elixier-Automatisierung v1 (Rudolfs Freigabe 01.11.): Alchemie-Stufe eines
   Elixier-Items (system.alchemyLevel) - leere id = kein Elixier getaggt.
   GM-only-Feld, gesetzt per Item-Blatt oder Tagging-Makro; steuert die
   Stufen-abhaengigen Werte (Nebelball-Malus -1/-3/-5, Blitzstaub-Runden
   1W6/1W4/1, Saeurekugel/Bummstein/Purpursaft-Wuerfelstufen ueber die
   elixirEffect-Formeln). Geisterstaub traegt keine Stufe im Vault und
   bleibt 'adept' getaggt (Konzept-Festlegung). */
SYMBAROUM.ALCHEMY_LEVEL_SELECTION = {
  "": {
    id: "",
    label: "ALCHEMY_LEVEL.NONE",
  },
  novice: {
    id: "novice",
    label: "ALCHEMY_LEVEL.NOVICE",
  },
  adept: {
    id: "adept",
    label: "ALCHEMY_LEVEL.ADEPT",
  },
  master: {
    id: "master",
    label: "ALCHEMY_LEVEL.MASTER",
  },
};

/* Elixier-Automatisierung v1: Verwendungsform (system.elixirUsage) - der
   Router useElixir() (elixirs.js) entscheidet darueber, was das Kontext-
   menue "Elixier verwenden" tut: self = automatische Selbst-Anwendung,
   thrown = Wurf-Dialog mit Zielprobe-Volltiefe, ammo = nur Hinweis (die
   Wirkung feuert beim Waffenangriff, ammo.js/item.js), coating/candle/
   combatAbility/special = Verbrauch + strukturierte Chat-Karte, die
   Regelwirkung bleibt SL-Sache (bewusste Begrenzung). */
SYMBAROUM.ELIXIR_USAGE_SELECTION = {
  "": {
    id: "",
    label: "ELIXIR.USAGE_NONE",
  },
  self: {
    id: "self",
    label: "ELIXIR.USAGE_SELF",
  },
  thrown: {
    id: "thrown",
    label: "ELIXIR.USAGE_THROWN",
  },
  combatAbility: {
    id: "combatAbility",
    label: "ELIXIR.USAGE_COMBAT_ABILITY",
  },
  candle: {
    id: "candle",
    label: "ELIXIR.USAGE_CANDLE",
  },
  coating: {
    id: "coating",
    label: "ELIXIR.USAGE_COATING",
  },
  ammo: {
    id: "ammo",
    label: "ELIXIR.USAGE_AMMO",
  },
  special: {
    id: "special",
    label: "ELIXIR.USAGE_SPECIAL",
  },
};

/* Elixier-Automatisierung v1: alchemistische Munitions-Wirkung
   (system.ammoEffect, nur auf Items einer Munitions-Ressourcen-Kategorie)
   - stunBolt = Betaeubungsbolzen (Staerke-[Schaden]-Probe, Robust +2/Stufe,
   Misslingen = zu Boden; feuert in attackResult beim Treffer),
   seekingArrow = Treffpfeil (nur Hinweiszeile - keine Sichtlinien-
   Automatisierung, SL-Angelegenheit). */
SYMBAROUM.AMMO_EFFECT_SELECTION = {
  "": {
    id: "",
    label: "AMMO_EFFECT.NONE",
  },
  stunBolt: {
    id: "stunBolt",
    label: "AMMO_EFFECT.STUN_BOLT",
  },
  seekingArrow: {
    id: "seekingArrow",
    label: "AMMO_EFFECT.SEEKING_ARROW",
  },
};

/* Elixier-Automatisierung v1.2 (Rudolfs Testfund Augentropfen): Zustand,
   den ein Elixier am ANWENDER heilt (system.elixirEffect.removeCondition) -
   laeuft ueber den removeEffect-Pfad der GM-Karte. Nur verifizierte IDs
   des Systems/Cores (blind = Geblendet, dazed = Benommen); die Liste waechst
   mit kuenftigen Anwendungen (Antidot/Gift kommt in v1.3). */
SYMBAROUM.ELIXIR_REMOVE_CONDITION_SELECTION = {
  "": {
    id: "",
    label: "ELIXIR.REMOVE_NONE",
  },
  blind: {
    id: "blind",
    label: "ELIXIR.REMOVE_BLIND",
  },
  dazed: {
    id: "dazed",
    label: "ELIXIR.REMOVE_DAZED",
  },
};

/* Brauen v1 (Rudolfs Freigabe 02.11.): Labor-Qualitaet eines Ausruestungs-
   Items (additives Feld system.facilityCategory, Neuanlage-Default im
   preCreate-Item-Hook hooks.js, GM-only-Select im Status-Tab) - steuert
   den Bonus auf die Scharfsinn-Probe des Brau-Dialogs (brewing.js):
   kein Labor = Brauen GESPERRT, einfaches Feldlabor +0, gutes Feldlabor
   +1, einfaches stationaeres Labor +2, gutes stationaeres Labor +3
   (Rudolfs Labor-Leiter). Ein Aktor braut mit dem BESTEN Labor seines
   Inventars (Behaelter-Kinder inklusive, flache actor.items-Liste). */
SYMBAROUM.FACILITY_CATEGORY_SELECTION = {
  "": {
    id: "",
    label: "FACILITY_CATEGORY.NONE",
  },
  simpleFieldLab: {
    id: "simpleFieldLab",
    label: "FACILITY_CATEGORY.SIMPLE_FIELD_LAB",
  },
  goodFieldLab: {
    id: "goodFieldLab",
    label: "FACILITY_CATEGORY.GOOD_FIELD_LAB",
  },
  simpleLab: {
    id: "simpleLab",
    label: "FACILITY_CATEGORY.SIMPLE_LAB",
  },
  goodLab: {
    id: "goodLab",
    label: "FACILITY_CATEGORY.GOOD_LAB",
  },
};

/* Brauen v1: Bonus-Map zur Labor-Kategorie ('' bleibt unbetrachtet, der
   Brau-Dialog wertet nur Items MIT Kategorie aus). */
SYMBAROUM.FACILITY_BONUS = {
  "": null,
  simpleFieldLab: 0,
  goodFieldLab: 1,
  simpleLab: 2,
  goodLab: 3,
};

/* Brauen v1: Alchemie-Tradition einer Rezeptur (system.alchemyTradition,
   '' = Hoerensagen, frei braubar). Wissens-Gate im Brau-Dialog: Zugang
   ueber Faehigkeit/Merkmal/Kraft mit passender system.reference (TRAD_*
   Keys) ODER Segen „Verbotenes Wissen <Tradition>“ (brewing.js). Die
   4 Traditionen sind die Alchemie-relevanten aus Rudolfs Vault-
   Zuordnung (Hexenwissen/Zauberei/Symbolismus/Theurgie). */
/* Traditionen v1 (03.11., Rudolfs Vorgabe Konzeptrunde 1): Alchimie wird
   nicht mehr auf die vier klassischen Brau-Traditionen beschränkt, sondern
   auf ALLE 8 Traditionen erweitert (auch ohne bestehende Elixiere-Rezepte).
   Labels künftig aus dem gemeinsamen TRADITION.*-Kanonik (tradition.js nutzt
   dieselben Keys); die alten REZEPTUR.TRADITION_*-Keys bleiben als
   Altbestand ungenutzt stehen. Das Blatt rendert nur bekannte Traditionen
   (traditionsKnown-Setting, siehe tradition.js). */
SYMBAROUM.REZEPTUR_TRADITION_SELECTION = {
  "": {
    id: "",
    label: "TRADITION.NONE",
  },
  witchcraft: {
    id: "witchcraft",
    label: "TRADITION.WITCHCRAFT",
  },
  sorcery: {
    id: "sorcery",
    label: "TRADITION.SORCERY",
  },
  symbolism: {
    id: "symbolism",
    label: "TRADITION.SYMBOLISM",
  },
  theurgy: {
    id: "theurgy",
    label: "TRADITION.THEURGY",
  },
  blessings: {
    id: "blessings",
    label: "TRADITION.BLESSINGS",
  },
  staffmagic: {
    id: "staffmagic",
    label: "TRADITION.STAFFMAGIC",
  },
  trollsinging: {
    id: "trollsinging",
    label: "TRADITION.TROLLSINGING",
  },
  wizardry: {
    id: "wizardry",
    label: "TRADITION.WIZARDRY",
  },
};

/* Brauen v1: Besitz-Stand einer Rezeptur - BEIDE Werte sind braubar
   (Rudolfs Entscheidung: gebundene Rezepturen bedeinen das Lehen/den
   Orden, nicht den Einzelnen); owned/bound steuert nur die Fabel. */
SYMBAROUM.REZEPTUR_OWNERSHIP_SELECTION = {
  owned: {
    id: "owned",
    label: "REZEPTUR.OWNED",
  },
  bound: {
    id: "bound",
    label: "REZEPTUR.BOUND",
  },
};

/* Brauen v1: Kulturkreis (system.culture, mechanisch INERT - reine Fabel-
   Angabe, keine Automatik wertet ihn aus). */
SYMBAROUM.REZEPTUR_CULTURE_SELECTION = {
  "": {
    id: "",
    label: "REZEPTUR.CULTURE_NONE",
  },
  zunft: {
    id: "zunft",
    label: "REZEPTUR.CULTURE_ZUNFT",
  },
  hexe: {
    id: "hexe",
    label: "REZEPTUR.CULTURE_HEXE",
  },
  goblin: {
    id: "goblin",
    label: "REZEPTUR.CULTURE_GOBLIN",
  },
  elf: {
    id: "elf",
    label: "REZEPTUR.CULTURE_ELF",
  },
  troll: {
    id: "troll",
    label: "REZEPTUR.CULTURE_TROLL",
  },
};

/* Brauen v1: Herkunft der Rezeptur (system.origin, rein beschreibend -
   das Startpaket des Rezeptur-Generators setzt z.B. 'gift'). */
SYMBAROUM.REZEPTUR_ORIGIN_SELECTION = {
  "": {
    id: "",
    label: "REZEPTUR.ORIGIN_NONE",
  },
  purchased: {
    id: "purchased",
    label: "REZEPTUR.ORIGIN_PURCHASED",
  },
  gift: {
    id: "gift",
    label: "REZEPTUR.ORIGIN_GIFT",
  },
  inheritance: {
    id: "inheritance",
    label: "REZEPTUR.ORIGIN_INHERITANCE",
  },
  reward: {
    id: "reward",
    label: "REZEPTUR.ORIGIN_REWARD",
  },
  reverseEngineered: {
    id: "reverseEngineered",
    label: "REZEPTUR.ORIGIN_REVERSE",
  },
  invented: {
    id: "invented",
    label: "REZEPTUR.ORIGIN_INVENTED",
  },
};

/* Elixiere v1.6 (Rudolfs Antidot-Modell): das v1.5-Gift-Grad-Modell (Stufen-
   Tabelle + Formel-Rueckschlag) ist ENTFALLEN - der Rundenschaden eines
   Gifts wird bei der Anwendung EINMAL gewuerfelt und bleibt konstant
   (dot.fixedDamage); das Antidot senkt diesen Festwert um 2 Punkte je
   Antidotstufe (Ausfuehrung im GM-Apply-Pfad hooks.js, Metadaten in
   flagData.conditionData.poison { damage, formula, rounds, roundsFormula }). */

/* Monstermerkmale-Baustein 0 (Rudolfs Freigabe 24.11.2026): ZENTRALE
   SC/NSC-KONVENTION - "SC wuerfeln, NSC bekommen halbe Wuerfelseiten
   als Festwert" (1d4<->2, 1d6<->3, 1d8<->4, 1d10<->5, 1d12<->6).
   Die Konvention war bisher an drei Stellen unabhaengig implementiert:
   actor.js Anzeige-/Wurfpfad (diceSides/2), die Gift-Tabelle
   POISON_GRADE_NPC_DAMAGE und die A35-Regeneration (wuorfelte auch
   bei NSC). Ab Baustein 0 ist DIESE Block der eine Ursprungsort:
   bestehende Muster rufen die Helfer, und jede kuenftige
   Automatisierung (Monstermerkmale-Pakete 1-5) nutzt die Helfer statt
   eigener Umrechnungen. NSC-Literale in Sonderwegen (Feuerschutz
   3/5, NSC-Merkmalsschaeden) sind Adoptionskandidaten der MM-Pakete. */
SYMBAROUM.npcFixedFromSides = function (diceSides) {
	return Math.max(0, Math.round(diceSides / 2));
};
/* Formel-Variante: "1d8" -> 4; nichts Gefundenes -> 0. */
SYMBAROUM.npcFixedFromDice = function (formula) {
	const m = String(formula ?? "").match(/d\s*(\d+)/i);
	return m ? SYMBAROUM.npcFixedFromSides(parseInt(m[1], 10)) : 0;
};
/* SC/NSC-Gate fuer Dot-Bloecke (Muster A35-Regeneration, Gift-Engine):
   SC behalten die Wuerfel-Formel (der Tick wuerfelt je Runde); NSC
   bekommen den Festwert als dot.fixedDamage (der Tick uebernimmt ihn
   ohne Wurf - Elixiere-v1.6-Festwertmodell der A28-Engine). */
SYMBAROUM.dotDiceOrNpcFixed = function (isPlayer, formula) {
	const f = String(formula ?? "").trim();
	if (isPlayer) return { formula: f };
	const fixed = SYMBAROUM.npcFixedFromDice(f);
	return { formula: String(fixed), fixedDamage: fixed };
};

/* Gift v1 (Rudolfs Freigabe 08.11.2026): Stufenmodelle der Gift-Engine.
   B2: Der Rundenschaden ist gradabhaengig - PCs (bzw. Monster als Opfer)
   wuerfeln je Schadensstufe 1d4/1d6/1d8, NPC-Angreifer nutzen den fixen
   Spiegelwert ceil(Wuerfel/2) = 2/3/4 (Muster healing()); der einmal
   gewuerfelte Wert bleibt v1.6-konstant ueber die Laufzeit, Antidot
   -2/Stufe unberuehrt. B5: Das Merkmal Giftig nutzt FESTE RAW-Werte je
   Stufe (Runden 2/3/4, Schaden 2/3/4) statt der Grad-Wuerfel. B1:
   Giftresistent senkt NUR DEN SCHADEN um eine Stufe (Dauer unberuehrt),
   ein schwaches Gift wird neutralisiert (Rudolfs Floor, analog Antidot).
   B3-Meister: Gift zaehlt eine Stufe hoeher (Schaden UND Dauer), ein
   bereits starkes Gift gibt stattdessen Gunst auf die Giftprobe. */
SYMBAROUM.POISON_GRADE_DAMAGE = { 1: "1d4", 2: "1d6", 3: "1d8" };
/* Baustein 0: NPC-Spiegelwerte der Grad-Wuerfel ABGELEITET aus
   POISON_GRADE_DAMAGE ueber die zentrale Konvention (ergibt wie zuvor
   die gepflegte Tabelle 2/3/4). POISONOUS_FIXED_DAMAGE/ROUNDS bleiben
   UNANGETASTET UND UNABGELEITET: B5 sind feste RAW-Werte des Merkmal
   Giftig je Stufe, KEINE Wuerfel-Spiegelung (die Wertgleichheit mit
   der NPC-Tabelle ist Koinzidenz, keine Quelle). */
SYMBAROUM.POISON_GRADE_NPC_DAMAGE = Object.fromEntries(
	Object.entries(SYMBAROUM.POISON_GRADE_DAMAGE).map(([grade, dice]) => [grade, SYMBAROUM.npcFixedFromDice(dice)])
);
SYMBAROUM.POISONOUS_FIXED_ROUNDS = { 1: 2, 2: 3, 3: 4 };
SYMBAROUM.POISONOUS_FIXED_DAMAGE = { 1: 2, 2: 3, 3: 4 };
/* MM-Paket 1 v1.1 (Rudolfs Testrunde, Antwort auf Bewertungsfrage 2):
   TRAGEND sind jetzt die WUERFEL-Formeln der Saeure-Merkmale je Stufe
   (Novize 1d6, Adept 1d8, Meister 1d10). Ist der MERKMALSTRAEGER ein SC,
   wuerfelt der A28-Tick sie je Runde (dotDiceOrNpcFixed); fuer NSC-
   Traeger leitet npcFixedFromDice den Festwert 3/4/5 ab = exakt die
   flachen RAW-Werte der Vault-Notizen "Säure-Angriff.md"/"Säureblut.md"
   (Novize 3 Runden à 3, Adept 4 à 4, Meister 5 à 5). Runden wie bisher
   fest (MM1_ACID_ROUNDS). Ableitungs-Muster POISON_GRADE_NPC_DAMAGE
   (Baustein 0). */
SYMBAROUM.MM1_ACID_ROUNDS = { 1: 3, 2: 4, 3: 5 };
SYMBAROUM.MM1_ACID_DICE = { 1: "1d6", 2: "1d8", 3: "1d10" };
SYMBAROUM.MM1_ACID_DAMAGE = Object.fromEntries(
	Object.entries(SYMBAROUM.MM1_ACID_DICE).map(([lvl, dice]) => [lvl, SYMBAROUM.npcFixedFromDice(dice)])
);
/* MM-Paket 2 v1 „Festhalten & Kampf-Kontrolle" (Rudolfs Baufreigabe
   24.11.2026, Konzept Rev. 2 + Gestaltwandel-Erweiterung): zentrale
   RAW-Werte-Tabellen. MM2_EMBRACE_DOT = Erdrückende Umarmung Griff-
   Schaden je Stufe (Novize 2, Adept 3, Meister 4, ignoriert Rüstung
   nativ über den A28-Festwert-Pfad). MM2_RAMPAGE_DAMAGE = Rammen-
   Grundschaden je Stufe (Rüstung schützt wie immer; +2 je Robust-
   Stufe addiert die Engine). MM2_BELLY_DOT = Bauch-Schaden je Zug
   bei Verschlingen (ignoriert Rüstung, RAW 2). MM2_WEB_* = Netz-
   Dualmodell (Konzept Runde 3, Teil B, Commit 2): Zone mit
   Verfangen-Probe + Netz-Geschosse Munitionssystem. MM2_WEB_SHOTS_PER_
   LEVEL = verfügbare Netz-Geschosse je Merkmalsstufe.
   B1 „Kampftab & Netz" (Rudolfs Freigabe 26.11.2026, R4-13-ENTSCHEI-
   DUNG §11.6 M1-Probenmodell): Index = getActorAbilityLevel-Stufe,
   korrigierte Tabelle [0, 0, 1, 3] - der v2.0-Stand [0, 1, 3] gab dem
   Novizen 1 und dem Adepten 3 Geschosse (v2.0-Befund 17); der Novize
   hat ueber das Kanonik-Zeilen-Gate (rowFromLevel) zusaetzlich GAR
   KEINE Waffenzeile, seine Zone platziert die Netz-Kachel.
   MM2_WEB_ZONE_RADIUS_CELLS = Standard-Radius der Netzzone in
   Zellen; die SL kann die platzierte Region frei skalieren.
   MM2_FALL_* =
   Fallschaden-Baustein (GRW „Schaden durch einen Sturz": gelungene
   [Gewandtheit]-Probe −3 Meter, weicher Untergrund −5 Meter, Rüstung
   schützt wie immer über mathDamageProt). MM2_ROBUST_BONUS_PER_LEVEL
   = Robust ±2 je Stufe beidseitig (Rammen/Zerstörer/Verschlingen). */
SYMBAROUM.MM2_EMBRACE_DOT = { 1: 2, 2: 3, 3: 4 };
SYMBAROUM.MM2_RAMPAGE_DAMAGE = { 1: 2, 2: 3, 3: 4 };
SYMBAROUM.MM2_BELLY_DOT = 2;
SYMBAROUM.MM2_WEB_SHOTS_PER_LEVEL = [0, 0, 1, 3];
SYMBAROUM.MM2_WEB_ZONE_RADIUS_CELLS = 2;
SYMBAROUM.MM2_FALL_PROBE_REDUCE = 3;
SYMBAROUM.MM2_FALL_SOFT_REDUCE = 5;
/* MM-PAKET 3 „FLAECHEN & AUREN“ (Rudolfs Freigabe 09.12.2026, MCX/GRW/
   WoW/TWH, Vault-Notizen „Schaedliche Aura“, „Grabeskaelte“, „Toedlicher
   Atem“, „Feueratem“): MM3_AURA_DAMAGE = Schaedliche-Aura-Schaden je
   Runde nach Stufe (Index = Stufe, Ruestung ignoriert, RAW 2/3/4).
   MM3_GRAVE_COLD_DAMAGE = Grabeskaelte-Adept-Zusaatzschaden je Runde
   (Ruestung ignoriert, RAW 2). MM3_DEADLY_BREATH / MM3_FIRE_BREATH =
   Atem-Schaden je Probeausgang (RAW: Toedlicher Atem Ziel-Probe
   [GE<-PR], Erfolg 3 / Fehlschlag 6; Feueratem Kreatur-Probe
   [PR<-GE], Erfolg 6 / Fehlschlag 3; Ruestung schuetzt wie immer).
   MM3_FIRE_CONE_FIELDS = Feuerwolke-Reichweite des Feueratem-Meisters
   (Rudolfs Vorgabe 20 Felder, Kegel 60 Grad Standard-Core-Winkel).
   MM3_DAMAGE_FORMS = Schadensform-Auswahl am Merkmals-Item (Schaedliche
   Aura + Toedlicher Atem, RAW „Feuer/Kaelte/Saeure/Blitz“; Feuer
   markiert damageType.fire fuer Feuergeschmiedet/Feuerseele). */
SYMBAROUM.MM3_AURA_DAMAGE = { 1: 2, 2: 3, 3: 4 };
SYMBAROUM.MM3_GRAVE_COLD_DAMAGE = 2;
SYMBAROUM.MM3_DEADLY_BREATH = { success: 3, fail: 6 };
SYMBAROUM.MM3_FIRE_BREATH = { success: 6, fail: 3 };
SYMBAROUM.MM3_FIRE_CONE_FIELDS = 20;
SYMBAROUM.MM3_DAMAGE_FORMS = ["none", "fire", "cold", "acid", "lightning"];

/* MM-PAKET 4 „TOD & REAKTION“ (Rudolfs Bau-Freigabe 10.12.2026,
   Auswahlrunde F1-F10 festgezogen): MM4_DEATH_RADIUS_FIELDS =
   Nahkampfreichweite des Todeskampfs (1 Feld um die Kreatur mit dem
   Merkmal, Chebyshev-Konvention der Token-Zentren gegen 1,5 Zellen,
   Muster thornCloakInMeleeRange; steht dort niemand, verpufft das
   Merkmal). MM4_BLOODLUST_DRAIN = Zaehigkeits-Abzug je Runde
   ruestungslos (Novize/Adept 2, Meister 3; Heiltransfer ab Adept in
   gleicher Hoehe, Meister heilt ebenso). MM4_AVENGER_COUNT =
   Raecher-Wesen je Stufe (nur Anzeige, SL-Sache). */
SYMBAROUM.MM4_DEATH_RADIUS_FIELDS = 1.5;
SYMBAROUM.MM4_BLOODLUST_DRAIN = { 1: 2, 2: 2, 3: 3 };
SYMBAROUM.MM4_AVENGER_COUNT = { 1: 1, 2: 2, 3: 3 };
/* MM-PAKET 5 "MENTAL" v1 (Rudolfs Bau-Freigabe 11.12.2026, F1/F2):
   ENTHRALL_ZONE_FIELDS = Kreiszone des Fesseln-Adept/Meister um die
   Kreatur (20 Felder, deckt die meisten Battlemaps ab);
   TERRIFY_RADIUS_FIELDS = "alle in der Naehe" beim Verängstigen-
   Adept/Meister (angrenzende Felder, 1,5 Felder ab Token-Zentrum wie
   Aura/Grabeskaelte/Todeskampf; spaeter auf Szenen-Masse umstellbar). */
SYMBAROUM.ENTHRALL_ZONE_FIELDS = 20;
SYMBAROUM.TERRIFY_RADIUS_FIELDS = 1.5;
/* MASTER-BIND-MODELL Runde 1 (Rudolfs Baufreigabe 29.11.2026,
   4-Entscheidungs-Runde + Quellen-Suffix-Entscheidung): zentrale
   Quellen-Registry des Fessel-Rahmens, analog zum Master-Zonen-Rahmen
   als Andockpunkt fuer JEDE Fessel-Quelle (Bestehende docken per
   Registry-Eintrag an, ihr Verhaltenscode bleibt unberuehrt - Staffelung:
   Erdfessel/Schlingranken in der Folgerunde). Felder je Quelle:
   conditionId = Foundry-Condition-Symbol (bind; Schlingranken behalten
   ihr RAW-eigenes Symbol, Anbindung spaeter), labelKey = i18n-Katalog-
   Label (Fallback fuer den Quellen-Suffix im Condition-Namen, actor.js
   addCondition: "Gebunden (Netz)" - Hover und Effekte-Panel zeigen die
   Quelle; ein flagData.mm2Bind.sourceLabel am Apply gewinnt, z.B. der
   Waffenname bei der Qualitaet Fangend), rhythm = "action" (Befreiung
   kostet Kampfaktion, der Angreifer haelt per Neu-Probe) oder "round"
   (Fluchtprobe je Maintain-/Opfer-Runde), liberateRoller = "victim"
   (Opfer wuerfelt die Befreiungsprobe) oder "attacker" (Angreifer
   wuerfelt die Halte-Probe neu - RAW Fangend [Praezision<-Gewandtheit]),
   holdAttack/holdDefense = Proben-Attribute des angreiferseitigen
   Haltens (nur liberateRoller "attacker"). devoured traegt KEIN
   mm2Liberate (Verschlingen loest ueber den GM-Rundendialog) - der
   Eintrag dient nur dem Quellen-Suffix. */
SYMBAROUM.bindSources = {
  embrace: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.CRUSHINGEMBRACE",
    rhythm: "action",
    liberateRoller: "victim",
  },
  web: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.WEB",
    rhythm: "round",
    liberateRoller: "victim",
  },
  /* MM-2a Commit 2 (Rudolfs Bau-Freigabe 05.12.2026, RAW Wurzelwand
     Meister): Opfer rollt die Befreiungs-[ST<-ST]-Probe selbst
     (liberateRoller "victim", Netz-Muster), Karte je Runde; die Wand
     endet (zerstoert/verschoben) = Fessel loest automatisch
     (rootwall.js releaseRootwallBinds). */
  rootwall: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.ROOTWALL",
    rhythm: "round",
    liberateRoller: "victim",
  },
  claws: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.PREHENSILECLAWS",
    rhythm: "action",
    liberateRoller: "victim",
  },
  /* Effekte-Tab v1.6.1 (Rudolfs Baufreigabe 01.12.2026, Sammel-Fix
     nach der v1.6-Testrunde, Wunsch (a) Meister-Quelle): clawsMaster
     dockt an - der Meister-Bind kennt KEINE Befreiungsprobe (nur
     Loslassen/Tod loest), daher OHNE liberateRoller und ohne
     dockedMaintain; der Eintrag dient allein dem Quellen-Suffix am
     Meister-Chip ("Gebunden (Greifklauen)", actor.js addCondition
     Registry-Fallback; mm2BindDockFlag greift bewusst nicht, sie
     laeuft nur fuer dockedMaintain-Quellen). */
  clawsMaster: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.PREHENSILECLAWS",
    rhythm: "action",
  },
  devoured: {
    conditionId: "bind",
    labelKey: "TRAIT_LABEL.DEVOUR",
    rhythm: "round",
    liberateRoller: "victim",
  },
  fangend: {
    conditionId: "bind",
    labelKey: "QUALITY.ENSNARING",
    rhythm: "action",
    liberateRoller: "attacker",
    holdAttack: "precise",
    holdDefense: "quick",
  },
  /* MASTER-BIND v1.5 (Rudolfs Baufreigabe 30.11.2026): Schlingranken und
     Erdfessel docken an - REINE ANDOCKUNG (Rudolfs Entscheidung: die RAW-
     getreue Befreiung bleibt in der Maintain-Kette, A23/A25 unberuehrt),
     rhythm "round" wie im urspruenglichen R1-Registry-Design vorgesehen.
     dockedMaintain markiert die Maintain-Kraft, deren frische Anwendungen
     Quellen-Daten (mm2Bind) bekommen; der Suffix nennt die KONKRETE Quelle
     (Zauberername, Rudolfs Suffix-Entscheidung nach Fangend-Muster), das
     Registry-Label bleibt Fallback. Schlingranken behaelt die EIGENE
     Condition (entanglingvines), Erdfessel setzt wie bisher bind. */
  entanglingvines: {
    conditionId: "entanglingvines",
    labelKey: "POWER_LABEL.ENTANGLING_VINES",
    rhythm: "round",
    liberateRoller: "victim",
    dockedMaintain: true,
  },
  earthbinding: {
    conditionId: "bind",
    labelKey: "POWER_LABEL.EARTH_BINDING",
    rhythm: "round",
    liberateRoller: "victim",
    dockedMaintain: true,
  },
};
/* MM-Paket 2 v1.2 Cross-Flag-Waffen (Konzept Runde 3, Teil A - Commit 1,
   Rudolfs Freigabe 25.11.2026): Merkmale als ADDITIVE Waffen. Die
   Referenzen erscheinen als eigene Waffenzeilen im Standard-Waffenablauf
   (actor.js _getWeapons/_evaluateWeapons - derselbe Eintrittspunkt wie jede
   Waffe, D1-Lernweis: KEIN system.isWeapon-Flip, Cross-Items bleiben
   trait-Typ); die Rider laufen automatisch an der Waffen-Referenz
   (item.js mm2AttackerTraits), Kachel-Klick und Waffenzeile oeffnen
   dieselben Dialoge. GM-editierbar je Merkmals-Item auf dem modernen
   Blatt (system.baseDamage/attribute, leer = diese Kanonik-Defaults):
   - Greifzunge (stufenlos, Bola-Form): Fernkampf, "speziell" OHNE
     Wurfschaden, Rider = Zugprobe + adjacent-Heranziehen.
   - Greifklauen: Nahkampf-Klauen, Schaden aus der unbewaffneten Waffe
     inkl. Natuerliche-Waffe-Staffelung, Serie 2 Angriffe, Packel-Rider
     je Stufe.
   - Giftspucke: Fernkampf-Spucke, "speziell" ohne Wurfschaden - das
     Gift wirkt allein (Gift-Engine am Treffer).
   - Knochengeschoss: Wurfwaffe, Schaden nach Natuerliche-Waffe-Stufe
     (1W6 + 2 Wuerfelseiten je Stufe, max 1W12), ab Adept 2 Projektile,
     Meister +1W4 Bonus (Kalibrierung) + Korruptionsangriff/Giftig-Rider
     je Stufe des korrespondierenden Merkmals. */
SYMBAROUM.CROSS_WEAPON_TRAITS = {
  /* B1 „Kampftab & Netz" (R4-13-ENTSCHEIDUNG §11.6, M1-Probenmodell):
     NETZ-GESCHOSSE laufen ueber die WAFFENZEILE dieser Cross-Waffe:
     rowFromLevel 2 = Zeile erst ab ADEPT (Novize ohne Zeile - die
     Netz-KACHEL platziert dafuer die Zone), numAttacks 3 ab
     numAttacksFromLevel 3 = MEISTER feuert 3 (Adept 1). Feuern
     loest KEINEN enhancedAttackRoll aus, sondern je markiertem Ziel
     die RAW-genaue [GE<-SF]-AUSWEICHPROBE DES OPFERS (actor.js
     rollWeapon-Router -> item.js mm2WebShotsFlow: SC-Anfragekarte
     kind 'mm2web', NSC inline + GM-Karte, Misslingen = verfangen
     ueber mm2WebEntangleGmActions); Munition je Geschoss ueber
     MM2_WEB_SHOTS_PER_LEVEL + MASTER_SPENT. noDamage wie
     Giftspucke („speziell"-Zeile); isDistance/isMelee sind reine
     Dokumentation - ohne Angriffswurf entfaellt auch das Parier-
     Problem des v2.0-Geschoss-Ansatzes (Befund 7a). */
  web: { attribute: "accurate", isMelee: false, isDistance: true, noDamage: true, numAttacks: 3, numAttacksFromLevel: 3, rowFromLevel: 2, probeShots: true },
  /* B1.1 (Rudolfs Testrunde, Punkt-18-Rahmen): Der Zungen-Angriff
     zaehlt RAW (MCX) als BISS - der Schaden haengt damit von der Stufe
     des Merkmals 'Natuerliche Waffe' ab (Vault-Steckbrief: 3/4/5
     Schadenspunkte je Novize/Adept/Meister). naturalWeaponSides statt
     noDamage (Knochengeschoss-Praezedenz: Stufe 0-3 -> 1W6/1W8/1W10/
     1W12); eine am Merkmals-Item eingetragene GM-Schadensformel
     gewinnt weiterhin (actor.js _evaluateWeapons). Der Zug-Rider
     (Robust-Vorteil + [ST<-ST] + Heranziehen) bleibt unberuehrt. */
  grapplingtongue: { attribute: "accurate", isMelee: false, isDistance: true, naturalWeaponSides: true, numAttacks: 1 },
  prehensileclaws: { attribute: "quick", isMelee: true, isDistance: false, damageFromUnarmed: true, numAttacks: 2 },
  poisonspit: { attribute: "accurate", isMelee: false, isDistance: true, noDamage: true, numAttacks: 1 },
  boneprojectile: { attribute: "accurate", isMelee: false, isDistance: true, naturalWeaponSides: true, numAttacks: 2, numAttacksFromLevel: 2 },
  /* "Natuerliche Waffe" v1 (Rudolfs Baufreigabe 29.11.2026, 6-Entschei-
     dungs-Runde): Das Merkmal legt seine eigene STUFENAUTOMATISCHE
     Merkmals-Waffenzeile an - RAW-Leiter 1W6/1W8/1W10 je Stufe 1/2/3
     (NSC-Festwerte 3/4/5 ueber npcFixedFromSides), GM-Formel am
     Merkmals-Item gewinnt als Override (actor.js _evaluateWeapons,
     baseDamageByLevel-Zweig). Der Bestandsautomat getItemModifier-
     Naturalweapon (item.js) ist dafuer in Ruhestand gegangen -
     Waffenlos bleibt nackt, keine Doppel-Kronen. weaponReference
     'unarmed' ist der Kanonik-Default des effektiven Waffenart-Feldes
     (SL-Pflege gewinnt, Auswertung isNaturalAttack in item.js);
     bewusst KEINE neue Waffenklasse - getWeaponClass laesst die Zeile
     klammerlos (Cross-Rezedenz), unarmed bleibt die Waffenart. */
  naturalweapon: { attribute: "accurate", isMelee: true, isDistance: false, baseDamageByLevel: { 1: "1d6", 2: "1d8", 3: "1d10" }, numAttacks: 1, rowFromLevel: 1, weaponReference: "unarmed" },
};
/* Knochengeschoss-Meister: Bonus-Schaden des einzelnen Projektils - die
   Vault-Notiz nennt "zusaetzlichen Schaden" ohne Formel: vorlaeufige
   Kalibrierung im Gunst-Muster (+1W4, NSC-Festwert 2), bis Rudolf den
   RAW-Wert liefert (bewertbar in der Testrunde). */
SYMBAROUM.MM2_BONE_MASTER_BONUS = { damageMod: "+1d4", damageModNPC: 2 };
/* MM-Paket 2 v1.1 (Rudolfs Nachtest 16/6): stufen-lose Merkmale -
   Referenzen OHNE aktivierte Stufe. Blatt-Chip zeigt dann "Merkmal"
   statt "nicht erlernt" (player.js) und das A13-Nutzungsgate
   (actor.js usePower) ist fuer diese Referenzen offen. Kompendium-
   Merkmale tragen teils hasLevels ohne aktivierte Stufe - die Liste
   ist die eine Kanonik-Stelle fuer kuenftige stufen-lose Merkmale. */
SYMBAROUM.LEVELLESS_TRAITS = ["grapplingtongue", "amphibian"];
SYMBAROUM.MM2_ROBUST_BONUS_PER_LEVEL = 2;
/* B2 „Ruestungs-Cross" (MM2, Konzept Runde 4 §3.7/R4-8): Kanonik der
   Merkmale mit Ruestungs-Wirkung - Gepanzert (armored) legt seine
   NATUERLICHE RUESTUNG als Signatur-Zeile an (SL pflegt das
   Grund-Schutz-Feld, NdM-Formel), Robust (robust) liefert einen
   RS-BONUS auf getragene/natuerliche Ruestungen (Bonus-Schutz-Feld).
   Das mode-Feld ist rein dokumentierend - die Maschine ist feldgetrieben
   (actor.js _getArmors/_applyCrossArmorBonuses): Ohne gepflegte Felder
   entsteht KEINE Zeile (Wert-Gate, Bestandsschutz). rowFromLevel wie
   bei den Cross-Waffen: gestufte Kanonik-Merkmale erst ab Novize 1.
   Kanonik-Oder-crossFlag (R4-8): Bestandswelten ohne Radio-Submit
   laufen ueber die Kanonik weiter; Rezepturen bleiben ausgeschlossen
   (R4-11, Praezedenz Waffen-Pfad). */
SYMBAROUM.CROSS_ARMOR_TRAITS = {
  /* B2 v2.1 (Rudolfs Kalibrierung 28.11., Testpunkt 4a): stufenautomatische
     Signatur - Gepanzert liefert ohne SL-gepflegtes Grund-Schutz-Feld
     automatisch die natürliche Rüstung nach Stufe. Progression aus dem
     Bestandsautomaten abgeleitet (getItemModifierArmored: DiceUpgrade
     4+2*(lvl-1) auf NoArmor/Skin = 1d4/1d6/1d8). Gepflegtes Feld gewinnt
     als SL-Override. Robust bleibt Bonus-only (kein Kanonik-Grund-Schutz). */
  armored: { mode: "signature", rowFromLevel: 1, baseProtectionByLevel: { 1: "1d4", 2: "1d6", 3: "1d8" } },
  robust: { mode: "bonus", rowFromLevel: 1 },
};
/* "Natuerliche Waffe" v1 (Loot-Filter, Rudolfs Entscheidung 6, finales
   Modell nach Rueckfragen): Koerpereigene Angriffe bleiben beim Geben
   (player.js Geben-Menue) und Pluendern (loot.js Claim + Loot-Pile) auf
   dem Traeger. Additives GM-Feld system.notLootable (Boolean, template-
   Default false, nur weapon/armor/trait; "true" als String gilt mit -
   data-dtype-Lernweis). KANONIK-VORKONFIGURATION (KANONIK VOR RADIO):
   gepflegtes true gewinnt, Kanonik-Fakten sind nicht abwaehlbar (Checkbox
   zeigt den EFFEKTIVEN Wert, ausgegraut wenn kanonisch erzwungen - keine
   B2-Anzeige-Luege). Kanonik-Zweige: (1) Cross-Merkmal-Referenzen
   (CROSS_WEAPON_TRAITS/CROSS_ARMOR_TRAITS) sind DEKLARATIV nicht lootbar
   (traits sind ohnehin nicht in GIVE_TYPES - der Wert dokumentiert die
   Absicht fuer kuenftige Flows), (2) nackte Standard-Waffen der Namens-
   kanonik (Waffenlos/Unarmed combat UND Natuerliche Waffe/Natural weapon,
   reference 'unarmed') gelten als koerpereigen; Kampfklaue & Co. (eigene
   Qualitaeten, APG-Gut) bleiben LOOTBAR (Bestandsschutz-Entscheidung).
   GIVE_TYPES selbst bleibt UNVERAENDERT - effectiveNotLootable ist die
   EINE Auswertung, die die drei Filterstellen aufrufen. */
SYMBAROUM.STANDARD_NATURAL_ATTACK_NAMES = ["Waffenlos", "Unarmed combat", "Natürliche Waffe", "Natural weapon"];
SYMBAROUM.isNotLootableCanonik = function (item) {
  if (!item) return false;
  const reference = String(item.system?.reference ?? "").trim();
  if (item.type === "trait") {
    return Boolean(SYMBAROUM.CROSS_WEAPON_TRAITS[reference] || SYMBAROUM.CROSS_ARMOR_TRAITS[reference]);
  }
  if (item.type === "weapon" && reference === "unarmed") {
    return SYMBAROUM.STANDARD_NATURAL_ATTACK_NAMES.includes(String(item.name ?? "").trim());
  }
  return false;
};
SYMBAROUM.effectiveNotLootable = function (item) {
  if (!item) return false;
  const flag = item.system?.notLootable;
  if (flag === true || flag === "true") return true;
  return SYMBAROUM.isNotLootableCanonik(item);
};
/* B1 im Beschichtungs-Pfad: Inventar-Dosen mit Standard-Formel werden um
   eine Wuerfelstufe gesenkt (1d8 -> 1d6 -> 1d4 -> neutralisiert); exotische
   SL-kalibrierte Formeln bleiben unberuehrt (dokumentierte Begrenzung). */
SYMBAROUM.POISON_COAT_STAIRS = { "1d8": "1d6", "1d6": "1d4", "1d4": null };

/* Auswahl der Waffen-Grundschaden-Wuerfel (Original-Bestand, beim Elixier-
   v1.0-Versand versehentlich verschluckter Header - Sammel-Fix 01.11.:
   diese Zeile restauriert, Eintraege 1d4..1d12 und Abschluss unveraendert). */
SYMBAROUM.WEAPON_DAMAGE_SELECTION = {
  "1d4": {
    id: "1d4",
    label: "1d4",
  },
  "1d6": {
    id: "1d6",
    label: "1d6",
  },
  "1d8": {
    id: "1d8",
    label: "1d8",
  },
  "1d10": {
    id: "1d10",
    label: "1d10",
  },
  "1d12": {
    id: "1d12",
    label: "1d12",
  },
};

/* ==================================================================
   S4-Paket „Tag/Reise/Ressourcen" (Rudolfs Freigabe „Baue es",
   07.11.2026): Konstanten der Reiseregeln — GMG-Tabelle 3.03a
   (Reisestrecke und -zeit), Tempo-/Gebiets-Listen für den
   Etappenrechner im Reisetag-Dialog. Wilde Davokar nutzt die Werte
   des Hellen (RAW-Tabelle kennt keine eigene Wilde-Spalte).
   ================================================================== */
// Gebiete: id = Kanonik für Distanz-Lookup (wilder → Werte von davokar)
SYMBAROUM.TRAVEL_TERRAIN = {
  ambria: { id: "ambria", label: "TRAVEL.TERRAIN_AMBRIA" },
  davokar: { id: "davokar", label: "TRAVEL.TERRAIN_DAVOKAR" },
  wild: { id: "wild", label: "TRAVEL.TERRAIN_WILD" },
  dark: { id: "dark", label: "TRAVEL.TERRAIN_DARK" },
};
// Distanz-Lookup des Hellen/Wilden Davokar (Terrain-Reihenfolge der
// Distanz-Objekte: ambria / davokar / dark — wild läuft über davokar)
SYMBAROUM.TRAVEL_TERRAIN_ORDER = ["ambria", "davokar", "dark"];
SYMBAROUM.TRAVEL_TERRAIN_DISTANCE_KEY = { ambria: "ambria", davokar: "davokar", wild: "davokar", dark: "dark" };
// Fortbewegung: Marsch oder Ritt (Ritt-Zeilen der vollen 3.03a,
// Rudolfs Runde-4-Entscheidung)
SYMBAROUM.TRAVEL_MODE = {
  march: { id: "march", label: "TRAVEL.MODE_MARCH" },
  ride: { id: "ride", label: "TRAVEL.MODE_RIDE" },
  // v1.1 (Rudolfs Testrunde): „Lager/Aufenthalt“ als eigene Mode —
  // 0 km, keine Marsch-Konsequenzen, natürliche Heilung erlaubt
  camp: { id: "camp", label: "TRAVEL.MODE_CAMP" },
};
// Tempo: Tages-/Gewalt-/Todesmarsch (dynamisch ein-/ausschaltbar im
// Reisetag-Dialog, Rudolfs Runde-2-Entscheidung); „camp“ ist die
// Pseudo-Tempo-Anzeige „Lager“ (distanceFor liefert dafür 0 km)
SYMBAROUM.TRAVEL_PACE = {
  day: { id: "day", label: "TRAVEL.PACE_DAY", rideLabel: "TRAVEL.PACE_RIDE_DAY" },
  forced: { id: "forced", label: "TRAVEL.PACE_FORCED", rideLabel: "TRAVEL.PACE_RIDE_FORCED" },
  death: { id: "death", label: "TRAVEL.PACE_DEATH", rideLabel: "TRAVEL.PACE_RIDE_DEATH" },
  camp: { id: "camp", label: "TRAVEL.PACE_CAMP", rideLabel: "TRAVEL.PACE_CAMP" },
};
SYMBAROUM.TRAVEL_PACE_ORDER = ["day", "forced", "death"];
// Tabelle 3.03a: km/Tag je Tempo × Gebiet (GRW/02.07)
SYMBAROUM.TRAVEL_DISTANCE = {
  march: {
    day: { ambria: 20, davokar: 20, dark: 10 },
    forced: { ambria: 40, davokar: 30, dark: 15 },
    death: { ambria: 60, davokar: 40, dark: 20 },
  },
  ride: {
    day: { ambria: 40, davokar: 30, dark: 10 },
    forced: { ambria: 60, davokar: 45, dark: 15 },
    death: { ambria: 70, davokar: 50, dark: 20 },
  },
};
// Flussfahrt-Option: Gebiet eine Stufe einfacher (ambria bleibt ambria)
SYMBAROUM.TRAVEL_RIVER_EASIER = { dark: "davokar", davokar: "ambria", wild: "davokar", ambria: "ambria" };
// Hunger-/Durst-Schwellen (GMG 02.07): 5 Tage ohne Nahrung, 10 Tage auf
// halber Ration, 3 Tage ohne Wasser
SYMBAROUM.TRAVEL_HUNGER_DAYS = 5;
SYMBAROUM.TRAVEL_RATION_DAYS = 10;
SYMBAROUM.TRAVEL_THIRST_DAYS = 3;

/* AoE Stufe 1 (Rudolfs Startsignal „Leg los“ 09.11.2026, Konzept: AOE-
   Analyserunde v5, alle Entscheidungen getroffen): Auswahl-Listen der
   Zonen-Konfiguration am Mystische-Kraft-Blatt (GM-only „Zone“-Tab).
   Stufe 1 = Template-Platzierung (Foundry-Region mit Core-Flag
   „MeasuredTemplate“) + Auto-Targeting, reine Felder-Rechnung
   (1 Feld = 2 Meter Kampfskala, unabhängig von der Szenenkalibrierung).
   Die Stufe-2/3-Felder trigger/action/duration stehen bereits im
   Datenmodell (system.areaZone, additives template.json-Template,
   A38-sicher), werden aber in Stufe 1 noch nicht ausgewertet. */
SYMBAROUM.AOE_SHAPE_SELECTION = {
  "": {
    id: "",
    label: "AOE.SHAPE_NONE",
  },
  circle: {
    id: "circle",
    label: "AOE.SHAPE_CIRCLE",
  },
  cone: {
    id: "cone",
    label: "AOE.SHAPE_CONE",
  },
  line: {
    id: "line",
    label: "AOE.SHAPE_LINE",
  },
  rectangle: {
    id: "rectangle",
    label: "AOE.SHAPE_RECT",
  },
  /* AoE-Rest Paket 1 (Flammenwand, Rudolfs Startsignal „Baue es“
     18.11.2026): native Ringform (RingShapeData, radius = Mittellinie,
     Bandbreiten je 0,5 Felder) - Flammenwand-Ring/Kuppel; generisch für
     jede Zone wählbar. */
  ring: {
    id: "ring",
    label: "AOE.SHAPE_RING",
  },
};

/* AoE v2.8 (Rudolfs Grundsatz-Festlegung 13.11. - RAW-Bewertung der
   Symbolik-Kräfte, "Manuell = Master"): diese fünf Referenzen sind
   SWEEP-KRAFT-ZONEN - die Zone ist reine ZIELWAHL-AUTOMATIK: Auslöse-
   Taste -> Kette bzw. unabhängige Proben über die Master-Automatik ->
   sofortiges Zonen-Ende (Bannsiegel-Präzedenz v2.7). Für sie sind
   Wirkungsmodus, Betreten-Trigger und Dauer außer Kraft (getZoneConfig
   erzwingt Augenblicklich/ohne Trigger); Zonen-Maintain-Runde, Be-
   tretens-Auslösung und Snapshot-Folgeproben entfallen damit von selbst
   (stillgelegt, nicht zurückgebaut - freie Zonen und andere Kraft-Zonen
   behalten die Dauerhaft-Maschinerie vollständig). Kein Krafttext dieser
   fünf koppelt ein Gebiet an die Wirkungsdauer - die Wirkungen laufen über
   die manuelle Maschinerik weiter (Ein-Runde über A34, Maintain über A23,
   bis-Heilung über Heilung/SL).
   v2.10 (Rudolfs Scope-Entscheidung, Gruppe B des Kraft-Zonen-Inventars):
   die ZWÖLF Kettenkräfte kommen als Sweep-Zonen hinzu - ihr Zonen-Batch
   läuft über die v2.3/v2.5-Kettenmechanik (zoneChainDone/zoneChainContinue,
   Stabgeschoss über die umgebaute chainResult), Novizen-Stufen degenerieren
   aufs Primärziel (Stufen-Dispatch bleibt wirksam), Maintain läuft danach
   über A29/A23. ERDSCHUSS bleibt bewusst außen vor (Rudolfs Entscheidung:
   manueller A32-Brocken-Flow, kein Zonen-Lift). Schweben ist der einzige
   freundlichen Sweep (Zone-Tab: Zielfilter "Verbündete"). */
SYMBAROUM.SWEEP_ZONE_POWERS = [
  /* v2.8 G7 (Rudolfs finale Konzeptrunde 21.11.): Die vier Symbol-
     kraefte (banishingseal, battlesymbol, blindingsymbol, markof-
     torment) sind aus der Sweep-Liste AUSGETRETEN - sie legen ab
     jetzt DAUERHAFTE Symbolzonen-Regionen an (SYMBOL_ZONE_POWERS
     unterhalb), Ausloesung nur bei Platzierung und Betreten,
     statt "wirkt einmal, endet sofort". */
  /* v2 (Rudolfs Freigabe 20.11.): drainingglyph ist aus der Sweep-Liste
     entfernt - die Glyphe legt kuenftig einen dauerhaften Zonen-Kreis an
     (placeGlyphZone, Radius aus dem Zonen-Tab, Default 1) und probt je
     Feind in der Region (F10); Regionstokens statt Sweep-Zielwahl. */
  /* v2.8 G7: markoftorment ist ebenfalls ausgetreten (siehe Listen-
     kopf oben). */
  /* v2.10 (Gruppe B): die zwölf Kettenkräfte - Zone = Zielwahl-Automatik
     für den Erstzauber-Sweep, Kette/Stufen/Maintain laufen über die
     bestehende Master-Automatik. */
  "anathema",
  "blackbolt",
  "blackbreath",
  "brimstonecascade",
  "confusion",
  "earthbinding",
  "entanglingvines",
  "levitate",
  "maltransformation",
  "mindthrow",
  "staffprojectile",
  "trueform",
  /* v2.12 (Gruppe C, Rudolfs Freigabe 15.11.): die beiden Sichtweiten-
     Sweeps - Prios' Brennglas (Adept+, A32 bereits gescriptet) und
     Fegefeuer (Adept+, purgatoryResult NEU). Zone = Zielwahl-Automatik
     für den Erstzauber-Sweep; die Sichtweite wird als platzierte Fläche
     dargestellt (Rudolfs Festlegung 13.11.: Sichtweite = 100 m = Extrem,
     Kreis um den Mystiker als RAW-nahe Abstraktion). Novizen-Stufen
     degenerieren aufs Primärziel (Stufen-Dispatch bleibt wirksam),
     Fegefeuer-Meister ist Reaktion und läuft über die Korruptions-
     Reaktion statt über eine Zone. */
  "priosburningglass",
  "purgatory",
];

/* AoE Stufe 1: Zielfilter des Auto-Targeting — 'all' = alle sichtbaren
   Token in der Fläche, 'enemies'/'allies' = Dispositions-Vergleich gegen
   den Wirker-Token (kleiner/groß-gleich der Wirker-Disposition; ohne
   Wirker-Token gilt die freundliche Standard-Perspektive der SL).
   v2.7 (Rudolfs Testrunde 7, P14): 'neutral' = nur neutrale Token,
   'notallied' = alles außer Verbündete (Feinde UND Neutrale). */
SYMBAROUM.AOE_TARGETING_SELECTION = {
  all: {
    id: "all",
    label: "AOE.TARGETING_ALL",
  },
  allies: {
    id: "allies",
    label: "AOE.TARGETING_ALLIES",
  },
  enemies: {
    id: "enemies",
    label: "AOE.TARGETING_ENEMIES",
  },
  neutral: {
    id: "neutral",
    label: "AOE.TARGETING_NEUTRAL",
  },
  notallied: {
    id: "notallied",
    label: "AOE.TARGETING_NOT_ALLIED",
  },
};

/* AoE-Rest Paket 1 (Sinn-Paket S1, 18.11.2026; v1.4 Rudolfs Festlegung
   19.11. nach Testrunde 7): GRUPPEN-DEFAULT des SINN-DROPDOWNS je Kraft-
   Referenz - EIN Sinn je Zone (die Core-Wall-Restriction kennt genau einen
   Typ pro Region). Alt-Items ohne das Dropdown-Feld (system.areaZone.sense)
   bzw. ohne die LEGACY-Checkboxen fallen auf diese Vorgabe zurück:
   Flammenwand -> Bewegung (die Wand blockiert Gänge, Rudolf bestätigt
   19.11.), Hymnen -> Schall („wirken nur auf Ziele, die sie hören können“),
   ALLE ANDEREN KRÄFTE -> SICHT (Rudolfs Standardfestlegung 19.11.; die
   Symbolik-Glyphen und Sweep-Kräfte liefen bereits auf Sicht). Freie Zonen:
   Default LEER, die SL wählt im Dialog. Die Fluss-Kräfte ohne Zonen-Tab
   (Auren, Meister-Reaktionen) nutzen feste Code-Defaults (Sicht) direkt an
   ihren Einsatzstellen, nicht diese Map. */
SYMBAROUM.AOE_SENSE_HYMN_DEFAULTS = ["sound"];
SYMBAROUM.AOE_SENSE_FLAMEWALL_DEFAULTS = ["move"];
SYMBAROUM.AOE_SENSE_POWER_DEFAULTS = ["sight"];
SYMBAROUM.getZoneSenseDefaults = function (reference) {
  const ref = String(reference ?? "").trim();
  if (ref === "flamewall") return [...SYMBAROUM.AOE_SENSE_FLAMEWALL_DEFAULTS];
  if (SYMBAROUM.HYMN_REFERENCES.includes(ref)) return [...SYMBAROUM.AOE_SENSE_HYMN_DEFAULTS];
  return [...SYMBAROUM.AOE_SENSE_POWER_DEFAULTS];
};

/* AoE v2 (Freigabe 2a+2b, 09.11.2026): Wirkungsmodus und Ausloese-Steuerung
   der dauerhaften Zone. Modus "instant" (Schlingranken-Muster: Wirkung
   entfaltet sich bei der Platzierung, Region verschwindet sofort) vs.
   "lasting" (Glyphe-Muster: Region bleibt, wirkt bei Ausloesung). Bei
   "lasting" entscheidet der Trigger: "enter" = automatische Ausloesung
   beim Betreten durch ein Zielgruppen-Token (Region-Script-Behavior,
   TOKEN_ENTER), "" = nur die Ausloese-Taste der Zonen-Karte; die Taste
   selbst gibt es im Modus "lasting" immer (Rudolfs Antwort zu Frage 1:
   "beides konfigurierbar"). */
SYMBAROUM.AOE_MODE_SELECTION = {
  instant: {
    id: "instant",
    label: "AOE.MODE_INSTANT",
  },
  lasting: {
    id: "lasting",
    label: "AOE.MODE_LASTING",
  },
};

SYMBAROUM.AOE_TRIGGER_SELECTION = {
  "": {
    id: "",
    label: "AOE.TRIGGER_MANUAL",
  },
  enter: {
    id: "enter",
    label: "AOE.TRIGGER_ENTER",
  },
};

/* AoE v2.1 (Rudolfs Testrunde-1-Entscheidung 2, 10.11.): Zielwahl -
   Ordnung der automatischen Zielauswahl einer Auslösung. 'marking'
   (Default) = Szenenreihenfolge; EIGENE Markierungen des Auslösers
   überschreiben Filter und Ordnung ohnehin (zuerst markiertes Ziel =
   Primärziel), 'nearest' = Zonennähe (vom Flächenzentrum nach außen),
   'scene' = Szenenreihenfolge. */
SYMBAROUM.AOE_TARGET_ORDER_SELECTION = {
  marking: {
    id: "marking",
    label: "AOE.ORDER_MARKING",
  },
  nearest: {
    id: "nearest",
    label: "AOE.ORDER_NEAREST",
  },
  scene: {
    id: "scene",
    label: "AOE.ORDER_SCENE",
  },
};

/* Hymnen-Paket v1, Baustein E (Rudolfs Entscheidungen 16.11.): Wirker-
   Ausschluss der Kraft-Zonen-Auto-Auswahl. 'never' (Default) entfernt
   den Wirker-Token aus der automatischen Zielauslesung (auch beim
   Zielfilter „Alle”), 'always' ERZWINGT ihn hinein (überschreibt den
   Dispositionsfilter). MANUELLE Markierungen des Auslösers gewinnen
   immer (v2.1-Filter-Bypass bleibt unberührt), freie Zonen (SL-
   Werkzeug) werden nie gefiltert. String-Select statt Boolean:
   später erweiterbar um weitere Optionen ohne Datenmigration. */
SYMBAROUM.AOE_INCLUDE_CASTER_SELECTION = {
  never: {
    id: "never",
    label: "AOE.INCLUDE_CASTER_NEVER",
  },
  always: {
    id: "always",
    label: "AOE.INCLUDE_CASTER_ALWAYS",
  },
};

/* Hymnen-Paket 1.1 (Rudolfs Testrunde 17.11., Befund „Tanzende Waffe“):
   Zonen-Aktivierung pro Kraft - „Ja“ (Default, Altbestand unverändert)
   lässt die Zonen-Maschinerie wie bisher laufen, „Nein“ deaktiviert
   die Zone dieser Kraft KOMPLETT: keine Form-Warnung, kein Ausführungs-
   dialog, keine Platzierung (Kraft wirkt wie ohne Zone). String-Select
   statt Boolean: Muster includeCaster, später erweiterbar. */
SYMBAROUM.AOE_ZONE_ACTIVE_SELECTION = {
  yes: {
    id: "yes",
    label: "AOE.ZONE_ACTIVE_YES",
  },
  no: {
    id: "no",
    label: "AOE.ZONE_ACTIVE_NO",
  },
};

/* Zutaten sammeln v1 (Rudolfs Freigabe 20.11.2026, Alchemie-Ökonomie —
   Baustein Sammeln): Bonus-Registry des Sammelns. JE anrechenbarer
   Fähigkeit summieren sich die Stufen (je perLevel), begrenzt durch
   GATHER_BONUS_CAP — Rudolfs expliziter Erweiterungswunsch: spätere
   Einträge (z. B. ein Segen „Buschwissen für Gebirge“) ergänzen NUR
   diese Liste. itemType 'ability' = Stufe über system.reference/
   getLevel (getActorAbilityLevel), 'boon' = Stufe über system.level
   (Buschwissen trägt seit APG DREI Stufen — Rudolfs Korrektur, kein
   flaches +1). Grüner Daumen bewusst NICHT drin (Zutaten sind nicht
   nur pflanzlich, Konzeptrunde 20.11.). */
SYMBAROUM.GATHER_BONUS_ABILITIES = [
  { reference: 'alchemy', itemType: 'ability', perLevel: 1 },
  { reference: 'bushcraft', itemType: 'boon', perLevel: 1 },
];
SYMBAROUM.GATHER_BONUS_CAP = 3;
