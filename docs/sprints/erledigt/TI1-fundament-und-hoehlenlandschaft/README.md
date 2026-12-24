# TI1 · SRV, CLI, PAP · Fundament der Ebenen und Höhlenlandschaft

- **Status:** erledigt
- **Projekt:** TIE
- **Domäne:** SRV, CLI, PAP
- **Reife:** bereit
- **Tickets:** B-1346, B-1347, B-1348, B-1349, B-1369, B-1350, B-1351, B-1352, B-1353, B-1354, B-1355, B-1356, B-1357, B-1358, B-1359, B-1360, B-1361, B-1362, B-1363, B-1364, B-1365, B-1366, B-1367, B-1368
- **Start-Commit:** 905331df5
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24

## Ausgangslage

Gemalt ist nur die Oberwelt. Der Shader reicht für die Tiefen fast aus, waldgebunden ist der Rust-Teil darüber; alle Blätter laden beim Start.

## Ziel

Alle vier Ebenen unter dem Wald sind gemalt und klingen eigen. Am Ende sichtbar: Ralf reitet allein oder zu zweit vom Wald durch Höhle, Mine, Eisenstollen und Kristallhöhle, mit eigenen Gegnern und Bossen, ohne Ruckler beim Wechsel.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

Die Tickets dieses Sprints › Anforderungen.

## Nicht-Ziele

Spielregeln, Balancing und Spielstand-Format; Welten Ägypten und Sengoku; Tiefen im Startfilm.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, dazu das Schreiben der Spielstände (B-1369) ohne Änderung am Format; die Simulation bleibt unberührt. Die früheren Entwürfe TI2 bis TI9 sind hier aufgegangen, weil alle Ebenen dieselben Dateien ändern und gleichzeitig entstanden sind.

- **Bereich:** `data/**`, `public/audio/**`, `rust/crates/{k3c-data,k3c-game,k3c-platform,k3c-room}/src/**`, `tools/{paint,preview,soundpaint,rustpaket,sync}/**`
- **Abhängig von:** GM4
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Ein Spieler in der Höhle, einer im Wald: beide Hälften gemalt, 60 Hz.

## Ausnahme- und Fehlerfälle

Höhlendaten kaputt: Die Höhle ist Papier, der Wald bleibt gemalt.

## Akzeptanzkriterien

