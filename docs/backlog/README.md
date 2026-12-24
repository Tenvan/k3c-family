# Backlog

Offene und eingeplante Tickets, eine Zeile pro Ticket; erledigte und verworfene stehen in [`archiv/README.md`](archiv/README.md).
Jedes Ticket ist eine eigene Datei nach [`../vorlagen/ticket.md`](../vorlagen/ticket.md) und eine Spec (SDD, siehe
[`../arbeitsweise.md`](../arbeitsweise.md)). Anlegen und ändern nur über k3c-workbench (`plan_create`, `plan_set`);
`task test` prüft Dateien und beide Index-Dateien.

## Offen

| Nr. | Domäne | Typ | Prio | Status | Sprint | Titel |
|---|---|---|---|---|---|---|
| [B-622](B-622-fackeln-als-spielobjekt.md) | SIM | Idee | niedrig | eingeplant | AB1 | Fackeln gibt es als Spielobjekt mit Licht in der Nacht |
| [B-889](B-889-nativ-debug-werte-und-logs.md) | CLI | Idee | hoch | eingeplant | AB1 | Das native Spiel zeigt Debug-Werte der Sim (F10) und loggt Zustandswechsel und Zusammenfassungen |
| [B-890](B-890-nativ-hud-icons-statt-namen.md) | CLI | Idee | hoch | eingeplant | AB1 | Das HUD des nativen Spiels zeigt Ressourcen als Icon mit Zahl statt als Namen |
| [B-891](B-891-biom-eigenschaften-je-welt.md) | SIM | Idee | mittel | eingeplant | AB1 | Biome haben einstellbare Eigenschaften (Walddichte, Steindichte, Baumarten-Mischung), aus dem Seed gewürfelt oder im Welten-Editor fest gesetzt |
| [B-895](B-895-workbench-webview-speicherleck.md) | DEV | Problem | hoch | eingeplant | AB1 | Die Oberfläche der Workbench wächst nicht unbegrenzt im Speicher und bleibt nach Stunden mit parallelen Prüfläufen bedienbar |
| [B-908](B-908-pages-bausatz.md) | PLAT | Idee | mittel | eingeplant | AB1 | Die Präsentationsseite zeigt das Spiel als Bausatz: Einzelspieler und Couch-Koop, nativ, frei für nicht-kommerzielle Nutzung, eigene Welten mit dem MCP-Server |
| [B-910](B-910-abnahme-bi2.md) | CLI | Idee | mittel | eingeplant | AB1 | Abnahme BI2: Biom-Darstellung ist gesichtet, Grafik gerendert und Golden geprüft |
| [B-911](B-911-papierschnitt-tasten-icons.md) | PAP | Idee | mittel | eingeplant | AB1 | Tastenkappen und Xbox-Tasten gibt es als Papierschnitt-Icons der Gruppe icons |
| [B-913](B-913-abnahme-ep1.md) | CLI | Idee | mittel | eingeplant | AB1 | Ralf nimmt EP1 ab: Eingabe-Profile und Tasten-Icons an TV und PC geprüft |
| [B-914](B-914-abnahme-st2.md) | CLI | Idee | mittel | eingeplant | AB1 | Ralf nimmt ST2 ab: Testing-Menü und Stresstest-Bericht am PC geprüft |
| [B-936](B-936-musik-ruhiger.md) | CLI | Problem | mittel | eingeplant | NW3 | Sieg und Fest klingen ruhig und warm wie der Rest der Musik |
| [B-938](B-938-weltauswahl-menue.md) | CLI | Idee | mittel | eingeplant | AB1 | Neues Spiel beginnt mit der Weltauswahl im großen Bild, Spielstände und Pausenmenü zeigen das kleine |
| [B-940](B-940-kampf-assets.md) | PAP | Idee | mittel | eingeplant | AB1 | Papierschnitt-Assets für Krone, Banner, Schild, Zahlstellen, Portal-HP und Münzschauer ersetzen die gezeichneten Formen |
| [B-941](B-941-ausloeser-pfahl-vor-tor.md) | SIM | Problem | mittel | eingeplant | AB1 | Der Angriffs-Auslöser steht als Horn auf einem Pfahl vor dem Tor statt schwebend dahinter |
| [B-942](B-942-schild-gestell-burgstufe.md) | SIM | Idee | mittel | eingeplant | AB1 | Schilde gibt es erst ab höherer Burgstufe, gestapelt auf einem Gestell neben der Burg |
| [B-944](B-944-xbox-tasten-testseite.md) | CLI | Problem | hoch | eingeplant | AB1 | Xbox-Controller-Tasten stimmen wieder, mit Testseite in den Entwickleroptionen |
| [B-947](B-947-hintergrundmauern-luecken.md) | CLI | Problem | mittel | eingeplant | AB1 | Die durchgezogenen Hintergrundmauern haben keine Lücken mehr |
| [B-948](B-948-baeume-groesser.md) | CLI | Problem | mittel | eingeplant | AB1 | Bäume erscheinen in passender Größe statt zu klein |
| [B-949](B-949-ladescreen-huebsch.md) | CLI | Idee | niedrig | eingeplant | AB1 | Der Ladescreen ist im Stil des Spiels gestaltet |
| [B-953](B-953-truhen-fontaene.md) | SIM | Problem | mittel | eingeplant | AB1 | Truhen geben zehnmal mehr Gold und werfen es als Fontäne auf den Boden |
| [B-962](B-962-seekarte-im-spiel.md) | CLI | Idee | hoch | eingeplant | AB1 | Am Hafen wählen die Spieler die Zielinsel auf einer Seekarte |
| [B-964](B-964-seekarte-spiel-grafik.md) | PAP | Idee | mittel | eingeplant | AB1 | Die Seekarte im Spiel ist eine gestaltete Papierschnitt-Karte statt gezeichneter Formen |
| [B-974](B-974-geschichte-einblendung-spiel.md) | CLI | Idee | mittel | eingeplant | AB1 | Das Spiel blendet die Geschichtszeilen an den Wendepunkten je Spielerhälfte ein |
| [B-977](B-977-seekarte-schiffsfahrt.md) | CLI | Idee | mittel | eingeplant | AB1 | Beim Inselwechsel fährt das Schiff im Vollbild über die Seekarte zur Zielinsel |
| [B-997](B-997-fracht-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Ladeplätze am Steg und Fracht an Deck sind im Spiel sichtbar |
| [B-998](B-998-doppel-truhe-asset-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Die Doppel-Truhe hat ein eigenes Bild und zeigt, welcher Monarch fehlt |
| [B-999](B-999-wetter-vorboten-darstellung.md) | CLI | Idee | mittel | eingeplant | AB1 | Vorboten, Taifun und Flut sind im Spiel sichtbar und hörbar |
| [B-1000](B-1000-reittiere-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Gatter und Welt-Reittiere sind im Spiel sichtbar, der Monarch reitet sein gekauftes Tier |
| [B-1001](B-1001-einsiedler-assets-anzeige.md) | CLI | Idee | mittel | eingeplant | AB1 | Hütte, Figur und Bauwerk der Welt sind im Spiel sichtbar |
| [B-1002](B-1002-fest-darstellung-musik.md) | CLI | Idee | niedrig | eingeplant | AB1 | Das Fest zeigt Jubel, Himmels-Effekt je Welt und spielt Festmusik |
| [B-1008](B-1008-kronenraub-ueberlebt-laden-nicht.md) | SIM | Problem | hoch | eingeplant | AB1 | Ein laufender Kronenraub bleibt nach Verlassen und Weiter bestehen |
| [B-1011](B-1011-abnahme-gs2-seekarte.md) | CLI | Frage | mittel | eingeplant | AB1 | Abnahme GS2: Seekarte als Papierschnitt und Schiffsfahrt sind am TV gesichtet, Gen-Läufe geprüft |
| [B-1021](B-1021-abnahme-ru1-rust-workspace.md) | INF | Idee | mittel | eingeplant | BAL11 | Abnahme RU1: Rust-Workspace, check:race und CI-Lauf prüfen |
| [B-1028](B-1028-ru4-abnahme-gen-race.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme RU4: Gen- und Race-Läufe sowie Hardware-Prüfung der Rust-Plattform stehen aus |
| [B-1027](B-1027-abnahme-laeufe-ru3.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU3 |
| [B-1048](B-1048-abnahme-laeufe-ru7.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU7: Grafik laden samt gerenderter Grafik und Race sind grün |
| [B-1043](B-1043-gehlinie-ufer.md) | CLI | Idee | mittel | eingeplant | AB1 | Gehlinie liegt bei 58 % der Ansicht, das Ufer ist 7 % hoch |
| [B-1044](B-1044-fluss-spiegelt-welt.md) | CLI | Idee | mittel | eingeplant | AB1 | Der Fluss spiegelt die Welt über der Gehlinie |
| [B-1045](B-1045-mehr-welt-sichtbar.md) | CLI | Idee | mittel | eingeplant | AB1 | Die Ansicht zeigt etwa 5 Monarchenhöhen Welt über der Gehlinie |
| [B-1046](B-1046-toenung-licht-dunst.md) | CLI | Idee | mittel | eingeplant | AB1 | Tageszeit und Ereignis tönen das ganze Bild, Lichtquellen haben einen Lichthof |
| [B-1047](B-1047-wald-nach-rodung.md) | CLI | Idee | mittel | eingeplant | AB1 | Der Wald wird mit dem Roden offener und heller |
| [B-1050](B-1050-abnahme-ru8-sim-zustand-race-und-golden.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme RU8: Race- und Golden-Läufe des Rust-Sim-Zustands stehen aus |
| [B-1052](B-1052-abnahme-laeufe-ru5.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU5 |
| [B-1059](B-1059-abnahme-ru13-welt-akteure.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme RU13: Gen, Bildtests, Race und Sichtprüfung der Standbilder |
| [B-1057](B-1057-ru38-abnahme-sim-balance-gen.md) | SIM | Schuld | mittel | eingeplant | BAL11 | RU38 Abnahme: Fenster-Messung der Wiedergabe, Sim, Balance und Gen |
| [B-1062](B-1062-ru17-abnahme-sim-balance-gen.md) | CLI | Schuld | mittel | eingeplant | BAL11 | RU17 Abnahme: Sim, Balance, Gen und Sichtprüfung Effekte und Ton |
| [B-1064](B-1064-ru16-abnahme-sim-balance-gen.md) | CLI | Schuld | mittel | eingeplant | BAL11 | RU16 Abnahme: Sim, Balance, Gen und Sichtprüfung Gebäude und Objekte |
| [B-1068](B-1068-abnahme-ru20.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme RU20: Sichtprüfung HUD und Gen-Läufe |
| [B-1074](B-1074-gate-messung-g2-ruhiger-pc-mini-pc.md) | CLI | Schuld | mittel | eingeplant | AB1 | Gate-Messung G2 am ruhigen PC und Mini-PC samt Sichtprüfung (aus RU39.2) |
| [B-1081](B-1081-abnahme-ru11-sim-einheiten-gegner.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme RU11: Sim, Balance und Gen für Einheiten und Gegner in Rust |
| [B-1086](B-1086-abnahme-laeufe-sim-insel.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe Sim Insel |
| [B-1084](B-1084-abnahme-laeufe-ru15-sim-kampf-bosse.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU15: Sim, Balance, Gen und Race für Kampf, Bosse, Krone, Portale in Rust |
| [B-1090](B-1090-replay-blend-auf-game-blend.md) | CLI | Schuld | niedrig | eingeplant | NW5 | replay/blend.rs auf game/blend.rs umstellen |
| [B-1091](B-1091-importregel-ausnahmen-fachmodule.md) | CLI | Schuld | niedrig | eingeplant | NW5 | Importregel der Fachmodule hat fünf bekannte Ausnahmen |
| [B-1093](B-1093-ru14-abnahme-laeufe.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe Sim Welt-Schritt, Kampagne, Schiff und Vorschau |
| [B-1094](B-1094-plattform-fenster-api.md) | PLAT | Schuld | niedrig | eingeplant | NW5 | Die Plattform bekommt eine Fenster-API für Größe, Lage und Rahmen |
| [B-1096](B-1096-abnahme-laeufe-ru26-spielschleife.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU26: Sim, Balance, Gen und Race für die Rust-Spielschleife |
| [B-1098](B-1098-abnahme-ru21-store-room.md) | SRV | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU21: Sim, Balance, Gen und Race für Rust-Store und Raum (Lane zweit) |
| [B-1101](B-1101-abnahme-ru18-sim-wirtschaft-bau-monarch.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme RU18: Sim, Balance, Gen, Race und Golden-Abgleich der neuen Rust-Sim-Teile |
| [B-1102](B-1102-spiel-story-an-sim-anbinden.md) | SIM | Schuld | mittel | eingeplant | NW5 | Das Spiel zeigt die Geschichte der Sim, Campaign trägt die WorldDef |
| [B-1104](B-1104-abnahme-laeufe-ru19.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU19 (Sim, Balance, Gen, Race) auf dem Second Worker |
| [B-1107](B-1107-rust-client-sim-sicht-ohne-insel.md) | CLI | Problem | mittel | eingeplant | AB1 | Rust-Client: Anzeige rechnet ohne IslandRef (Lager-Maximum, Bau des Endbosses) und ohne Geschichte |
| [B-1112](B-1112-abnahme-laeufe-ru29.md) | CLI | Schuld | niedrig | eingeplant | BAL11 | Abnahme-Läufe RU29 (Race, Gen) und Prüfliste für Ralf, Lane zweit |
| [B-1115](B-1115-rust-f12-pixel-und-maus.md) | CLI | Schuld | niedrig | eingeplant | NW5 | Ein Mausklick wählt in der Werte-Seite (F10) die Stelle in der Welt |
| [B-1117](B-1117-menu-stress-starter-verdrahten.md) | CLI | Schuld | hoch | eingeplant | AB1 | Menü bekommt den Stress-Starter des Spiels (MenuSet und Verdrahtung) |
| [B-1118](B-1118-rust-spiel-icon-manifest-ressource.md) | CLI | Schuld | mittel | eingeplant | NW5 | Die Spiel-EXE trägt Symbol und Manifest |
| [B-1119](B-1119-ru30-abnahme-messen-stresstest-aufnahme.md) | CLI | Schuld | mittel | eingeplant | AB1 | RU30 Abnahme: Messläufe, Stresstest und Aufnahmevergleich des Rust-Spiels |
| [B-1125](B-1125-rust-hud-insel-fuer-wirtschaft-werte.md) | CLI | Problem | mittel | eingeplant | AB1 | Rust-HUD rechnet Beutel-Obergrenze und Tausch-Hinweis ohne Insel (Abweichung von Go) |
| [B-1126](B-1126-ru53-abnahme-skills-inselwahl.md) | CLI | Schuld | mittel | eingeplant | BAL11 | RU53 Abnahme: Skills lernen und Inselwahl im Rust-Spiel (Sim, Gen, Race, Spieltest) |
| [B-1123](B-1123-abnahme-ru35-paket-und-ci.md) | INF | Schuld | mittel | eingeplant | AB1 | Abnahme RU35: Rust-Paket, CI-Lauf und schwere Läufe auf dem Second Worker |
| [B-1141](B-1141-rust-paket-auf-anderem-pc-abnehmen.md) | INF | Schuld | mittel | eingeplant | AB1 | Abnahme: Das Rust-Paket dist/k3c-game startet auf einem anderen PC und die Lizenzdatei genügt |
| [B-1130](B-1130-ru55-abnahme-look-aufnahmen-referenz.md) | CLI | Schuld | mittel | eingeplant | AB1 | RU55 Abnahme: Aufnahmen gegen K2C-Referenz, Bildvergleich und Frame-Zeit (Lane zweit) |
| [B-1146](B-1146-waldwand-baeume-leitmotive-im-spiel.md) | CLI | Idee | mittel | eingeplant | AB1 | Waldwand, acht neue Bäume und Leitmotive im Rust-Spiel anbinden |
| [B-1147](B-1147-schiff-geruest-bauplatz-breiten.md) | CLI | Problem | mittel | eingeplant | AB1 | Schiff-Baustelle mit eigenem Gerüst, Bauplatz-Breiten für Schiff und Burg |
| [B-1148](B-1148-schiffsrumpf-4-bis-5-m.md) | PAP | Problem | niedrig | eingeplant | AB1 | Schiffsrumpf auf 4 bis 5 M Länge zeichnen |
| [B-1149](B-1149-plantage-wachstumsstufen-pappel.md) | CLI | Problem | mittel | eingeplant | AB1 | Plantage-Wachstumsstufen wieder unterscheidbar machen |
| [B-1150](B-1150-leitmotive-luftperspektive.md) | PAP | Problem | niedrig | eingeplant | AB1 | Leitmotive mit Luftperspektive: weniger Kontrast |
| [B-1156](B-1156-kritische-fragen-ru59-ru62.md) | INF | Frage | mittel | eingeplant | AB1 | Kritische Entscheidungen aus RU59 bis RU62 (selbst entschieden, zur Durchsicht) |
| [B-1154](B-1154-abnahme-ru62-sim-balance-gen.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme-Läufe RU62: Sim, Balance, Gen samt Golden und Race |
| [B-1155](B-1155-welt-schalter-nach-ru41-entfernen.md) | SIM | Schuld | niedrig | eingeplant | NW6 | Welt-Dateien schalten Wetter, Reittiere, Einsiedler und Fest selbst |
| [B-1162](B-1162-messluecken-gate-g4.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Die Gate-Messung ist vollständig: Lauf mit 300 s und VSync, FPS ohne Deckel, RAM von Rust gegen Go |
| [B-1174](B-1174-balancing-rechenmodell-startwerte.md) | SIM | Idee | mittel | eingeplant | BAL11 | Das Balancing berechnet Startwerte vorab, kalibriert sie in der Simulation und tunt über die Empfindlichkeit je Hebel |
| [B-1183](B-1183-stimmung-reste-wolken-monumental-wellen.md) | CLI | Idee | mittel | eingeplant | AB1 | Stimmung: Wolken, monumentaler Hintergrund und Wellenstriche fehlen noch |
| [B-1181](B-1181-licht-assets-fackeln-lampen-feuerschalen.md) | PAP | Idee | mittel | eingeplant | AB1 | Lichtquellen als Assets: animierte Flammen, Fackeln, Lampen und Feuerschalen mit Ankerpunkten an Gebäuden |
| [B-1182](B-1182-bauplaetze-abstand-nach-gebaeudegroesse.md) | SIM | Problem | mittel | eingeplant | AB1 | Die festen Bauplätze im Hub überlappen sich, ihr Abstand soll der Gebäudegröße folgen |
| [B-1184](B-1184-abnahme-la1-stimmung.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Abnahme LA1: Stimmung und Look-Anbindung (FPS-Messung, Gen, Race) |
| [B-1185](B-1185-abnahme-la2-look-nachtraege.md) | CLI | Schuld | mittel | eingeplant | AB1 | Abnahme LA2: Cheat-Panel, Wolken, Wellenstriche, Licht-Assets, Leitmotive (PC-Abnahme, Gen, Race) |
| [B-1186](B-1186-hud-baustellen-gebaeudenamen-haendler.md) | CLI | Idee | mittel | eingeplant | AB1 | HUD: Baustellen-Texte kleiner mit Icons und x/n, Gebäudename über dem Monarchen, Händler und Stände sichtbar |
| [B-1187](B-1187-biome-dicht-radar-landstreicher-taverne.md) | SIM | Idee | mittel | eingeplant | AB1 | Biome: dichter Bewuchs, Biome am Radar, Landstreicher-Lager zwischen Bäumen und Taverne an der Lagerstelle |
| [B-1188](B-1188-hafen-start-biome-bewuchs.md) | SIM | Idee | mittel | eingeplant | AB1 | Hafen als Startpunkt neuer Spiele, ein bis zwei Biome vom Lager, vom Wald umgeben und freizuräumen |
| [B-1189](B-1189-abnahme-la3-bauplaetze.md) | SIM | Schuld | mittel | eingeplant | BAL11 | Abnahme LA3: Bauplätze nach Gebäudegröße (PC-Sichtprüfung, Race, Rust-Aufzeichnung) |
| [B-1243](B-1243-das-rufhorn-laesst-sich-nicht-ausloesen.md) | CLI | Problem | mittel | eingeplant | NW3 | Am Rufhorn steht, was zum Auslösen fehlt |
| [B-1251](B-1251-mauer-und-turmausbau-haengen-vom-ausbau.md) | CLI | Idee | mittel | eingeplant | NW3 | Turm und Mauer nennen die Hub-Stufe für den nächsten Ausbau |
| [B-1264](B-1264-wald-frame-zeit-messen.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Die Frame-Zeit des dichteren Waldes ist gemessen (Replay headless, Vorher/Nachher) |
| [B-1265](B-1265-abnahme-laeufe-ru36.md) | CLI | Schuld | niedrig | eingeplant | BAL11 | Abnahme-Läufe RU36: Sim, Balance, Gen samt Golden und Race |
| [B-1272](B-1272-ru33-abnahme.md) | CLI | Idee | mittel | eingeplant | BAL11 | Abnahme RU33: Fensterlauf sim run, Sim-, Balance- und Gen-Läufe |
| [B-1276](B-1276-plan-set-sprint-ohne-pruefung.md) | DEV | Problem | niedrig | eingeplant | NW6 | Ein Ticket nimmt nur einen vorhandenen Sprint an |
| [B-1282](B-1282-balance-tune-abbruch-je-lauf.md) | SIM | Schuld | niedrig | eingeplant | NW6 | k3c-balance: Rückruf je Lauf in TuneOptions und Targets, damit --tune wie Go nach jedem Lauf abbricht |
| [B-1285](B-1285-abnahme-ru40-sim-balance-gen.md) | CLI | Frage | mittel | eingeplant | BAL11 | Abnahme RU40: Sim, Balance, Gen und Fensterläufe der Spiel-EXE am PC |
| [B-1295](B-1295-abnahme-pc-rust-werkzeuge.md) | DEV | Frage | mittel | eingeplant | AB1 | Abnahme am PC: Rust-Workbench und Rust-Studio (Fenster, Dev-Betrieb, MCP, Bauzeit) |
| [B-1328](B-1328-e2e-niederlage-pfad.md) | INF | Schuld | niedrig | eingeplant | NW6 | Der e2e-Ablauf deckt Niederlage und Rückkehr ins Hauptmenü wieder ab |
| [B-1330](B-1330-plan-create-status-eingeplant.md) | DEV | Schuld | mittel | eingeplant | NW6 | plan_create legt Tickets sofort mit Status eingeplant an, offen entfällt |
| [B-1333](B-1333-begleiter-dritter-spieler.md) | SIM | Idee | mittel | eingeplant | KO1 | Dritter Spieler als Begleiter, der per Taste zwischen den zwei Monarchen wechselt |
| [B-1345](B-1345-f12-bild-wie-im-fenster.md) | CLI | Problem | niedrig | eingeplant | NW5 | F12 speichert das Bild so, wie es im Fenster steht |
| [B-1370](B-1370-flaechenangriffe-kuendigen-sich-an.md) | SIM | Idee | mittel | eingeplant | NW7 | Flächenangriffe kündigen sich an und nennen ihren Ort |
| [B-1371](B-1371-eigene-welten-aegypten-und-sengoku-starten.md) | SIM | Problem | mittel | eingeplant | TI2 | Die eigenen Welten Ägypten und Sengoku starten wieder |
| [B-1372](B-1372-reittiere-eigener-welten-sind-gemalt.md) | PAP | Idee | niedrig | eingeplant | NW8 | Die Reittiere der eigenen Welten sind gemalt |
| [B-1373](B-1373-umhang-von-spieler-zwei-wird-eingefaerbt.md) | CLI | Schuld | mittel | eingeplant | TI2 | Der Umhang von Spieler 2 wird eingefärbt statt doppelt gemalt |
| [B-1374](B-1374-burg-bleibt-im-geteilten-bild-sichtbar.md) | CLI | Problem | mittel | eingeplant | TI2 | Die Burg bleibt im geteilten Bild ganz sichtbar |
| [B-1375](B-1375-zaubergeste-auch-in-trab-und-galopp.md) | CLI | Problem | niedrig | eingeplant | TI2 | Der König zeigt die Zaubergeste auch in Trab und Galopp |
| [B-1376](B-1376-seltene-haenger-beim-anzeigen-klaeren.md) | PLAT | Problem | niedrig | eingeplant | TI2 | Seltene Hänger beim Anzeigen des Bilds sind geklärt |
| [B-1377](B-1377-ton-atlas-meldung-beim-start-verschwindet.md) | CLI | Schuld | niedrig | eingeplant | TI2 | Der Start meldet keinen fehlenden Ton-Atlas mehr |
| [B-1378](B-1378-abnahme-laeufe-gml.md) | CLI | Schuld | mittel | eingeplant | TI2 | Abnahme-Läufe GML |
| [B-1379](B-1379-abnahme-laeufe-tie.md) | CLI | Schuld | mittel | eingeplant | TI2 | Abnahme-Läufe TIE |
| [B-1381](B-1381-seekarte-oeffnen-waehlen-schliessen.md) | SIM | Problem | hoch | eingeplant | NW8 | Die Seekarte lässt sich öffnen, bedienen und schließen |
| [B-1382](B-1382-seekarte-gemalt.md) | CLI | Idee | hoch | eingeplant | NW8 | Die Seekarte ist gemalt und füllt das Bild |
| [B-1383](B-1383-letzte-alte-grafik.md) | CLI | Problem | hoch | eingeplant | NW8 | Ladebilder und Spielauswahl sind gemalt, alte Grafik ist weg |
| [B-1384](B-1384-gebiete-der-endbosse.md) | CLI | Idee | mittel | eingeplant | NW8 | Jeder Endboss hat sein eigenes Gebiet |
| [B-1385](B-1385-abstieg-nur-ueber-treppen.md) | SIM | Idee | hoch | eingeplant | NW8 | In die Tiefe geht es nur über Treppen |
| [B-1386](B-1386-menueklaenge-weich-und-warm.md) | CLI | Idee | mittel | eingeplant | NW9 | Die Menüklänge sind weich und warm |
| [B-1387](B-1387-radar-im-fluss.md) | CLI | Idee | hoch | eingeplant | NW9 | Das Radar ist wieder da, unten im Fluss über die ganze Breite |
| [B-1388](B-1388-ausdauer-und-startgold.md) | SIM | Idee | hoch | eingeplant | NW9 | Dreifache Ausdauer und 100 Gold zum Start |
| [B-1389](B-1389-flaschenpost-entfaellt.md) | SIM | Idee | mittel | eingeplant | NW9 | Die Flaschenpost ist komplett entfernt |
| [B-1390](B-1390-waldrand-fliessend.md) | CLI | Problem | mittel | eingeplant | NW9 | Waldrand und Sonnenstrahlen gehen fließend in die Landschaft über |
| [B-1391](B-1391-ablageplatz-am-aeussersten-tor.md) | SIM | Idee | hoch | eingeplant | NW9 | Das Lager steht auf beiden Seiten hinter der äußersten Mauer |
| [B-1392](B-1392-landstreicher-lager-nur-an-der-oberflaeche.md) | SIM | Idee | hoch | eingeplant | NW9 | Leute gibt es nur oben, in die Tiefe gehen sie von selbst |
| [B-1393](B-1393-hintergruende-deutlich-verschieden.md) | CLI | Idee | mittel | eingeplant | TI3 | Jede Landschaft hat mehrere deutlich verschiedene Hintergründe |
| [B-1394](B-1394-mehr-wahrzeichen-in-allen-ebenen.md) | CLI | Idee | mittel | eingeplant | TI3 | Mehr Wahrzeichen auf der Spielebene, in allen Ebenen und Welten |
| [B-1395](B-1395-kristall-adern-erkennbar.md) | CLI | Idee | hoch | eingeplant | NW9 | Man sieht auf den ersten Blick, wo man abbauen kann |
| [B-1396](B-1396-trupp-mit-abstand.md) | SIM | Idee | hoch | eingeplant | NW9 | Eigene Leute stehen nie übereinander, sondern als lockerer Trupp |
| [B-1397](B-1397-truppen-kaempfen-auf-dem-weg-zum-endboss.md) | SIM | Idee | hoch | eingeplant | NW9 | Truppen bekämpfen Gegner auf dem Weg zum Endboss |
| [B-1398](B-1398-ki-der-eigenen-leute.md) | SIM | Idee | mittel | eingeplant | NW10 | KI der eigenen Leute prüfen und verbessern |
| [B-1399](B-1399-cheat-menue-im-neuen-look.md) | CLI | Idee | mittel | eingeplant | NW4 | Das Cheat-Menü im Spiel passt zur gemalten Oberfläche und hat kleinere Schrift |
| [B-1400](B-1400-cheat-fenster-f4-entfernen.md) | CLI | Schuld | niedrig | eingeplant | NW4 | Das eigene Cheat-Fenster (F4) ist entfernt |
| [B-1401](B-1401-dungeon-master-reste-entfernen.md) | SRV | Schuld | niedrig | eingeplant | NW4 | Reste der Dungeon-Master-Seite sind entfernt |
| [B-1402](B-1402-vorschau-zeigt-welten.md) | DEV | Idee | mittel | eingeplant | NW11 | Die Vorschau zeigt alle Welten mit Inseln, Ebenen und Codes |
| [B-1403](B-1403-vorschau-zeigt-gebaeude.md) | DEV | Idee | mittel | eingeplant | NW11 | Die Vorschau zeigt alle Gebäude je Hub-Stufe mit Werten und Codes |
| [B-1404](B-1404-laeufe-ueber-task-statt-studio.md) | DEV | Schuld | mittel | eingeplant | NW12 | Simulationsläufe und Berichte startet und liest Claude über task |
| [B-1405](B-1405-studio-samt-mcp-server-entfernen.md) | DEV | Schuld | mittel | eingeplant | NW12 | Das Studio ist samt MCP-Server entfernt |
| [B-1406](B-1406-entscheidung-016-ohne-studio.md) | DEV | Schuld | mittel | eingeplant | NW12 | Entscheidung 016 und alle Regeln beschreiben die Arbeit ohne Studio |
| [B-1407](B-1407-abgebautes-bleibt-nach-dem-laden-weg.md) | SIM | Idee | hoch | eingeplant | TI2 | Gefällte Bäume und geöffnete Truhen bleiben nach dem Laden weg |
| [B-1408](B-1408-elite-flaechenschlag-mit-blutmond.md) | SIM | Idee | niedrig | eingeplant | TI2 | Der Flächenschlag der Elite-Gegner ist im Blutmond stärker |

## Archiv

Erledigte und verworfene Tickets liegen in [`archiv/`](archiv/), ihre Zeilen in
[`archiv/README.md`](archiv/README.md) (nur auf Nachfrage lesen). Ändert ein Ticket seinen Status auf `erledigt` oder
`verworfen`, verschiebt k3c-workbench Datei und Zeile dorthin, beim Zurücksetzen zurück.
