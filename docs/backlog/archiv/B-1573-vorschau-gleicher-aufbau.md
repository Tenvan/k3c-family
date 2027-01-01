# B-1573 · Jede Seite der Vorschau hat denselben Aufbau, Lücken stehen als Platzhalter

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW23
- **Projekt:** NAC
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 🧑 Auftrag im Chat
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

🧑 2026-12-30: „Denke bei der Überarbeitung der Vorschau da ran, dass die Inhalte sauberer strukturiert sind. Momentan ist jede Unterseite chaotisch und anders und zu voll. Pro Welt, Landschaft, Gebäude, Gegner, Reittier und Landschaft gleicher Aufbau, fehlende Bilder durch Platzhalter ersetzen. Ein bisschen mehr Ordnung.“

Heute stehen gut 670 Stücke in über 90 Gruppen nebeneinander. Was zu einer eigenen Welt gehört, liegt in Sammelgruppen („Eigene Welten“) verteilt über Bauten, Gegner, Landschaft und Szenen. Jede Seite hat andere Reiter und eine andere eigene Ansicht.

## Ziel

Ralf findet jedes Bild dort, wo er es erwartet, und sieht auf einen Blick, was einer Welt noch fehlt.

## Beteiligte und Zielgruppen

Ralf am PC, dazu jeder Agent, der Bilder liefert.

## Anforderungen

- Vier Weltseiten (Königswald, Ägypten, Sengoku, Britannien) mit genau denselben Abschnitten in derselben Reihenfolge: Überblick, Landschaft, Gebäude, Gegner, Reittiere, Musik und Klang.
- Die vier Tiefen (Höhle, Mine, Eisenstollen, Kristallhöhle) folgen demselben Aufbau.
- Gemeinsames hat eigene Seiten nach demselben Muster: König und Volk, Zauber, Menü und Anzeige, Klang, Film und Seekarte. Entwürfe, Befunde, Vergleiche und Bausteine stehen nur in der Werkbank.
- Jeder Abschnitt ist eine feste Liste von Plätzen aus den Spieldaten, in jeder Welt in derselben Reihenfolge. Ist ein Platz leer, steht dort ein Platzhalter gleicher Größe mit Namen und Grund: „fehlt noch“ oder „wie Königswald“ mit dem gemeinsamen Bild blass dahinter.
- Je Ding eine Kachel mit einem Hauptbild; Stufen, Bewegungen, Nachtbilder und Filme stehen in der Großansicht.
- Alle Kacheln eines Abschnitts sind gleich groß, mit Name und Code. Höchstens zwei Ebenen Navigation: Seite und Abschnitt.
- Der Kopf jeder Weltseite nennt, wie viele Plätze gefüllt sind.

## Nicht-Ziele

Neue Bilder malen, Codes ändern, Stücke löschen.

## Regeln und Einschränkungen

Codes ändern sich nie, alte Adressen führen zum neuen Ort. Seite ohne Framework und ohne Build wie bisher.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** B-1569
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Sengoku, Abschnitt Gebäude: dieselbe Reihe wie im Königswald, von der Burg bis zum Hafen, danach die besonderen Bauten. Fehlt ein Bild der Kaserne, steht an ihrer Stelle ein Platzhalter.

## Ausnahme- und Fehlerfälle

Eine neue Welt oder ein neues Gebäude in den Daten erscheint von selbst, zuerst als Platzhalter. Ein Stück ohne passenden Platz landet in der Werkbank, nie unsichtbar.

## Akzeptanzkriterien

- **AC-01** Test: Alle Weltseiten und alle Tiefen haben dieselben Abschnitte und je Abschnitt dieselbe Reihenfolge der Plätze.
- **AC-02** Test: Ein leerer Platz zeigt einen Platzhalter mit Namen und Grund.
- **AC-03** Test: Jedes nicht abgelegte Stück ist genau einmal zu finden, alte Adressen führen dorthin.
- **AC-04** 🧑 Ralf findet sich zurecht und keine Seite wirkt überladen.

## Offene Fragen

keine

## Notizen

Default Claude: Die Welt steht oben, Landschaft, Gebäude, Gegner und Reittiere darunter.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: vorschau). Befunde daraus werden neue Tickets.
