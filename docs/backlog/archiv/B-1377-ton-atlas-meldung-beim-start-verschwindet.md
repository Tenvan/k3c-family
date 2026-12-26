# B-1377 · Der Start meldet keinen fehlenden Ton-Atlas mehr

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Bei jedem Start steht im Log „Ton-Atlas nicht ladbar, Effekte als Einzeldateien“ (Haltepunkt RU17.5, `rust/crates/k3c-game/src/audio/atlas.rs`). Der Ton läuft trotzdem, die Einzeldateien genügen.

## Ziel

Warnungen im Log bedeuten wieder etwas.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Atlas laden können oder ihn samt Erzeugung entfernen.

## Nicht-Ziele

Neue Klänge.

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look), zwei Spieler gleichzeitig.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `tools/soundatlas/**`, `data/sounds.json`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Spielstart: keine Warnung zum Ton.

## Ausnahme- und Fehlerfälle

Fehlt eine Tondatei, nennt das Log weiter ihren Namen.

## Akzeptanzkriterien

- **AC-01** Test: Ein Start mit vollständigen Daten schreibt keine Warnung zum Ton.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
