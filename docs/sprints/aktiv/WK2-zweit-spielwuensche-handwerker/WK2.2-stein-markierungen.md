# WK2.2 · Höchstens fünf markierte Steine (B-1252)

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/wk2
- **Abhängig von:** WK2.1
- **Tickets:** B-1252
- **Kriterien:** AC-03

## Ziel

Höchstens fünf Steine sind gleichzeitig markiert.

## Kontext

B-1252: Steine bilden keine Ketten; Grenze fünf, wird nach dem Abbau wieder frei; Erzadern zählen als Markierung. Default: die Grenze gilt je Stufe für beide Spieler gemeinsam; eine sechste Markierung wird abgelehnt. Wert nach `data/`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/**`
- `rust/crates/k3c-game/**`
- `data/**`
- `docs/rules/**`

## Nicht-Ziele

Markieren von Bäumen ändern.

## Schritte

1. Test mit zwei Spielern.
2. Grenze in der Sim, Anzeige nur falls nötig.

## Fertig, wenn

- [ ] AC-03: Test grün.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:go` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden, `check:race`) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-03 geprüft: `cargo test -p k3c-sim` (1212 grün, darunter `zwei_spieler_markieren_hoechstens_fuenf_steine`, `halb_bezahlte_markierung_…`, `adern_lassen_einen_platz_fuer_felsen`), `task:check:diff` grün. Nicht im Spiel geprüft.
- Umsetzung: `economy.json` › `maxMarkedStones` 5, Regel in `state/node_mark.rs` (alles Sammelbare außer Holz zählt), nur mit nativen Regeln; Spielstand-Format unverändert.
- Abweichung (Default): Adern nehmen höchstens 4 der 5 Plätze, sonst ließe sich der Fels, der eine Ader versperrt, nie mehr markieren.
- Review (k3c-reviewer): keine blockierenden Befunde, zwei Hinweise unten.

### Für den Hauptrechner

- Markierte Steine eines Rohstoffs mit vollem Lager werden nicht abgebaut und halten ihren Platz; entmarkieren geht nicht. Default: so lassen, Ticket zur Entscheidung.
- Die abgelehnte sechste Markierung hat keine Rückmeldung: Die Münze geht an die nächste markierbare Ressource (etwa einen Baum) oder fällt zu Boden. Im Spiel prüfen.
- `maxMarkedStones` und `recruitCamp.perDay` liest nur die Sim; beide gehören in `EconomyData` (`k3c-data`, lag außerhalb der erlaubten Dateien).
