# B-1326 · Das HUD zeigt das Siegel des Schwierigkeitsgrads nicht

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW1
- **Projekt:** NAC
- **Erstellt:** 2026-12-06
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme NW1 am PC (Ralf, 2026-12-06): Lobby und Spielstand-Liste zeigen das Siegel, im HUD fehlt es. Laut Code (hud/drawworld.rs:242) soll es links neben der Biome-Zeile stehen; B-1192/AC-01 und B-1202/AC-05 verlangen es im HUD.

## Ziel

Das HUD zeigt das Siegel des Schwierigkeitsgrads.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Das Siegel des gewählten Schwierigkeitsgrads steht in jeder Spielerhälfte links neben der Biome-Zeile.
- 2 Spieler: je Ansicht dasselbe Siegel; kein Mehraufwand pro Frame.

## Nicht-Ziele

Lobby und Spielstand-Liste (zeigen das Siegel bereits).

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`; HUD zeichnet nur, Wert kommt aus der Sim.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Ursache klären: Warum erscheint das Siegel im HUD nicht (Test mit Zeichenliste)?
- **AC-02** Das HUD zeigt das Siegel des Grads links neben der Biome-Zeile, je Ansicht.
- **AC-03** Sichtprüfung 🧑 am PC.

## Offene Fragen

keine.

## Notizen

Umgesetzt in NW1.3 (2026-12-08, autonom): Ursache HUD_ASSETS ohne Siegel. AC-01 und AC-02 per Test, AC-03 (Sichtprüfung 🧑 am PC) offen; Ticket bleibt bis zur Abnahme eingeplant.
