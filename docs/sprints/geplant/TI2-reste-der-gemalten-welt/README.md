# TI2 · CLI · Reste der gemalten Welt: Reittiere, Kamera, Speicher, eigene Welten

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1371, B-1373, B-1374, B-1375, B-1376, B-1377, B-1378, B-1379, B-1407, B-1408, B-1416, B-1436, B-1438
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Die gemalte Welt läuft in allen fünf Ebenen (TI1). Beim Bauen und Messen sind Reste aufgefallen, die nicht zu TI1 gehörten.

## Ziel

Kein Papierbild und kein bekannter Fehler mehr neben der gemalten Welt. Am Ende sichtbar: alle eigenen Welten starten, die Burg passt zu zweit ins Bild.

## Beteiligte und Zielgruppen

Spieler am PC und Fernseher; 🧑 nimmt den Bildausschnitt zu zweit ab.

## Anforderungen

- B-1371 › Anforderungen
- B-1373 › Anforderungen
- B-1374 › Anforderungen
- B-1375 › Anforderungen
- B-1376 › Anforderungen
- B-1377 › Anforderungen
- B-1378 › Anforderungen
- B-1379 › Anforderungen
- B-1407 › Anforderungen
- B-1408 › Anforderungen
- B-1416 › Anforderungen
- B-1436 › Anforderungen
- B-1438 › Anforderungen

## Nicht-Ziele

Spielregeln, Balancing, Spielstand-Format; Begleiter (B-1333); Vorwarnung bei Flächenschlägen (B-1370).

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look).

- **Bereich:** `rust/crates/k3c-game/src/**`, `rust/crates/k3c-platform/src/backend/**`, `rust/crates/k3c-sim/src/{hub,island}/**`, `tools/paint/**`, `data/worlds/**`
- **Abhängig von:** TI1
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Alle Kriterien aus B-1371 sind erfüllt (B-1371/AC-01).
- **AC-02** Alle Kriterien aus B-1373 sind erfüllt (B-1373/AC-01).
- **AC-03** Alle Kriterien aus B-1374 sind erfüllt (B-1374/AC-01).
- **AC-04** Alle Kriterien aus B-1375 sind erfüllt (B-1375/AC-01).
- **AC-05** Alle Kriterien aus B-1376 sind erfüllt (B-1376/AC-01).
- **AC-06** Alle Kriterien aus B-1377 sind erfüllt (B-1377/AC-01).
- **AC-07** Alle Kriterien aus B-1378 sind erfüllt (B-1378/AC-01).
- **AC-08** Alle Kriterien aus B-1379 sind erfüllt (B-1379/AC-01).
- **AC-09** Alle Kriterien aus B-1407 sind erfüllt (B-1407/AC-01).
- **AC-10** Alle Kriterien aus B-1408 sind erfüllt (B-1408/AC-01).
- **AC-11** Alle Kriterien aus B-1416 sind erfüllt (B-1416/AC-01).
- **AC-12** Alle Kriterien aus B-1436 sind erfüllt (B-1436/AC-01).
- **AC-13** Alle Kriterien aus B-1438 sind erfüllt (B-1438/AC-01).

## Offene Fragen

keine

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
