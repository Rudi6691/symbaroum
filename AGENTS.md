# AGENTS.md - Arbeitsregeln für den Symbaroum-V14-Fork

Diese Datei richtet sich an KI-Assistenten (und menschliche Mitwirkende), die
an diesem Fork arbeiten. Sie ist verbindlich; im Zweifel fragen statt bauen.

## 1. Projekt und Branch

- Fork: Rudi6691/symbaroum, Arbeitsbranch `v14` (Foundry VTT 14, Systemversion 40.1.x).
- Rudolf Schmidt ist Eigentümer und Einziger Committer: Er entscheidet über
  Regelinhalte und committed selbst. Kein Release-Bump der Systemversion ohne
  seine ausdrückliche Anweisung.
- Regelinhalt (Regelwerk-Umsetzungen) wird NUR nach Rudolfs expliziter
  Freigabe umgesetzt ("Baue es", "Leg los"). Eine Antwort in einer
  Auswahlrunde ist KEINE Freigabe. Eine Freigabe gilt für den vereinbarten
  Umfang, einmal.
- Arbeitsbaum und Lieferung (aktualisiert 11.12.2026, ersetzt die
  NUR-LESEND-Festlegung vom 29.11.2026): Der Arbeitsbaum des Forks
  (E:\Software\Foundry-VTT\Systeme\symbaroum) ist für Assistenten
  DIREKT EDITIERBAR, sobald der Ordner für die Sitzung autorisiert
  ist. Änderungen erfolgen als gezielte Einzel-Edits im freigegebenen
  Umfang; Zeilenenden und Indentierung der betroffenen Dateien sind zu
  erhalten. Rudolf bleibt Einziger Committer und prüft und committet
  selbst. Overlay-Zips über scripts/package_delivery.py nur noch auf
  ausdrückliche Anweisung Rudolfs (z. B. für externe Übergaben); die
  Overlay-Regeln in Abschnitt 5 bleiben für diesen Fall gültig.
- AGENTS.md ist VOR jedem Bau vollständig zu lesen; ergänzte Regeln
  gelten sofort, auch für das Paket, in dem sie ergänzt wurden.

## 2. Bewertungsrunden und rote Testpunkte

- Rote Testpunkte aus Rudolfs Testrunden sind BEWERTUNGSFRAGEN, keine
  Fehlerbehebungsaufträge: nie eigenmächtig "kaputt" Fixen, sondern
  analysieren, Optionen mit Trade-offs vorlegen und Rudolf entscheiden lassen.
- OFFENKUNDIGE Fehler im Bestandsbaum (Tippfehler-Keys, eindeutige Brüche
  ohne Regelinhalt) werden als Bewertungsfrage VOR dem Auslieferungs-
  Schnüren vorgelegt - nicht als Known-Gaps-Eintrag in der fertigen
  Lieferung. Nur echte Bewertungsrunden (regelinhaltlich, mehrere Optionen)
  laufen wie bisher nach der Lieferung. (Verabredung 27.11.2026, Testumgebung v1.1.)
- Läuft eine neue Validierung gegen den bestehenden Baum rot, ist das ein
  Befund fürs Auslieferungsdoc (mit Fundort, Wirkung und Vorschlag), kein
  Stillschweigen-Kandidat und kein eigenmächtiger Fix im selben Zug.
- SAMMEL-FIX (Rudolf, 31.10.2026): Hat eine Testrunde mehrere offene
  Punkte, werden erst ALLE analysiert und dann EIN Sammel-Fix
  vorgeschlagen, den Rudolf ausdrücklich freigibt. Auch Defekt- und
  Crash-Behebungen brauchen eine Freigabe (19.11.2026): zuerst Ursache
  und Fix-Design vorlegen.
- FRAGEN AN RUDOLF (28.11./02.12./05.12.2026): Offene Fragen klar und
  einzeln stellen, nie im Fließtext verstecken. Die Freigabe-Frage
  immer separat und als letzte stellen, nie mit anderen Fragen
  bündeln. Bewertungs- und Designfragen, die das Testbild verändern,
  VOR der Auslieferung klären; ins Auslieferungsdoc gehören nur
  Kalibrierungspunkte, keine Bewertungsfragen.
- ÜBERSCHNEIDUNGEN VOR DEM BAU (Rudolf, 05.12.2026): Überschneidungen
  eines neuen Features mit bestehenden Anzeigen und Mechaniken werden
  VOR dem Bau angesprochen (Bewertungsfrage), nie erst in der
  Testrunde.
