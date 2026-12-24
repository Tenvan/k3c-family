# NW7.3 · Warnfläche, Ausholen und Ton im Bild

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw7
- **Abhängig von:** NW7.2
- **Tickets:** B-1370
- **Kriterien:** AC-07

## Ziel

Man sieht und hört, wo der Schlag trifft, bevor er trifft.

## Kontext

Zeichnung in `rust/crates/k3c-game/src/fx/{hazards,slams,painted_hazards,painted_marks,painted_slams,paint}.rs`, Gesten in `actors/call.rs`, Beben in `game/quake.rs`, Ton in `audio/events.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/**`
- `data/sounds.json`
- `docs/rules/klang.md`

## Nicht-Ziele

Neue Figuren, neue Papierschnitt-Grafik.

## Schritte

1. Warnfläche aus `Enemy::warn` und den neuen Feldern statt aus Näherungen.
2. Schlag aus den Feldern des Ereignisses.
3. Geste so starten, dass der Hieb im Treffer landet.
4. Leiser Warnton.
5. Filme in die Vorschau.

## Fertig, wenn

- [x] AC-07 nachgewiesen.
- [x] Filme stehen mit Code in der Vorschau.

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

- AC-07 geprüft: `warnung_deckt_die_schadensflaeche_jedes_bosses`, `warnung_deckt_die_schadensflaeche_beider_eliten`, `flammenflaeche_und_verwaister_splitter`.
- Vorschau: S490 Troll-König, S491 Kristallwächter, S492 helles Gras, S493 Lava-Golem.
- Neuer Klang `sfx:windup`, selbst erzeugt; angehört hat ihn noch niemand.
