# B-1570 · Wichtige Skizzen und ihre Mal-Quellen liegen im Repo

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** NW23
- **Projekt:** NAC
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 🧑 Auftrag in der Sitzung, Details autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Entwürfe, die noch nicht im Spiel sind, und ihre Mal-Skripte liegen nur unter `.work/stilproben` und `.preview`.

## Ziel

Andere Rechner und Agenten können die Grafik weiterführen.

## Beteiligte und Zielgruppen

Ralf sieht an, jeder Rechner und jeder Agent baut nach.

## Anforderungen

- Skizzen, die offene Tickets oder den Stil belegen, liegen verkleinert im Repo, mit einer Übersicht: Code, Zweck, Ticket, Mal-Quelle.
- Zusammen höchstens 60 MB.

## Nicht-Ziele

Fertige Spielgrafik einchecken.

## Regeln und Einschränkungen

Entscheidung 015. Codes ändern sich nie.

- **Bereich:** `tools/preview/sketches/**`
- **Abhängig von:** B-1569
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Frisch geklontes Repo, `task vorschau:bauen`, `task vorschau`: dieselben Codes mit heutigem Inhalt.

## Ausnahme- und Fehlerfälle

Scheitert ein Rezept, nennt der Lauf den Code und baut die übrigen weiter.

## Akzeptanzkriterien

- **AC-01** Jede eingecheckte Skizze steht in der Übersicht mit Zweck und Quelle; ein Test prüft Vollständigkeit und Gesamtgröße.
- **AC-02** Die Vorschau zeigt sie auf einem frischen Rechner.

## Offene Fragen

keine

## Notizen

Umgesetzt 2026-12-30: `tools/preview/sketches/` mit Übersicht (Zweck, Ticket, Mal-Quelle je Skizze); `tools/preview/recipes.test.ts` prüft Vollständigkeit und Größe. Aus leerem Ordner aufgebaut: B529 und F630 bytegleich.
