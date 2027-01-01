# B-1586 · Burg und Werkstatt teilen sich ein Schild

- **Domäne:** CLI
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

Ralf beim Spielen (2026-12-31): „Wieso habe ich hier zwei Schilder? Holzburg, Steinburg, zweimal.“ Das Schild der Burg steht links vor ihr, das der Werkstatt auf der Seite zur Burg. Beide stecken in derselben Lücke, nur 0,2 Units auseinander, in jeder Welt und auf jeder Burgstufe.

## Ziel

Zwischen der Burg und dem Haus daneben steht genau ein Schild.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Liegt das Schild der Burg näher als 1 Unit an dem eines fertigen Hauses, teilen sich beide eins.
- Es zeigt das Gebäude, zu dem hin der König steht.

## Nicht-Ziele

Schilder an Mauern, Türmen und leeren Bauplätzen; die Münzplätze vor den Gebäuden.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/props/signs.rs`
- **Abhängig von:** B-1432, B-1577
- **Braucht 🧑:** Abnahme im Spiel (AC-03)
- **Größe:** S
- **Sperre:** –

## Beispiele

Der König hält links vor der Holzburg. Es steht ein Schild da; einen Schritt weiter links zeigt es die Werkstatt, einen Schritt rechts die Burg.

## Ausnahme- und Fehlerfälle

- Steht kein Haus daneben, bleibt das Schild der Burg an seinem Ort.
- Zwei Spieler: Jeder sieht die Tafel des Gebäudes, zu dem hin er steht.

## Akzeptanzkriterien

- **AC-01** Test: Auf jeder Burgstufe wird zwischen Burg und Werkstatt genau ein Schild gezeichnet, offen wie zu.
- **AC-02** Test: Beide Tafeln lassen sich weiter lesen, je nach Seite, in allen Welten.
- **AC-03** 🧑 Ralf sieht neben der Burg nur noch ein Schild.

## Offene Fragen

Keine.

## Notizen

**AC-01, AC-02** umgesetzt, geprüft mit `props::signs_tests` (31.12.). **AC-03** offen bei 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: zahlen). Befunde daraus werden neue Tickets.
