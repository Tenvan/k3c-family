# NW6.5 · Speicher der Workbench über eine Stunde messen

- **Status:** verworfen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw6
- **Abhängig von:** NW6.1
- **Tickets:** B-895
- **Kriterien:** AC-05

## Ziel

Der Renderer der Workbench bleibt nach einer Stunde mit parallelen Prüfläufen unter 500 MiB, belegt in den Ticket-Notizen.

## Kontext

Begrenzte Puffer und die Warnung 🤒 ab 500 MiB sind seit WZ60 gebaut. Offen ist nur die Messung (B-895/AC-02). Session 1 geht voraus, weil sie die EXE neu baut und dieselbe Instanz neu startet.

Messwert: MCP-Tool workbench_resources, Angabe „Renderer“ (Prozess msedgewebview2.exe, k3c-workbench/src/resmon/report.rs › summary). Das Messgerät nimmt alle 30 s eine Probe, der Trend erscheint erst nach 30 Minuten.

Fallstricke:
- Nur die Workbench im Fenster zählt (bin/k3c-workbench.exe). Mit --headless gibt es keinen Renderer. Das Fenster muss sichtbar sein, nicht minimiert.
- Schwere Ziele wie task:check und task:check:diff laufen nur einzeln (mcp/check/steps.rs, Semaphore HEAVY). Für echte Parallelität task:test mit pattern planning und task:lint nehmen.
- Nicht gleichzeitig mit Session 4.
- Die Vorschau und andere Fenster nutzen eigene msedgewebview2-Prozesse. Es zählen nur die Kindprozesse der Workbench, die der Bericht schon herausrechnet.

## Erlaubte Dateien

- `docs/backlog/B-895-workbench-webview-speicherleck.md`
- `tools/k3c-workbench/frontend/src/**`
- `rust/tools/crates/k3c-workbench/src/resmon/**`

## Nicht-Ziele

Neue Anzeigen, Umbau der Oberfläche, höhere Warnschwelle.

## Schritte

1. Workbench frisch starten, Seite MCP öffnen, fünf Minuten warten und den Startwert mit workbench_resources notieren.
2. 60 Minuten lang zwei Agenten parallel laufen lassen: einer check_run task:test mit pattern planning, einer check_run task:lint, jeweils blockierend hintereinander.
3. Nach 15, 30, 45 und 60 Minuten Renderer, Kinder-RSS und Trend notieren. Danach prüfen, dass das Fenster noch bedienbar ist.
4. Unter 500 MiB: Werte mit plan_section in die Notizen, fertig.
5. Darüber: mit den Entwicklerwerkzeugen über task k3c-workbench:window zwei Heap-Abbilder vergleichen, die wachsende Liste in frontend/src finden, begrenzen, mit einem Vitest-Test belegen, EXE neu bauen und die Stunde wiederholen.
6. Bricht die Messung ab oder startet die Workbench neu, zählt sie nicht und wird wiederholt.
7. check_run task:check:diff einmal vor dem Commit.

## Fertig, wenn

- [ ] AC-05: Die Notizen von B-895 nennen Speicher zu Beginn und nach 15, 30, 45 und 60 Minuten samt Zahl der Prüfläufe.
- [ ] AC-05: Der Wert nach 60 Minuten liegt unter 500 MiB.
- [ ] AC-05: Wurde Code geändert, belegt ein Test die Grenze und die Notizen enthalten Vorher- und Nachher-Messung.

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

Verworfen auf Entscheidung von 🧑 (2026-12-25, im Chat): Die Messung ist nicht mehr wichtig. Sie wurde vorzeitig abgebrochen und zählt nicht; AC-05 ist damit nicht nachgewiesen. Kein Code geändert.

### Für den Hauptrechner

- B-895 enthält nur noch diese Messung (AC-02). Das Ticket kann mit derselben Begründung verworfen werden, AC-05 im Sprint entfällt.
