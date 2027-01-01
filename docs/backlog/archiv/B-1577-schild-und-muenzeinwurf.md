# B-1577 · Die Tafel am Schild verdeckt den Münzeinwurf nicht mehr

- **Domäne:** CLI
- **Typ:** Problem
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

Abnahme 2026-12-31, Ralf: „mit dem Münzeinwurf passt da was noch nicht. Ich habe 2 eingeworfen, aber das zeigt er dann irgendwie nicht richtig an, wenn ich wieder weggehe. Der Münzeinwurf geht nicht, wenn das Schild an ist.“ Ursache: Die Tafel (B-1432) galt auch direkt vor dem Gebäude als gelesen, und solange sie offen ist, zeigt das Spiel keine Münzplätze. Die Münzen wurden angenommen, waren aber nicht zu sehen.

## Ziel

Beim Zahlen sieht man immer die Münzplätze, die Tafel stört nie.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Am Schild: Tafel mit Infos, dort nimmt nichts eine Münze.
- Vor dem Gebäude und überall, wo eine Münze etwas bezahlt: Münzplätze, keine Tafel.
- Am Gatter der Reittiere bleibt es wie bisher: Der Preis steht auf dem großen Schild.
- Gilt für jeden Spieler einzeln.

## Nicht-Ziele

Aussehen der Schilder und der Tafel, Preise.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/game/boards_tests.rs`
- **Abhängig von:** B-1432
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

König reitet zur Werkstatt: am Schild klappt die Tafel auf, zwei Schritte weiter vor dem Haus steht der Bogen mit den Münzplätzen.

## Ausnahme- und Fehlerfälle

Steht ein zahlbarer Baum direkt am Schild, gehen die Münzplätze des Baums vor.

## Akzeptanzkriterien

- **AC-01** Test: Vor keinem Gebäude mit Preis ist eine Tafel offen.
- **AC-02** Test: Jedes Schild im Ort lässt sich weiter lesen.
- **AC-03** 🧑 Ralf zahlt und sieht dabei jede Münze.

## Offene Fragen

keine

## Notizen

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: zahlen). Befunde daraus werden neue Tickets.
