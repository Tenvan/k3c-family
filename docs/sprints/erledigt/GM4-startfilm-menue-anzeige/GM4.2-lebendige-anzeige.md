# GM4.2 · Knappe, lebendige Anzeige und Lage der Insel

- **Status:** fertig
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

- [x] AC-11 bis AC-14: Tests in `k3c-game` grün.
- [x] AC-15: Bilder und Film in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-11, AC-12, AC-13 geprüft: `hud/{lean,leanplace,isle,tip,skillpage,skillplace}_tests.rs`.
- AC-14 geprüft: `tests/alloc_je_bild.rs` (höchstens 757 von 941).
- AC-15: S217, S218, S237, S256, S257.
- Dazu: Fertigkeiten-Menü gemalt mit deutschen Namen; das Bild füllt Fenster außerhalb 16:9 ohne Verzerrung (`k3c-platform/src/batch_wide.rs`).
