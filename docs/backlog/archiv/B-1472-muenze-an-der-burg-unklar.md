# B-1472 · Vor der Burg verschwindet eine Münze, ohne dass man sieht wofür

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 26.12. (Sprachanruf): Vor der Burg nimmt die Geldtaste eine Münze an, „aber es ist nicht klar wohin“; beim Zuwerfen an Landstreicher in der Stadt landet sie „irgendwo im Haus“. Vermutet: unsichtbare Zahlziele an der Burg (Schild, Auslöser, Banner in `economy/mod.rs` › `find_pay_target`), noch nicht nachgestellt.

## Ziel

Eine Münze geht nur auf den Boden, in einen sichtbaren Abgabepunkt (Münzen darüber angezeigt) oder an eine angewählte Ressource.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Ralf: „Geld darf nur geschmissen werden entweder auf den Boden oder in einen Abgabepunkt, wo oben die Münzen erscheinen. Die beiden Varianten darf es nur geben. Und natürlich bei den Ressourcen, wenn man eine Ressource anklickt.“
- Jedes Zahlziel ohne Münzanzeige bekommt eine oder entfällt als Ziel.
- Steht man direkt vor einem Baum oder Stein, erscheint wie beim Banner das Münzsymbol (Ralf: „Momentan ist unklar, wo man im Baum oder im Stein was reinpacken kann.“).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`, Entscheidungen (`docs/decisions/`), Domäne, Komplexitäts-Budget, Verträge (Protokoll, Spielstand).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `pfad/**`, `pfad/datei.go` (alle Dateien, die das Ticket anfasst; Sammeldateien wie `docs/backlog/README.md` nicht nennen)
- **Abhängig von:** – (nur IDs: B-000, SP00, SP00.1; der andere Stand muss erledigt und gemergt sein)
- **Braucht 🧑:** – (oder Freigabe | Entscheidung | Abnahme | Gerät; `–` heißt vollständig autonom)
- **Größe:** S (S = eine Session, M = zwei bis drei, L = vor der Freigabe in Tickets je Teil zerlegen)
- **Sperre:** – (oder golden | protokoll | spielstand | deps | taskfile | exe)

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Ohne sichtbaren Abgabepunkt und ohne Ressource in Reichweite fällt die Münze zu Boden.
- **AC-02** Test: Jedes Zahlziel hat eine Münzanzeige, auch ein Baum oder Stein in Reichweite.
- **AC-03** 🧑 Ralf sieht bei jeder Münze, wohin sie geht.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

2026-12-27: umgesetzt mit Tests (PR 983, NW21.1). Abnahme durch Ralf offen (AC-03).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: muenze-wohin). Befunde daraus werden neue Tickets.
