# B-1447 · Beim Wechsel der Ebene trifft den Monarchen nichts, solange sein Bild schwarz ist

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Nach der Treppe lädt die neue Ebene 1,1 bis 1,2 s. Die Bildhälfte ist dann schwarz, die Simulation läuft weiter: Stehen Gegner an der Ankunft, verliert der Monarch Gold oder ohne Gold die Krone. Belegt durch `ankunft_unter_gegnern_kostet_gold_oder_krone`; der Gegentest `ankunft_ist_waehrend_des_ladens_geschuetzt` ruht als Befund (`k3c-sim/src/island/apart_switch_tests.rs`).

## Ziel

Niemand verliert Gold oder Krone, ohne etwas zu sehen.

## Beteiligte und Zielgruppen

Beide Spieler, auf derselben und auf getrennten Ebenen.

## Anforderungen

- Nach dem Wechsel der Ebene ist der Monarch für eine feste Zeit geschützt, die in `data/` steht (Vorschlag 1,5 s).
- Der Schutz gilt je Spieler und endet früher, sobald er selbst handelt.

## Nicht-Ziele

Ladezeit verkürzen, Schutz für Truppen.

## Regeln und Einschränkungen

Die Simulation weiß nichts vom Laden, darum zählt eine feste Taktzahl. Nur mit `native_rules`.

- **Bereich:** `data/monarch.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-sim/src/{island,unit}/**`, `docs/rules/stufen.md`
- **Abhängig von:** –
- **Braucht 🧑:** Freigabe
- **Größe:** S
- **Sperre:** –

## Beispiele

Spieler 2 steigt in die Höhle, drei Fledermäuse warten: In den ersten 1,5 s verliert er nichts.

## Ausnahme- und Fehlerfälle

Wer sofort wieder umkehrt, verlängert den Schutz nicht beliebig.

## Akzeptanzkriterien

- **AC-01** Der ruhende Gegentest läuft und ist grün, auch für zwei Spieler auf getrennten Ebenen.
- **AC-02** Eingefrorene Vergleichsdaten bleiben unverändert.

## Offene Fragen

Soll es diesen Schutz geben, und genügen 1,5 s? (Default: ja, 1,5 s)

## Notizen

Gefunden bei der Durchsicht der ruhenden Tests (2026-12-26).
