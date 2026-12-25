# B-1419 · Die Gebiete der Endbosse sind in jeder Ebene zu erleben

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, jede Ebene“
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Wir sollten in den Bereichen, wo die Endbosse sind, ein spezielles Gebiet jeweils gestalten.“ Fünf Gebiete sind gemalt und eingebaut (NW8.4). Alle Inseln aller Welten gehen bis Tiefe 4, der Endboss sitzt nach Regel in der tiefsten Stufe (`docs/rules/bosse.md` § 1). Im Spiel erscheint darum nur das Gebiet der Kristallhöhle; Tipi, Trollhöhle, Rattenthron und Schmiedeofen sieht niemand.

## Ziel

Wer den Wald bis zum Ende bereist, steht vor dem Tipi des Häuptlings.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede Ebene hat am Ende ihren Endboss in seinem Gebiet (Entscheidung 🧑 2026-12-24: „Ja, jede Ebene“). Das Feld `endBoss` einer Insel gilt weiter für die tiefste Stufe, die anderen Ebenen nehmen den Endboss ihrer Tiefe.
- Nur der Endboss der tiefsten Stufe öffnet den Weg zur nächsten Insel, erfüllt das Kampagnenziel, bringt den Frieden und die Skill-Punkte. Die anderen sind freiwillig und geben Gold und Material nach `data/bosses.json`.
- Jeder besiegte Endboss bleibt besiegt, auch nach Laden und Ebenenwechsel. Zwei Endbosse in zwei Ebenen stören sich nicht.
- Minibosse mit den Wellen bleiben, wie sie sind.
- Das Landstreicher-Lager hält Abstand zum Gebiet.
- Entscheidung 🧑 2026-12-24 (Dialog „Ja, einschlafen“): Ist eine Weile kein Monarch in der Nähe oder fällt die Burg, geht ein geweckter freiwilliger Endboss mit vollem Leben zurück in seinen Bau. Seine Beschwörungen verschwinden, die Kämpfer kehren auf ihre Posten zurück. Der unterste Endboss bleibt wach.

## Nicht-Ziele

Neue Boss-Werte oder Fähigkeiten.

## Regeln und Einschränkungen

Regeländerung, erst nach Ja von 🧑. Nur mit `native_rules`, Goldens bleiben unverändert. `docs/rules/bosse.md` § 1 und `stufen.md` nachziehen.

- **Bereich:** `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/{boss,island,world}/**`, `rust/crates/k3c-game/src/{game,art}/**`, `docs/rules/{bosse,stufen}.md`
- **Abhängig von:** B-1384
- **Braucht 🧑:** Entscheidung
- **Größe:** M
- **Sperre:** –

## Beispiele

Im Wald wartet der Wald-Häuptling am Lagerfeuer. Wer ihn meidet, kann trotzdem hinab.

## Ausnahme- und Fehlerfälle

Zu zweit in zwei Ebenen hält das Speicherbudget auch mit zwei Gebieten.

## Akzeptanzkriterien

- **AC-01** Test: Mit nativen Regeln hat jede Ebene genau einen Bau mit dem Endboss ihrer Tiefe.
- **AC-02** Test: Nur der Sieg in der tiefsten Stufe erfüllt die Endboss-Bedingung der Insel.
- **AC-03** Test: Speicherbudget mit zwei Gebieten hält.
- **AC-04** Test: Wecken, weggehen, danach schläft der freiwillige Boss mit vollem Leben, kommt kein neuer Gegner von ihm und stehen die Kämpfer wieder auf ihren Posten; ebenso nach dem Burgfall.

## Offene Fragen

Keine.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
