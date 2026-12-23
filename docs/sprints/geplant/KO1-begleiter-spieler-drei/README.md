# KO1 · SIM · Begleiter für Spieler 3 und 4: mitreiten und zum anderen Monarchen springen

- **Status:** geplant
- **Projekt:** KOP
- **Domäne:** SIM
- **Reife:** Entwurf
- **Tickets:** B-1333
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Zwei Monarchen teilen sich den Bildschirm in zwei Hälften. Für Spieler 3 und 4 gibt es keine Rolle.

## Ziel

Spieler 3 und 4 spielen als Begleiter mit und wechseln per Taste zwischen den Monarchen. Am Ende sichtbar: drei Controller an einem PC am Fernseher, zwei Bildhälften.

## Beteiligte und Zielgruppen

Spieler am Fernseher; 🧑 legt Fähigkeiten und Regeln der Begleiter fest.

## Anforderungen

B-1333 › Anforderungen.

## Nicht-Ziele

Dritter Monarch, mehr als zwei Bildhälften.

## Regeln und Einschränkungen

Beginnt erst nach GML.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-game/src/input/**`, `rust/crates/k3c-game/src/view/**`
- **Abhängig von:** –
- **Braucht 🧑:** Entscheidung
- **Sperre:** –

## Beispiele

B-1333 › Beispiele.

## Ausnahme- und Fehlerfälle

B-1333 › Ausnahme- und Fehlerfälle.

## Akzeptanzkriterien

- **AC-01** Begleiter wechselt per Taste zum anderen Monarchen (B-1333/AC-01).
- **AC-02** Drei und vier Controller, zwei Bildhälften (B-1333/AC-02).

## Offene Fragen

Fähigkeiten des Begleiters und Wartezeit beim Wechsel (🧑, vor der Freigabe).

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
