# B-1282 · k3c-balance: Rückruf je Lauf in TuneOptions und Targets, damit --tune wie Go nach jedem Lauf abbricht

- **Domäne:** SIM
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** RSU
- **Erstellt:** 2026-11-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

RU40.1: `--tune` bricht nur nach jedem Punkt ab, weil `k3c_balance::TuneOptions` keinen Rückruf je Lauf hat; Go bricht nach jedem Lauf ab.

## Ziel

Rückruf je Lauf in TuneOptions (und Targets), Abbruch in `runs/tune.rs` nutzt ihn.

## Beteiligte und Zielgruppen

Entwicklung: Ralf und Claude.

## Anforderungen

- `TuneOptions` meldet jeden Lauf, `runs/tune.rs` prüft dort den Abbruch.

## Nicht-Ziele

Balancing-Läufe, andere Tuning-Regeln.

## Regeln und Einschränkungen

Klasse A. Prüfung nur mit Attrappe, kein Balancing-Lauf.

- **Bereich:** `rust/crates/k3c-balance/src/tune.rs`, `rust/crates/k3c-game/src/runs/tune.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Abbruch während Lauf 3 von 20: Lauf 3 endet, Lauf 4 startet nicht.

## Ausnahme- und Fehlerfälle

Abbruch vor dem ersten Lauf: kein Lauf, kein Bericht.

## Akzeptanzkriterien

- **AC-01** Test mit Attrappe: Nach dem Abbruch startet kein weiterer Lauf.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter: `TuneOptions` kennt nur `progress`.
