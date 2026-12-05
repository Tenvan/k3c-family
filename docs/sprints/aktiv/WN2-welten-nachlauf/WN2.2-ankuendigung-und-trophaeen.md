# WN2.2 · Dämmerungs-Ankündigung und Trophäen-Assets im Spiel

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn2/2-ankuendigung-trophaeen
- **Abhängig von:** WN2.1
- **Tickets:** B-995, B-1262
- **Kriterien:** AC-03, AC-04

## Ziel

Das Spiel kündigt Welt-Events in der Dämmerung an und zeigt die Trophäen als Assets.

## Kontext

`rust/crates/k3c-game/src/hud/kampf.rs` (Banner), `world/event_veil.rs` (Schleier, nur Tiefe 0). Trophäen: `data/paper.json` › `trophaeen`, `rust/crates/k3c-data/src/paper.rs`, `hud/drawsea*.rs`, `menu/saves_preview.rs`, Assets `public/grafik/objekte/trophaee-*`. Specs B-995, B-1262.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`
- `rust/crates/k3c-data/**`
- `data/paper.json`

## Nicht-Ziele

Neue Assets, Sim-Änderungen, Ton.

## Schritte

1. Tests zuerst.
2. Dämmerungs-Ankündigung.
3. Trophäen-Zuordnung laden und zeichnen, Rückfall auf Form.

## Fertig, wenn

- [ ] AC-03, AC-04 mit Tests grün.

## Prüfen

```bash
task check:diff
```

## Ergebnis

- **AC-03** umgesetzt, geprüft (`hud/announce_tests.rs`, `world/event_veil_tests.rs`, `check:diff`): Dämmerungs-Banner je Stufe, Überfall-Hinweis, im Frieden nichts. Sichtprüfung 🧑 offen.
- **AC-04** umgesetzt, geprüft (Tests liefen mit gerenderter Grafik): Seekarte und Vorschau zeichnen die Trophäen-Assets mit Rückfall. Review: Assets sind abgeschnitten (B-1317, PN1). Sichtprüfung 🧑 offen.
