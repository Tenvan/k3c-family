# NW9.1 · Ausdauer, Startgold, Flaschenpost raus

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** –
- **Tickets:** B-1388, B-1389
- **Kriterien:** AC-01, AC-02, AC-06

## Ziel

Neue Werte gelten, die Flaschenpost ist weg.

## Kontext

Ausdauer in `data/mounts.json` › `stamina.max`, Gold in `data/economy.json` › `purse`. Flaschenpost: `k3c-data/src/bottle.rs`, `k3c-sim/src/bottle`, `hud/bottle.rs`, `props/plan_bottle.rs`, `view/bottle.rs`, `story.bottles` der Welt-Dateien und des Studios.

## Erlaubte Dateien

- `data/**`
- `rust/**`
- `tools/k3c-studio/**`
- `tools/paint/**`
- `docs/rules/**`
- `docs/glossar.md`

## Nicht-Ziele

Andere Werte.

## Schritte

1. Werte ändern, Tests zuerst.
2. Flaschenpost von der Anzeige bis zu den Daten entfernen.
3. Regeltexte nachziehen.

## Fertig, wenn

- [x] AC-01, AC-02: Tests.
- [x] AC-06: Goldens unverändert grün; der Ablauf-Test `e2e_flow` wird mit NW9.5 bis NW9.8 gesammelt neu aufgenommen.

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

2026-12-25, Stand vor dem Commit.

- **AC-01:** Ausdauer 300 (Sengoku-Pferd 390), Startgold und Beutel 100. Tests `voller_galopp_haelt_zwoelf_sekunden_und_sperrt`, `jeder_monarch_startet_mit_hundert_gold` (vier Welten, drei Spieler), `dreistelliger_beutel_bleibt_am_rand`.
- **AC-02:** Flaschenpost aus Simulation, Daten, Spiel, Studio, Vorschau, Regeltexten und Glossar entfernt; alte Spielstände laden weiter. Tests `nach_vielen_tagen_erscheint_keine_flaschenpost`, `alter_stand_mit_flaschenpost_laedt_weiter`, dazu ein Regeltest in `tests/projectRules.test.ts`.
- **AC-06:** `testdata/**` unverändert. `e2e_flow` weicht nur wegen Startgold und Ausdauer ab (Gegenprobe mit den alten Werten grün).
- **Offen bei Ralf:** Der Skill „Mittlerer Beutel“ (60) liegt unter dem neuen Grundwert 100. Der Beutel fällt nie unter den Grundwert, der Skill bringt aber nichts mehr. Test `mittlerer_beutel_fasst_mehr_als_der_grundwert` ist bis zur Entscheidung ignoriert.
- **Folge für das Spiel:** Die Krone fällt erst, wenn der Beutel leer ist; mit 100 Gold hält ein Monarch beim Start 100 statt 14 Treffer aus.
- **Rest für NW14:** `public/grafik/objekte/flaschenpost.paper.json`.
