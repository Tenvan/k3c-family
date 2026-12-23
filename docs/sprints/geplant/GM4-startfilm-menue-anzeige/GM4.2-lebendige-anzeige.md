# GM4.2 · Knappe, lebendige Anzeige und Lage der Insel

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/2-lebendige-anzeige
- **Abhängig von:** GM4.1
- **Tickets:** B-1341
- **Kriterien:** AC-11, AC-12, AC-13, AC-14, AC-15

## Ziel

Die Anzeige zeigt wenig, das aber schön und lebendig.

## Kontext

Wunsch von Ralf vom 2026-12-23: begeistern und Spaß machen, drauf zu sehen.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/menu/**`, `rust/crates/k3c-game/src/game/**`
- `tools/paint/assets/hud/**`, `**/codemap.md`

## Nicht-Ziele

Neue Werte oder Regeln.

## Schritte

1. Knapper Modus in gemalten Welten.
2. Münzflug, Beutelstufen, Tageszeile, Balken, Medaillons.
3. Pause-Seite „Lage der Insel“.
4. Bilder und Film in die Vorschau.

## Fertig, wenn

- [ ] AC-11 bis AC-14: Tests in `k3c-game` grün.
- [ ] AC-15: Bilder und Film in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
