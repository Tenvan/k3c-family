# B-1332 · Änderungswünsche an einer Bildstelle in der Vorschau aufnehmen und beantworten

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM1
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf will „immer über diese Vorschau Bescheid geben, wo an welcher Stelle“ er Änderungen möchte (2026-12-23). Bisher gehen solche Hinweise nur über Chat oder Sprache.

## Ziel

Ein Klick auf eine Bildstelle und ein Satz genügen, damit Claude weiß, was an welchem Stück geändert werden soll.

## Beteiligte und Zielgruppen

Ralf wünscht, Claude setzt um und antwortet am Wunsch.

## Anforderungen

- In der Großansicht setzt ein Klick eine Marke, der Wunsch merkt sich Code, Fassung, Rasterfeld, Lage und bei Filmen die Sekunde.
- Wünsche haben eine laufende Nummer und den Stand offen, in Arbeit, erledigt oder zurückgezogen; offene stehen als Nadel im Bild und als Zahl auf der Karte.
- `task vorschau:wunsch` listet offene Wünsche und setzt Stand und Antwort; `task vorschau:wache` meldet neue Wünsche je Zeile.
- Wünsche sind Gestaltungswünsche, keine Freigabe für anderes.

## Nicht-Ziele

Tickets oder Planung ersetzen; Mehrbenutzerbetrieb.

## Regeln und Einschränkungen

Schreiben darf nur die eigene Seite (Origin und Inhaltstyp geprüft), Text höchstens 2000 Zeichen, Anzeige nur als Text.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** B-1331
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Klick auf den Umhang in F14, Text „länger“: Wunsch 3 zu F14, Fassung 2, Feld 41, offen.

## Ausnahme- und Fehlerfälle

Leerer Text: kein Wunsch, Feld bekommt den Fokus. Anfrage von einer fremden Seite: 403, nichts gespeichert.

## Akzeptanzkriterien

- **AC-01** Test: Ein gültiger Wunsch wird mit Nummer, Code, Fassung, Feld und Lage gespeichert.
- **AC-02** Test: Fremder Origin, falscher Inhaltstyp, zu langer oder leerer Text werden abgelehnt.
- **AC-03** Test: Stand und Antwort lassen sich setzen, zurückgezogene Wünsche verschwinden aus der Liste.

## Offene Fragen

keine

## Notizen

–
