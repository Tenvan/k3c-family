# NW1.8 · Sengoku-Assets: Torii, Pagode, Ninja, Samurai, Samurai-Lager

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/8-assets-sengoku
- **Abhängig von:** –
- **Tickets:** B-988
- **Kriterien:** AC-01

## Ziel

Torii, Pagode, Ninja, Samurai und Samurai-Lager liegen als Papierschnitt-Assets vor (B-988).

## Kontext

Nur über MCP `assets_*` (k3c-studio, beim Start nicht erreichbar; zuerst Studio starten). Basis: Torii=Ausgang, Pagode=Turm, Ninja=Wolf, Samurai=Höhlentroll, Samurai-Lager=Portal. Zustände, Animationen, Anker und Größe wie Basis. Entscheidung 005.

## Erlaubte Dateien

- `public/grafik/objekte/**`
- `public/grafik/gegner/**`
- `public/grafik/gebaeude-paper/**`

## Nicht-Ziele

Zuordnung in der Welt (B-996), `gen:paper` und Golden (Abnahme-Ticket).

## Schritte

1. `assets_guide`, `assets_style_get` lesen.
2. Fünf Assets mit `assets_create`/`assets_set`.
3. Vergleich mit Basis über `assets_get`.
4. Agent `k3c-grafik`.

## Fertig, wenn

- [ ] AC-01: `assets_list` zeigt die fünf Assets.
- [ ] AC-02: Zustände und Animationen deckungsgleich.
- [ ] AC-03: `k3c-grafik` ohne schwere Befunde.
- [ ] AC-04 Sichtprüfung bleibt bei 🧑.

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

AC-01 und AC-02 bereits mit WE7.1 (#637) umgesetzt, hier gegengeprüft: Specs `torii`, `pagode`, `ninja`, `samurai`, `samurai-lager` liegen unter `public/grafik/` und sind eingecheckt, `assets_list` meldet 87 Assets, 0 ungültig; Animationen und `ausgabe` (Rahmen, Höhe) decken sich mit Torii=Ausgang, Pagode=Turm, Ninja=Wolf, Samurai=Höhlentroll, Samurai-Lager=Portal (Vergleich der Spec-Dateien, 2026-12-08). Kein neuer Code und keine Asset-Änderung. Nicht erneut gelaufen: Agent `k3c-grafik` (AC-03, Stand WE7.1) und die Sichtprüfung (AC-04, 🧑 im Bereich Assets). Hinweis: Das Studio lief beim Sitzungsstart nicht (ECONNREFUSED); ich startete `bin/k3c-studio-headless.exe` für die Prüfung und beendete es danach.
