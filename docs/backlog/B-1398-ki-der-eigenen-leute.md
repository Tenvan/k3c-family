# B-1398 · KI der eigenen Leute prüfen und verbessern

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW10
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „NW10 auch freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Die Kampftaktiken, also die KI der eigenen Leute, sollten wir als eigenes Ticket aufnehmen, dass du mal analysierst, wie ist die aktuelle KI, und Verbesserungen vornimmst. Vorschläge erstmal gibst, was besser gemacht werden könnte, damit ein besseres Spielerlebnis bei rauskommt.“ Anlass: Soldaten liefen beim Bosskampf an Gegnern vorbei (B-1397) und standen übereinander (B-1396).

## Ziel

Die eigenen Leute handeln nachvollziehbar und fühlen sich an wie Verbündete.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Bestandsaufnahme: Was tut jede Truppe wann (Krieger, Schützen, Elite, Handwerker, Bürger), am Tag, in der Nacht, beim Bosskampf, hinter dem Banner, auf den Treppen.
- Schwächen mit Codestelle und Spielszene belegen.
- Vorschläge mit Nutzen für das Spielgefühl und Aufwand, sortiert nach Wirkung.
- Ralf wählt im Dialog aus, erst danach wird umgesetzt.

## Nicht-Ziele

Gegner-KI, Kampfwerte, Umsetzung ohne Ralfs Auswahl.

## Regeln und Einschränkungen

Neue Regeln gelten nur mit `native_rules`; Zufall nur über `k3c-rng`; keine Simulationsläufe, solange sie gesperrt sind.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,combat,island}/**`, `docs/rules/kampf.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Mögliche Punkte für die Prüfung: Rückzug bei wenig Leben, Schützen hinter Kriegern, gemeinsames Ziel statt verteilter Schläge, Schutz des Monarchen.

## Ausnahme- und Fehlerfälle

Wählt Ralf nichts aus, endet das Ticket mit der Analyse.

## Akzeptanzkriterien

- **AC-01** Beobachtung: Ralf hat die Analyse und die sortierten Vorschläge und hat ausgewählt.
- **AC-02** Test: Jeder ausgewählte Vorschlag ist umgesetzt und mit einem Test belegt.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine. Welche Vorschläge umgesetzt werden, wählt Ralf nach der Analyse (AC-01); die Freigabe ersetzt diese Auswahl nicht.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
