# B-1268 · Banner und Schleier der Welt-Events erscheinen auch im Frieden, unter Tage und ohne Portale

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** WN2
- **Projekt:** WZN
- **Erstellt:** 2026-11-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Review WE8.6: `night_events` (k3c-sim `state_mirror.rs:28-37`, `moon.rs:40`) führt raid, sandstorm, fog auch im Frieden, unter Tage und raid ohne Portale oder dayNight. Banner (`hud/kampf.rs`) und Tönung (`tint.rs`) zeigen dann ein Event ohne Wirkung; `veil_of` fängt nur unter Tage ab.

## Ziel

Ankündigung, Tönung und Schleier erscheinen nur, wo das Event wirkt.

## Beteiligte und Zielgruppen

Spieler (2 Spieler).

## Anforderungen

1. `night_events` führt ein Welt-Event nur, wo es wirkt (nicht im Frieden, nicht unter Tage, raid nicht ohne Portale oder ohne Tag/Nacht), mit denselben Bedingungen wie `events/storm.rs`.
2. Vollmond und Blutmond bleiben unverändert.
3. Test für Banner und Schleier im Frieden.

## Nicht-Ziele

Schleierfarben nach `data/look.json`, Speichern von `speed_factor` (Spielstand-Format).

## Regeln und Einschränkungen

Sim deterministisch; `testdata/golden` und `testdata/rust` bleiben unverändert.

- **Bereich:** `rust/crates/k3c-sim/src/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Frieden-Welt, fällige Überfall-Nacht → kein Banner, kein Schleier.

## Ausnahme- und Fehlerfälle

Unbekanntes Event → wie bisher.

## Akzeptanzkriterien

- **AC-01** Test: Im Frieden, unter Tage und (raid) ohne Portale oder Tag/Nacht enthält `night_events` das Welt-Event nicht; Vollmond/Blutmond bleiben.
- **AC-02** `check_run task:check:diff` grün ohne Golden-Änderung.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
