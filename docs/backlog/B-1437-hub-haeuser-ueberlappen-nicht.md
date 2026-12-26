# B-1437 · Häuser im Hub stehen nebeneinander und überdecken sich nicht

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW17
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Im Spiel überdecken sich gebaute Häuser im Hub, am deutlichsten Kaserne und Schmiede (Bilder vom 2026-12-25). Das Spreizen der Plätze nach Gebäudebreite (B-1182, `k3c-data/src/hub_layout.rs`) wirkt nur in `load_game`. Welten mit `overrides`, also alle vier, bauen ihre Werte in `k3c-sim/src/world/values_from.rs` aus der rohen `data/hub.json`: Der Heilplatz stand dort bei −40 statt −46,6. Die Breiten in `data/sizes.json` stammen außerdem aus der alten Papierschnitt-Grafik. Auch die gemalte Burg ragt rechnerisch etwa 1 Unit über die Treppe bei Abstand 8 (`props/sizes_sites_tests.rs` nimmt Treppen bis dahin aus).

## Ziel

Jedes Haus im Hub ist ganz zu sehen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Die Plätze im Hub halten Abstand nach der Breite der gemalten Häuser, in jeder Welt.
- Turm, Mauer und Lager der ersten Zone stehen weiter außerhalb aller Häuser.
- Level-Generator, Simulation und Zeichnung nutzen dieselben Plätze.
- Alte Spielstände laden, Gebäude behalten Stufe und HP.

## Nicht-Ziele

Größere Häuser (Entscheidung bei Ralf, 35 oder 60 Prozent), andere Preise, neue Gebäude.

## Regeln und Einschränkungen

Fehlerkorrektur gegen B-1182, nur mit `native_rules`. Eingefrorene Vergleichsdaten bleiben gleich. Wählt Ralf vorher größere Häuser, gelten hier gleich deren Breiten.

- **Bereich:** `data/{hub,sizes}.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/{world,hub,island}/**`, `rust/crates/k3c-game/src/props/**`, `docs/rules/materialien-gebaeude.md`
- **Abhängig von:** B-1391
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Rechts der Burg stehen Kaserne, Schmiede, Rüstkammer und Lager mit sichtbarer Lücke nebeneinander.

## Ausnahme- und Fehlerfälle

Reicht der Platz im Hub nicht, wird er breiter; Treppen behalten ihren doppelten Zahlabstand.

## Akzeptanzkriterien

- **AC-01** Test: In allen vier Welten und jeder Tiefe überlappt kein gemaltes Haus ein anderes, den Turm oder die Mauer der ersten Zone.
- **AC-02** Test: Ein Spielstand mit den alten Plätzen lädt, jedes Gebäude behält Stufe und HP.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.
- **AC-04** Beobachtung: Ralf erkennt jedes Haus im Hub.

## Offene Fragen

keine

## Notizen

2026-12-25: Von NW10 nach NW3 verschoben. Der Abstand hängt an der Größe der Häuser, und die wählt Ralf am Hauptrechner (35 oder 60 Prozent).
