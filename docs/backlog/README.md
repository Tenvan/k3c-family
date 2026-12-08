# Backlog

Offene und eingeplante Tickets, eine Zeile pro Ticket; erledigte und verworfene stehen in [`archiv/README.md`](archiv/README.md).
Jedes Ticket ist eine eigene Datei nach [`../vorlagen/ticket.md`](../vorlagen/ticket.md) und eine Spec (SDD, siehe
[`../arbeitsweise.md`](../arbeitsweise.md)). Anlegen und ändern nur über k3c-workbench (`plan_create`, `plan_set`);
`task test` prüft Dateien und beide Index-Dateien.

## Offen

| Nr. | Domäne | Typ | Prio | Status | Sprint | Titel |
|---|---|---|---|---|---|---|
| [B-622](B-622-fackeln-als-spielobjekt.md) | SIM | Idee | niedrig | eingeplant | AB1 | Fackeln gibt es als Spielobjekt mit Licht in der Nacht |
| [B-720](B-720-bosse-neu.md) | PAP | Problem | hoch | eingeplant | AB1 | Bosse sind neu gestaltet, jeder mit eigener Silhouette |
| [B-884](B-884-abnahme-mg11.md) | PAP | Schuld | mittel | offen | NW2 | Abnahme MG11: Sichtprüfung der Welt-Grafik und Gen-Läufe sind erledigt |
| [B-885](B-885-native-rig-export-bosse.md) | PAP | Schuld | mittel | eingeplant | NW2 | Nativer Rig-Export der Bosse ist nach MG10 veraltet |
| [B-886](B-886-abnahme-mg10.md) | PAP | Schuld | mittel | offen | NW2 | Abnahme MG10: Sichtprüfung der Bosse und Gen-Läufe sind erledigt |
| [B-907](B-907-abnahme-wr1-gen-race.md) | SRV | Schuld | niedrig | offen | NW2 | Abnahme WR1: gen:paper samt Grafik-Golden und check:race laufen nach dem Rückbau grün |
| [B-889](B-889-nativ-debug-werte-und-logs.md) | CLI | Idee | hoch | offen | NW2 | Das native Spiel zeigt Debug-Werte der Sim (F10) und loggt Zustandswechsel und Zusammenfassungen |
| [B-890](B-890-nativ-hud-icons-statt-namen.md) | CLI | Idee | hoch | offen | NW2 | Das HUD des nativen Spiels zeigt Ressourcen als Icon mit Zahl statt als Namen |
| [B-891](B-891-biom-eigenschaften-je-welt.md) | SIM | Idee | mittel | offen | NW2 | Biome haben einstellbare Eigenschaften (Walddichte, Steindichte, Baumarten-Mischung), aus dem Seed gewürfelt oder im Welten-Editor fest gesetzt |
| [B-895](B-895-workbench-webview-speicherleck.md) | DEV | Problem | hoch | eingeplant | AB1 | Die Oberfläche der Workbench wächst nicht unbegrenzt im Speicher und bleibt nach Stunden mit parallelen Prüfläufen bedienbar |
| [B-908](B-908-pages-bausatz.md) | PLAT | Idee | mittel | offen | NW2 | Die Präsentationsseite zeigt das Spiel als Bausatz: Einzelspieler und Couch-Koop, nativ, frei für nicht-kommerzielle Nutzung, eigene Welten mit dem MCP-Server |
| [B-910](B-910-abnahme-bi2.md) | CLI | Idee | mittel | eingeplant | AB1 | Abnahme BI2: Biom-Darstellung ist gesichtet, Grafik gerendert und Golden geprüft |
| [B-911](B-911-papierschnitt-tasten-icons.md) | PAP | Idee | mittel | eingeplant | AB1 | Tastenkappen und Xbox-Tasten gibt es als Papierschnitt-Icons der Gruppe icons |
| [B-913](B-913-abnahme-ep1.md) | CLI | Idee | mittel | offen | NW2 | Ralf nimmt EP1 ab: Eingabe-Profile und Tasten-Icons an TV und PC geprüft |
| [B-914](B-914-abnahme-st2.md) | CLI | Idee | mittel | offen | NW2 | Ralf nimmt ST2 ab: Testing-Menü und Stresstest-Bericht am PC geprüft |
| [B-935](B-935-klangbild-couch.md) | CLI | Problem | hoch | eingeplant | AB1 | Klangbild für Couch-Abende festlegen und konsolige Piep-Sounds ersetzen |
| [B-936](B-936-musik-ruhiger.md) | CLI | Problem | hoch | offen | NW2 | Ruhigere, langsamere Musikstücke passend zur Atmosphäre finden oder erzeugen |
| [B-938](B-938-weltauswahl-menue.md) | CLI | Idee | mittel | offen | NW2 | Neues Spiel beginnt mit der Weltauswahl im großen Bild, Spielstände und Pausenmenü zeigen das kleine |
| [B-940](B-940-kampf-assets.md) | PAP | Idee | mittel | offen | NW2 | Papierschnitt-Assets für Krone, Banner, Schild, Zahlstellen, Portal-HP und Münzschauer ersetzen die gezeichneten Formen |
| [B-941](B-941-ausloeser-pfahl-vor-tor.md) | SIM | Problem | mittel | offen | NW2 | Der Angriffs-Auslöser steht als Horn auf einem Pfahl vor dem Tor statt schwebend dahinter |
| [B-942](B-942-schild-gestell-burgstufe.md) | SIM | Idee | mittel | offen | NW2 | Schilde gibt es erst ab höherer Burgstufe, gestapelt auf einem Gestell neben der Burg |
| [B-944](B-944-xbox-tasten-testseite.md) | CLI | Problem | hoch | offen | NW2 | Xbox-Controller-Tasten stimmen wieder, mit Testseite in den Entwickleroptionen |
| [B-947](B-947-hintergrundmauern-luecken.md) | CLI | Problem | mittel | offen | NW2 | Die durchgezogenen Hintergrundmauern haben keine Lücken mehr |
| [B-948](B-948-baeume-groesser.md) | CLI | Problem | mittel | offen | NW2 | Bäume erscheinen in passender Größe statt zu klein |
| [B-949](B-949-ladescreen-huebsch.md) | CLI | Idee | niedrig | offen | NW2 | Der Ladescreen ist im Stil des Spiels gestaltet |
| [B-953](B-953-truhen-fontaene.md) | SIM | Problem | mittel | offen | NW2 | Truhen geben zehnmal mehr Gold und werfen es als Fontäne auf den Boden |
| [B-960](B-960-welten-inhalte.md) | PAP | Idee | niedrig | offen | NW2 | Inhalte für die neuen Welten: Assets, Events und Gegnerarten für Sengoku, Nil und Britannien |
| [B-962](B-962-seekarte-im-spiel.md) | CLI | Idee | hoch | eingeplant | AB1 | Am Hafen wählen die Spieler die Zielinsel auf einer Seekarte |
| [B-964](B-964-seekarte-spiel-grafik.md) | PAP | Idee | mittel | eingeplant | AB1 | Die Seekarte im Spiel ist eine gestaltete Papierschnitt-Karte statt gezeichneter Formen |
| [B-966](B-966-chronik-der-reise.md) | REG | Idee | niedrig | eingeplant | NW2 | Abgeschlossene Inseln hinterlassen auf der Seekarte ein Andenken und eine Zeile der Geschichte |
| [B-974](B-974-geschichte-einblendung-spiel.md) | CLI | Idee | mittel | eingeplant | AB1 | Das Spiel blendet die Geschichtszeilen an den Wendepunkten je Spielerhälfte ein |
| [B-976](B-976-geschichten-vier-welten.md) | REG | Idee | mittel | eingeplant | NW2 | Die vier vorhandenen Welten haben Wortschatz und Geschichtszeilen |
| [B-977](B-977-seekarte-schiffsfahrt.md) | CLI | Idee | mittel | eingeplant | AB1 | Beim Inselwechsel fährt das Schiff im Vollbild über die Seekarte zur Zielinsel |
| [B-978](B-978-spielstand-auswahl-seekarte.md) | CLI | Idee | niedrig | eingeplant | NW2 | Die Spielstand-Auswahl zeigt die Seekarte mit den Trophäen als Vorschau |
| [B-979](B-979-sengoku-etappen-1-2-2.md) | SIM | Idee | mittel | eingeplant | NW2 | Sengoku nutzt die Etappen 1, 2, 2: Insel 3 bekommt einen Hafen |
| [B-980](B-980-flaschenpost-im-spiel.md) | CLI | Idee | niedrig | eingeplant | NW2 | Das Spiel zeigt Flaschenpost, Richtungspfeil und leuchtendes Ziel in beiden Spielerhälften |
| [B-988](B-988-assets-sengoku.md) | PAP | Idee | niedrig | eingeplant | AB1 | Sengoku bekommt die Assets Torii, Pagode, Ninja, Samurai und Samurai-Lager |
| [B-989](B-989-assets-nil.md) | PAP | Idee | niedrig | eingeplant | AB1 | Nil bekommt die Assets Palme, Barke, Obelisk, Skorpion und Mumie |
| [B-990](B-990-assets-britannien.md) | PAP | Idee | niedrig | eingeplant | AB1 | Britannien bekommt die Assets Steinkreis, Rundhaus, römischer Späher und Moorgeist |
| [B-993](B-993-spiel-endboss-bau-je-biom.md) | CLI | Idee | mittel | eingeplant | NW2 | Das Spiel zeigt Bau und Endboss in jedem Biom, ohne eigenes Asset mit dem der Basisart |
| [B-994](B-994-spiel-skins-je-welt.md) | CLI | Idee | mittel | eingeplant | NW2 | Das Spiel zeichnet Gegner und Objekte mit den Skins der Welt |
| [B-995](B-995-spiel-zeigt-welt-events.md) | CLI | Idee | niedrig | eingeplant | NW2 | Das Spiel kündigt Überfall, Sandsturm und Nebel an und zeigt sie in der Nacht |
| [B-996](B-996-welten-inhalte-zuordnen.md) | SIM | Idee | niedrig | eingeplant | NW2 | Sengoku, Nil und Britannien nutzen ihre Assets, Gegner-Varianten und Events |
| [B-997](B-997-fracht-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Ladeplätze am Steg und Fracht an Deck sind im Spiel sichtbar |
| [B-998](B-998-doppel-truhe-asset-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Die Doppel-Truhe hat ein eigenes Bild und zeigt, welcher Monarch fehlt |
| [B-999](B-999-wetter-vorboten-darstellung.md) | CLI | Idee | mittel | eingeplant | AB1 | Vorboten, Taifun und Flut sind im Spiel sichtbar und hörbar |
| [B-1000](B-1000-reittiere-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Gatter und Welt-Reittiere sind im Spiel sichtbar, der Monarch reitet sein gekauftes Tier |
| [B-1001](B-1001-einsiedler-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Hütte, Figur und Bauwerk der Welt sind im Spiel sichtbar |
| [B-1002](B-1002-fest-darstellung-musik.md) | CLI | Idee | niedrig | eingeplant | AB1 | Das Fest zeigt Jubel, Himmels-Effekt je Welt und spielt Festmusik |
| [B-1006](B-1006-steg-gehaltenes-a-zahlt-nicht.md) | CLI | Problem | mittel | eingeplant | NW2 | Gehaltenes A am Steg zahlt nach der Zielwahl erst wieder nach dem Loslassen |
| [B-1008](B-1008-kronenraub-ueberlebt-laden-nicht.md) | SIM | Problem | hoch | offen | NW2 | Ein laufender Kronenraub bleibt nach Verlassen und Weiter bestehen |
| [B-1009](B-1009-anzeigename-geselle-troops.md) | SIM | Schuld | niedrig | offen | NW2 | Der Beruf craftsman heißt in data/troops.json Geselle statt Handwerker |
| [B-1010](B-1010-abnahme-we7-welten-assets.md) | PAP | Frage | mittel | offen | NW2 | Abnahme WE7: Welten-Assets sind gesichtet, Gen-Läufe und Texturbudget geprüft |
| [B-1011](B-1011-abnahme-gs2-seekarte.md) | CLI | Frage | mittel | offen | NW2 | Abnahme GS2: Seekarte als Papierschnitt und Schiffsfahrt sind am TV gesichtet, Gen-Läufe geprüft |
| [B-1012](B-1012-seekarte-nachtraege-review.md) | CLI | Schuld | mittel | offen | NW2 | Seekarten-Nachträge aus dem Review: Reihenfolge von completed abgesichert, gehaltenes A nach der Fahrt, Stufen der alten Insel im Wechsel-Frame |
| [B-1021](B-1021-abnahme-ru1-rust-workspace.md) | INF | Idee | mittel | offen | BAL11 | Abnahme RU1: Rust-Workspace, check:race und CI-Lauf prüfen |
| [B-1028](B-1028-ru4-abnahme-gen-race.md) | CLI | Schuld | mittel | offen | BAL11 | Abnahme RU4: Gen- und Race-Läufe sowie Hardware-Prüfung der Rust-Plattform stehen aus |
| [B-1024](B-1024-rust-datenpruefungen-mit-fremden-tabellen.md) | SIM | Schuld | mittel | offen | NW2 | Rust-Datenprüfungen, die Tabellen aus Balance oder Sim brauchen, fehlen noch in k3c-data |
| [B-1027](B-1027-abnahme-laeufe-ru3.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU3 |
| [B-1048](B-1048-abnahme-laeufe-ru7.md) | CLI | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU7: Grafik laden samt gerenderter Grafik und Race sind grün |
| [B-1038](B-1038-buerger-truppen-masstab.md) | PAP | Idee | mittel | offen | NW2 | Bürger und Truppen sind 0,55–0,65 Monarchenhöhen groß |
| [B-1039](B-1039-schiff-masstab.md) | PAP | Idee | mittel | offen | NW2 | Schiff ist mit Segel etwa 3 Monarchenhöhen hoch und 4–5 lang |
| [B-1040](B-1040-hub-gebaeude-masstab.md) | PAP | Idee | mittel | offen | NW2 | Hub-Gebäude folgen den Monarchenhöhen, die Burg ist das größte Gebäude |
| [B-1041](B-1041-waldwand-baumvarianten.md) | PAP | Idee | mittel | offen | NW2 | Waldbäume in mehreren Höhen und Tönen ergeben eine geschlossene Waldwand |
| [B-1042](B-1042-leitmotiv-je-welt.md) | PAP | Idee | mittel | offen | NW2 | Jede Welt hat ein großes Leitmotiv in der Ferne des Hubs |
| [B-1043](B-1043-gehlinie-ufer.md) | CLI | Idee | mittel | eingeplant | AB1 | Gehlinie liegt bei 58 % der Ansicht, das Ufer ist 7 % hoch |
| [B-1044](B-1044-fluss-spiegelt-welt.md) | CLI | Idee | mittel | eingeplant | AB1 | Der Fluss spiegelt die Welt über der Gehlinie |
| [B-1045](B-1045-mehr-welt-sichtbar.md) | CLI | Idee | mittel | eingeplant | AB1 | Die Ansicht zeigt etwa 5 Monarchenhöhen Welt über der Gehlinie |
| [B-1046](B-1046-toenung-licht-dunst.md) | CLI | Idee | mittel | eingeplant | AB1 | Tageszeit und Ereignis tönen das ganze Bild, Lichtquellen haben einen Lichthof |
| [B-1047](B-1047-wald-nach-rodung.md) | CLI | Idee | mittel | eingeplant | AB1 | Der Wald wird mit dem Roden offener und heller |
| [B-1049](B-1049-typen-worlddef-island-fuer-ru7-5-vorziehen.md) | SIM | Schuld | mittel | offen | NW2 | Typen WorldDef und Island für RU7.5 vorziehen |
| [B-1050](B-1050-abnahme-ru8-sim-zustand-race-und-golden.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme RU8: Race- und Golden-Läufe des Rust-Sim-Zustands stehen aus |
| [B-1052](B-1052-abnahme-laeufe-ru5.md) | CLI | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU5 |
| [B-1059](B-1059-abnahme-ru13-welt-akteure.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme RU13: Gen, Bildtests, Race und Sichtprüfung der Standbilder |
| [B-1057](B-1057-ru38-abnahme-sim-balance-gen.md) | SIM | Schuld | mittel | offen | BAL11 | RU38 Abnahme: Fenster-Messung der Wiedergabe, Sim, Balance und Gen |
| [B-1063](B-1063-text-2px-tiefer-als-go.md) | CLI | Problem | niedrig | offen | NW2 | Rust setzt Text im Software-Rasterer rund 2 px tiefer als Go |
| [B-1062](B-1062-ru17-abnahme-sim-balance-gen.md) | CLI | Schuld | mittel | offen | BAL11 | RU17 Abnahme: Sim, Balance, Gen und Sichtprüfung Effekte und Ton |
| [B-1064](B-1064-ru16-abnahme-sim-balance-gen.md) | CLI | Schuld | mittel | offen | BAL11 | RU16 Abnahme: Sim, Balance, Gen und Sichtprüfung Gebäude und Objekte |
| [B-1067](B-1067-rust-purse-skill-values-pending-draw-glyph-ausleihe.md) | CLI | Problem | niedrig | offen | NW2 | Hud: Spieler mit Skills stürzen in sim::values ab, draw_glyph mit Bibliotheksschrift vermutlich Doppelausleihe |
| [B-1068](B-1068-abnahme-ru20.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme RU20: Sichtprüfung HUD und Gen-Läufe |
| [B-1074](B-1074-gate-messung-g2-ruhiger-pc-mini-pc.md) | CLI | Schuld | mittel | offen | NW2 | Gate-Messung G2 am ruhigen PC und Mini-PC samt Sichtprüfung (aus RU39.2) |
| [B-1081](B-1081-abnahme-ru11-sim-einheiten-gegner.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme RU11: Sim, Balance und Gen für Einheiten und Gegner in Rust |
| [B-1082](B-1082-islandref-grade-klon-je-stufenschritt.md) | SIM | Schuld | niedrig | offen | NW2 | Island::stage_ref klont den Grad (Grade mit String) je Stufenschritt und Tick |
| [B-1086](B-1086-abnahme-laeufe-sim-insel.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe Sim Insel |
| [B-1087](B-1087-protected-night-platzhalter-apply-damage.md) | SIM | Problem | mittel | offen | NW2 | protected_night in state/common.rs ruft den Platzhalter mit unimplemented |
| [B-1084](B-1084-abnahme-laeufe-ru15-sim-kampf-bosse.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU15: Sim, Balance, Gen und Race für Kampf, Bosse, Krone, Portale in Rust |
| [B-1090](B-1090-replay-blend-auf-game-blend.md) | CLI | Schuld | niedrig | offen | NW2 | replay/blend.rs auf game/blend.rs umstellen |
| [B-1091](B-1091-importregel-ausnahmen-fachmodule.md) | CLI | Schuld | niedrig | offen | NW2 | Importregel der Fachmodule hat fünf bekannte Ausnahmen |
| [B-1092](B-1092-ru19-decode-world-story-vorziehen.md) | SIM | Schuld | mittel | offen | NW2 | decode_world_story (RU19) blockiert 91 Tests, Reihenfolge der Sprints prüfen; events_moon_stages_test zu RU19 |
| [B-1093](B-1093-ru14-abnahme-laeufe.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe Sim Welt-Schritt, Kampagne, Schiff und Vorschau |
| [B-1094](B-1094-plattform-fenster-api.md) | PLAT | Schuld | niedrig | offen | NW2 | Die Plattform bekommt eine Fenster-API für Größe, Lage und Rahmen |
| [B-1096](B-1096-abnahme-laeufe-ru26-spielschleife.md) | CLI | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU26: Sim, Balance, Gen und Race für die Rust-Spielschleife |
| [B-1099](B-1099-port-rumpf-tests-ru18-ausfuellen.md) | SIM | Schuld | mittel | offen | NW2 | Rumpf-Tests der Rust-Sim (leer oder unimplemented) mit echten Rümpfen ausfüllen |
| [B-1098](B-1098-abnahme-ru21-store-room.md) | SRV | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU21: Sim, Balance, Gen und Race für Rust-Store und Raum (Lane zweit) |
| [B-1100](B-1100-leere-ruempfe-ignorierte-tests.md) | SIM | Schuld | mittel | offen | NW2 | 21 ignorierte k3c-sim-Tests haben leere Rümpfe und zählen als portiert, ohne es zu sein |
| [B-1101](B-1101-abnahme-ru18-sim-wirtschaft-bau-monarch.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme RU18: Sim, Balance, Gen, Race und Golden-Abgleich der neuen Rust-Sim-Teile |
| [B-1102](B-1102-spiel-story-an-sim-anbinden.md) | SIM | Schuld | mittel | offen | NW2 | Das Spiel zeigt die Geschichte der Sim, Campaign trägt die WorldDef |
| [B-1103](B-1103-ignorierte-sim-tests-nach-ru19.md) | SIM | Schuld | mittel | offen | NW2 | 76 ignorierte Rust-Sim-Tests nach RU19 abarbeiten (Testhelfer, Ursache prüfen) |
| [B-1104](B-1104-abnahme-laeufe-ru19.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU19 (Sim, Balance, Gen, Race) auf dem Second Worker |
| [B-1107](B-1107-rust-client-sim-sicht-ohne-insel.md) | CLI | Problem | mittel | offen | NW2 | Rust-Client: Anzeige rechnet ohne IslandRef (Lager-Maximum, Bau des Endbosses) und ohne Geschichte |
| [B-1108](B-1108-rust-abnahme-bildvergleich-ignore-marken.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme Smoke-Version: Bildvergleich mit Grafik rot, Speicher-Rundlauf und veraltete Ignore-Marken (Lane zweit) |
| [B-1109](B-1109-rust-start-grafik-aller-biome-im-speicher.md) | CLI | Schuld | mittel | offen | NW2 | Rust-Start lädt die Grafik aller Biome auf einmal (ohne Loader und Ladeanzeige je Stufe) |
| [B-1105](B-1105-abnahme-laeufe-ru22-durchsatz.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme-Läufe RU22: Durchsatz Rust gegen Go, Sim und Race (Lane: zweit) |
| [B-1110](B-1110-native-json-bruchwerte.md) | CLI | Schuld | niedrig | offen | NW2 | Rust liest data/native.json mit i64-Feldern, Go mit float64 (Chronik, Wert 0) |
| [B-1111](B-1111-dev-session-rolle-im-view.md) | CLI | Schuld | mittel | offen | NW2 | view::Session liefert keine Entwickler-Rolle (DevSession), Cheats im Rust-Spiel wirkungslos |
| [B-1112](B-1112-abnahme-laeufe-ru29.md) | CLI | Schuld | niedrig | offen | BAL11 | Abnahme-Läufe RU29 (Race, Gen) und Prüfliste für Ralf, Lane zweit |
| [B-1113](B-1113-rust-welt-bibliothek-je-stufe.md) | CLI | Schuld | mittel | offen | NW2 | Rust: Welt-Grafik wird beim Start für alle Biome geladen, nicht je Stufe |
| [B-1114](B-1114-aufnahme-sichtpruefung-grafik.md) | CLI | Schuld | mittel | offen | NW2 | Aufnahme-Modus im Rust-Spiel mit echter Grafik gegen Go prüfen und Speicher von ShotCanvas messen |
| [B-1115](B-1115-rust-f12-pixel-und-maus.md) | CLI | Schuld | niedrig | offen | NW2 | Rust-Spiel: F12 zeigt keine Sprites und die Werte-Seite hat keine Maus-Auswahl |
| [B-1116](B-1116-replay-report-auf-game-measure.md) | CLI | Schuld | niedrig | offen | NW2 | replay/report.rs nutzt Report, FrameStats und FrameLog aus game/measure.rs |
| [B-1117](B-1117-menu-stress-starter-verdrahten.md) | CLI | Schuld | hoch | offen | NW2 | Menü bekommt den Stress-Starter des Spiels (MenuSet und Verdrahtung) |
| [B-1118](B-1118-rust-spiel-icon-manifest-ressource.md) | CLI | Schuld | mittel | offen | NW2 | Rust-EXE trägt Spiel-Icon und Manifest (Ressourcen-Crate braucht Freigabe) |
| [B-1119](B-1119-ru30-abnahme-messen-stresstest-aufnahme.md) | CLI | Schuld | mittel | offen | NW2 | RU30 Abnahme: Messläufe, Stresstest und Aufnahmevergleich des Rust-Spiels |
| [B-1120](B-1120-ru32-abnahme-aufnahme-bildvergleich-bericht.md) | CLI | Schuld | mittel | offen | NW2 | RU32 Abnahme (Lane zweit): Aufnahme beider EXE, Bildvergleich Go gegen Rust, Bericht, Gen |
| [B-1125](B-1125-rust-hud-insel-fuer-wirtschaft-werte.md) | CLI | Problem | mittel | offen | NW2 | Rust-HUD rechnet Beutel-Obergrenze und Tausch-Hinweis ohne Insel (Abweichung von Go) |
| [B-1126](B-1126-ru53-abnahme-skills-inselwahl.md) | CLI | Schuld | mittel | offen | NW2 | RU53 Abnahme: Skills lernen und Inselwahl im Rust-Spiel (Sim, Gen, Race, Spieltest) |
| [B-1123](B-1123-abnahme-ru35-paket-und-ci.md) | INF | Schuld | mittel | eingeplant | AB1 | Abnahme RU35: Rust-Paket, CI-Lauf und schwere Läufe auf dem Second Worker |
| [B-1139](B-1139-menue-lizenzliste-nennt-go-bibliotheken.md) | CLI | Problem | mittel | offen | NW2 | Die Lizenz-Seite des Rust-Spiels nennt Go-Bibliotheken statt der Rust-Crates |
| [B-1141](B-1141-rust-paket-auf-anderem-pc-abnehmen.md) | INF | Schuld | mittel | offen | NW2 | Abnahme: Das Rust-Paket dist/k3c-game startet auf einem anderen PC und die Lizenzdatei genügt |
| [B-1130](B-1130-ru55-abnahme-look-aufnahmen-referenz.md) | CLI | Schuld | mittel | eingeplant | AB1 | RU55 Abnahme: Aufnahmen gegen K2C-Referenz, Bildvergleich und Frame-Zeit (Lane zweit) |
| [B-1132](B-1132-cheatfenster-win32-fenster-dark-layout.md) | CLI | Idee | mittel | eingeplant | AB1 | Cheat-Fenster: Win32-Fenster mit Dark-Look, Layout und Pipe-Server als Crate k3c-devwin |
| [B-1134](B-1134-cheatfenster-controls-je-bereich.md) | CLI | Idee | mittel | eingeplant | AB1 | Cheat-Fenster: Controls je Bereich (Welt und Zeit, Wirtschaft, Spieler und Skills, Gegner und Welle, Anzeige) |
| [B-1135](B-1135-cheatfenster-start-paket-ci.md) | CLI | Idee | mittel | eingeplant | AB1 | Cheat-Fenster: Start per F4 und Schalter, Paket, Build und CI |
| [B-1136](B-1136-cheatmenues-im-spiel-entfernen.md) | CLI | Schuld | niedrig | eingeplant | NW2 | In-Game-Cheat-Menü (F9) entfernen, sobald das Cheat-Fenster abgenommen ist |
| [B-1142](B-1142-cheatfenster-pipe-haerten.md) | CLI | Schuld | niedrig | offen | NW2 | Cheat-Fenster-Pipe härten: Zugriffsrechte, Pipe-Squatting, blockierendes Schreiben |
| [B-1144](B-1144-cheatfenster-restpunkte-rev2.md) | CLI | Problem | mittel | offen | NW2 | Cheat-Fenster: Zielspieler und Schalterzustand bleiben erhalten, goto, Fokus und Skillpunkte fehlen |
| [B-1146](B-1146-waldwand-baeume-leitmotive-im-spiel.md) | CLI | Idee | mittel | offen | NW2 | Waldwand, acht neue Bäume und Leitmotive im Rust-Spiel anbinden |
| [B-1147](B-1147-schiff-geruest-bauplatz-breiten.md) | CLI | Problem | mittel | offen | NW2 | Schiff-Baustelle mit eigenem Gerüst, Bauplatz-Breiten für Schiff und Burg |
| [B-1148](B-1148-schiffsrumpf-4-bis-5-m.md) | PAP | Problem | niedrig | offen | NW2 | Schiffsrumpf auf 4 bis 5 M Länge zeichnen |
| [B-1149](B-1149-plantage-wachstumsstufen-pappel.md) | CLI | Problem | mittel | offen | NW2 | Plantage-Wachstumsstufen wieder unterscheidbar machen |
| [B-1150](B-1150-leitmotive-luftperspektive.md) | PAP | Problem | niedrig | offen | NW2 | Leitmotive mit Luftperspektive: weniger Kontrast |
| [B-1151](B-1151-texturbudget-baeume.md) | PAP | Schuld | niedrig | offen | NW2 | Texturbudget der Bäume um 15 MiB senken |
| [B-1152](B-1152-rig-export-drift-ausserhalb-bosse.md) | PAP | Schuld | niedrig | eingeplant | NW2 | Rig-Export unter public/rig weicht außerhalb der Bosse von den Specs ab, gen:rig:check ist rot |
| [B-1153](B-1153-kristallherz-waechter-ohne-rig-export.md) | PAP | Problem | niedrig | eingeplant | NW2 | kristallherz-waechter hat keinen Rig-Export, gen:rig schreibt ihn nicht |
| [B-1156](B-1156-kritische-fragen-ru59-ru62.md) | INF | Frage | mittel | offen | NW2 | Kritische Entscheidungen aus RU59 bis RU62 (selbst entschieden, zur Durchsicht) |
| [B-1154](B-1154-abnahme-ru62-sim-balance-gen.md) | SIM | Schuld | mittel | offen | BAL11 | Abnahme-Läufe RU62: Sim, Balance, Gen samt Golden und Race |
| [B-1155](B-1155-welt-schalter-nach-ru41-entfernen.md) | SIM | Schuld | niedrig | offen | NW2 | Welt-Schalter der Features nach RU41 als Felder der Welt-Datei führen |
| [B-1160](B-1160-hub-platzhalter-rechteck.md) | CLI | Problem | mittel | offen | NW2 | Im Hub steht neben dem Bogner-Haus kein einfarbiges Platzhalter-Rechteck mehr |
| [B-1161](B-1161-fackeln-alle-gebaeude-monarch-licht.md) | CLI | Idee | mittel | offen | NW2 | Nachts tragen alle Gebäude Fackeln und der Monarch hat ein folgendes Licht (Glühwürmchen oder kleiner Stern) |
| [B-1162](B-1162-messluecken-gate-g4.md) | CLI | Schuld | mittel | offen | BAL11 | Die Gate-Messung ist vollständig: Lauf mit 300 s und VSync, FPS ohne Deckel, RAM von Rust gegen Go |
| [B-1163](B-1163-groessenstufen-monarch-mount.md) | CLI | Problem | hoch | offen | NW2 | Alle Figuren und Gebäude folgen definierten Größenstufen, Bezugswert ist der Monarch auf dem Mount, abgeglichen an den K2C-Screenshots |
| [B-1164](B-1164-stimmung-naeher-an-k2c.md) | CLI | Problem | hoch | offen | NW2 | Die Stimmung des Rust-Spiels (Farbe, Licht, Dunst, Tiefe) kommt dem K2C-Vorbild deutlich näher |
| [B-1165](B-1165-weltwahl-ohne-entwicklermodus.md) | CLI | Problem | mittel | offen | NW2 | Die Weltwahl zeigt alle Welten aus data/worlds, nicht nur die Standard-Welt |
| [B-1166](B-1166-wald-biom-dicht-standard-seed.md) | SIM | Problem | mittel | offen | NW2 | Wald-Biome sind im Standard-Seed immer dicht, Lichtungen sind selten, man rodet sich anfangs durch |
| [B-1167](B-1167-hub-kompass-zeigt-biome.md) | CLI | Idee | mittel | offen | NW2 | Der Kompass im Hub zeigt die Biome der Insel an |
| [B-1174](B-1174-balancing-rechenmodell-startwerte.md) | SIM | Idee | mittel | offen | NW2 | Das Balancing berechnet Startwerte vorab, kalibriert sie in der Simulation und tunt über die Empfindlichkeit je Hebel |
| [B-1175](B-1175-mauer-burgbereich-luecke.md) | CLI | Problem | mittel | offen | NW2 | Im Burgbereich schließen Mauern die Lücke zwischen den inneren Mauerstücken |
| [B-1176](B-1176-mauer-stufe-1-zaun.md) | PAP | Idee | mittel | offen | NW2 | Die Mauer der Stufe 1 sieht aus wie ein Zaun oder eine Bretterwand |
| [B-1183](B-1183-stimmung-reste-wolken-monumental-wellen.md) | CLI | Idee | mittel | offen | NW2 | Stimmung: Wolken, monumentaler Hintergrund und Wellenstriche fehlen noch |
| [B-1179](B-1179-cheat-fenster-panel-umgebungseffekte.md) | CLI | Idee | mittel | offen | NW2 | Cheat-Fenster braucht ein Panel, das die Umgebungseffekte einzeln ein- und ausschaltet |
| [B-1180](B-1180-fps-anzeige-zu-gross-null-fps.md) | CLI | Problem | mittel | offen | NW2 | Die FPS-Anzeige oben rechts zeigt 0 FPS, ist zu gross und am Rand abgeschnitten |
| [B-1181](B-1181-licht-assets-fackeln-lampen-feuerschalen.md) | PAP | Idee | mittel | offen | NW2 | Lichtquellen als Assets: animierte Flammen, Fackeln, Lampen und Feuerschalen mit Ankerpunkten an Gebäuden |
| [B-1182](B-1182-bauplaetze-abstand-nach-gebaeudegroesse.md) | SIM | Problem | mittel | offen | NW2 | Die festen Bauplätze im Hub überlappen sich, ihr Abstand soll der Gebäudegröße folgen |
| [B-1178](B-1178-abnahme-wz62-studio-welten.md) | DEV | Schuld | mittel | offen | NW2 | Abnahme WZ62: Studio feste Welten, Welt-Filter, Größenvergleich, Welten-Editor (PC-Abnahme, Sim, Balance, Gen, Race) |
| [B-1184](B-1184-abnahme-la1-stimmung.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme LA1: Stimmung und Look-Anbindung (FPS-Messung, Gen, Race) |
| [B-1185](B-1185-abnahme-la2-look-nachtraege.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme LA2: Cheat-Panel, Wolken, Wellenstriche, Licht-Assets, Leitmotive (PC-Abnahme, Gen, Race) |
| [B-1186](B-1186-hud-baustellen-gebaeudenamen-haendler.md) | CLI | Idee | mittel | offen | NW2 | HUD: Baustellen-Texte kleiner mit Icons und x/n, Gebäudename über dem Monarchen, Händler und Stände sichtbar |
| [B-1187](B-1187-biome-dicht-radar-landstreicher-taverne.md) | SIM | Idee | mittel | offen | NW2 | Biome: dichter Bewuchs, Biome am Radar, Landstreicher-Lager zwischen Bäumen und Taverne an der Lagerstelle |
| [B-1188](B-1188-hafen-start-biome-bewuchs.md) | SIM | Idee | mittel | offen | NW2 | Hafen als Startpunkt neuer Spiele, ein bis zwei Biome vom Lager, vom Wald umgeben und freizuräumen |
| [B-1190](B-1190-abnahme-hb1-hud-biome-hafen.md) | DEV | Schuld | mittel | offen | NW2 | Abnahme HB1: HUD-Baustellen, Biome, Landstreicher-Lager, Hafen (PC-Abnahme, Sim, Gen, Race) |
| [B-1189](B-1189-abnahme-la3-bauplaetze.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme LA3: Bauplätze nach Gebäudegröße (PC-Sichtprüfung, Race, Rust-Aufzeichnung) |
| [B-1202](B-1202-abnahme-eco1-siegel-eco-plan.md) | DEV | Schuld | mittel | eingeplant | AB1 | ECO1 ist am PC abgenommen: Siegel, Werkzeuggürtel, tiefe Ebenen, Minen |
| [B-1203](B-1203-abnahme-fg1-grundfiguren.md) | DEV | Schuld | mittel | eingeplant | AB1 | FG1 ist am PC abgenommen: Bürger, Meister-Gebäude, Kombinationen, Grafik |
| [B-1231](B-1231-abnahme-wl1-sim-balance-gen-race.md) | CLI | Frage | mittel | offen | NW2 | Abnahme-Läufe WL1: Sim, Balance, Gen samt Golden, Race |
| [B-1243](B-1243-das-rufhorn-laesst-sich-nicht-ausloesen.md) | CLI | Problem | mittel | offen | NW2 | Das Rufhorn lässt sich nicht auslösen und seine Voraussetzung ist nicht erkennbar |
| [B-1247](B-1247-die-meldung-die-nacht-naht-steht-fest-ob.md) | CLI | Problem | mittel | offen | NW2 | Die Meldung „Die Nacht naht“ steht fest oben unter der Dämmerungsanzeige statt über dem Monarchen |
| [B-1248](B-1248-bogenschuetzen-stehen-auf-der-standplatt.md) | CLI | Problem | mittel | offen | NW2 | Bogenschützen stehen auf der Standplattform des Turms, nicht auf den Zinnenspitzen |
| [B-1249](B-1249-hinweistexte-voraussetzung-des-horns-tur.md) | CLI | Idee | mittel | offen | NW2 | Hinweistexte (Voraussetzung des Horns, Turm und Mauer) erscheinen im grünen Bereich zwischen Pferd und Fluss |
| [B-1250](B-1250-der-pfeil-des-bogenschuetzen-fliegt-im-b.md) | CLI | Problem | mittel | offen | NW2 | Der Pfeil des Bogenschützen fliegt im Bogen vom Schützen zum Ziel |
| [B-1251](B-1251-mauer-und-turmausbau-haengen-vom-ausbau.md) | SIM | Frage | mittel | offen | NW2 | Mauer- und Turmausbau hängen vom Ausbau des Hubs ab und sind je Turm erkennbar |
| [B-1257](B-1257-kritische-fragen-lane-umstellung.md) | INF | Problem | hoch | offen | NW2 | Kritische Fragen aus der Umstellung auf Lane zweit |
| [B-1259](B-1259-sammel-kritische-fragen-autonom.md) | INF | Problem | hoch | offen | NW2 | Sammelticket: kritische Fragen aus der autonomen Arbeit, von Ralf zu entscheiden |
| [B-1263](B-1263-gs3-abnahme-andenken-chronik.md) | PAP | Problem | mittel | offen | NW2 | Abnahme Sprint GS3: Andenken und Chronik |
| [B-1267](B-1267-abnahme-we6.md) | DEV | Problem | mittel | offen | NW2 | Abnahme-Läufe WE6: Race, Gen und Sichtprüfungen Endboss, Bau, Skins, Welten-Editor |
| [B-1264](B-1264-wald-frame-zeit-messen.md) | CLI | Schuld | mittel | offen | BAL11 | Die Frame-Zeit des dichteren Waldes ist gemessen (Replay headless, Vorher/Nachher) |
| [B-1265](B-1265-abnahme-laeufe-ru36.md) | CLI | Schuld | niedrig | offen | BAL11 | Abnahme-Läufe RU36: Sim, Balance, Gen samt Golden und Race |
| [B-1271](B-1271-rust-sim-tests-rot-seit-wl2.md) | SIM | Problem | mittel | offen | NW2 | Vier Rust-Tests in k3c-sim sind seit WL2 rot (Standard-Welt, eingebettete Welten) |
| [B-1272](B-1272-ru33-abnahme.md) | CLI | Idee | mittel | offen | BAL11 | Abnahme RU33: Fensterlauf sim run, Sim-, Balance- und Gen-Läufe |
| [B-1273](B-1273-regel-b925-sim-worktree-nach-ru34.md) | DEV | Schuld | niedrig | offen | NW2 | Regel B-925 (eigene Workbench je Sim-Worktree) gilt nach RU34 nur noch für Balancing und Replay |
| [B-1274](B-1274-oxlint-rot-auf-main-frontends.md) | DEV | Problem | niedrig | offen | NW2 | task lint ist auf main rot (15 Fehler in Workbench- und Studio-Frontend, tools/hooks, tools/paper) |
| [B-1275](B-1275-abnahme-ru34-workbench-ruft-spiel-exe.md) | DEV | Idee | mittel | offen | NW2 | Abnahme RU34: Studio-Tools gegen die frisch gebaute Spiel-EXE |
| [B-1276](B-1276-plan-set-sprint-ohne-pruefung.md) | DEV | Problem | niedrig | eingeplant | NW2 | plan_set und plan_create prüfen die Sprint-ID eines Tickets nicht gegen vorhandene Sprints |
| [B-1279](B-1279-vary-box-leak-arc.md) | SIM | Schuld | niedrig | offen | NW2 | vary::with_data gibt Variantendaten nie frei (Box::leak), der Speicher wächst je Lauf |
| [B-1282](B-1282-balance-tune-abbruch-je-lauf.md) | SIM | Schuld | niedrig | offen | NW2 | k3c-balance: Rückruf je Lauf in TuneOptions und Targets, damit --tune wie Go nach jedem Lauf abbricht |
| [B-1283](B-1283-balance-play-endhash.md) | SIM | Frage | niedrig | offen | NW2 | sim balance --play: endHash der Rust-Insel weicht von Go ab, Entscheidung nötig |
| [B-1285](B-1285-abnahme-ru40-sim-balance-gen.md) | CLI | Frage | mittel | offen | NW2 | Abnahme RU40: Sim, Balance, Gen und Fensterläufe der Spiel-EXE am PC |
| [B-1286](B-1286-abnahme-projekt-wzg.md) | DEV | Schuld | mittel | offen | NW2 | Abnahme Projekt WZG: Läufe und Sichtprüfungen sind nachgeholt |
| [B-1287](B-1287-abnahme-projekt-pap.md) | PAP | Schuld | mittel | offen | NW2 | Abnahme Projekt PAP: Läufe und Sichtprüfungen sind nachgeholt |
| [B-1288](B-1288-abnahme-projekt-snd.md) | CLI | Schuld | mittel | offen | NW2 | Abnahme Projekt SND: Läufe und Hörprobe sind nachgeholt |
| [B-1289](B-1289-abnahme-projekt-kmp.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme Projekt KMP: Läufe und Sichtprüfungen sind nachgeholt |
| [B-1290](B-1290-abnahme-projekt-wir.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme Projekt WIR: Läufe und Sichtprüfungen sind nachgeholt |
| [B-1292](B-1292-abnahme-wk2.md) | SIM | Schuld | mittel | offen | NW2 | Abnahme WK2: Ralf prüft Bürger und Handwerker im Spiel |
| [B-1294](B-1294-abnahme-ru41-sim-balance-gen.md) | INF | Frage | mittel | offen | NW2 | Abnahme RU41: Sim, Balance, Gen und Race ohne Go-Engine |
| [B-1295](B-1295-abnahme-pc-rust-werkzeuge.md) | DEV | Frage | mittel | offen | NW2 | Abnahme am PC: Rust-Workbench und Rust-Studio (Fenster, Dev-Betrieb, MCP, Bauzeit) |
| [B-1320](B-1320-gegner-namen-der-welt-anzeigen.md) | CLI | Idee | niedrig | eingeplant | AB1 | Das Spiel zeigt die Gegner-Namen der Welt nirgends an |
| [B-1326](B-1326-hud-siegel-fehlt.md) | CLI | Problem | mittel | eingeplant | AB1 | Das HUD zeigt das Siegel des Schwierigkeitsgrads nicht |
| [B-1328](B-1328-e2e-niederlage-pfad.md) | INF | Schuld | niedrig | eingeplant | NW2 | Der e2e-Ablauf deckt Niederlage und Rückkehr ins Hauptmenü wieder ab |

## Archiv

Erledigte und verworfene Tickets liegen in [`archiv/`](archiv/), ihre Zeilen in
[`archiv/README.md`](archiv/README.md) (nur auf Nachfrage lesen). Ändert ein Ticket seinen Status auf `erledigt` oder
`verworfen`, verschiebt k3c-workbench Datei und Zeile dorthin, beim Zurücksetzen zurück.
