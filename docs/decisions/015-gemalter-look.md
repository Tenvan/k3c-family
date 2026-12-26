# 015 · Gemalter Look statt Papierschnitt, Bilder aus dem eigenen Maler, Vorschau mit Codes

> Seit 2026-12-26 gibt es kein Studio mehr ([016](016-ohne-studio.md)); Aussagen zum Studio und zu `assets_*` sind überholt.

- **Status:** angenommen (🧑, 2026-12-23, Sprachnachrichten und Dialog); Umsetzung im Projekt GML
- **Datum:** 2026-12-23
- **Projekt:** GML · Tickets: B-1331, B-1332 (Vorschau), weitere je Sprint
- **Löst ab:** den Grafikstil aus 005 (Papierschnitt) und dessen Review-Weg für Grafik und Klang; 005 gilt weiter für alles, was noch nicht neu gemalt ist

## Kontext

Ralf ist mit Grafik, Ton und Menü nicht zufrieden: Die Stimmung des Vorbilds Kingdom Two Crowns kommt nicht herüber. Am
2026-12-23 hat er drei Richtungen an fertigen Szenen verglichen (Pixel, Papiertheater, gemalt) und die gemalte gewählt.
Drei Bilder sind das Zielbild: Abend am Fluss (S1), Nacht mit Portal (S2), Hauptmenü am Morgen (S3).

## Optionen

| Option | Bewertung |
|---|---|
| **A · Gemalter Look, eigener Maler** | gewählt; warme, dichte Stimmung, Licht wirkt auf jede Figur; alle Figuren und Bauten müssen neu gemalt werden |
| B · Papierschnitt mit neuem Licht | verworfen: Figuren wirken dünn und flach, die Stimmung bleibt hinter dem Zielbild |
| C · Pixel-Look | verworfen: nah am Vorbild, aber weniger eigen, und ein dritter Stilwechsel |
| D · Bildmodell oder gekaufte Grafik | verworfen: keine Übernahme fremder Bilder, keine wiederholbaren Figuren mit Bewegung |

## Entscheidung

1. **Gemalt ist der eine Look.** Kein Umschalten zwischen Stilen im Menü. Papierschnitt bleibt nur als Rückfall je Asset, bis das
   gemalte Gegenstück da ist, und in den Welten und Tiefen, die noch niemand gemalt hat.
2. **Alles entsteht im Repo aus Code:** Formen mit Farbe und Oberflächenrichtung, daraus Bildblätter und passende
   Normalen-Blätter. Gleiche Quelle ergibt gleiche Bilder; keine fremden Bilder, kein Bildmodell, nichts aus dem Vorbild kopiert.
3. **Licht rechnet das Spiel**, nicht das Bild: Farben der Blätter sind neutral; Sonne, Mond, Feuer und Zauber beleuchten sie
   zur Laufzeit, Lichtstrahlen folgen dem wirklichen Stand von Sonne oder Mond.
4. **Größen in Monarchenhöhen** (1 M = König zu Pferd, `docs/standards/bildaufbau.md` § 2). Gegner werden von klein über stark
   bis Boss immer größer, Bosse überragen den König. Der König trägt Blau, Spieler 2 Weinrot.
5. **Klang selbst erzeugt:** Musik morgens und tags mit Laute und Flöte, abends und nachts mit Harfe und Streichern. Eine
   Warnung erklingt, solange die Gegner noch nicht zu sehen sind; im Kampf läuft die Musik dünn und leise im Hintergrund.
6. **Vorschau mit festen Codes** (`task vorschau`, `tools/preview/`): Jedes Bild, jeder Film und jeder Klang hat einen Code wie F14,
   der sich nie ändert. Dort sieht Ralf jeden Zwischenstand und hinterlässt Änderungswünsche an der Bildstelle. Sie ersetzt den
   Grafik- und Klangteil des Studios; Welten und Gebäude
   zeigt sie ebenfalls mit Codes (W3, G7), nur zum Ansehen.

## Folgen

- Gemalte Bilder entstehen nicht über die MCP-Tools `assets_*`; die Regel aus 005 gilt nur noch für Papier-Specs.
- `docs/standards/bildaufbau.md` (Stil, § 6 Licht) wird mit den Sprints von GML nachgezogen.
- Die Asset-Seiten des Studios und die Papier-Quellen entfallen, sobald kein Papierschnitt mehr im Spiel ist (eigenes Ticket).
- Offen bis zur Messung: Texturbudget und Rechenzeit der neuen Lichtschritte auf dem Entwicklungsrechner (60 Bilder je Sekunde,
  zwei Ansichten); die Werte kommen mit dem Sprint für Licht in diese Datei.
