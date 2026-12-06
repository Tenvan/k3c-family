# WK3.1 · Tiefen-Regeln gegen ECO1-Stand abgleichen und schließen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk3/1-stand-abgleich
- **Abhängig von:** –
- **Tickets:** B-1196, B-1197, B-1198, B-1209
- **Kriterien:** AC-01, AC-02, AC-03, AC-04

## Ziel

B-1196 bis B-1198 und B-1209 sind gegen den Stand aus ECO1 abgeglichen und mit Testverweis geschlossen.

## Kontext

ECO1.6 (`topOnly` in `data/hub.json`, `world/lines.rs`), ECO1.7 (`island/errand.rs`), ECO1.8 (`world/vein.rs`, `vein_blocked`) haben die Regeln gebaut.

## Erlaubte Dateien

- `docs/backlog/**`
- `docs/sprints/aktiv/WK3-tiefe-ebenen/**`

## Nicht-Ziele

Keine neue Mechanik; Sichtprüfung der Treppenwege und gesperrter Adern liegt bei 🧑 (NW1).

## Schritte

1. Tests laufen lassen. 2. Tickets schließen.

## Fertig, wenn

- [x] AC-01: `lines_own_tests` (7) grün.
- [x] AC-02: `errand_tests` (8) grün.
- [x] AC-03: `vein_block_tests` (2) grün.
- [x] AC-04: `errand_tests` besorger_bleibt_ueber_den_wechsel_erhalten und besorgung_ist_deterministisch grün.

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

AC-01..04 geprüft: Regeln stehen seit ECO1.6 bis ECO1.8, Tests grün (7, 8, 2). Nicht belegt: B-1209 AC-02 (Messung `alloc_je_bild`) und Sicht (Treppenweg, gesperrte Ader) → 🧑 in NW1.
