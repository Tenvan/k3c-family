# NW8.9 · Endboss in jeder Ebene

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.4
- **Tickets:** B-1419
- **Kriterien:** AC-08, AC-12

## Ziel

Wer eine Ebene bis zum Ende bereist, steht vor ihrem Endboss.

## Kontext

`island/endboss.rs` bestimmt je Stufe Bau und Boss, `boss/endboss.rs` weckt ihn, `IslandDef::lair_depth` nennt die tiefste Stufe. `endboss_defeated` gilt für die ganze Insel.

## Erlaubte Dateien

- `rust/crates/{k3c-level,k3c-sim,k3c-room,k3c-balance,k3c-data}/src/**`
- `rust/crates/k3c-game/src/{game,hud,props}/**`
- `docs/rules/{bosse,stufen,welten}.md`, `docs/game-design.md`

## Nicht-Ziele

Boss-Werte ändern, Simulations- oder Balancing-Läufe.

## Schritte

1. Regeltexte, dann Tests rot.
2. Bau und Boss je Stufe, Sieg je Stufe, Insel-Sieg nur unten, Spielstand.
3. Getrenntes Review mit Gegenprüfung.

## Fertig, wenn

- [x] AC-12: Tests.
- [x] AC-08: Goldens unverändert grün.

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

Umgesetzt 2026-12-24.

- Tests: `island/side_lair_tests.rs`, `lair_place_tests.rs`, `side_awake_tests.rs`; k3c-sim 1292, k3c-level 100, k3c-room 247, Bot 24 grün, Goldens unverändert.
- Getrenntes Review aus vier Blickwinkeln mit Gegenprüfung: Ein geweckter freiwilliger Boss hielt die Ebene am Tag in Gefahr, hielt unter Tage den Miniboss auf und blieb im Frieden stehen; behoben. Dazu Lichtung um das Tipi, Boss-Balken, Musik, Level-Vorschau.
- Einschlafen des Bosses: NW8.11.
- Ältere Spielstände können in einer Ebene ein leicht anderes Level bekommen (keine Rücksicht auf alte Stände).
