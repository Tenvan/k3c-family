# B-1584 · Der Hafen steht fest je Insel und nie am Lager

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf beim Spielen (2026-12-31): „Lager und Hafen sollten eigentlich über der Inseldefinition fest sein, aber da liegt jetzt gerade das Lager direkt über der Insel bei mir.“ Gemessen in seinem Spielstand: Hafen bei −125, Lager bei −135 Units von der Burg, also 10 Units auseinander.

Die Lager stehen seit B-1525 fest (±135, `campOffsetUnits` je Welt). Den Hafen verschiebt `island/harbor_start.rs › near_harbor` (HB1.5, B-1188) je Seed auf den ersten oder zweiten Chunk neben der Burg, gleich was die Welt-Datei sagt. Auf dem zweiten Chunk trifft er das linke Lager.

## Ziel

Der Hafen steht dort, wo ihn die Insel in der Welt-Datei hat, in jedem Spiel an derselben Stelle und mit Abstand zum Lager.

## Beteiligte und Zielgruppen

Alle Spieler; wer Inseln in `data/worlds` plant.

## Anforderungen

- Der Hafen nimmt den Platz aus `plannedChunks`, ohne Verschieben nach Seed.
- Alle Inseln aller vier Welten tragen den Platz −1 (Mitte 75 Units links der Burg): nah an der Burg wie bisher, 60 Units vom linken Lager.
- Ein Test prüft jede Insel jeder Welt auf den Abstand zwischen Hafen und Lager.

## Nicht-Ziele

Andere Plätze für die Lager; neue Regeln für Truhen, Portale oder Adern; laufende Spiele umziehen (alte Stände behalten ihren Hafen).

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-sim/src/island`, `data/worlds`, `docs/rules`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme im Spiel (AC-04)
- **Größe:** S
- **Sperre:** –

## Beispiele

Neues Spiel in der Standard-Welt mit beliebigem Seed: Der König startet am Steg bei −75, das linke Lager steht bei −135, das rechte bei +135.

## Ausnahme- und Fehlerfälle

Die letzte Insel einer Welt hat keinen Hafen; daran ändert sich nichts. Ein Hafen-Platz zu nah am Lager fällt im Datentest auf.

## Akzeptanzkriterien

- **AC-01** Der Hafen steht bei jedem Seed genau auf dem Platz aus der Welt-Datei.
- **AC-02** Auf jeder Insel jeder Welt liegen Hafen-Chunk und Lager mindestens 30 Units auseinander.
- **AC-03** Regeltext und Glossar nennen den festen Platz.
- **AC-04** Ralf sieht in einem neuen Spiel Hafen und Lager getrennt.

## Offene Fragen

Keine. Der Platz −1 ist Claudes Wahl: Er war bisher schon in etwa der Hälfte der Spiele der Platz.

## Notizen

**AC-01, AC-02, AC-03** umgesetzt, geprüft mit `harbor_start_tests`, `lair_place_tests`, `worlds_tests` (31.12.). **AC-04** offen bei 🧑, sichtbar nur in einem neuen Spiel.

Die Filme und die Vergleichswerte des Orakels behalten ihren alten Hafenplatz (Film −2, Orakel −6), damit die Intros und Golden unverändert bleiben. `testdata/rust/e2e/flow.json` ist mit neuer Eingabefolge neu aufgenommen.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: hafen-fest). Befunde daraus werden neue Tickets.
