# GM4 · CLI · Startfilm, Menü auf lebender Welt und lebendige Anzeige

- **Status:** erledigt
- **Projekt:** GML
- **Domäne:** CLI
- **Reife:** bereit
- **Tickets:** B-1339, B-1340, B-1341, B-1342, B-1343, B-1344
- **Start-Commit:** da43c0ee4
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23

## Ausgangslage

Die Welt ist gemalt (GM2) und klingt lebendig (GM3), der Start zeigt aber noch ein Papier-Menü, die Anzeige besteht aus Kästen, Treffer und Zauber sind Kreise, die Gegner Papierschnitt.

## Ziel

Ralf startet das Spiel, sieht einen Film aus der echten Welt mit allen Klassen und dem Waldhäuptling, landet ohne Schnitt im Menü und spielt mit einer Anzeige, die Freude macht. Kampf und Zauber sehen so gut aus wie die Landschaft. Am Ende sichtbar: Film und Bilder im Teil „Im Spiel“ der Vorschau und das Spiel selbst.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1339 bis B-1344 › Anforderungen.

## Nicht-Ziele

Neue Zauber, Werte, Verhalten und Menüfunktionen; Gegner anderer Welten.

## Regeln und Einschränkungen

Entscheidung 015. Ohne gemalte Grafik bleiben Papier-Menü, volle Anzeige und alte Effekte. Der frühere Sprint GM5 (Gegner und Effekte) ist hier aufgegangen, weil beide dieselben Dateien ändern.

- **Bereich:** `rust/crates/k3c-game/src/**`, `rust/crates/k3c-platform/src/**`, `tools/{lettering,paint,soundpaint}/**`, `public/{schrift,audio}/**`, `data/{painted,sounds}.json`
- **Abhängig von:** GM3
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Start, Taste nach zehn Sekunden: Blende, Hauptmenü vor der Burg am Morgen.

## Ausnahme- und Fehlerfälle

Start mit `--seed`, `--load`, Messung oder Aufnahme: kein Film.

## Akzeptanzkriterien

- **AC-01** Der Film dauert 95 bis 120 Sekunden und geht ohne Schwarz in die Kulisse über (B-1339/AC-01).
- **AC-02** Eine Taste führt zur Kulisse, das Menü nimmt erst sichtbar Eingaben an (B-1339/AC-02).
- **AC-03** Der König ist in jeder Einstellung außer am Portal im Bild (B-1339/AC-03).
- **AC-04** Der Schalter in den Optionen bleibt gespeichert, `--film` wird geprüft (B-1339/AC-04).
- **AC-05** Bilder und Film stehen in der Vorschau (B-1339/AC-05).
- **AC-06** Keine Menüseite deckt die Welt ganz zu, Texte überlappen nicht (B-1340/AC-01).
- **AC-07** Hauptmenü mit fünf Einträgen, Testing und Lizenzen in den Optionen (B-1340/AC-02).
- **AC-08** Die Schriften sind byte-genau aus dem Code erzeugt (B-1340/AC-03).
- **AC-09** Halb durchsichtige Schrift behält ihre Farbe (B-1340/AC-04).
- **AC-10** Alle Menüseiten stehen in der Vorschau (B-1340/AC-05).
- **AC-11** Dauerhaft sichtbar ist nur der Beutel, alles andere blendet nach festen Zeiten (B-1341/AC-01).
- **AC-12** Elemente der Anzeige überlappen in keiner Fenstergröße (B-1341/AC-02).
- **AC-13** „Lage der Insel“ enthält jeden entfallenen Wert (B-1341/AC-03).
- **AC-14** Speicher je Bild bleibt unter der Obergrenze (B-1341/AC-04).
- **AC-15** Bilder und Film der Anzeige stehen in der Vorschau (B-1341/AC-05).
- **AC-16** Jede Effektart hat ein gemaltes Blatt oder fällt auf den alten Effekt zurück (B-1342/AC-01).
- **AC-17** Wasser und Lampen wirken auf der Grafikkarte (B-1342/AC-02).
- **AC-18** Blitze bleiben abschaltbar (B-1342/AC-03).
- **AC-19** Nachtkampf und Zauber stehen in der Vorschau (B-1342/AC-04).
- **AC-20** Die Größen steigen von klein über stärker zu Boss (B-1343/AC-01).
- **AC-21** Jeder Gegner der Oberwelt hat Blätter für Laufen, Angriff, Treffer und Tod (B-1343/AC-02).
- **AC-22** Die Gegner stehen in der Vorschau nebeneinander, mit dem König als Maß (B-1343/AC-03).
- **AC-23** Jede aktive Fertigkeit hat ein Blatt mit allen Bewegungen, zusammen höchstens 160 MiB (B-1344/AC-01).
- **AC-24** Ein getroffener Gegner fällt erst beim Einschlag des Zaubers (B-1344/AC-02).
- **AC-25** Im Trailer wirkt jede Klasse ihre Zauber, der Waldhäuptling fällt durch den Meteor (B-1344/AC-03).
- **AC-26** Bossmusik und Zauberklänge stammen aus dem Klangerzeuger (B-1344/AC-04).
- **AC-27** Der ganze Trailer mit Ton steht in der Vorschau (B-1344/AC-05).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| GM4.1 | `GM4.1-startfilm-und-menue.md` | Umsetzung | autonom | fertig |
| GM4.2 | `GM4.2-lebendige-anzeige.md` | Umsetzung | autonom | fertig |
| GM4.3 | `GM4.3-review.md` | Review | autonom | fertig |
| GM4.4 | `GM4.4-effekte-und-gegner.md` | Umsetzung | autonom | fertig |
| GM4.5 | `GM4.5-zauber-und-endboss.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

- 2026-12-24: AC-01 bis AC-27 erfüllt, Nachweise in GM4.1, GM4.2, GM4.4 und GM4.5.
- Review: 70 bestätigte Befunde behoben oder in GM4.3 begründet offen.
- Neu: B-1345 (F12, Sprint NW5) und Projekt TIE „Gemalte Tiefen“ mit TI1 bis TI9 (B-1346 bis B-1368).
- Abnahme-Ticket: keins, das Projekt GML bekommt am Ende genau eins.
