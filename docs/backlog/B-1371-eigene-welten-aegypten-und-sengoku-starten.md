# B-1371 · Die eigenen Welten Ägypten und Sengoku starten wieder

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Neues Spiel mit der Welt Ägypten bleibt in der Lobby stehen, Meldung: „hub.json: abstand: hermitHall@-48 / healer@-47 … nur 1.4 Units auseinander“. Sengoku bleibt ebenfalls stehen, dort wurde die Meldung nicht gelesen. Beobachtet am 2026-12-24 im Entwicklermodus; `data/hub.json`, `data/hermits.json` und `data/worlds/` waren gegenüber `main` unverändert, der Fehler ist also vermutlich älter als TI1.

## Ziel

Jede auswählbare Welt lässt sich starten.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Ursache für beide Welten feststellen, auch die Meldung für Sengoku.
- Ein Test startet jede Datei unter `data/worlds/`.

## Nicht-Ziele

Neue Inhalte oder Werte der Welten.

## Regeln und Einschränkungen

Balancing-Werte bleiben unverändert (Sperre 2026-11-11).

- **Bereich:** `data/worlds/**`, `data/hub.json`, `rust/crates/k3c-sim/src/hub/**`, `rust/crates/k3c-sim/src/island/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Neues Spiel, Welt Ägypten wählen: Die Partie beginnt.

## Ausnahme- und Fehlerfälle

Eine fehlerhafte Welt-Datei nennt weiter Datei und Regel.

## Akzeptanzkriterien

- **AC-01** Test: Jede Welt unter `data/worlds/` lässt sich mit einem und zwei Spielern anlegen.

## Offene Fragen

keine

## Notizen

Ursache, für `sengoku` und `nil` dieselbe: `load_game` rückt den Heiler auf -46,6, `hermitHall` aus `data/hermits.json` stand fest auf -48. Mitspreizen reicht nicht, links endet der Hub.

Umgesetzt am 2026-12-24 im Zweig `sprint/nw8` nach Entscheidung 🧑 („Ja, nach rechts“): `hubSite.offsetUnits` 48. AC-01 geprüft: `jede_welt_startet_mit_einem_und_zwei_spielern` liest alle Dateien unter `data/worlds/` und ist grün. Spielbild aus Sengoku mit Dojo neben der Waffenkammer: Vorschau B584. Abschluss des Tickets mit dem Merge von NW8.
