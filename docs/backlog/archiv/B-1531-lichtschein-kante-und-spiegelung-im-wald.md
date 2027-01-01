# B-1531 · Im Wald haben die Lichtscheine eine senkrechte Kante, und die Spiegelung stimmt nicht

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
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

Im Wald zeigen die Lichtscheine eine senkrechte Kante dort, wo eine Ebene oder ein Bereich in den nächsten übergeht; auch die Spiegelung im Wasser ist dort falsch (Abnahme 2026-12-28, Zuruf).

## Ziel

Lichtscheine und Spiegelung gehen ohne sichtbare Kante über.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Gilt allein und zu zweit, zu jeder Tageszeit.

## Nicht-Ziele

Neue Landschaftsbilder.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Beim Ritt aus dem Wald auf die Lichtung laufen die Strahlen weich aus.

## Ausnahme- und Fehlerfälle

nicht relevant, nur Darstellung.

## Akzeptanzkriterien

- **AC-01** Die Ursache ist benannt; im Wald ist beim Vorbeireiten keine senkrechte Kante in Licht oder Spiegelung zu sehen (🧑 prüft).

## Offene Fragen

keine

## Notizen

Ursache (30.12.): Waldgrund und Lichtscheine teilen sich einen Schleier, der nur über 9 Units mittelte und am Waldrand abbrach; das Wasser spiegelte die Kante mit. Behoben in `world/painted/woods.rs`: Mittel über 12 Units, flachere Schwellen. Kontrollbild `waldrand-01` (Seed k3c, zwei Spieler, x 105 und 120) zeigt keine Kante.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: waldrand). Befunde daraus werden neue Tickets.
