# GM4.5 · Zauber der Klassen, Endboss und längerer Trailer

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/5-zauber-und-endboss
- **Abhängig von:** GM4.4
- **Tickets:** B-1344
- **Kriterien:** AC-23, AC-24, AC-25, AC-26, AC-27

## Ziel

Alle Klassen und der Waldhäuptling haben ihren Auftritt im Trailer, die Zauber gelten auch im Spiel.

## Kontext

Wunsch von Ralf vom 2026-12-23; Vorlagen sind die gelobten Zauberfilme der Vorschau.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/{fx,actors,art,audio,game,view}/**`
- `tools/paint/assets/spells/**`, `tools/soundpaint/**`, `public/audio/**`, `data/sounds.json`, `**/codemap.md`

## Nicht-Ziele

Neue Zauber oder Regeln.

## Schritte

1. Blätter malen, Zeittafel festlegen.
2. Zauber, Lichter und Königsgesten im Spiel.
3. Einstellungen für Klassen und Endboss, Musik je Einstellung.
4. Bossmusik und Zauberklänge.
5. Trailer mit Ton in die Vorschau.

## Fertig, wenn

- [x] AC-23 bis AC-26: Tests in `k3c-game`, `tools/paint` und `tools/soundpaint` grün.
- [x] AC-27: Trailer in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-23 geprüft: Vitest `tools/paint/assets/spells` (14 Blätter, zusammen 158 MiB).
- AC-24 geprüft: `art/spelltime_tests.rs`, `actors/fallen_tests.rs`, `props/late_loot_tests.rs`, `audio/delay_tests.rs`.
- AC-25 geprüft: `game/film/film_tests.rs` › `klassen_zaubern_und_der_haeuptling_faellt`.
- AC-26 geprüft: Vitest `tools/soundpaint`, `audio/klang_tests.rs`.
- AC-27: S208, Fassung 4.
- Die Klänge sind gemessen, ein Hörurteil von Ralf steht noch aus.
