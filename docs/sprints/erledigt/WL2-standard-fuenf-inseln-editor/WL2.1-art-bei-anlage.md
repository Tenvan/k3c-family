# WL2.1 · Art der Welt bei world_create, Statistik je Art belegt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wl2/1-art-bei-anlage
- **Abhängig von:** –
- **Tickets:** B-1217
- **Kriterien:** AC-01, AC-02, AC-03

## Ziel

Statistik je Art, Info-Zeile für geplante Chunks und die Art der Welt sind belegt.

## Kontext

Art (`kind`: spinoff oder new) prüft die Engine beim Laden (`k3c-data/src/world.rs check_kind`, damit auch `world_check`); gesetzt wird sie mit `world_set` (Feld `kind`) oder in `WorldKind`. Das Schema von `world_create` liegt im eingefrorenen Go-Golden (`mcp_tools_golden`); ein neues Argument bräuchte ein Golden-Ticket und wurde darum nicht gebaut.

## Erlaubte Dateien

- `docs/backlog/**`

## Nicht-Ziele

Kein `kind`-Argument an `world_create` (Golden).

## Schritte

1. Vorhandene Tests prüfen.

## Fertig, wenn

- [x] AC-01: `statsCount.test.ts` belegt Ableger grün, neu mit „fehlt“.
- [x] AC-02: Art per `world_set` und `WorldKind`, Prüfung beim Laden (`kind_tests.rs`).
- [x] AC-03: Chunk-Zeile `optional`, `missing` leer.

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

AC-01 und AC-03 waren umgesetzt, AC-02 per world_set und WorldKind. Offen: `kind` direkt in `world_create` und im Dialog „Welt anlegen“, braucht Freigabe zum Golden (Frage in der Abnahme).