- VERSTÄNDLICHE BENENNUNG (Rudolf, 02.12.2026): Kürzel wie "Punkt 12"
  oder "A29" nie allein verwenden, immer mit klarer Bezeichnung
  ("Punkt 12: Chips bei ausgeschalteten Reise-Regeln") - in Doc,
  Chat und Notizen.

## 3. Testumgebung (ab v1, 26.11.2026)

- Pipeline-Reihenfolge: `npm run validate` (statisch, sekundenschnell, nur
  Node-Builtins) VOR `npm test` (vitest-Unit-Suite). CI läuft beide.
- Neue Tests kommen als neue `tests/unit/*.spec.mjs` hinzu - die vitest-
  Konfiguration includes `tests/unit/` rekursiv, keine Config-Änderung nötig.
- Die Unit-Suite mockt die Foundry-Laufzeit in `tests/setup.mjs` (game, Hooks,
  ui, canvas, CONFIG, foundry.applications.api, globale Actor-/Item-Stubs).
  Zwei Reihenfolge-Regeln sind Lernweis-Kern und dürfen nicht umgestellt
  werden:
    1. `globalThis.Actor`/`globalThis.Item` MÜSSEN vor dem Import der
       Produktmodule stehen (mergeStackDrop prüft instanceof gegen den
       Global; Modul-Scope-Code referenziert game).
    2. `foundry.applications.api` muss VOR dem Import von stacking.js
       existieren, weil der Importzug (transitiv über container.js ->
       resources.js) modernSheetConfig.js lädt, das beim Import
       destrukturiert.
- i18n: de.json und en.json sind die Pflege-Sprachen des Forks (Parität ist
  ein Test). Community-Sprachen (es/fr/it/pt-BR/sv) werden nicht auf Parität
  geprüft.
- Nicht testen (Stand v1): keine Foundry-Lizenz, kein Netz, keine echte
  Foundry-Laufzeit. Was Foundry-Verhalten braucht, ist Phase 3 (Render-Smoke
  mit Playwright, lokal) - erst anfangen, wenn die definierten Auslöser
  dafür stehen.
- Testweltdaten sind Phase 2 (A3): bewusst NICHT in v1.

## 4. Foundry-Lernweise (Codestil betreffend)

- ApplicationV2-Buttons: `event.target.closest(...)` statt `currentTarget`.
- Neue .hbs-Partials in `preloadHandlebarsTemplates()` eintragen.
- Keine verschachtelten Handlebars-ifs im Attribut-Body; Booleans
  JS-seitig vorbereiten.
- template.json-Defaults füllen Altdaten nicht auf: Template-Fallback nutzen.
- Offene AppV2-Fenster: `foundry.applications.instances` (Map); `ui.windows`
  führt nur Legacy-V1-Fenster.
- AppV1-Header-Hooks wirken nicht auf ApplicationV2 (`_getHeaderControls`
  überschreiben statt hoffen).
- AppV2 ohne `scrollY`: Scroll-Retention selbst im `_onRender` handeln.
- CSS-Selektor-Hypothesen gegen die RENDERNDEN Regeln prüfen; nach zwei
  Fehlversuchen Catch-All `host > tag` in Betracht ziehen.
- Shared-Partials nie modern-spezifisch wrappen; Rail als direktes
  Root-Kind behalten.
- ZONEN NUTZEN CORE-FUNKTIONEN (Rudolf, 11.12.2026): Jede Zone baut auf
  den Foundry-Core-Region-Funktionen auf, statt eigener Geometrie-Logik.
  Auch beim Clipping: Der Flächen-Beschnitt läuft über die Core-Region-
  Restrictions (restriction {enabled, type} beschneidet jede Form an
  Wänden des Typs; strikter Core-Clip seit v1.4, Präzedenz Flammenwand
  19./20.11.2026 und Wurzelwand v2 11.12.2026). Eigene Clip-/
  Raytracing-Helfer nur, wenn der Core nachweislich nicht reicht, und
  dann mit Begründung im Code-Kommentar. Aktivierte Restrictions
  unterliegen REGEL 1 (Abschnitt 5: levels mit GENAU EINEM Level;
  angehängte Regionen erfüllen sie per Konstruktion).
