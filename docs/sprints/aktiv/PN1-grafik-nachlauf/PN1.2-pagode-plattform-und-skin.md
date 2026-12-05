# PN1.2 · Pagode mit Plattform wird Sengoku-Turm

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** pn1/2-pagode-plattform-und-skin
- **Abhängig von:** –
- **Tickets:** B-1321
- **Kriterien:** AC-02

## Ziel

Sengoku zeigt die Pagode als Turm, die Turmschützen stehen sichtbar auf ihr.

## Kontext

WN2.5 setzte `gebaeude-paper/turm` → `gebaeude-paper/pagode` in Sengoku; die Schützen stehen fest auf Zinnenhöhe (`TOWER_LIFT`, `rust/crates/k3c-game/src/actors/figures.rs`), die Pagode hat dort keine Plattform, darum ist der Skin nicht gesetzt (B-1321, B-996). Default (autonom entschieden): das Asset bekommt eine Plattform auf Zinnenhöhe, keine Höhe je Skin im Code.

## Erlaubte Dateien

- `public/grafik/gebaeude-paper/pagode.paper.json`
- `public/grafik/gebaeude-paper/golden.json`
- `data/worlds/sengoku.json`

## Nicht-Ziele

Höhe je Skin im Code, andere Skins.

## Schritte

1. Turm und Pagode mit `assets_preview` vergleichen, Zinnenhöhe aus dem Turm-Spec ablesen.
2. Plattform an der Pagode ergänzen (`assets_set`).
3. Skin in Sengoku setzen (`world_override_set` bzw. `world_set`), `world_check`.
4. `task gen:paper` und Golden.

## Fertig, wenn

- [ ] AC-02: Pagode hat eine Plattform auf Zinnenhöhe, Skin in Sengoku gesetzt, `world_check` ohne Fehler.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
