# B-1369 · Spielstand im Hintergrund schreiben, kein Stocken beim Sichern

- **Domäne:** SRV
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Sichern läuft im Takt der Simulation. Gemessen (Ausbau 5): Insel kopieren 0,3 bis 0,5 ms, Spielstand bauen 1,3 bis 3,5 ms, kodieren 0,1 bis 0,3 ms, Schreiben samt Sicherungskopie 4,4 bis 17,9 ms. Bei Ralf meldete das Log einmal je Minute „Takt über Budget“ mit 12 bis 14 ms.

## Ziel

Sichern kostet den Takt höchstens rund 4 ms, das Spiel stockt dabei nicht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Der Raum baut und kodiert den Stand weiter im Takt, Inhalt und Zeitpunkt bleiben gleich.
- Das Schreiben läuft in einem Faden hinter dem vorhandenen Trait `SaveWriter`; der neueste wartende Stand gewinnt.
- Verlassen, Beenden, Laden und Löschen warten auf das Schreiben.

## Nicht-Ziele

Format und Inhalt der Spielstände, Bauen und Kodieren im Hintergrund.

## Regeln und Einschränkungen

Spielstand-Format unverändert.

- **Bereich:** `rust/crates/k3c-room/src/room/**`, `rust/crates/k3c-game/src/local/**`
- **Abhängig von:** B-1347
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Zwei Spieler im Nachtkampf, der feste Sicherungstakt fällt hinein: Das schlechteste Bild bleibt unter 16,7 ms.

## Ausnahme- und Fehlerfälle

Schreibfehler: Meldung im Log und im Spiel wie heute, nur einen oder mehrere Takte später. Der Faden stürzt ab: Das Spiel läuft weiter und schreibt wieder im Takt.

## Akzeptanzkriterien

- **AC-01** Test: Reihenfolge bleibt, der neueste wartende Stand gewinnt.
- **AC-02** Test: Beenden, Verlassen, Laden und Löschen warten auf das Schreiben.
- **AC-03** Test: Ein Schreibfehler landet im Log, ein Absturz im Faden beendet das Spiel nicht.
- **AC-04** Messung: Der Takt mit Sicherung dauert höchstens 5 ms (p99, Ausbau 5, zwei Spieler).

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
