# B-1428 · Der Kronendieb ist auch in den tiefen Ebenen einzuholen

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Gemessen beim Beheben von B-1425: Auf der ersten Insel steht in den beiden tiefsten Ebenen das nächste Portal meist 12,5 Units neben dem Bau des Endbosses (33 von 40 Leveln höchstens 15). Eine beschworene Spinne hat die Krone dort nach 1,4 bis 4,3 s geraubt. In den oberen drei Ebenen liegen im Mittel 75 bis 125 Units dazwischen.

## Ziel

Verliert ein Monarch am Bau die Krone, bleibt in jeder Ebene Zeit, den Dieb zu stoppen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Zwischen Bau und jedem Portal derselben Seite liegen mindestens 60 Units. Passt das auf einer kleinen Insel nicht, so viel wie möglich.
- Gilt nur mit nativen Regeln und verbraucht keinen zusätzlichen Zufall, damit alle anderen Level gleich bleiben.

## Nicht-Ziele

Tempo der Diebe, Zahl der Portale, Stärke der Bosse.

## Regeln und Einschränkungen

`bosse.md` § 1, `kampf.md` §§ 5 und 6. Vergleichsdaten bleiben unverändert.

- **Bereich:** `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/world/**`, `data/island-sizes.json`, `docs/rules/{bosse,stufen}.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Kristallhöhle, Bau bei 375: Das Portal steht nicht mehr bei 362,5, sondern bei höchstens 315.

## Ausnahme- und Fehlerfälle

Auf der Seite ist kein Platz: Das Portal rückt auf die andere Seite der Burg oder so weit weg wie möglich; es fällt nie weg.

## Akzeptanzkriterien

- **AC-01** Test: Über 40 Startwerte je Ebene und Inselgröße liegt kein Portal näher als 60 Units am Bau, außer die Insel ist zu klein; dann steht es am weitesten möglichen Platz.
- **AC-02** Test: Zahl der Portale, Fluchtweg und Burgabstand bleiben gültig; ohne native Regeln ist jedes Level unverändert.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
