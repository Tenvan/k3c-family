# B-1587 · Zwei Landstreicher je Lager und Tag in jeder Welt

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

Ralf in der Abnahme am 31.12.: Am nächsten Tag stand am Lager „6 von 6 Leute“. Die Regel „zwei je Lager und Tag“ (B-1246, B-1486) stand nur in der Welt-Datei des Königswalds. In Ägypten, Sengoku und Britannien kam nach 25 Sekunden ein neuer Landstreicher, sobald einer abgeholt war.

## Ziel

In jeder Welt kommen je Lager und Tag zwei Landstreicher, höchstens zwei warten.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- `recruitCamp.perDay` 2 in allen vier Welt-Dateien, kein neuer Code.

## Nicht-Ziele

- Kein Balancing-Lauf für die langsamer wachsenden Welten (Sperre).

## Regeln und Einschränkungen

- **Bereich:** data/worlds, docs/rules
- **Abhängig von:** –
- **Braucht 🧑:** AC-02
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Der Wertesatz jeder Welt sagt zwei Landstreicher je Tag.
- **AC-02** 🧑 Ralf sieht nach dem Tageswechsel höchstens „0 von 2“ am Lager.

## Offene Fragen

Keine.

## Notizen

**AC-01** umgesetzt, geprüft mit `arrivals_tests` und `runs_ref` (31.12.). **AC-02** offen bei 🧑.

In Ägypten, Sengoku und Britannien wächst die Siedlung dadurch langsamer; ein Balancing-Lauf dazu ist gesperrt.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: lager-tag2). Befunde daraus werden neue Tickets.
