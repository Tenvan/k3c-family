# B-1244 · Das Schiff kostet deutlich mehr und wird in mehreren Stufen bezahlt

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** WK4
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-11-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f6 (Zeitpunkt 1795364856455 ms Unix).

> Das sollte natürlich deutlich teurer sein, wenn man das bauen will … in mehreren Stufen sollte man das Schiff bezahlen können.

- **Spielkontext:** Insel 1 Stufe 0, Welt standard, Tag, Tag 1, Bau des Schiffs

## Ziel

Das Schiff kostet deutlich mehr als heute und wird in mehreren Stufen bezahlt (Spieltest: „das sollte deutlich teurer sein … in mehreren Stufen bezahlen“).

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- `data/ship.json` hat mindestens drei Zahlungsstufen mit je Preis und Fortschritt; die Gesamtkosten liegen mindestens beim Doppelten der heutigen (Startwert, Balancing später).
- Die Sim (`rust/crates/k3c-sim/src/world/ship.rs`) bucht je Stufe einzeln; bei fehlendem Geld pausiert der Bau ohne Verlust; erst die letzte Stufe lässt das Schiff ablegen.
- Zwei Spieler zahlen getrennt aus ihrer Kasse oder aus der gemeinsamen, wie es das bisherige Schiff tut.
- Die Anzeige der Stufen am Bauplatz gehört zur Anzeige-Arbeit des Spiels; hier genügt der Hinweis auf die nächste Zahlung.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Entscheidung 013. Werte in `data/`. Alte Spielstände: fertiges Schiff bleibt fertig, ein im Bau befindliches wird auf die erste Stufe eingeordnet.

- **Bereich:** `data/ship.json`, `rust/crates/k3c-sim/src/world/ship.rs`, `rust/crates/k3c-data/src/**`
- **Abhängig von:** –
- **Braucht 🧑:** Sichtprüfung der Stapellauf-Animation (eigener Punkt in der Ralf-Queue)
- **Größe:** M
- **Sperre:** spielstand

## Beispiele

Drei Zahlungen à Drittel der Gesamtkosten: nach der ersten Zahlung steht der Rumpf, nach der letzten lässt sich das Schiff ablegen.

## Ausnahme- und Fehlerfälle

Zahlung ohne genug Geld → nichts wird abgebucht, der Bau wartet. Datei mit weniger als zwei Stufen → die Ladeprüfung lehnt sie ab.

## Akzeptanzkriterien

- **AC-01** `data/ship.json` hat mindestens drei Stufen, die Gesamtkosten sind höher als vorher (Test über die Daten).
- **AC-02** Die Sim bucht je Stufe einzeln, fehlendes Geld pausiert den Bau, nur die letzte Stufe schließt ihn ab (Test in `k3c-sim`).
- **AC-03** Alter Spielstand lädt (Test); `task check:diff` grün.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