- WIEDERVERWENDUNG VOR NEUBAU (Rudolf, 09.12.2026, aus seiner Meta-
  Frage der MM-3-Testrunde v1.1): Vor jedem Neubau zuerst die
  bestehenden Engines, Rezepte und Dialoge des Forks suchen und
  wiederverwenden - kanonische Anlaufstellen sind u. a. preDialog-
  Function-Muster und Dispatcher in item.js (Muster preDialogRootwall-
  Direct), das Brew-Menue-Rezept fuer gestapelte Dialog-Tasten (Quelle
  brewing.js, Kanonik aoe.js maybeZoneExecutionChoice: onRender mit
  footer flex-column, width 100% important, width 460), die Opfer-
  Sammlung _collectRegionTokens inklusive testInsideRegion-Fallback
  (aoe.js), Core-placeRegion mit onMove-Pin, symbDialog mit close-
  Event-Abfang sowie mathDamageProt als Schutz-Pipeline. Ein neuer
  Helfer/Dialog entsteht nur bei nachweislicher Luecke, mit Begrün-
  dung im Code-Kommentar und Verweis auf die geprueften Kandidaten.
  Vor der Umsetzung einer neuen Maschine: grep auf Existing-Pattern
  (z. B. 'preDialogFunction', 'onRender:', 'testInsideRegion') und
  Befund ins Auslieferungsdoc.
- FOUNDRY-CORE ZUERST (Rudolf, 11.12.2026; Dev-Instanz Foundry v14
  Build 371): Vor jeder neuen ALLGEMEINEN Funktion zuerst prüfen, ob
  der Foundry-Core sie schon bietet (Dokument-API, Regionen und Behaviors,
  ActiveEffects und Statuseffekte, Dialoge/ApplicationV2, Chat, Rolls,
  Zeit/Kalender, Token, Settings). Quelle ist der Core-Stand der
  Dev-Instanz (E:\Software\FoundryVTT-Dev, foundry.mjs) bzw. die
  offizielle v14-API-Doku, nicht das Gedächtnis. Jedes Konzept
  enthält im Abschnitt "Wiederverwendung" den Unterabschnitt
  "Foundry-Core": geprüfte Core-Funktionen mit Fundstelle
  (Klasse/Methode), ob sie passen (ja/teilweise/nein, mit Grund) und
  eine Empfehlung Core oder Eigenbau. Ob Core genutzt oder selbst
  gebaut wird, entscheidet Rudolf (Bewertungsfrage, VOR dem Bau).
  Ein Eigenbau trotz Core-Kandidat bekommt einen Code-Kommentar mit
  Begründung und Verweis auf die Entscheidung. Reihenfolge der
  Prüfung: Core vor Fork-Bausteinen (Katalog) vor Neubau. Bei einem
  Build-Wechsel der Dev-Instanz die Core-Release-Notes auf Breaking
  Changes und neue nutzbare Funktionen prüfen (Vault 50-Referenz/
  Tools & Versionen).
  Geltungsbereich (Rudolf, 11.12.2026), Prüfaufwand knapp halten:
  (1) "Allgemein" = wiederverwendbarer Baustein (Helfer, Dialog,
  Karte, Hook, Zeit-/Token-Logik, Datenmodell), NICHT reine
  Merkmalslogik eines Pakets. (2) Standard ist eine Kurzprüfung:
  1-3 Core-Kandidaten in 2-3 Zeilen; die volle Tabelle nur, wenn ein
  Kandidat ernsthaft passt. (3) Fixes fallen nie darunter;
  Erweiterungen vorhandener Funktionen nur, wenn sie eine Mechanik
  nachbauen, die Foundry erkennbar mitbringt (Zeit, Regionen,
  ActiveEffect-Dauer). Sonst im Doc nur "Core-Prüfung entfällt
  (Fix/Erweiterung)". Maßstab ist die offizielle Foundry-v14-API/Doku.
- WIEDERVERWENDUNGS-KATALOG UND PFLICHTABSCHNITT (Rudolf, 10.12.2026):
  Vor jedem Konzept den Katalog im Dev-Vault lesen (50-Referenz/
  Wiederverwendungs-Katalog). Jedes Konzept enthaelt einen Abschnitt
  "Wiederverwendung": genutzte Funktionen, Dialoge, Kartenmuster und
  i18n-Keys mit Fundstelle (Datei + Funktion bzw. Key) und fuer jedes
  NEUE Teil die Begruendung, warum nichts Vorhandenes passt. Ohne
  diesen Abschnitt kein "Baue es". Nach jedem Paket den Katalog
  nachfuehren (neue Bausteine eintragen, Fundstellen pruefen).
  `npm run validate` warnt (Checks 9/10, scripts/reuse-check.mjs) bei
  neuen i18n-Doppeltexten und neuen Funktionen, die einer vorhandenen
  stark aehneln; jede Warnung wird im Auslieferungsdoc aufgeloest
  (wiederverwendet oder begruendet). Erst danach, und nur bewusst, die
  Bestandsliste mit `npm run reuse:baseline` neu schreiben.
