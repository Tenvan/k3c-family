# WN4 · SIM, CLI, DEV · Offene Tickets früher erledigter WZG-Sprints

- **Status:** aktiv
- **Projekt:** WZN
- **Domäne:** SIM, CLI, DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 66aba0988
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05

## Ausgangslage

Übernommene offene Tickets früherer WZG-Sprints. Prüfung 2026-12-05: offen sind B-971 (Lücken), B-993 (Bau je Tiefe) und B-1177; der Rest ist im Code erledigt, überholt oder braucht Ralf.

## Ziel

Die drei Lücken sind geschlossen, und der Ticketstand stimmt mit dem Code überein.

## Beteiligte und Zielgruppen

Spieler (2 Spieler), Welten-Designer im Studio; Ralf (🧑) für Abnahmen.

## Anforderungen

`B-971 › Anforderungen`, `B-993 › Anforderungen`, `B-1177 › Anforderungen`.

## Nicht-Ziele

Sim-, Balance- und Gen-Läufe (B-1316 und die Abnahme-Tickets). B-1258 bleibt bei Ralf.

## Regeln und Einschränkungen

`testdata/golden` und `testdata/rust` bleiben unverändert.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-room/**`, `rust/crates/k3c-game/**`, `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/**`, `tools/webkit/**`, `docs/rules/**`, `data/paper.json`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Wert mit Bereich 0–10 im Welten-Editor: 12 tippen → sofort Meldung.

## Ausnahme- und Fehlerfälle

Wert ohne bekannte Grenzen → Eingabe wie bisher.

## Akzeptanzkriterien

- **AC-01** `B-971/AC-03`, `B-971/AC-05`, `B-971/AC-07`, `B-971/AC-08` (Rust-Tests).
- **AC-02** `B-993/AC-02`.
- **AC-03** Das Studio zeigt je Welt-Wert Einheit und, wo bekannt, Bereich; Verletzungen werden beim Tippen gemeldet (`B-1177 › Ziel`).
- **AC-04** Jedes übernommene Ticket ist erledigt, mit Grund verworfen oder wartet auf Ralf.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WN4.1 | `WN4.1-flaschenpost-luecken.md` | Umsetzung | autonom | fertig |
| WN4.2 | `WN4.2-bau-je-tiefe.md` | Umsetzung | autonom | fertig |
| WN4.3 | `WN4.3-werte-einheit-min-max.md` | Umsetzung | autonom | fertig |
| WN4.4 | `WN4.4-review.md` | Review | autonom | offen |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
