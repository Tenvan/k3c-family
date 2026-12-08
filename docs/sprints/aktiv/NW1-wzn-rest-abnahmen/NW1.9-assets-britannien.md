# NW1.9 · Britannien-Assets: Steinkreis, Rundhaus, römischer Späher, Moorgeist

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/9-assets-britannien
- **Abhängig von:** NW1.8
- **Tickets:** B-990
- **Kriterien:** AC-01

## Ziel

Steinkreis, Rundhaus, römischer Späher und Moorgeist liegen als Papierschnitt-Assets vor (B-990).

## Kontext

Wie NW1.8, nur über `assets_*`; Basis-Zuordnung steht im Ticket B-990 (zuerst lesen). Folgt NW1.8, weil beide Sessions dieselben Grafik-Ordner und dieselbe Lane nutzen.

## Erlaubte Dateien

- `public/grafik/objekte/**`
- `public/grafik/gegner/**`
- `public/grafik/gebaeude-paper/**`

## Nicht-Ziele

Welt-Zuordnung, `gen:paper`, Golden.

## Schritte

1. B-990 und Basis-Assets lesen.
2. Vier Assets anlegen, mit Basis vergleichen.
3. Agent `k3c-grafik`.

## Fertig, wenn

- [ ] AC-01 bis AC-03 wie im Ticket B-990.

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

AC-01 und AC-02 bereits mit WE7.2 umgesetzt, hier gegengeprüft: `steinkreis`, `rundhaus`, `roemischer-spaeher`, `moorgeist` sind eingecheckt und `data/worlds/britannien.json` ordnet sie per `skins` zu (Portal, Farm, Goblin-Bogenschütze, Grubengeist); Animationen und `ausgabe` decken sich mit den Basis-Assets (Vergleich der Spec-Dateien, 2026-12-08), `assets_list` 0 ungültig. Kein neuer Code. Nicht erneut gelaufen: Agent `k3c-grafik` (AC-03) und die Sichtprüfung (🧑 im Bereich Assets).
