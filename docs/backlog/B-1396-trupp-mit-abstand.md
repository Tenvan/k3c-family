# B-1396 · Eigene Leute stehen nie übereinander, sondern als lockerer Trupp

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Wenn ich eine Armee anfordere über einen Cheat oder auch wenn ich viele habe, dann laufen die auf einer Stelle, stehen hintereinander. Es dürfen nie eigene Leute auf der gleichen Stelle stehen. Die müssen zufälligen Abstand haben, wie ein Trupp, der nebeneinander steht.“ Und danach: „Die dürfen natürlich übereinander laufen, vorbeilaufen, aber sobald sie stehen, keiner übereinander.“

## Ziel

Viele Leute sehen aus wie ein Trupp, nicht wie eine Figur.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Wer steht, hat seinen eigenen Platz: Krieger, Schützen, Handwerker und Bürger halten im Stehen Abstand, mit fest ausgewürfelter Streuung je Figur.
- Im Laufen dürfen sie sich überdecken und aneinander vorbeigehen.
- Das gilt am Posten, hinter dem Banner, an der Burg und nach dem Cheat „Armee“.
- Reicht der Platz an einem Posten nicht, wird die Reihe breiter statt enger.
- Kein Zittern: Wer steht, bleibt stehen.

## Nicht-Ziele

Neue Kampfwerte, Abstände der Gegner.

## Regeln und Einschränkungen

Regeländerung, von Ralf angesagt. Gilt nur mit `native_rules`, Zufall nur über `k3c-rng`; eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,combat,state,dev}/**`, `rust/crates/k3c-game/src/actors/**`, `docs/rules/kampf.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

20 Krieger hinter dem Tor stehen über mehrere Units verteilt, jeder ist einzeln zu erkennen.

## Ausnahme- und Fehlerfälle

Arbeit am selben Ort (Ader, Bauplatz, Regal): Die Leute stehen nebeneinander am Rand. Auf Türmen gelten die festen Plätze.

## Akzeptanzkriterien

- **AC-01** Test: 30 Krieger an einem Posten stehen nach kurzer Zeit alle mit Mindestabstand, die Abstände sind ungleich.
- **AC-02** Test: Stehende Leute bewegen sich nicht hin und her, Laufende werden von Stehenden nicht aufgehalten.
- **AC-03** Test: Gleicher Seed, gleiche Aufstellung; der Takt bleibt mit 200 Leuten im Budget.
- **AC-04** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.
- **AC-05** Beobachtung: Ralf erkennt einen Trupp.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
