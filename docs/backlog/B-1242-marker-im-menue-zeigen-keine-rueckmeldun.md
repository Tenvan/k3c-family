# B-1242 · Marker im Menü zeigen keine Rückmeldung und tragen keinen Spielkontext

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** WN1
- **Projekt:** WZN
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f1 (Zeitpunkt 1795364721367 ms Unix).

> Im Menü kann man nicht markieren. … Also keine Markermarkierung im Menü.

- **Spielkontext:** Hauptmenü/Optionen, Welt und Phase leer, Marker #1–3

## Ziel

Wer im Menü markiert, sieht sofort die Rückmeldung und findet den Marker später mit der Menüseite wieder.

## Beteiligte und Zielgruppen

Ralf (🧑) beim Spieltest.

## Anforderungen

- Ein Marker, der außerhalb einer Spielzelle gesetzt wird (Menü, Optionen, Pause ohne Sitz), zeigt „Markiert“ sichtbar im Fenster.
- Die Marker-Zeile nennt den Ort (Menüseite bzw. „Menü“) im Spielkontext, auch ohne Welt und Phase.
- 2 Spieler: wie bisher; im Spiel ändert sich nichts.

## Nicht-Ziele

Neue Marker-Tasten; Änderung des Dateiformats über ein zusätzliches Kontextfeld hinaus.

## Regeln und Einschränkungen

Datei ≤ 400 Zeilen, Funktion ≤ 60 Zeilen.

- **Bereich:** `rust/crates/k3c-game/src/playtest/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** B-1220
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Marker im Hauptmenü → „Markiert“ erscheint kurz, die Zeile in `markers.jsonl` nennt das Menü.

## Ausnahme- und Fehlerfälle

Marker ohne `--playtest` → wie bisher keine Wirkung.

## Akzeptanzkriterien

- **AC-01** Unit-Test: Marker ohne Spielzelle startet die Rückmeldung und trägt die Menüseite in den Kontext ein.
- **AC-02** Die Rückmeldung wird außerhalb der Spielzellen gezeichnet (Test oder Zeichenliste); Sichtprüfung 🧑.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
