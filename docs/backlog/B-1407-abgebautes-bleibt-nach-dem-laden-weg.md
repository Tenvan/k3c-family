# B-1407 · Gefällte Bäume und geöffnete Truhen bleiben nach dem Laden weg

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW15
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude (Aufteilung First/Second Worker 🧑 2026-12-25)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Gefunden am 2026-12-24 beim Bau von B-1380: Der Spielstand nennt nur, was gegenüber einer frisch erzeugten Stufe fehlt. Diese Vergleichsstufe entsteht in Wald, Höhle, Mine und Kristallhöhle mit anderen Werten (neutrale Natur, keine Chunk-Anzahl, keine Planung, keine Hafenbäume) als die gespielte. Darum stehen gefällte Bäume, abgebaute Steine, geöffnete Truhen und Skill-Punkte nach „Weiter“ wieder da. Nur der Eisenstollen vergleicht seit B-1380 richtig.

## Ziel

Nach dem Laden sieht jede Stufe genauso aus wie beim Speichern.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede Stufe wird beim Speichern mit ihren eigenen Erzeugungswerten verglichen, samt Hafenbäumen.
- Truhen, Skill-Punkte und Rohstoffe zählen gleichermaßen.
- Zwei Bäume an derselben Stelle unterscheidet der Spielstand.

## Nicht-Ziele

Umrechnung alter Spielstände.

## Regeln und Einschränkungen

Die eingefrorene Referenz `testdata/rust/e2e/flow.json` hält an den Stationen `weiter` und `zu-zweit` das falsche Verhalten fest; dieses Ticket ist der Anlass, sie dort zu ändern. Alle anderen Vergleichsdaten bleiben.

- **Bereich:** `rust/crates/k3c-sim/src/{island,state}/**`, `testdata/rust/e2e/flow.json`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** golden

## Beispiele

Ralf öffnet im Wald eine Truhe, speichert und lädt: Die Truhe ist weg, das Gold gibt es nicht noch einmal.

## Ausnahme- und Fehlerfälle

Ein alter Spielstand lädt ohne Fehler, darf aber anders aussehen als vorher.

## Akzeptanzkriterien

- **AC-01** Test: Der heute übersprungene Test `alle_stufen_verlieren_abgebautes_nach_dem_laden_nicht` läuft und ist grün.
- **AC-02** Test: Geöffnete Truhen und eingesammelte Skill-Punkte bleiben in allen fünf Ebenen nach dem Laden weg.
- **AC-03** Außer `flow.json` ändert sich keine eingefrorene Vergleichsdatei.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
