# NW8.12 · Krone nur am Portal, Ablauf-Referenz neu

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.11
- **Tickets:** B-1425, B-1426
- **Kriterien:** AC-15

## Ziel

Die Krone am Bau zu verlieren ist gefährlich, aber nicht sofort das Ende.

## Kontext

`boss/mod.rs › summon`, `enemies/mod.rs › leave_through_portal`, `portal/mod.rs › nearest_of`, `crown/`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-game/tests/**`
- `testdata/rust/e2e/flow.json`
- `docs/rules/{kampf,bosse}.md`

## Nicht-Ziele

Andere eingefrorene Daten.

## Schritte

1. Tests zuerst, dann die Flucht zum Portal.
2. Abweichungen des Ablauf-Tests einzeln erklären, dann neu aufnehmen.
3. Review.

## Fertig, wenn

- [x] AC-15: Tests.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

Umgesetzt 2026-12-24.

- B-1425: Jeder fliehende Gegner ohne eigenes Portal läuft zum nächsten Portal; ohne Portal fallen Krone, Gold und Ausrüstung am Ort (`enemies/mod.rs › leave_through_portal`, `loot_flight_tests.rs`, 9 Tests). Drei Gegenproben mit absichtlichen Fehlern machen je einen Test rot.
- Nachtrag zum Boss-Schlaf (B-1419/AC-04): Auch ein Monarch ohne Krone hält den Boss wach, solange er in der Nähe ist. Vorher schlief der Boss 20 s nach dem Kronenverlust ein, obwohl der Monarch danebenstand (Test `monarch_ohne_krone_haelt_ihn_wach`).
- B-1426: Schreibweg `referenz_neu_aufnehmen` in `tests/e2e_flow.rs`, nur mit Ticketnummer, nur nach zwei gleichen Läufen, nur Hashes. Damit neun Hashes neu aufgenommen.
- Nachweis zu B-1426: Der heutige Stand ohne den Bau aus B-1419 ist in jedem Takt bytegleich mit dem Start-Commit 453fd209a. Alle Abweichungen kommen also vom Bau: 18 Bäume zwischen 701 und 799 fehlen, 2 stehen neu, dadurch verschieben sich Kennungen. B-1420, B-1385 und B-1425 wirken in diesem Ablauf nicht.
- Geprüft: k3c-sim 1322, k3c-room 247, Bot 24, `e2e_flow` und `e2e_canon` grün, clippy sauber.
- Grenze: In Kristallhöhle und Eisenstollen der ersten Insel steht ein Portal meist nur 12,5 Units neben dem Bau; dort ist der Dieb nach 1,4 bis 4,3 s weg. Eigenes Ticket in NW9.
