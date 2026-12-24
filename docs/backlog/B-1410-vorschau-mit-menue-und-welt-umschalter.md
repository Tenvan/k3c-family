# B-1410 · Die Vorschau hat ein Menü und einen Umschalter für die Welt

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage im Anruf
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Wir müssen die Vorschau überarbeiten. Die wird doch jetzt sehr voll. Die sollten wir strukturierter machen mit mehreren Menüpunkten, dass ich zwischen den ganzen Kategorien umschalten kann und nur die Bilder der Kategorie angezeigt werden. Der Welteneditor und der Gebäudeplaner kriegen eigene Menüpunkte.“ Und zum Zwischenstand: „Da müssen natürlich auch Umschalter jeweils für die anderen Welten sein.“

## Ziel

Ralf findet jedes Bild über einen Menüpunkt und sieht mit einem Klick, wie es in jeder Welt aussieht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Menüpunkte Start, Welten, Landschaft, Gebäude, König und Volk, Gegner, Zauber, Menü und Anzeige, Klang, Werkbank; je Menüpunkt Reiter, gezeigt wird nur die gewählte Gruppe.
- Umschalter der Welt im Kopf auf Welten, Landschaft, Gebäude, König und Volk und Gegner. Die Wahl gilt auf allen Seiten und bleibt beim nächsten Besuch.
- Der Umschalter zeigt getauschte Bilder, Reittier, Lichter, abweichende Werte und die Stücke, die es nur in dieser Welt gibt. Eine neue Welt-Datei erscheint ohne Codeänderung.
- Ein Code im Suchfeld oder in der Adresse führt an die richtige Stelle, auch in die passende Welt.

## Nicht-Ziele

Bearbeiten in der Oberfläche.

## Regeln und Einschränkungen

Entscheidung 015. Ohne Framework und ohne Bau, nur auf 127.0.0.1:5198.

- **Bereich:** `tools/preview/**`, `docs/glossar.md`, `docs/decisions/015-gemalter-look.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf wählt Ägypten: Auf „Gegner“ stehen Skorpion und Mumie neben Wolf und Zombie, auf „Gebäude“ liegt die Siedlung vor den Pyramiden.

## Ausnahme- und Fehlerfälle

Eine unbekannte Gruppe landet auf der Seite ihres Teils statt zu verschwinden. Ein unbekannter Code meldet „gibt es nicht“.

## Akzeptanzkriterien

- **AC-01** Test: Jedes Stück steht auf genau einer Seite, auch mit neuer Gruppe.
- **AC-02** Test: Mit einer Welt gelten deren Bilder und Werte im Bauplan, der übliche Wert steht daneben, die Codes bleiben.
- **AC-03** Test: Ein Stück lässt sich einer Welt zuordnen und wieder lösen.
- **AC-04** 🧑 Ralf findet sich im Menü zurecht.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
