# B-1442 · Reste nach dem Grafik-Abbau sind entfernt: Profil go, render.json, PRODUCT.md

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW5
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Abbau der alten Grafik (NW14.8) blieben drei Reste stehen: Das Look-Profil `go` in `k3c-data` hat nach dem Wegfall des Features `go-default` keinen Nutzen mehr im Spiel, `data/render.json` (Budget der Xbox) liest nur noch der Lader selbst, und `PRODUCT.md` beschreibt das entfernte Browser-Spiel.

## Ziel

Daten und Texte beschreiben nur noch, was es gibt.

## Beteiligte und Zielgruppen

Ralf und Claude bei der Entwicklung.

## Anforderungen

- Das Profil `go` ist samt Weichen entfernt, soweit kein eingefrorener Vergleich es braucht; sonst steht der Grund am Profil.
- `data/render.json` und `k3c-data/src/render.rs` sind entfernt, wenn kein Leser gefunden wird.
- `PRODUCT.md` beschreibt das native Spiel am PC.

## Nicht-Ziele

Aussehen, Regeln und Werte ändern.

## Regeln und Einschränkungen

`testdata/` bleibt unverändert. Die Simulation rechnet gleich.

- **Bereich:** `data/render.json`, `rust/crates/k3c-data/src/**`, `rust/tools/crates/k3c-studio/src/datadoc/**`, `PRODUCT.md`
- **Abhängig von:** B-1427
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Suche nach `render.json` in `rust/` und `tools/`: nur noch die benannte Ausnahme in `tree_rest_tests.rs`.

## Ausnahme- und Fehlerfälle

Braucht ein Vergleichstest das Profil `go`, bleibt es als reiner Testwert.

## Akzeptanzkriterien

- **AC-01** Suche nach `render.json` findet nur die benannte Ausnahme im Datentest.
- **AC-02** Das Profil `go` ist entfernt oder nur noch in Tests erreichbar, alle Rust-Tests sind grün, `testdata/` ist unverändert.
- **AC-03** `PRODUCT.md` nennt weder Browser noch Xbox als Ziel.

## Offene Fragen

keine

## Notizen

Gefunden in NW14.8 (2026-12-26). Umgesetzt mit NW5.7: Profil `go`, `data/render.json` und die `K3C_LOOK`-Texte sind weg, 17 Aufnahmen vorher und nachher gleich, `PRODUCT.md` beschreibt das PC-Spiel. Der Bereich umfasste dafür auch `rust/crates/k3c-game/src/**` und `data/look.json`. Die Profil-Tabelle mit dem einzigen Eintrag `k2c` bleibt, rund 100 Tests nutzen sie.
