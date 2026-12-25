# B-1426 · Die Referenz des Ablauf-Tests passt zum Wald mit Boss-Gebiet

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`e2e_flow` ist rot: Rund um den neuen Bau im Wald (B-1419) fehlen 16 Bäume, dadurch verschieben sich die Kennungen. Das ist gewollt. Die Referenz `testdata/rust/e2e/flow.json` ist eingefroren und braucht für eine Änderung ein Ticket.

## Ziel

Der Ablauf-Test prüft den heutigen Wald.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Schreibweg in Rust: ein übersprungener Test nimmt die Referenz neu auf. Er schreibt nur mit genannter Ticketnummer, nur nach zwei gleichen Läufen, und er ändert nur die Welt-Hashes; andere Stationen oder Takte brechen ab.
- Einmal neu aufnehmen, wenn alle Regeländerungen des Sprints fertig sind.
- Vorher belegen, dass jede Abweichung von B-1419, B-1420, B-1385 oder B-1425 kommt.

## Nicht-Ziele

Andere eingefrorene Daten.

## Regeln und Einschränkungen

Nur diese eine Datei, nur mit Nachweis (`docs/arbeitsweise.md` › Golden). Der Schreibweg gilt nur für den Ablauf-Test, nicht für `testdata/golden/`.

- **Bereich:** `testdata/rust/e2e/flow.json`, `rust/crates/k3c-game/tests/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** golden

## Beispiele

Vorher 16 Bäume mehr zwischen 701 und 799, nachher die Lichtung um das Tipi.

## Ausnahme- und Fehlerfälle

Eine Abweichung lässt sich nicht erklären: nicht aufnehmen, Ursache suchen.

## Akzeptanzkriterien

- **AC-01** Test: `e2e_flow` ist grün, die Abweichungen sind im Ergebnis einzeln begründet.
- **AC-02** Test: Ohne Ticketnummer schreibt der Schreibweg nichts; mit ihr ändern sich nur Hashes.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
