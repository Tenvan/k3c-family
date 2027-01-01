# B-1536 · Der Schildsoldat bekommt später einen eigenen Grafiksatz

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-28
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-28: Das Schild wird nur als Bild vor die Figur gesetzt. Für jetzt reicht das.

## Ziel

Der Schildsoldat hat später eine eigene Figur.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Gruppenführer der Krieger und der Elite haben je eine eigene Figur mit allen Bewegungen.

## Nicht-Ziele

Andere Werte oder Regeln für Schildgruppen.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/folk/**`, `rust/crates/k3c-game/src/actors/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Vier Krieger folgen ihrem Führer: Er trägt den großen Schild am Arm.

## Ausnahme- und Fehlerfälle

Fehlt das Blatt, erscheint der normale Krieger.

## Akzeptanzkriterien

- **AC-01** Ein eigener Grafiksatz für den Schildsoldaten (Lane zweit, 🧑 nimmt ab).

## Offene Fragen

keine

## Notizen

Umgesetzt am 30.12.: `truppen/schildkrieger`, `truppen/elite-schildkrieger`; Vorschau F672 bis F677.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: schildsoldat). Befunde daraus werden neue Tickets.
