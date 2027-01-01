# B-1588 · Cheat-Menü lernt Skills ohne Punkte und zeigt Tempo und Tageszeit

- **Domäne:** DEV
- **Typ:** Idee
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

Ralf in der Abnahme am 31.12.: „wenn ich einen von den Skills da lernen sage, dann wird er einfach genommen, egal wie viele Punkte ich habe.“ Dazu: „Ich sehe nämlich jetzt nicht, welches Tempo eingestellt ist.“ Bisher galten im Cheat-Menü die normalen Regeln fürs Lernen.

## Ziel

Im Cheat-Menü ist jeder Skill sofort zu haben, und es zeigt, was gerade gilt.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Lernen ohne Punkte und Voraussetzungen, dazu „Alle Skills lernen“.
- Ein geschenkter Skill kostet keinen Punkt, und der Spielstand lädt danach weiter.
- Tempo in der Kopfzeile, beim eingestellten Zeitraffer und hinter der Tageszeit der Stand.

## Nicht-Ziele

- „Skills zurücksetzen“ behält seine Regeln (am Tag, an der Burg).

## Regeln und Einschränkungen

- **Bereich:** devtools, k3c-room dev, k3c-sim monarch und island/save_parse
- **Abhängig von:** –
- **Braucht 🧑:** AC-04
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Ein Skill mit fehlender Voraussetzung lässt sich ohne Punkte lernen, nur beim eigenen Monarchen.
- **AC-02** Test: Ein Spielstand mit geschenkten Skills lädt und behält sie.
- **AC-03** Test: Einträge nennen das eingestellte Tempo, die jetzige und die nächste Tageszeit und bleiben in der Tafel.
- **AC-04** 🧑 Ralf lernt im Spiel einen Skill und sieht Tempo und Tageszeit.

## Offene Fragen

Keine.

## Notizen

**AC-01, AC-02, AC-03** umgesetzt, geprüft mit `dev_learn`, `geschenkte_skills_kosten_nichts_und_laden`, `cheatmenu_tests`, `devlook_tests` (31.12.). **AC-04** offen bei 🧑.

Geschenkte Skills stehen vorn bei den mitgebrachten (`skill_base`); für diese prüft das Laden die Reihenfolge der Stufen nicht mehr.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: cheat-neu). Befunde daraus werden neue Tickets.
