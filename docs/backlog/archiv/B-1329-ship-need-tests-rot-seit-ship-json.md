# B-1329 · Zwei k3c-balance-Tests (ship_need_tests) sind rot, weil data/ship.json neue Schiffskosten hat

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-12-08
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim `check:diff` zu B-1279 rot, unabhängig von dieser Änderung: `ship_need_tests::schiff_bedarf_aus_dem_verlauf` erwartet Kiel bezahlbar an Tag 3, bekommt Tag 8. `ship_need_tests::schiff_ampel` erwartet Ampel grün mit „Ziel T6–T9“, bekommt rot (Schiff in keinem Lauf bezahlbar). Die Tests rechnen mit den alten Kosten (Kiel 10 Gold, 80 Holz), `data/ship.json` hat Kiel 25 Gold, 240 Holz (zuletzt geändert in 7a3c9b729).

## Ziel

Die Tests zum Schiffsbedarf sind grün und bleiben es, wenn das Balancing die Kosten in `data/ship.json` ändert.

## Beteiligte und Zielgruppen

Entwicklung: Der Prüflauf auf `main` war seit dem 2026-12-06 rot und verdeckte andere Fehler.

## Anforderungen

- Die Tests rechnen mit festen Kosten; aus `data/ship.json` prüfen sie nur, dass es drei Abschnitte gibt.

## Nicht-Ziele

Andere Schiffskosten, Balancing.

## Regeln und Einschränkungen

Nur Testcode.

- **Bereich:** `rust/crates/k3c-balance/src/ship_need_tests.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Kiel 10 Gold und 80 Holz bei 30 Holz je Tag: bezahlbar an Tag 3.

## Ausnahme- und Fehlerfälle

nicht relevant, nur Testcode.

## Akzeptanzkriterien

- **AC-01** `cargo test -p k3c-balance --lib ship_need` ist grün.

## Offene Fragen

keine

## Notizen

2026-12-23: AC-01 geprüft, 3 Tests grün. Miterledigt im Zweig von GM4, weil der rote Prüflauf auf `main` alles Weitere verdeckte.
