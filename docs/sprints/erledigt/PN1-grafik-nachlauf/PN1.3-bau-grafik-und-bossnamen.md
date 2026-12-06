# PN1.3 · Bau-Grafik und englische Bossnamen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** pn1/3-bau-grafik-und-bossnamen
- **Abhängig von:** –
- **Tickets:** B-1323
- **Kriterien:** AC-03, AC-04

## Ziel

Der Bau hat eine eigene Papierschnitt-Grafik, Bossnamen kommen in beiden Sprachen aus den Daten.

## Kontext

Der Bau ist ein Platzhalter aus Felsen (`rust/crates/k3c-game/src/props/plan_lair.rs`). `data/bosses.json` kennt nur deutsche Namen; Englisch nutzt feste Texte, die deutschen `boss.*`-Einträge in `texts_de.rs` sind unbenutzt (B-1323). Assets nur über MCP `assets_*`.

## Erlaubte Dateien

- `public/grafik/objekte/bau.paper.json`
- `public/grafik/objekte/index.paper.json`
- `public/grafik/objekte/golden.json`
- `data/paper.json`
- `data/bosses.json`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/hud/**`

## Nicht-Ziele

Bau je Biom als eigene Assets, neue Bosse, Änderungen an der Simulation.

## Schritte

1. Asset `bau` mit `assets_create` und `assets_set` anlegen, in `data/paper.json` zuordnen.
2. `props/plan_lair.rs` zeichnet das Asset (Test zuerst), Felsen bleiben Rückfall.
3. Englischen Namen je Boss in `data/bosses.json`, Spiel liest ihn (Test zuerst); unbenutzte `boss.*`-Texte entfernen.
4. `task gen:paper` und Golden.

## Fertig, wenn

- [ ] AC-03: Asset „bau“ ist über `assets_*` angelegt und wird gezeichnet (Test).
- [ ] AC-04: Test: englischer Bossname kommt aus den Daten.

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

AC-03 geprüft: Asset bau über assets_create/assets_set angelegt, in data/paper.json und OBJECT_ASSETS, plan_lair zeichnet es (Test bau_in_jeder_tiefe..., Form bleibt Rückfall). AC-04 geprüft: nameEn je Boss in bosses.json, boss_display_name liest es (Tests boss_name_aus_den_werten, jeder_boss_hat_einen_englischen_namen); unbenutzte boss.*-Texte entfernt. Optische Abnahme des Baus offen.
