# NW1.6 · Workbench-Oberfläche: Live-Puffer begrenzen, Renderer-Speicher melden

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/6-webview-speicher
- **Abhängig von:** NW1.2
- **Tickets:** B-895
- **Kriterien:** AC-01

## Ziel

Die Workbench-Oberfläche begrenzt ihre Live-Puffer, meldet den Renderer-Speicher getrennt und warnt über der Grenze (B-895).

## Kontext

Vorfall 2026-11-14: Renderer `msedgewebview2.exe` 1,29 GiB. Frontend `tools/k3c-workbench/frontend/src`, Backend `rust/tools/crates/k3c-workbench/src/resmon` und `mcp/resources*`. Folgt NW1.2 (gleiche Dateien). Grenze 500 MiB.

## Erlaubte Dateien

- `tools/k3c-workbench/frontend/src/**`
- `rust/tools/crates/k3c-workbench/src/resmon/**`
- `rust/tools/crates/k3c-workbench/src/mcp/**`

## Nicht-Ziele

Neue Seiten, Umbau der Oberfläche.

## Schritte

1. Live-Puffer und Abos im Frontend auflisten.
2. Ringpuffer mit festem N, Abmeldung beim Seitenwechsel.
3. Test mit 10 000 Ereignissen.
4. `workbench_resources` meldet Renderer-RSS getrennt, 🤒-Log über 500 MiB.

## Fertig, wenn

- [ ] AC-01: Test mit 10 000 Ereignissen, Puffer begrenzt.
- [ ] AC-03: 🤒-Eintrag bei Überschreitung.
- [ ] AC-02 (1 h Messung) im Ergebnis nachweisen oder als Ticket verschieben.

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

AC-01 und AC-03 bereits mit WZ60 (#598) umgesetzt, hier gegengeprüft, kein neuer Code: Frontend begrenzt alle Live-Puffer (Aufrufe `MAX_CALLS = 250` mit Test `callBuffer.test.ts` „10 000 Live-Ereignisse“, Konsole `MAX_LINES = 2000`, Tasks-Verlauf `HISTORY_LIMIT`, Nachladen gedrosselt `liveReload.test.ts` „10 000 Ereignisse“); Backend `resmon` meldet den Renderer-RSS getrennt und loggt 🤒 ab 500 MiB, je 50 % mehr erneut (Test `webview_ueber_der_grenze_warnt_je_stufe`). Beides lief grün in `check:dev` (2026-12-08). AC-02 (1 h Messung mit zwei parallelen `check_run`-Schleifen, Renderer unter 500 MiB) verschoben: braucht die laufende Fenster-Workbench und eine Stunde Beobachtung; bleibt am Ticket B-895 offen (Messung durch 🧑 oder autonom nachts).
