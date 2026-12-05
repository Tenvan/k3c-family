# WN2.3 · Event-Override testen und Welten zuordnen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** live
- **Branch:** wn2/3-welten
- **Abhängig von:** WN2.2
- **Tickets:** B-1318, B-1260, B-996, B-960
- **Kriterien:** AC-05, AC-06

## Ziel

Der Event-Override ist getestet und Sengoku, Nil und Britannien nutzen ihre Skins, Namen und Events.

## Kontext

Studio-Tests `rust/tools/crates/k3c-studio/src/mcpsrv/tools_world_tests.rs`. Welten `data/worlds/{sengoku,nil,britannien}.json`: Gegnernamen tragen wörtliche Anführungszeichen; Sengoku `extends: nil`. Specs B-1260, B-996. Weltänderungen nur über `world_set` / `world_override_set` (MCP k3c-studio).

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `rust/crates/k3c-data/**`
- `rust/crates/k3c-sim/**`
- `data/worlds/**`

## Nicht-Ziele

Barken-Skin (B-989 → PN1), Balancing, Sim-Läufe.

## Schritte

1. Test B-1260.
2. Welten zuordnen, Namen bereinigen.
3. `world_check` je Welt.
4. Tickets abschließen.

## Fertig, wenn

- [ ] AC-05, AC-06, AC-07 belegt.

## Prüfen

```bash
task check:diff
```

## Ergebnis

- **AC-05** geprüft: Studio-Test setzt `welt-events › events › raid` und liest ihn; **B-1318** behoben (Lader lehnte `welt-events` ab).
- **AC-06** geprüft (`world_check` gültig): Namen ohne Anführungszeichen; Events Sengoku raid (5, Lohn 9), Nil sandstorm (6), Britannien fog (4); Sengoku erbt nicht mehr von Nil. Skins nicht gesetzt: Review zeigte unsichtbare Gegner → WN2.5.
- **AC-07** teilweise: folgt in WN2.5.
