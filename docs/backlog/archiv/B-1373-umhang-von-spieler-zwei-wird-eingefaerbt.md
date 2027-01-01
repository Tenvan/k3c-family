# B-1373 · Der Umhang von Spieler 2 wird eingefärbt statt doppelt gemalt

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Alle Blätter des Monarchen liegen für Spieler 2 ein zweites Mal vor, nur der Umhang ist weinrot. Das kostet 196 MiB Grafikspeicher von 595 im gemeinsamen Paket.

## Ziel

Rund 190 MiB weniger Grafikspeicher und Platz für die Blätter von Spieler 3 und 4 (B-1333).

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Eine Umhang-Maske färbt beim Zeichnen.
- Das Bild beider Spieler bleibt wie heute.

## Nicht-Ziele

Weitere Farben zur Auswahl.

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look), zwei Spieler gleichzeitig.

- **Bereich:** `tools/paint/assets/figures/**`, `rust/crates/k3c-platform/src/backend/scene/**`, `rust/crates/k3c-game/src/{art,actors}/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Zwei Spieler, blau und weinrot, aus einem Satz Blätter.

## Ausnahme- und Fehlerfälle

Ohne Maske bleibt der Umhang blau.

## Akzeptanzkriterien

- **AC-01** Test: Das gemeinsame Paket bleibt unter 420 MiB.
- **AC-02** Bildvergleich vorher und nachher steht mit Code in der Vorschau.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Der Umhang wird beim Zeichnen eingefärbt, vorher und nachher sind nicht zu unterscheiden. Das gemeinsame Paket sinkt von 552 auf 306 MiB (Grenze 420), weil Zauber und Begleiter erst bei Bedarf laden. Offen: Code in der Vorschau, Review, Abnahme durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: umhang). Befunde daraus werden neue Tickets.
