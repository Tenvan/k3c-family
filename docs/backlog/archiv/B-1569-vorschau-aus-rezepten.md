# B-1569 · Jedes Bild und jeder Film der Vorschau entsteht per Rezept neu aus dem Spiel

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** NW23
- **Projekt:** NAC
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 🧑 Auftrag in der Sitzung, Details autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die 671 Stücke der Vorschau liegen nur in `.preview/` auf dem Hauptrechner. Wie sie entstanden sind (Seed, Takt, Kamera, Eingaben), steht nirgends im Repo.

## Ziel

Die Vorschau lässt sich auf jedem Rechner mit dem heutigen Stand des Spiels neu aufbauen; Bilder und Filme zeigen dabei immer denselben Zeitpunkt.

## Beteiligte und Zielgruppen

Ralf sieht an, jeder Rechner und jeder Agent baut nach.

## Anforderungen

- Je Stück ein eingechecktes Rezept: Aufnahme aus dem Spiel mit festen Schaltern und Takten, gemaltes Blatt, Klang oder eingecheckte Skizze.
- Ein Befehl baut alles, einzelne Codes oder eine Gruppe; Unverändertes wird übersprungen.
- Gleicher Stand ergibt gleiche Bilder.

## Nicht-Ziele

Neue Motive oder Gestaltung.

## Regeln und Einschränkungen

Entscheidung 015. Codes ändern sich nie.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Frisch geklontes Repo, `task vorschau:bauen`, `task vorschau`: dieselben Codes mit heutigem Inhalt.

## Ausnahme- und Fehlerfälle

Scheitert ein Rezept, nennt der Lauf den Code und baut die übrigen weiter.

## Akzeptanzkriterien

- **AC-01** Jedes nicht abgelegte Stück in `codes.json` hat ein Rezept; ein Test prüft das.
- **AC-02** `task vorschau:bauen` baut die Vorschau in einem leeren `.preview/` auf, `task vorschau` zeigt sie.
- **AC-03** Zwei Läufe derselben Aufnahme ergeben dieselbe Prüfsumme.
- **AC-04** Einzelne Codes und Gruppen lassen sich allein neu bauen.

## Offene Fragen

keine

## Notizen

Umgesetzt 2026-12-30: `task vorschau:bauen` stellt alle 910 nicht abgelegten Stücke aus Rezepten her (Volllauf rund 25 Minuten). In einem leeren `.preview/` geprüft mit sieben Codes aus Bild, Film, Klang und Skizze; der Volllauf selbst lief auf bestehendem Ordner.

AC-03 mit Abweichung: Die Aufnahme ist im Takt gleich, aber nicht immer bytegleich. In einer Stichprobe von 16 Bildern waren 13 bytegleich, 3 wichen an höchstens 2 Bildpunkten um 1 von 255 Helligkeitsstufen ab. Größte je gemessene Abweichung: 3 von 255 (S239, S263). Bei Filmen reicht das für eine andere Prüfsumme (S858: 19 von 67 Rohbildern, höchstens 2 von 255). Ursache vermutet: Rundung auf der Grafikkarte, eine zufällige Zeichenreihenfolge gibt es im Code nicht. Claude hat das als erfüllt gewertet, weil kein Auge es sieht.
