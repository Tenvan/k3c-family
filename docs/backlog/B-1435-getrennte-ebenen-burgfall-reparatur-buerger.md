# B-1435 · Auch in einer Ebene ohne König geht nichts unbemerkt oder verloren

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf fragte am 2026-12-25, was passiert, wenn die Spieler in verschiedenen Ebenen unterwegs sind. 48 neue Tests in `k3c-sim` und `k3c-room` (`apart_*_tests.rs`) zeigen: Wechsel, Kampf, Krone, Vorrat, Abreise und Speichern halten. Drei Fehler bleiben, jeder mit einem ignorierten Test belegt:

- Fällt die Burg einer Ebene, in der niemand steht, verlieren beide das halbe Gold und den halben Vorrat. Keiner erfährt davon.
- In einer Ebene ohne König mit mindestens 2 Gold repariert niemand, obwohl `docs/rules/materialien-gebaeude.md` § 4 den Spieler mit dem meisten Gold zahlen lässt. Abwesende und kronenlose Könige zahlen dagegen weiter.
- Ein Bürger, der beim Speichern gerade oben Ausrüstung holt, bleibt nach dem Laden für immer oben.

## Ziel

Beide Spieler können sich trennen, ohne dass hinter ihrem Rücken etwas verschwindet oder verfällt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Fällt eine Burg, erfährt es jeder König in jeder Ebene: ein Satz mit dem Namen der Ebene und dem, was wirklich verloren ging, dazu der Warnton.
- Reparaturen zahlt der anwesende König mit Krone und dem meisten Gold der ganzen Insel, egal in welcher Ebene er steht.
- Bürger auf Besorgung gehören nach dem Laden wieder zu ihrer Ebene.
- Die Meldung zum Burgfall nennt nur Verluste, die im gewählten Modus eintreten.

## Nicht-Ziele

Warnung schon beim Angriff auf eine verlassene Burg, Schutz des Königs während des Ladens (Entscheidung bei Ralf), andere Verluste beim Burgfall.

## Regeln und Einschränkungen

Fehlerkorrektur gegen bestehende Regeln, nur mit `native_rules`. Eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `rust/crates/k3c-sim/src/{island,building,state,world}/**`, `rust/crates/k3c-room/src/**`, `rust/crates/k3c-game/src/{hud,audio}/**`, `docs/rules/{stufen,materialien-gebaeude}.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Beide Könige sind in der Höhle, die Burg im Wald fällt. Beide lesen „Die Burg im Königswald ist gefallen: halbes Gold, halber Vorrat“ und hören den Warnton.

## Ausnahme- und Fehlerfälle

Hat kein König 2 Gold, wartet die Reparatur wie bisher. Zahlen zwei Ebenen im selben Takt, wird nie mehr abgebucht, als da ist. Alte Spielstände laden ohne Umrechnung.

## Akzeptanzkriterien

- **AC-01** Test: Fällt eine Burg ohne König vor Ort, bekommt jede Ebene mit König die Meldung samt Ton, der Satz passt zum Modus (`burgfall_ohne_monarch_vor_ort_wird_gemeldet` ohne ignore).
- **AC-02** Test: Repariert wird auch ohne König vor Ort; abwesende und kronenlose zahlen nicht (`reparatur_ohne_monarch_vor_ort` ohne ignore).
- **AC-03** Test: Ein Bürger auf Besorgung ist nach dem Laden wieder in seiner Ebene (`buerger_auf_besorgung_ueberlebt_das_laden` ohne ignore).

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
