# B-1336 · König, Volk, Bauten und Dinge erscheinen gemalt in der Welt

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** GM2
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Vor der gemalten Welt stehen noch Papierfiguren und Papierbauten.

## Ziel

König, Volk, Burg, Wehr, Häuser und Gegenstände der Oberwelt erscheinen gemalt, beleuchtet von derselben Szene.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Claude und seine Maler liefern die Blätter.

## Anforderungen

- Gibt es ein gemaltes Blatt mit dem Namen des Papier-Assets, ersetzt es dieses; sonst bleibt das alte Bild.
- Gangarten folgen der Strecke, darum rutschen Füße und Hufe nicht; Ritt ist Trab, Shift ist Galopp.
- König mit eigener Krone, zweiter Spieler in Weinrot; Last, Schatten, Glut und Fensterlicht nach Tageszeit; lebendiges Feuer an Lager, Turm und Tor.
- Größen nach Monarchenhöhe (M = 172 Punkte).

## Nicht-Ziele

Gegner und Zauber (erst nach Ralfs Blick auf die Vorschau); neue Regeln.

## Regeln und Einschränkungen

Entscheidung 015. Datei höchstens 400, Funktion höchstens 60 Zeilen. Keine neue Abhängigkeit, kein `unsafe`.

- **Bereich:** `rust/crates/k3c-game/src/{actors,props,art}/**`, `tools/paint/assets/**`
- **Abhängig von:** B-1335
- **Braucht 🧑:** –
- **Größe:** L
- **Sperre:** –

## Beispiele

Ein Bauer mit Last trägt sie auf dem Rücken; abends gehen in der Burg die Fenster an.

## Ausnahme- und Fehlerfälle

Anderes Reittier als das Pferd: die bisherige Figur. Fehlende Bewegung: Ruhebild.

## Akzeptanzkriterien

- **AC-01** Test: Gangart nach Tempo, Bild nach Strecke, einmalige Schläge nach Zeit.
- **AC-02** Test: Fenster leuchten abends und nachts, Mauerkacheln enden bündig, ohne Blatt bleibt das Papierbild.
- **AC-03** Beobachtung: Film des Königs im Abendwald und Bild des Lagers stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
