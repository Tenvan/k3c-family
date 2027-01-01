# B-1580 · A/B und X/Y lassen sich im Menü tauschen

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-31, Ralf: „Am besten könnte man das einstellbar machen im Menü, dass man sagen kann, A, B und X, Y-Tasten gedreht.“ Beim Switch Pro Controller sitzen die Buchstaben anders als beim Xbox-Controller (B-1575); wer die Lage gewohnt ist, will tauschen können.

## Ziel

Jeder stellt im Menü ein, ob A und B sowie X und Y am Gamepad vertauscht sind.

## Beteiligte und Zielgruppen

Alle Spieler mit Gamepad.

## Anforderungen

- Schalter unter Optionen › Steuerung, auch aus dem Pause-Menü, Standard aus.
- Wirkt sofort in Menü und Spiel auf jedem Gamepad; die übrigen Tasten bleiben.
- Umlegen mit A schließt die Seite nicht.
- Die Wahl bleibt nach einem Neustart.

## Nicht-Ziele

Freie Tastenbelegung, eigene Wahl je Controller, Nintendo-Symbole.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/input`, `rust/crates/k3c-game/src/menu`, `rust/crates/k3c-game/src/local/settings.rs`, `docs/rules/bedienung.md`
- **Abhängig von:** B-893, B-1575
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Ralf legt den Schalter um. Danach bestätigt die Taste mit der Aufschrift B, und A geht zurück.

## Ausnahme- und Fehlerfälle

Alte Einstellungen ohne das Feld: aus. Wer beim Umlegen A gedrückt hält, löst nichts aus, bis er loslässt.

## Akzeptanzkriterien

- **AC-01** Test: Mit Schalter an tauschen A und B sowie X und Y auf jedem Pad, die übrigen Tasten bleiben, gehaltene Tasten lösen beim Umschalten nichts aus.
- **AC-02** Test: Der Schalter steht unter Optionen › Steuerung und bleibt gespeichert.
- **AC-03** 🧑 Ralf legt den Schalter am Controller um und spielt damit.

## Offene Fragen

keine

## Notizen

Default von Claude: ein Schalter für alle Gamepads zusammen, nicht je Controller.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: pad). Befunde daraus werden neue Tickets.