- TAKT-GEBER WIEDERVERWENDEN (Rudolf, 05./10.12.2026): Jede Runden-
  oder Intervall-Logik nutzt die bestehenden Takt-Geber statt einer
  neuen Uhr. Weltzeit-Runden laufen über `worldTimeRoundIndex`
  (script/common/travel.js, Setting `dotWorldTimeRoundMinutes`), kein
  neues Setting, kein eigenes floor-Modell, kein CONFIG.time.roundTime.
  DOPPEL-TAKT ist Standard: im Kampf der Kampftakt (updateCombat),
  außerhalb und nahtlos nach Kampfende der Weltzeit-Takt (Muster
  a28WorldTimeExpiry, Marke im Kampf still mitführen). Nur Kampftakt
  oder nur Weltzeit braucht Rudolfs ausdrückliche Entscheidung. Vor
  jeder neuen Maschine: grep auf 'worldTimeRoundIndex',
  'handleCorruptionDecay', 'handleNagendSweep', 'updateCombat',
  'updateWorldTime'. Details: Dev-Vault 50-Referenz/Takt-Geber und
  Zeitmaschinen.

## 5. Auslieferung

- Namensmuster: `Symbaroum-V14-{Schlagwort}-v{x.y}-*` (Overlay.zip,
  Installation.zip, Auslieferungsdoc).
- Bei Fixes aus Testrunden (Rudolf, 29.11.2026): JE Fix-Runde eine NEUE
  Paketversionsnummer (v{x.y} -> v{x.y+1}) und ein NEUER Overlay-Ordner
  mit Repo-Struktur je Version (ältere Overlays bleiben als Historie
  liegen, bestehende Overlay-Dateien werden nicht ersetzt). Die
  Auslieferungsdatei wird aktualisiert, und JE Version bekommt einen
  VOLLSTÄNDIGEN Rundblock im Doc ergänzt (Rudolfs Präzisierung
  08.12.2026): eigenen Commit-Vorschlag SOWIE eigenen nummerierten
  Testplan (Punkt 1 = F5-Neustart der Dev-Instanz) und numerisch
  passende Testergebnisse als markdown-Checkboxen hinter der
  Trennlinie (Rudolf committet je Version selbst).
- Overlay-Zip-Inhalt (Rudolf, 02.12.2026): Das Overlay-Zip enthaelt NUR
  die im jeweiligen Paket GEAENDERTEN Dateien, in Repo-Ordner-Struktur -
  nicht mehr das komplette Datei-Set der Serie. Gilt ab der Attribut-
  Anzeige v1.2 fuer alle kuenftigen Lieferungen.
- Overlay-Zip-Form (Rudolf, 02.12.2026, Ergaenzung): Das Overlay-Zip
  besteht NUR aus den zu aendernden Dateien in Repo-Ordner-Struktur -
  genau EIN Zip, EIN Form. Es enthaelt NICHT eine lose Sammlung der
  geaenderten Dateien und dann noch zusaetzlich ein Zip mit den Dateien
  in der Ordnerstruktur (keine Doppel-Verpackung, kein Gemisch aus
  Einzeldateien und Innen-Zip). Bis 01.12.2026 war das der Standard;
  die Abweichung vom 02.12. wird damit zurueckgenommen. Der Drive-
  Overlay-Ordner der Version spiegelt denselben Stand wie das Zip -
  die geaenderten Dateien in Repo-Struktur; ein zusaetzliches Zip liegt
  NICHT im Overlay-Ordner. Vereinfacht auch den Download.
