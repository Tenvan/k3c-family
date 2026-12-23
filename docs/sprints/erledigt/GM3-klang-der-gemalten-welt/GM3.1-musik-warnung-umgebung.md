# GM3.1 · Musik nach Tageszeit, Warnung, leiser Kampf und Umgebung

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm3/1-musik-warnung-umgebung
- **Abhängig von:** –
- **Tickets:** B-1338
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05

## Ziel

Das Spiel klingt wie die bestätigten Proben der Vorschau.

## Kontext

Proben K40, K46 bis K49, K51; Rückmeldung von Ralf zu Warnung und Kampf vom 2026-12-23.

## Erlaubte Dateien

- `tools/soundpaint/**`, `tools/Taskfile.yml`, `tools/checkdiff/**`, `tsconfig.json`, `**/codemap.md`
- `public/audio/**`, `data/sounds.json`, `docs/rules/klang.md`, `docs/assets/sounds.md`
- `rust/crates/k3c-game/src/audio/**`, `rust/crates/k3c-game/src/view/frame.rs`, `rust/crates/k3c-platform/src/**`, `rust/crates/k3c-data/src/**`

## Nicht-Ziele

Neue Effekte, andere Welten.

## Schritte

1. Generator für Musik und Umgebung, Lautheit und Schleifen messen.
2. Musikregie: Tageszeit, Warnung, Kampf, Entwarnung.
3. Umgebung nach Ort, Tageszeit und Gangart.
4. Dekodieren in eigenem Faden.
5. Mitschnitt in die Vorschau.

## Fertig, wenn

- [x] AC-01, AC-02, AC-04: Tests in `k3c-game` und `k3c-platform` grün.
- [x] AC-03: Messwerte je Stück notiert.
- [x] AC-05: Mitschnitt in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-01 geprüft: `audio/{mix,music,danger,day,scene}_tests.rs` (Stück je Tageszeit, Warnung vor Sichtkontakt, leiser Kampf, Entwarnung).
- AC-02 geprüft: `audio/{ambient,deck}_tests.rs` (Pegel nach Ort und Stunde, gleitend, Pause dämpft).
- AC-03 gemessen mit `task gen:soundpaint -- --pruefen` am 2026-12-23: alle 20 Klänge im Ziel ±0,5 LU (Musik −20, Nacht −21, Kampf −28, Umgebung −26 LUFS), höchste Spitze −4,0 dBTP, jede Naht unter 0,6.
- AC-04 geprüft: `audio/{store,voices}_tests.rs`, Dekodieren in eigenem Faden.
- AC-05: Mitschnitt K164 „Ein Tag im Spiel“, dazu K165 bis K177 in der Vorschau.
- Entfernt: sechs ungenutzte Kandidaten (8-Bit-Nacht, Kampf, Lobby, drei Hufschläge).
