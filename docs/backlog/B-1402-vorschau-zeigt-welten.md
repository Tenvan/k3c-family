# B-1402 · Die Vorschau zeigt alle Welten mit Inseln, Ebenen und Codes

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Den Gebäude- und Welten-Editor entsprechend auch in die Vorschau aufnehmen, aber nur als Präsentation mit ausführlichen Infos und Kennzeichen-Codes, Änderungen nur per KI-Anweisungen.“ Heute zeigt nur der Welten-Editor im Studio den Aufbau; die Vorschau kennt Bilder, Filme und Klänge.

## Ziel

Ralf sieht jede Welt vollständig, nennt im Gespräch einen Code und Claude weiß genau, welche Stelle gemeint ist.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Eigener Teil „Welten“: je Welt Name, Art, Geschichte, Besonderheiten (abweichende Werte, Skins, Events, Wetter, Reittiere) und die Route ihrer Inseln.
- Je Insel ein Querschnitt mit allen Ebenen; je Ebene der Streifen ihrer Abschnitte mit Treppen, Portalen, Adern, Lagern, Truhen, Wahrzeichen und Endboss-Gebiet.
- Jede Welt, Insel, Ebene, jeder Abschnitt und jede Besonderheit trägt einen festen Code. Ein Klick zeigt alle Werte im Klartext mit Einheit und nennt die Datei, aus der sie stammen.
- Quelle sind die Dateien in `data/` und der Aufbau aus `k3c-game sim level` und `sim world`; nichts wird doppelt gepflegt. Bilder kommen aus dem gemalten Bestand.
- Nur Ansicht: keine Eingabefelder für Werte. Wünsche hinterlässt Ralf wie heute an der Stelle.

## Nicht-Ziele

Bearbeiten in der Oberfläche, Vorspielen des Spiels, Prüfung der Welt-Dateien (macht `k3c-game sim world`).

## Regeln und Einschränkungen

Entscheidung 015. Die Vorschau bleibt ohne Framework und ohne Bau, nur auf 127.0.0.1:5198. Codes ändern sich nie und sind über alle Teile einmalig.

- **Bereich:** `tools/preview/**`, `docs/glossar.md`
- **Abhängig von:** NW10
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf: „Auf W12 mehr Eisen.“ Claude löst W12 zu „Sengoku, Insel 2, Mine“ auf, ändert die Welt-Datei, und die Seite zeigt den neuen Stand.

## Ausnahme- und Fehlerfälle

Zufällig erzeugte Abschnitte sind als solche gekennzeichnet und zeigen einen Beispiel-Seed. Fehlt die Spiel-EXE oder ist eine Welt-Datei fehlerhaft, steht dort die Meldung, die übrige Seite läuft weiter. Entfällt eine Insel, bleibt ihr Code vergeben.

## Akzeptanzkriterien

- **AC-01** Test: Alle Welten aus `data/worlds/` erscheinen mit allen Inseln und Ebenen; eine neue Datei erscheint ohne Codeänderung.
- **AC-02** Test: Codes bleiben nach Umsortieren, Umbenennen und Entfernen gleich und werden nie neu vergeben.
- **AC-03** Test: `task vorschau:wunsch` und die Auflösung eines Codes nennen Welt, Insel, Ebene und Datei.
- **AC-04** Test: Der Server nimmt außer Wünschen keine Änderung an.
- **AC-05** 🧑 Ralf findet jede Angabe, die er im Welten-Editor genutzt hat.

## Offene Fragen

keine

## Notizen

–
