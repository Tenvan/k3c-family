# WN2.2 · Dämmerungs-Ankündigung und Trophäen-Assets im Spiel

- **Status:** offen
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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