- **AC-01** Die Farbtafeln des Walds sind vor und nach der Teilung gleich. (B-1346/AC-01)
- **AC-02** Unbekannte Reihe, unbekannte Lichtart oder leere Schichtliste nennt Datei und Feld. (B-1346/AC-02)
- **AC-03** Die Prüfsumme der Zeichenbefehle des Walds für vier Stunden an zwei Orten ist vor und nach dem Umbau gleich. (B-1346/AC-03)
- **AC-04** Eine kaputte Höhlendatei lässt den Wald gemalt. (B-1346/AC-04)
- **AC-05** Die Lichtquelle wechselt nur bei einer Stärke unter 0,02. (B-1346/AC-05)
- **AC-06** Ebenen ohne Himmel tönt ein Ereignis nicht wie den Himmel, in der Höhle nur das Lichtloch. (B-1346/AC-06)
- **AC-07** Nie liegen mehr als zwei Ebenenpakete geladen, nach der Frist ist das verlassene frei. (B-1347/AC-01)
- **AC-08** Je Bild werden höchstens 8 MiB hochgeladen. (B-1347/AC-02)
- **AC-09** Gemeinsam ≤ 600, Landschaft je Ebene ≤ 80, drei Gegner ≤ 60, Miniboss ≤ 25, Endboss ≤ 35, Ebene ≤ 200, Gemeinsam mit zwei Ebenen ≤ 1.050, Einzelblatt ≤ 16 MiB; die heutigen Überschreitungen (Wald, Monarch, Waldhäuptling) stehen als feste Ausnahmen mit ihrem Wert darin. (B-1347/AC-03)
- **AC-10** Das schlechteste Bild beim Ebenenwechsel dauert höchstens 16,7 ms, der Grafikspeicher bleibt unter 1,1 GiB. (B-1347/AC-04)
- **AC-11** Kommt der Spieler vor dem Paket an, bleibt nur seine Hälfte in der Blende und zeigt kein Papierbild. (B-1347/AC-05)
- **AC-12** Die Landschaft der Höhle braucht höchstens 80 MiB. (B-1348/AC-01)
- **AC-13** Mindestens drei Schichten liegen hinter dem Weg. (B-1348/AC-02)
- **AC-14** Ein Bild je Schicht steht in der Vorschau. (B-1348/AC-03)
- **AC-15** König, Bürger und Gegner heben sich vor den Farbtafeln aller vier Ebenen ab; das Bild steht in der Vorschau. (B-1348/AC-04)
- **AC-16** Der Knoten `tree` in der Höhle bleibt eine Wurzel und wird nicht als Waldbaum gezeichnet. (B-1349/AC-01)
- **AC-17** Fenster und Fackeln sind unter Tage zu jeder Stunde gleich hell. (B-1349/AC-02)
- **AC-18** Der Treffermoment jedes Wesens kommt aus dem Manifest. (B-1349/AC-03)
- **AC-19** Die drei Endbosse ohne Papierblatt sind eingetragen und zeigen ohne Blatt den Ersatz. (B-1349/AC-04)
- **AC-20** `data/sizes.json` hat für alle 20 Wesen der Tiefen eine Zeile, die Größen steigen von klein über stärker zu Boss. (B-1349/AC-05)
- **AC-21** Die Paketprüfung verlangt die Gruppe der Höhle. (B-1349/AC-06)
- **AC-22** Die Höhle steht zu Tag, Abend und Nacht in der Vorschau. (B-1349/AC-07)
- **AC-23** Sichern: Reihenfolge bleibt, der neueste wartende Stand gewinnt. (B-1369/AC-01)
- **AC-24** Beenden, Verlassen, Laden und Löschen warten auf das Schreiben. (B-1369/AC-02)
- **AC-25** Ein Schreibfehler landet im Log, ein Absturz im Faden beendet das Spiel nicht. (B-1369/AC-03)
- **AC-26** Der Takt mit Sicherung dauert höchstens 5 ms (p99). (B-1369/AC-04)
- **AC-27** Jede Chunk-Art aus `data/biomes` hat ein Stück oder steht in der Liste „ohne“. (B-1350/AC-01)
- **AC-28** Orte halten Abstand zu Bauplätzen. (B-1350/AC-02)
- **AC-29** Jedes im Plan genannte Stück der Höhle ist gemalt. (B-1350/AC-03)
- **AC-30** Rohstoffe heben sich in der Vorschau von der Deko ab. (B-1350/AC-04)
- **AC-31** Jede Tiefe hat einen Fluss und einen Teppich. (B-1351/AC-01)
- **AC-32** Alle Teppiche stammen aus dem Klangerzeuger. (B-1351/AC-02)
- **AC-33** Die vier Teppiche stehen zum Anhören in der Vorschau. (B-1351/AC-03)
- **AC-34** Jede der vier Tiefen spielt ihr eigenes Stück. (B-1352/AC-01)
- **AC-35** `music:tiefe` steht nicht mehr in `PENDING_MUSIC`. (B-1352/AC-02)
- **AC-36** Die vier Stücke stehen zum Anhören in der Vorschau. (B-1352/AC-03)
- **AC-37** Steigende Aggression wird im knappen Modus gemeldet, Abend und Nacht nur in Wald und Höhle. (B-1353/AC-01)
- **AC-38** Alle fünf Ebenennamen gibt es in jeder Sprache. (B-1353/AC-02)
- **AC-39** Mindestens drei Schichten liegen hinter dem Weg. (B-1362/AC-01)
- **AC-40** Die Landschaft braucht höchstens 80 MiB. (B-1362/AC-02)
- **AC-41** Die Säulen halten den Abstand `clear` zu Bauplätzen, Rohstoffen, Portalen und Ausgängen ein. (B-1362/AC-03)
- **AC-42** Ein Bild je Schicht steht in der Vorschau. (B-1362/AC-04)
- **AC-43** Jede Chunk-Art und Ader der Ebene hat ein Stück. (B-1363/AC-01)
- **AC-44** 60 Hz mit zwei Ansichten. (B-1363/AC-02)
- **AC-45** Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau. (B-1363/AC-03)
- **AC-46** Je Zelle gibt es höchstens 24 Punktlichter. (B-1363/AC-04)
- **AC-47** Mindestens drei Schichten liegen hinter dem Weg. (B-1364/AC-01)
- **AC-48** Die Landschaft braucht höchstens 80 MiB. (B-1364/AC-02)
- **AC-49** Die Säulen halten den Abstand `clear` zu Bauplätzen, Rohstoffen, Portalen und Ausgängen ein. (B-1364/AC-03)
- **AC-50** Ein Bild je Schicht steht in der Vorschau. (B-1364/AC-04)
- **AC-51** Jede Chunk-Art und Ader der Ebene hat ein Stück. (B-1365/AC-01)
- **AC-52** 60 Hz mit zwei Ansichten. (B-1365/AC-02)
- **AC-53** Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau. (B-1365/AC-03)
- **AC-54** Der gemalte Streifen deckt die Schadenszone auf 0,1 Units genau. (B-1366/AC-01)
- **AC-55** Ohne gemalten Lavastreifen gilt der Eisenstollen nicht als gemalt. (B-1366/AC-02)
- **AC-56** Mindestens drei Schichten liegen hinter dem Weg. (B-1367/AC-01)
- **AC-57** Die Landschaft braucht höchstens 80 MiB. (B-1367/AC-02)
- **AC-58** Die Säulen halten den Abstand `clear` zu Bauplätzen, Rohstoffen, Portalen und Ausgängen ein. (B-1367/AC-03)
- **AC-59** Ein Bild je Schicht steht in der Vorschau. (B-1367/AC-04)
- **AC-60** Jede Chunk-Art und Ader der Ebene hat ein Stück. (B-1368/AC-01)
- **AC-61** 60 Hz mit zwei Ansichten. (B-1368/AC-02)
- **AC-62** Die Bühne in der Mitte ist hell, Magenta liegt nur auf Portalen und Gegnern; die fünf Daumennägel stehen nebeneinander in der Vorschau. (B-1368/AC-03)
- **AC-63** Der Puls bleibt unter 3 Hz (Blitzschutz). (B-1368/AC-04)
- **AC-64** Jeder der drei Gegner hat alle Bewegungen. (B-1354/AC-01)
- **AC-65** Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB. (B-1354/AC-02)
- **AC-66** Die Größe steigt von klein zu stärker. (B-1354/AC-03)
- **AC-67** Der Treffermoment steht im Manifest. (B-1354/AC-04)
- **AC-68** Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau. (B-1354/AC-05)
- **AC-69** Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen. (B-1355/AC-01)
- **AC-70** Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB. (B-1355/AC-02)
- **AC-71** Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest. (B-1355/AC-03)
- **AC-72** Beide Bosse stehen in der Vorschau neben dem König. (B-1355/AC-04)
- **AC-73** Jeder der drei Gegner hat alle Bewegungen. (B-1356/AC-01)
- **AC-74** Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB. (B-1356/AC-02)
- **AC-75** Die Größe steigt von klein zu stärker. (B-1356/AC-03)
- **AC-76** Der Treffermoment steht im Manifest. (B-1356/AC-04)
- **AC-77** Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau. (B-1356/AC-05)
- **AC-78** Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen. (B-1357/AC-01)
- **AC-79** Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB. (B-1357/AC-02)
- **AC-80** Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest. (B-1357/AC-03)
- **AC-81** Beide Bosse stehen in der Vorschau neben dem König. (B-1357/AC-04)
- **AC-82** Jeder der drei Gegner hat alle Bewegungen. (B-1358/AC-01)
- **AC-83** Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB. (B-1358/AC-02)
- **AC-84** Die Größe steigt von klein zu stärker. (B-1358/AC-03)
- **AC-85** Der Treffermoment steht im Manifest. (B-1358/AC-04)
- **AC-86** Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau. (B-1358/AC-05)
- **AC-87** Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen. (B-1359/AC-01)
- **AC-88** Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB. (B-1359/AC-02)
- **AC-89** Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest. (B-1359/AC-03)
- **AC-90** Beide Bosse stehen in der Vorschau neben dem König. (B-1359/AC-04)
- **AC-91** Jeder der drei Gegner hat alle Bewegungen. (B-1360/AC-01)
- **AC-92** Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB. (B-1360/AC-02)
- **AC-93** Die Größe steigt von klein zu stärker. (B-1360/AC-03)
- **AC-94** Der Treffermoment steht im Manifest. (B-1360/AC-04)
- **AC-95** Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau. (B-1360/AC-05)
- **AC-96** Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen. (B-1361/AC-01)
- **AC-97** Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB. (B-1361/AC-02)
- **AC-98** Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest. (B-1361/AC-03)
- **AC-99** Beide Bosse stehen in der Vorschau neben dem König. (B-1361/AC-04)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| TI1.1 | `TI1.1-datei-je-ebene.md` | Umsetzung | autonom | fertig |
| TI1.2 | `TI1.2-welt-aus-der-tabelle.md` | Umsetzung | autonom | fertig |
| TI1.3 | `TI1.3-pakete-und-vorladen.md` | Umsetzung | autonom | fertig |
| TI1.4 | `TI1.4-blaetter-der-hoehle.md` | Umsetzung | autonom | fertig |
| TI1.5 | `TI1.5-hoehle-im-spiel.md` | Umsetzung | autonom | fertig |
| TI1.6 | `TI1.6-review.md` | Review | autonom | fertig |
| TI1.7 | `TI1.7-orte-rohstoffe-klang-anzeige.md` | Umsetzung | autonom | fertig |
| TI1.8 | `TI1.8-landschaften-der-tiefen.md` | Umsetzung | autonom | fertig |
| TI1.9 | `TI1.9-wesen-der-tiefen.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-24, Claude: 98 von 99 Kriterien nachgewiesen (Ergebnisse je Session). Abweichung AC-10: Bildzeit beim Ebenenwechsel 18 bis 28 ms statt 16,7, eigener Anteil höchstens 3,2 ms.
Behobene Befunde: Sichern bei Absturz, springender Schatten, langsames Sichern (p99 von 7,9 auf 2,3 ms).
Neue Tickets: B-1371 bis B-1377, Abnahme-Läufe B-1378 und B-1379 (Sprint TI2). Vorwarnung bei Flächenschlägen: B-1370 (Entscheidung 🧑).
Offen für 🧑: ganzer Weg durch fünf Ebenen zu zweit am PC.
