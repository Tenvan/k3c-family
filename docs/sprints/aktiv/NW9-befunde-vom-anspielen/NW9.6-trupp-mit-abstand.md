# NW9.6 · Trupp mit Abstand

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.5
- **Tickets:** B-1396, B-1397
- **Kriterien:** AC-06, AC-11, AC-12

## Ziel

Viele Leute sehen aus wie ein Trupp und kämpfen sich zum Endboss durch.

## Kontext

Posten: `unit/warrior.rs` › `step_warrior`, `warrior_post`, `unit/archer.rs`; Weg zum Boss: `unit/escort.rs`; Gruppe hinter dem Banner: `combat/squad.rs`; Cheat: `dev/`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-game/src/actors/**`
- `docs/rules/kampf.md`

## Nicht-Ziele

Kampfwerte.

## Schritte

1. Eigener Standplatz mit Streuung je Figur, Tests zuerst; Laufen bleibt frei.
2. Posten, Banner, Burg und Cheat „Armee“ darauf umstellen.
3. Auf dem Weg zum Endboss bei Gegnern in Reichweite stehen bleiben und kämpfen.
4. Takt mit 200 Leuten messen.

## Fertig, wenn

- [x] AC-11, AC-12: Tests.
- [x] AC-06: Goldens unverändert grün.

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

2026-12-25, Stand vor dem Commit. Bilder S670 und S671.

- **AC-11 Trupp:** Wer steht, belegt vorher einen Platz mit mindestens 0,9 Units Abstand und bis zu 0,5 Units Streuung je Figur (`unit/spot.rs`). Die Reihe wächst von der Mauer nach innen; wer auf seinem Platz steht, kämpft wie von der Front. Tests u. a. `dreissig_krieger_stehen_mit_ungleichem_abstand_innen_an_der_mauer`, `wer_steht_bewegt_sich_nicht_mehr`, `gleicher_seed_gleiche_aufstellung`.
- **AC-12 Weg zum Endboss:** Kämpfer halten vor jedem Gegner in Reichweite und gehen danach weiter (`unit/post.rs`), Tests `der_krieger_haelt_vor_dem_gegner_besiegt_ihn_und_geht_weiter`, `der_schuetze_haelt_in_seiner_reichweite`, `ohne_gegner_kommt_der_erste_so_schnell_an_wie_bisher`.
- **Takt mit 200 Leuten:** im Mittel 0,10 bis 0,14 ms, 99 Prozent unter 0,4 ms bei 33 ms Budget.
- **Review mit Gegenprüfung:** ein kleiner Befund, behoben: Nach dem Laden rückt niemand mehr in die Lücke eines Gefallenen auf.
- **Folgen:** Heilplatz und Auren erreichen in einer breiten Reihe vermutlich weniger Leute, hintere Krieger schlagen sichtbar aus der Entfernung mit. Gemessen ist das nicht. Ralfs Blick auf den Trupp steht aus (B-1396/AC-05).
