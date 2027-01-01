# TIE · Gemalte Tiefen: Höhle, Mine, Eisenstollen und Kristallhöhle

- **Status:** erledigt
- **Rang:** –
- **Ziel-Tickets:** –

## Ziel

Die vier Ebenen unter dem Wald sehen so aus und klingen so wie die gemalte Oberwelt: eigene Landschaft, eigenes Licht, eigene Gegner und Bosse, eigenes Musikstück. Erledigt, wenn der Weg durch alle fünf Ebenen zu zweit gemalt ist und Ralf ihn am PC abgenommen hat.

## Sprints

In Abarbeitungs-Reihenfolge; der erste nicht erledigte Sprint ist der nächste. Jeder Sprint nennt das Projekt im Feld `Projekt`.

| Sprint | Thema | Status |
|---|---|---|
| TI1 | Fundament der Ebenen und Höhlenlandschaft | erledigt |
| TI2 | Reste der gemalten Welt: Reittiere, Kamera, Speicher, eigene Welten | erledigt |
| TI3 | Abwechslung der Landschaften: Hintergründe und Wahrzeichen | erledigt |
| TI4 | Ägypten, Sengoku und Britannien gemalt im Spiel | erledigt |
| TI5 | Alle Reittiere gemalt und in den Welten verteilt | erledigt |
| TI6 | Besondere Bauten: jede Welt spielt sich anders | erledigt |
| TI7 | Eigene Gegner je Welt | erledigt |

## Nicht-Ziele

Oberwelt Wald (GML); Spielregeln, Balancing und Spielstand-Format; Welten-Editor und Balancing im Studio; Tiefen im Startfilm.

## Notizen

Auftrag 🧑 2026-12-24: „Parallel kannst du auch schon anfangen, die anderen Ebenen grafisch umzusetzen, im gleichen Stil und Qualität wie die oberste Ebene.“ Technischer Plan `.work/plan-tiefen.md`, Bildrichtung `.work/auftrag-tiefen.md`, Stilproben `.work/stilproben/tiefen/`.

Entscheidungen (autonom, Claude, 2026-12-24):

- E1: eigenes Projekt, Rang direkt hinter GML.
- E2: zwei Sprints je Ebene, Landschaft und Wesen.
- E3: Grafikspeicher höchstens 1,1 GiB mit zwei Ebenen.
- E4: Dauert das Laden länger als der Wechsel, bleibt die Blende nur in der betroffenen Hälfte zu; kein Papierbild dazwischen.
- E5: Halb fertige Ebenen sind in `main` erlaubt, in weitergegebenen Fassungen nicht.
- E6: eigene Blätter für die drei Endbosse ohne Papierbild (Höhlen-Koloss, Gruben-Fürst, Schmelz-Titan).
- E7: ein eigenes Musikstück je Ebene in derselben Klangwelt.

Reihenfolge: TI1, dann die Wege für Orte und Klang (TI2), dann die Landschaften (TI4, TI6, TI8). Die Wesen (TI3, TI5, TI7, TI9) dürfen schon vor TI1 beginnen.

Abschluss: genau ein Abnahme-Ticket für das Projekt (ganzer Weg durch fünf Ebenen zu zweit, `task gen:gemalt` von Grund auf, Paketgröße, Speicherspitze). Keine Simulation und kein Balancing nötig.
