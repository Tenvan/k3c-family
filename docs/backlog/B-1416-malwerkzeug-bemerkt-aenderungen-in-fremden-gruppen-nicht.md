# B-1416 · Malwerkzeug bemerkt Änderungen in mitbenutzten Gruppen nicht

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`tools/paint/cache.ts` bildet den Schlüssel einer Gruppe aus `core/`, `assets/shared/`, `make.ts` und den eigenen Dateien. Benutzt eine Gruppe Dateien einer anderen (zum Beispiel `river-mine` die Kante aus `mine/floor.ts`), bleibt ihr altes Bild liegen, wenn sich die andere ändert. Gefunden am 2026-12-24 beim Einbau der Flüsse.

## Ziel

Nach jeder Änderung an den Malquellen zeigt das Spiel die neuen Bilder, ohne Neumalen von Hand.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Der Schlüssel einer Gruppe enthält alle Dateien, die sie über Importe benutzt, auch aus anderen Gruppen.

## Nicht-Ziele

Schnelleres Malen.

## Regeln und Einschränkungen

Die Umstellung malt einmalig alles neu, darum nicht neben anderer Arbeit an Bildern ausführen.

- **Bereich:** `tools/paint/{cache,main}.ts`, `tools/paint/*.test.ts`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Eine Änderung in `mine/floor.ts` malt `river-mine` neu, `river-cave` nicht.

## Ausnahme- und Fehlerfälle

Importieren sich zwei Gruppen gegenseitig, endet die Suche trotzdem.

## Akzeptanzkriterien

- **AC-01** Test: Ändert sich eine importierte Datei einer anderen Gruppe, ändert sich der Schlüssel; bei einer nicht importierten Datei bleibt er gleich.

## Offene Fragen

keine

## Notizen

Review NW8.7 (2026-12-25): Der Release-Lauf nutzt jetzt denselben Zwischenspeicher wie main. Bis dieses Ticket erledigt ist, kann nach einer Änderung nur an gemeinsam genutzten Dateien ein altes Blatt ins Paket kommen. Ganz ohne Zwischenspeicher malt der Release rund 40 Minuten.
