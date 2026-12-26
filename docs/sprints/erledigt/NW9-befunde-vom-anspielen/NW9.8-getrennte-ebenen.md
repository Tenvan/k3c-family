# NW9.8 · Burgfall melden, inselweit reparieren, Bürger behalten

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.5
- **Tickets:** B-1435
- **Kriterien:** AC-06, AC-17

## Ziel

Getrennte Spieler verlieren nichts, ohne es zu erfahren.

## Kontext

`island/defeat.rs` › `resource_losses_in_stage` setzt `halve_other_gold`, `Island::put_stage_ref` halbiert das Gold der anderen Ebenen; dort entsteht auch das Ereignis für sie. `building/repair.rs` › `pay_repair` sucht den Zahler nur in der eigenen Ebene; `IslandRef` reicht das höchste Gold der anderen mit, abgebucht wird nach dem Schritt. `island/errand.rs` › `errand_from` fehlt im Spielstand: beim Speichern der Herkunft zuschreiben. Anzeige liest `hud/state.rs` › `events_of`. Tests liegen in `island/apart_{castle,trade,save}_tests.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/{island,building,state,world}/**`
- `rust/crates/k3c-room/src/**`
- `rust/crates/k3c-game/src/{hud,audio}/**`
- `docs/rules/{stufen,materialien-gebaeude}.md`

## Nicht-Ziele

Schutz des Königs beim Laden, neue Warnungen.

## Schritte

1. Die drei ignorierten Tests scharf schalten, sie sind rot.
2. Burgfall: Ereignis mit Tiefe und wirklichem Verlust für jede Ebene mit König, Satz in beiden Sprachen, Warnton einmal.
3. Reparatur: Zahler inselweit, nur anwesend und mit Krone, Fall „zwei Ebenen im selben Takt“ testen.
4. Bürger auf Besorgung beim Speichern der Herkunft zuschreiben.

## Fertig, wenn

- [x] AC-17: Die drei Tests sind ohne ignore grün, dazu Tests mit beiden Königen in zwei Ebenen.
- [x] AC-06: Eingefrorene Vergleichsdaten unverändert grün.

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

- **AC-17 Burgfall:** Jede Ebene mit König bekommt die Meldung mit Ebene und eigenem Verlust („Die Burg im Wald ist gefallen: …“), der Warnton klingt einmal (`island/defeat.rs` › `spread_news`, `hud/banner.rs`).
- **AC-17 Reparatur:** Es zahlt der reichste König der ganzen Insel, der gespielt wird und seine Krone trägt; `IslandRef::purses` ersetzt `halve_other_gold`.
- **AC-17 Bürger:** Wer auf Besorgung ist, kehrt nach dem Laden heim (`errandFrom` im Spielstand).
- **Review mit Gegenprüfung:** ein kleiner Befund, behoben. Dazu ergänzt: Auch den Kronenraub liest jetzt der König in der anderen Ebene, bisher endete seine Partie ohne Satz (`kronenraub_steht_in_jeder_haelfte`).
- **AC-06:** alle `golden_*` grün.
- **Ungeprüft:** der längste Satz (88 von 90 Zeichen) in halber Bildhöhe im laufenden Spiel.
