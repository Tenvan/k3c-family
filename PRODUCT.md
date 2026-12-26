# Product

<!-- impeccable:product-schema 1 -->

## Platform

desktop (Windows 10/11, natives Spiel in Rust)

## Users

Familien und Freunde am selben PC: Couch-Koop mit einem oder zwei Spielern. Ein Spieler kann die Tastatur nutzen, die übrigen brauchen einen Controller. Zweite Gruppe ist der Entwickler, der Workbench und Studio nutzt.

## Product Purpose

K3C (Family Three Crowns) ist ein Couch-Koop-Side-Scroller im Stil von Kingdom Two Crowns: Monarch zu Pferd, Münzen sammeln, Gebäude bauen, Truppen anwerben, nachts Wellen abwehren; über Treppen geht es in tiefere Ebenen. Erfolg heißt: Zwei Spieler starten ohne Anleitung per Controller ein Spiel, und es läuft flüssig (Ziel 60 Hz mit zwei Ansichten).

## Positioning

Ein Spiel für einen PC und zwei Spieler am geteilten Bildschirm, mit gemalter Grafik, ohne Installation, ohne Konto und ohne Netz.

## Operating Context

Der Paketordner lässt sich kopieren; ein Doppelklick auf `k3c-game.exe` startet das Spiel. Bedient wird mit Controller oder Tastatur, Menüs auch ohne Maus. B (oder Esc) geht in jedem Menü einen Schritt zurück; im laufenden Spiel ist B unbelegt. Spielstände und Logdatei liegen in `saves/` neben der EXE.

## Capabilities and Constraints

Rust-Workspace unter `rust/`: `k3c-sim` rechnet die Regeln, `k3c-game` zeichnet nur. Werte stehen in `data/*.json`. Menütexte gibt es in Deutsch und Englisch (`rust/crates/k3c-game/src/menu/texts_data.rs`). Keine Sprünge, nur waagerechte Bewegung; jede Mechanik gilt für zwei Spieler gleichzeitig. Nicht für den kommerziellen Gebrauch freigegeben (`LICENSE`).

## Brand Commitments

Name „Family Three Crowns“ (Kurzform K3C). Verbindlich ist der gemalte Look (Entscheidung 015); Aufbau, Maßstab und Licht beschreibt `docs/standards/bildaufbau.md`.

## Evidence on Hand

Spiel `rust/crates/k3c-game`, Menüs in `src/menu/`, Anzeige in `src/hud/`, gemalte Grafik unter `public/grafik/gemalt/`, Vorschau mit `task vorschau`. Keine Nutzerzahlen oder Rezensionen; nichts davon erfinden.

## Product Principles

- Controller zuerst: Jede Funktion im Spiel ist ohne Maus erreichbar.
- Aus Sofa-Abstand lesbar: große Schrift, hoher Kontrast.
- Farbe ist nie die einzige Information.
- Ein Einstieg, wenige Ebenen; B führt immer zurück.
- Zwei Spieler sind der Normalfall, nicht die Ausnahme.

## Accessibility & Inclusion

Lesbarkeit aus Sofa-Abstand und Bedienung per Controller sind Pflicht; Farbe allein trägt keine Information.
