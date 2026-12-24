# B-1155 · Welt-Dateien schalten Wetter, Reittiere, Einsiedler und Fest selbst

- **Domäne:** SIM
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** RSU
- **Erstellt:** 2026-11-19
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Features von RU62 gelten nur in Welten, die in `data/cargo.json`, `coop.json`, `festival.json` › `worlds` (und Wetter, Reittier, Einsiedler in ihren Dateien) stehen, damit Go-Golden und `testdata/` unverändert bleiben.

## Ziel

Was eine Welt kann, steht in ihrer Datei und nicht verstreut in sechs Listen.

## Beteiligte und Zielgruppen

Claude autonom, Golden-Neuschreiben mit Begründung.

## Anforderungen

- Die Listen `worlds` in `cargo.json`, `coop.json`, `festival.json`, `hermits.json`, `mounts.json` und `weather.json` entfallen, die Welt-Dateien führen die Schalter.
- Jede Welt verhält sich danach wie vorher.

## Nicht-Ziele

Neue Schalter, andere Werte.

## Regeln und Einschränkungen

`testdata/golden/` und `testdata/rust/` bleiben eingefroren; Vergleichsläufe schalten die Funktionen im Test ab, statt die Daten neu zu schreiben.

- **Bereich:** `data/**`, `rust/crates/k3c-data/**`, `rust/crates/k3c-sim/**`, `docs/rules/welten.md`
- **Abhängig von:** NW10
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

nicht relevant: Schuld.

## Ausnahme- und Fehlerfälle

nicht relevant: Schuld.

## Akzeptanzkriterien

- **AC-01** Test: Die sechs genannten Dateien haben kein Feld `worlds` mehr.
- **AC-02** Test: Für jede Welt sind dieselben Funktionen an wie vorher.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Aus der Review RU62.14.

2026-12-24, NAC aufgeräumt: Neuschreiben der Golden gestrichen, sie sind eingefroren.
