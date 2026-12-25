# B-1415 · Gemerkte Änderungen stehen auf der Startseite und lassen sich bearbeiten

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Vielleicht könntest du die Änderung, die er sich speichert, auch auf der Startseite nochmal als eigene Kategorie anzeigen, gemerkte Änderungen. Dass ich da nochmal alle Änderungen sehen kann und bearbeiten kann.“ Heute steht dort nur eine schmale Liste ohne Bearbeiten.

## Ziel

Ralf sieht alle seine Änderungen an einer Stelle und kann sie nachbessern.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Eigener Reiter „Gemerkte Änderungen“ auf der Startseite: offene, angefangene und erledigte mit Code, Ort, Text, Stand und Antwort.
- Offene Änderungen lassen sich ändern und zurückziehen, auch in der Großansicht und bei Orten und Gebäuden.
- Ein Klick auf den Code öffnet die Stelle.
- Das Nachladen der Seite unterbricht das Schreiben nicht.

## Nicht-Ziele

Bearbeiten von Spieldaten.

## Regeln und Einschränkungen

Entscheidung 015. Die Vorschau bleibt ohne Framework und ohne Build.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** B-1410
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

„Mehr Äste“ an der Burg wird zu „Mehr Äste links“, ohne dass eine zweite Änderung entsteht.

## Ausnahme- und Fehlerfälle

Ist eine Änderung schon in Arbeit oder erledigt, bleibt sie unverändert und die Seite sagt, warum. Leerer oder zu langer Text wird abgelehnt.

## Akzeptanzkriterien

- **AC-01** Test: Ein offener Wunsch bekommt einen neuen Text und behält Nummer, Code und Stelle; angefangene, erledigte und unbekannte lehnt der Server ab.
- **AC-02** Test: Nur die eigene Seite darf ändern, leerer und zu langer Text wird abgelehnt.
- **AC-03** Prüfung im Browser: Ändern, Abbrechen und Zurückziehen gehen mit Maus und Tastatur, das Nachladen löscht nichts.
- **AC-04** 🧑 Ralf findet und ändert seine Änderungen auf der Startseite.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
