# GM5 · CLI · Gemalte Gegner, Effekte und Zauber

- **Status:** geplant
- **Projekt:** GML
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1342, B-1343
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Welt, Klang, Film und Menü sind gemalt (GM2 bis GM4). Treffer und Zauber sind noch Kreise, die Gegner im Spiel noch Papierschnitt.

## Ziel

Kampf und Zauber sehen so gut aus wie die Landschaft, und die Größe eines Gegners zeigt seine Stärke. Am Ende sichtbar: Gruppen „Effekte“ und „Spielgrafik“ der Vorschau und der Nachtkampf im Spiel.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Ralf entscheidet, wann die Gegner ins Spiel kommen.

## Anforderungen

B-1342 und B-1343 › Anforderungen.

## Nicht-Ziele

Neue Zauber, Werte, Verhalten, Gegner anderer Welten.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung; fehlt ein Blatt, gilt das alte Bild.

- **Bereich:** `rust/crates/k3c-game/src/{fx,actors,world}/**`, `rust/crates/k3c-platform/src/backend/scene/**`, `data/painted.json`, `tools/paint/assets/{effects,foes}/**`
- **Abhängig von:** GM4
- **Braucht 🧑:** Freigabe
- **Sperre:** –

## Beispiele

Nachtkampf: Der Goblin reicht dem König bis zur Brust des Pferds, der Waldhäuptling überragt die Mauer.

## Ausnahme- und Fehlerfälle

Ein Blatt fehlt: der bisherige Effekt oder das Papierbild.

## Akzeptanzkriterien

- **AC-01** Jede Effektart hat ein gemaltes Blatt oder fällt auf den alten Effekt zurück (B-1342/AC-01).
- **AC-02** Wasser und Lampen wirken auf der Grafikkarte (B-1342/AC-02).
- **AC-03** Blitze bleiben abschaltbar (B-1342/AC-03).
- **AC-04** Nachtkampf und Zauber stehen in der Vorschau (B-1342/AC-04).
- **AC-05** Die Größen steigen von klein über stärker zu Boss (B-1343/AC-01).
- **AC-06** Jeder Gegner der Oberwelt hat Blätter für Laufen, Angriff, Treffer und Tod (B-1343/AC-02).
- **AC-07** Die Gegner stehen in der Vorschau nebeneinander, mit dem König als Maß (B-1343/AC-03).

## Offene Fragen

Kommen die gemalten Gegner so ins Spiel? Ralf (🧑) nach dem Blick auf F191 und F192.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
