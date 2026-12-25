# Backlog

Offene und eingeplante Tickets, eine Zeile pro Ticket; erledigte und verworfene stehen in [`archiv/README.md`](archiv/README.md).
Jedes Ticket ist eine eigene Datei nach [`../vorlagen/ticket.md`](../vorlagen/ticket.md) und eine Spec (SDD, siehe
[`../arbeitsweise.md`](../arbeitsweise.md)). Anlegen und ändern nur über k3c-workbench (`plan_create`, `plan_set`);
`task test` prüft Dateien und beide Index-Dateien.

## Offen

| Nr. | Domäne | Typ | Prio | Status | Sprint | Titel |
|---|---|---|---|---|---|---|
| [B-895](B-895-workbench-webview-speicherleck.md) | DEV | Problem | hoch | eingeplant | NW6 | Die Workbench bleibt nach einer Stunde mit parallelen Prüfläufen unter 500 MiB |
| [B-908](B-908-pages-bausatz.md) | PLAT | Idee | mittel | eingeplant | NW13 | Die Präsentationsseite zeigt das gemalte Spiel und den heutigen Weg zum Bauen |
| [B-936](B-936-musik-ruhiger.md) | CLI | Problem | mittel | eingeplant | NW3 | Sieg und Fest klingen ruhig und warm wie der Rest der Musik |
| [B-1008](B-1008-kronenraub-ueberlebt-laden-nicht.md) | SIM | Problem | hoch | eingeplant | NW3 | Die Krone liegt nach dem Laden dort am Boden, wo der Gegner sie trug |
| [B-1090](B-1090-replay-blend-auf-game-blend.md) | CLI | Schuld | niedrig | eingeplant | NW5 | replay/blend.rs auf game/blend.rs umstellen |
| [B-1091](B-1091-importregel-ausnahmen-fachmodule.md) | CLI | Schuld | niedrig | eingeplant | NW5 | Importregel der Fachmodule hat fünf bekannte Ausnahmen |
| [B-1094](B-1094-plattform-fenster-api.md) | PLAT | Schuld | niedrig | eingeplant | NW5 | Die Plattform bekommt eine Fenster-API für Größe, Lage und Rahmen |
| [B-1102](B-1102-spiel-story-an-sim-anbinden.md) | SIM | Schuld | mittel | eingeplant | NW5 | Das Spiel zeigt die Geschichte der Sim, Campaign trägt die WorldDef |
| [B-1115](B-1115-rust-f12-pixel-und-maus.md) | CLI | Schuld | niedrig | eingeplant | NW5 | Ein Mausklick wählt in der Werte-Seite (F10) die Stelle in der Welt |
| [B-1118](B-1118-rust-spiel-icon-manifest-ressource.md) | CLI | Schuld | mittel | eingeplant | NW5 | Die Spiel-EXE trägt Symbol und Manifest |
| [B-1141](B-1141-rust-paket-auf-anderem-pc-abnehmen.md) | INF | Schuld | mittel | eingeplant | NW13 | Das Spielpaket startet auf einem anderen PC |
| [B-1155](B-1155-welt-schalter-nach-ru41-entfernen.md) | SIM | Schuld | niedrig | eingeplant | NW6 | Welt-Dateien schalten Wetter, Reittiere, Einsiedler und Fest selbst |
| [B-1174](B-1174-balancing-rechenmodell-startwerte.md) | SIM | Idee | niedrig | eingeplant | BAL11 | Balancing rechnet Startwerte vor und wählt die Schrittweite aus der Empfindlichkeit |
| [B-1243](B-1243-das-rufhorn-laesst-sich-nicht-ausloesen.md) | CLI | Problem | mittel | eingeplant | NW3 | Am Rufhorn steht, was zum Auslösen fehlt |
| [B-1251](B-1251-mauer-und-turmausbau-haengen-vom-ausbau.md) | CLI | Idee | mittel | eingeplant | NW3 | Turm und Mauer nennen die Hub-Stufe für den nächsten Ausbau |
| [B-1276](B-1276-plan-set-sprint-ohne-pruefung.md) | DEV | Problem | niedrig | eingeplant | NW6 | Ein Ticket nimmt nur einen vorhandenen Sprint an |
| [B-1282](B-1282-balance-tune-abbruch-je-lauf.md) | SIM | Schuld | niedrig | eingeplant | NW6 | k3c-balance: Rückruf je Lauf in TuneOptions und Targets, damit --tune wie Go nach jedem Lauf abbricht |
| [B-1285](B-1285-abnahme-ru40-sim-balance-gen.md) | CLI | Schuld | mittel | eingeplant | BAL11 | Nach Aufhebung der Sperre laufen Simulation und Balancing einmal über alle Welten |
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
| [B-1382](B-1382-seekarte-gemalt.md) | CLI | Idee | hoch | eingeplant | NW8 | Die Seekarte ist gemalt und füllt das Bild |
| [B-1383](B-1383-letzte-alte-grafik.md) | CLI | Problem | hoch | eingeplant | NW8 | Ladebilder und Spielauswahl sind gemalt, alte Grafik ist weg |
| [B-1384](B-1384-gebiete-der-endbosse.md) | CLI | Idee | mittel | eingeplant | NW8 | Jeder Endboss hat sein eigenes Gebiet |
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
| [B-1409](B-1409-stillgelegte-tests-wecken.md) | INF | Schuld | niedrig | eingeplant | NW6 | Stillgelegte Tests laufen wieder oder sind entfernt |
| [B-1410](B-1410-vorschau-mit-menue-und-welt-umschalter.md) | DEV | Idee | hoch | eingeplant | NW11 | Die Vorschau hat ein Menü und einen Umschalter für die Welt |
| [B-1411](B-1411-ein-tor-fuer-beide-treppen.md) | CLI | Idee | mittel | eingeplant | NW8 | Treppe runter und Treppe hoch sind dasselbe Tor |
| [B-1412](B-1412-meteor-gewitter-eisenwall-klingen.md) | CLI | Idee | mittel | eingeplant | NW9 | Meteor, Gewitter und Eisenwall klingen nach dem, was man sieht |
| [B-1413](B-1413-eigener-fluss-je-tiefe.md) | CLI | Idee | mittel | eingeplant | NW8 | Jede Tiefe hat ihren eigenen Höhlenfluss |
| [B-1414](B-1414-gebaeudeseite-je-welt-gliedern.md) | DEV | Idee | mittel | eingeplant | NW11 | Die Gebäudeseite der Vorschau ist je Welt gegliedert |
| [B-1415](B-1415-gemerkte-aenderungen-auf-der-startseite.md) | DEV | Idee | mittel | eingeplant | NW11 | Gemerkte Änderungen stehen auf der Startseite und lassen sich bearbeiten |
| [B-1416](B-1416-malwerkzeug-bemerkt-aenderungen-in-fremden-gruppen-nicht.md) | DEV | Problem | mittel | eingeplant | TI2 | Malwerkzeug bemerkt Änderungen in mitbenutzten Gruppen nicht |
| [B-1417](B-1417-eigene-welten-mit-gemalter-landschaft-und-siedlung.md) | CLI | Idee | hoch | eingeplant | TI4 | Ägypten, Sengoku und Britannien haben ihre eigene gemalte Landschaft und Siedlung |
| [B-1418](B-1418-besondere-bauten-je-welt.md) | SIM | Idee | mittel | eingeplant | TI6 | Jede eigene Welt hat besondere Bauten mit eigener Wirkung |
| [B-1420](B-1420-leute-gehen-natuerlich.md) | CLI | Idee | hoch | eingeplant | NW8 | Bürger und Truppen gehen und laufen natürlich |
| [B-1421](B-1421-vorschau-seite-reittiere.md) | DEV | Idee | mittel | eingeplant | NW11 | Die Vorschau hat eine Seite Reittiere |
| [B-1422](B-1422-neun-reittiere-gemalt.md) | PAP | Idee | mittel | eingeplant | TI5 | Die neun fehlenden Reittiere sind gemalt |
| [B-1423](B-1423-reittiere-in-den-welten-verteilt.md) | SIM | Idee | mittel | eingeplant | TI5 | Alle Reittiere sind in den Welten zu finden |
| [B-1424](B-1424-waffen-kommen-in-der-tiefe-an.md) | SIM | Idee | hoch | eingeplant | NW9 | Schwerter und Bögen kommen auch in der Tiefe an |
| [B-1427](B-1427-alte-grafik-komplett-abbauen.md) | CLI | Idee | hoch | eingeplant | NW14 | Das Spiel lädt nur noch gemalte Bilder, Papier und Rig sind entfernt |
| [B-1428](B-1428-portal-abstand-zum-bau-in-der-tiefe.md) | SIM | Idee | mittel | eingeplant | NW9 | Der Kronendieb ist auch in den tiefen Ebenen einzuholen |
| [B-1429](B-1429-texte-mit-alten-preisen-und-wegen.md) | INF | Idee | niedrig | eingeplant | NW6 | Regeltexte nennen heutige Preise, Werkstätten und Wege |
| [B-1430](B-1430-eiswall-knistert-muenzen-klimpern.md) | CLI | Idee | mittel | eingeplant | NW9 | Der Eiswall knistert vor Kälte, Münzen klimpern wie echtes Gold |
| [B-1431](B-1431-ninja-dojo-in-sengoku.md) | SIM | Idee | mittel | eingeplant | TI6 | Das Ninja-Dojo macht aus Kriegern Ninjas im Hinterhalt |
| [B-1432](B-1432-info-schild-neben-jedem-gebaeude.md) | CLI | Idee | mittel | eingeplant | NW3 | Ein kleines Schild neben jedem Gebäude öffnet eine Tafel mit allem Wichtigen |
| [B-1433](B-1433-schild-am-reittier-gatter.md) | CLI | Idee | mittel | eingeplant | TI5 | Vor jedem Reittier-Gatter zeigt ein Schild Preis und Stärken des Tieres |
| [B-1434](B-1434-laderaum-nach-dem-endboss-kaufen.md) | CLI | Idee | niedrig | eingeplant | NW3 | Der Laderaum am Schiff lässt sich auch nach dem Endboss kaufen |
| [B-1435](B-1435-getrennte-ebenen-burgfall-reparatur-buerger.md) | SIM | Problem | hoch | eingeplant | NW9 | Auch in einer Ebene ohne König geht nichts unbemerkt oder verloren |
| [B-1436](B-1436-abnahme-laeufe-nw8.md) | CLI | Schuld | mittel | eingeplant | TI2 | Abnahme-Läufe NW8 |
| [B-1437](B-1437-hub-haeuser-ueberlappen-nicht.md) | SIM | Problem | mittel | eingeplant | NW10 | Häuser im Hub stehen nebeneinander und überdecken sich nicht |
| [B-1438](B-1438-abnahme-laeufe-nw9.md) | CLI | Schuld | mittel | eingeplant | TI2 | Abnahme-Läufe NW9 |

## Archiv

Erledigte und verworfene Tickets liegen in [`archiv/`](archiv/), ihre Zeilen in
[`archiv/README.md`](archiv/README.md) (nur auf Nachfrage lesen). Ändert ein Ticket seinen Status auf `erledigt` oder
`verworfen`, verschiebt k3c-workbench Datei und Zeile dorthin, beim Zurücksetzen zurück.
