# B-1370 · Flächenangriffe kündigen sich an und nennen ihren Ort

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW3
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Flächenschläge treffen im selben Takt, in dem ein Ziel den Umkreis betritt; ausweichen geht nicht. `Enemy.warn` ist nur die Abklingzeit. Höhlentroll und Kristallwächter schlagen mit Halbmesser 3 um das Ziel, der Splitter-Titan mit Halbmesser 2, beides ohne Ansage und ohne Ereignis mit Ort. Die Flammenspur schadet ab dem ersten Takt. Gemalt sind Warnung und Schlag schon, sie hängen aber nur an Näherungen.

## Ziel

Wer aufpasst, kann einem Flächenangriff ausweichen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Ausholzeit je Fähigkeit in den Daten (`windupSeconds`, Vorschlag 0,6 bis 0,8 s).
- Bei Beginn steht der Ort fest und wird als Warnfläche mit Ort, Halbmesser und Restzeit gemeldet; getroffen wird, wer am Ende noch darin steht.
- Das Ereignis `strike` nennt Mittelpunkt, Halbmesser und Art, der Splitter-Einschlag bekommt ein eigenes Ereignis.
- Die Darstellung nutzt die neuen Felder.

## Nicht-Ziele

Neue Fähigkeiten, andere Schadenswerte.

## Regeln und Einschränkungen

Spielregel: Kämpfe werden leichter, eingefrorene Goldens ändern sich. Nur mit Freigabe durch Ralf.

- **Bereich:** `rust/crates/k3c-sim/src/{boss,enemies,world}/**`, `data/bosses.json`, `data/enemies.json`, `rust/crates/k3c-game/src/fx/**`
- **Abhängig von:** –
- **Braucht 🧑:** Freigabe
- **Größe:** M
- **Sperre:** –

## Beispiele

Der Gruben-Fürst hebt die Hacke, der Boden glüht 0,7 Sekunden im Umkreis, der König reitet heraus und bleibt ohne Treffer.

## Ausnahme- und Fehlerfälle

Der Boss stirbt beim Ausholen: Der Schlag entfällt. Zwei Spieler: Jeder wird für sich geprüft.

## Akzeptanzkriterien

- **AC-01** Test: Zwischen Warnung und Treffer liegt genau die Ausholzeit aus den Daten.
- **AC-02** Test: Wer die Fläche vor dem Ende verlässt, bleibt ohne Treffer.
- **AC-03** Test: Die Ereignisse nennen Ort und Halbmesser der Schadensfläche.
- **AC-04** Beobachtung: Ralf kann im Spiel ausweichen und findet die Zeit angemessen.

## Offene Fragen

Soll es die Vorwarnung geben, und wie lang? Ralf (🧑) entscheidet, Vorschlag 0,7 Sekunden.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
