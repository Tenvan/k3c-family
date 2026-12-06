# WK6.1 · Anzeige- und Werkzeug-Tickets gegen den Stand abgleichen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk6/1-stand-abgleich
- **Abhängig von:** –
- **Tickets:** B-1192, B-1207, B-1210, B-1211, B-1212, B-1214
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05

## Ziel

B-1192, B-1207, B-1210, B-1211, B-1212 und B-1214 sind gegen den Stand abgeglichen und mit Testverweis geschlossen.

## Kontext

Siegel: `menu/seal_tests.rs`, `lobby.rs`, `saves.rs`, `hud/state.rs`. Regal-Icons: EQ1.2 (`props/plan_sites.rs shelf_icons`, `item_tag`). Welten und Dev-Symbol: `menu/worldpick_tests.rs`, `tools/rustpaket/pruefen.test.ts`. Editor: `WorldPage.test.tsx` (Wechsel der Welt, feste Welten ohne Datei). Hotplug: `k3c-platform/src/backend/pads.rs`; HUD zeigt keinen Beitritts-Hinweis mehr (`hud/state_tests.rs listen_englisch_und_beitritt`). Dienste: `services/game_tests.rs`.

## Erlaubte Dateien

- `docs/backlog/**`

## Nicht-Ziele

Keine neue Mechanik. B-1251 (Hinweis am Turm, de/en) wandert nach NW1, weil die Props-Texte nur deutsch sind.

## Schritte

1. Tests laufen lassen. 2. Tickets schließen.

## Fertig, wenn

- [x] AC-01: `seal_tests` (4) grün.
- [x] AC-02: Regal-Icons durch `shelf_icons` vorhanden, Regal-Tests in `props/buildings_tests.rs`, `sites_tests.rs`.
- [x] AC-03: `worldpick_tests` (10) grün, Paketprüfung mit Welten in `pruefen.test.ts`, Welt-Wechsel in `WorldPage.test.tsx`.
- [x] AC-04: Hotplug in `pads.rs`, `hud::state_tests` (5) grün.
- [x] AC-05: `services::game_tests` (7) grün.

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

AC-01..05 belegt durch vorhandene Tests; nichts neu gebaut. Nicht belegt: Sicht am PC und am Pad (🧑), B-1207 AC-03 (Messung `alloc_je_bild`).