- Auslieferungsdoc (Rudolf, 10./11.12.2026): liegt im Dev-Vault
  (D:\NextCloud\Vaults\Symbaroum-Dev) im Ordner 35-Testrunden, eine
  Datei je Paket nach `Symbaroum-V14-{Schlagwort}-v{x.y}-Auslieferung.md`,
  IMMER aus der Vorlage `35-Testrunden/_Vorlage Auslieferung und
  Testrunde.md`. Aufbau, Testplan-Form und Ergebnis-Format stehen NUR
  in der Vorlage (einzige Quelle). Commit-Vorschlag EN, einzeilig,
  höchstens 150 Zeichen; Testplan Punkt 1 = F5-Neustart. Vor dem
  Ablegen gegen die Vorlage prüfen: jeder Rundblock vollständig,
  Testpunkte und Ergebnis-Checkboxen gleich nummeriert. Ältere Docs
  bleiben auf Google Drive (Symbaroum-VTT).
- Regions-Anlagen mit aktivierter Restriction (REGEL 1, 05./11.12.2026):
  Jeder programmatische Region-Datensatz mit restriction.enabled = true
  MUSS ein levels-Feld mit GENAU EINEM Level zugewiesen bekommen -
  Foundry wirft sonst „A restricted Region must be included only in one
  Level" (das Region-Schema defaultet levels auf leer). Angehängte
  Regionen (attachment.token) übernehmen das Level des Tokens und
  erfüllen die Regel per Konstruktion. Statisch geprüft von
  scripts/validate.mjs (Check „REGEL 1"). Läuft der Check gegen
  Bestandscode rot, gilt Abschnitt 2 (Befund fürs Doc, kein
  eigenmächtiger Fix im selben Zug).
- Zips mit `python scripts/package_delivery.py --name ... --files ...`
  schnüren (git archive + Overlay, Hash-Tabellen, Roundtrip-Prüfung).
- Neue npm-Abhängigkeiten VOR dem Schnüren auf Peer-Dependency-Konflikte
  mit dem Bestandsbaum prüfen (Registry-Metadaten: peerDependencies,
  peerDependenciesMeta, engines). Lernweis v1.1: foundry-vtt-types (Beta)
  verlangt typescript ^5.4 als Peer, der Legacy-Stack pinnt ^4.0.5 - npm
  install brach mit ERESOLVE ab. Gefundene Konflikte vor der Lieferung
  lösen bzw. zur Bewertungsfrage machen, nicht dem Paket beilegen.
- Commit-Vorschlag nur VORSCHLAGEN: Rudolf committet selbst. Die
  package-lock.json aktualisiert Rudolf per `npm install` im selben Zug.
- Release (nur auf Rudolfs ausdrückliche Anweisung): Tag `V<version>`,
  Titel "Symbaroum <version> (Foundry V14)", Assets
  `symbaroum-v14-<version>.zip` + `system.json`, Release-Body kurz
  (Stichpunkt je Funktionsblock), ausführliche Bullets nur in
  Release_Notes.txt. Rudolf committet, taggt und veröffentlicht selbst.
  Ablauf und Prüfschritte: Dev-Vault 50-Referenz/Release-Ablauf.

## 6. UI-/Dialog-Konventionen
(verbindlich; jede Berührung eines Pakets löst die Absicherungspflicht aus)

- STEUERELEMENTE: Exklusive Wahl = Radio-Gruppe (vollständig sichtbar oder
  vollständig versteckt, nie teilweise; Vorbelegung nach RAW, d.h. der
  Stufe der Kraft entsprechend). Unabhängige Optionen = Checkbox. Keine
  gemischten Zeilen, keine unbeschrifteten Inputs. Jede sichtbare Zeile
  über i18n-Key (de+en).
- KANONIK VOR RADIO: Was RAW für eine Stufe festlegt (z.B. Serien-
  Vorbelegung ab Adept), bekommt KEIN wählbares Steuerelement — der Wert
  ist fix, nicht übersteuerbar.
- SICHTBARKEIT STATT UMBAU: Optionale Elemente werden über Bedingungen
  (Referenz, Stufe, Modus) ausgeblendet; der Dialogfluss wird nicht
  umgebaut oder ersetzt.
- ZIELKETTE: Wirkungen über mehrere Ziele laufen als EIN Kettendialogfluss
  in Reihenfolge der Zielauswahl, nie als parallele Einzelkarten. Das
  Abbruchverhalten (ganze Kette abbrechen oder Rest weiterführen) wird
  je Kraft passend zur Regelung festgelegt und in der Umsetzung
  dokumentiert.
- MASTER-RAHMEN (Kraft-Anwendung): Der Master-Rahmen ist der zentrale
  Dialogfluss zum Anwenden von Kräften — vom Auslösen über Zielauswahl
  und Optionsabfrage bis zur Würfelung und Chat-Karte. Neue
  Automatisierungen ergänzen ihre Felder/Radios als Schritte in DIESEM
  Fluss, statt eigene parallele Dialoge zu öffnen.
- KEINE BLATT-CHROME: Keine Cross-Radios auf Waffen-/Rüstungsblättern
  (MM2-Konzept §7.2); native Stats-Tabs genügen.
- ABSICHERUNG: Jede berührte Konvention bekommt beim ersten Kontakt einen
  Unit-Test (TDD), greifbare Regeln zusätzlich als statische Checks in
  scripts/validate.mjs. Konventionsbruch aus einer Testrunde = roter
  Testpunkt = Bewertungsfrage.

## 7. Struktur: Pakete, Kerne, Fassaden

(verbindlich; von Rudolf gebilligt in der Architektur-Runde nach MM-3 v1.4)

- NACH FUNKTION WIEDERVERWENDEN, NACH THEMA LIEFERN: Die Funktionsschicht
  (item.js, hooks.js, actor.js, roll.js, config.js) bleibt die Heimat der
  wiederverwendbaren Maschinen. Neue Pakete werden nach THEMEN geliefert:
  Ein Paket = ein eigener Block (mm3.js fuer MM-3, mm4.js fuer MM-4,
  mm5.js fuer MM-5), nicht verstreute Einzelaenderungen.
- MASCHINEN MITNEHMEN, NICHT KOPIEREN: Ein Paket, das bestehende Maschinen
  braucht (Schadenspipeline, Dialog-Rezepte, Zonengeruest), zieht die
  Funktionen aus item.js/aoe.js mit, statt sie zu duplizieren. In item.js
  bleiben duenne Dispatcher-Cases zurueck (Muster preDialogRootwall-
  Direct). Das gilt auch fuer aoe.js: Anpassungen nur bei Anlass.
- HOOKS INS PAKET: Neue Hook-Handler registriert das Paket in seiner
  eigenen Datei (registerMm3Hooks-Muster), hooks.js wird nicht
  planlos weiter aufgeblaehnt.
- KEIN TYPSPLIT: Aufteilung der Funktionsschicht nach Item-Typen
  (weapon.js, armor.js usw.) ist VERWORFEN. Waffe/Ruestung sind nur ein
  kleiner Teil der item.js-Logik; ein Typsplit zerfasert die Schicht,
  ohne die grossen Dateien spuerbar zu entlasten.
- KERN-EXTRAKTION NUR BEI ANLASS, MIT FASSADE: Eine Kern-Datei (z. B.
  damage.js) entsteht nur bei konkretem Anlass (neuer Verbraucher oder
  Ueberlaenge), nie prophylaktisch. Dabei bleibt item.js Fassade: Sie
  re-exportiert die verschobenen Exporte, damit die Importer und die
  Specs, die item.js als Text mit statischen Ankern lesen, unberuehrt
  bleiben.
- SCHWELLE RUNG 2000 ZEILEN: Liegt ein Themenblock deutlich ueber rund
  2000 Zeilen, wird INNERHALB des Pakets gesplittet (z. B. mm4-x.js
  neben mm4.js), das Themenprinzip bleibt.
- KEIN BIG-BANG, AUFTEILUNG = UMSETZUNG: Die grossen Bloecke (item.js,
  hooks.js, aoe.js) werden nicht im Zug umgebaut. Jede Aufteilung ist
  eine UMSETZUNG und braucht Rudolfs explizite Freigabe wie das
  Bau-Gate (Abschnitt 1); eine Antwort in einer Auswahlrunde ist keine
  Freigabe, eine Freigabe gilt einmal fuer den vereinbarten Umfang.
- MODULARISIERBARKEIT (Rudolf, 31.10.2026): Geben, Fork-Loot und
  Währung sollen später als Modul herauslösbar bleiben. Keine neuen
  unnötigen System-Hartkopplungen; die bekannten Kopplungspunkte
  (GIVE_TYPES, Währungs-Basispfad, DEATH_HP_PATH, Monster-/Pile-Typ,
  Namespaces, Theme-CSS, Sheet-Einbindung) als saubere Nähte halten.
  Ziel ist nur Rudolfs eigener Systeme-Park, keine öffentliche
  Kompatibilität.
  