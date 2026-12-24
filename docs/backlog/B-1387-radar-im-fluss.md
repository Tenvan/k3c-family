# B-1387 · Das Radar ist wieder da, unten im Fluss über die ganze Breite

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die gemalte Anzeige (GM4) hat das Radar weggelassen. Ralf am 2026-12-24 beim Anspielen: „Ich hätte schon gerne die Radarfunktion drin. Am besten unten im Fluss, wo sie vorher auch war, über die gesamte Breite.“

## Ziel

Der Spieler sieht jederzeit, wo auf der Insel er steht und woher Gefahr kommt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Radar in jeder Bildhälfte, unten im Fluss, über die ganze Breite der Hälfte.
- Es zeigt Burg, Portale, Treppen, Gegner, Boss, beide Monarchen und Hafen sowie den sichtbaren Ausschnitt.
- Gemalte Zeichen auf dem Wasser, aus drei Metern am Fernseher lesbar, ohne den Fluss zuzudecken.
- Gleiche Quelle wie bisher (`hud/radar.rs`).

## Nicht-Ziele

Neue Aufklärungsregeln.

## Regeln und Einschränkungen

Entscheidung 015, zwei Spieler gleichzeitig, keine neuen Allokationen je Bild.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `tools/paint/assets/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Nachts laufen links rote Funken auf die Burg zu, noch bevor sie im Bild sind.

## Ausnahme- und Fehlerfälle

Viele Gegner an einem Ort: Die Zeichen verdichten sich, statt sich zu stapeln. Startfilm und offene Seekarte: kein Radar.

## Akzeptanzkriterien

- **AC-01** Test: Das Radar reicht in jeder Bildhälfte über die ganze Breite und liegt unter der Uferkante.
- **AC-02** Test: Jede Art von Marke hat ein gemaltes Zeichen.
- **AC-03** Beobachtung: Ralf kann das Radar am Bildschirm gut lesen.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
