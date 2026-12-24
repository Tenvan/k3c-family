# B-1397 · Truppen bekämpfen Gegner auf dem Weg zum Endboss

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

Ralf am 2026-12-24: „Bei der Kampftaktik der Soldaten fällt mir auf, dass die an Gegnern einfach vorbeilaufen zum Boss, wenn ein Bosskampf ist. Die sollen schon Gegner auf dem Weg angreifen, bis sie beim Boss sind.“ Ursache: `unit/warrior.rs` › `step_warrior` nimmt den Ort am Boss als Laufziel (`unit/escort.rs` › `escort_post`), läuft in jedem Takt weiter und schlägt nur im Vorbeigehen zu.

## Ziel

Der Trupp kämpft sich zum Endboss durch.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Krieger und Schützen auf dem Weg zum Endboss bleiben stehen, sobald ein Gegner in ihrer Reichweite ist, und kämpfen, bis dort keiner mehr steht. Dann gehen sie weiter.
- Am Boss angekommen, kämpfen sie wie bisher.
- Niemand läuft einem Gegner hinterher, der sich entfernt.

## Nicht-Ziele

Andere Kampfwerte, Verhalten am Posten und hinter dem Banner.

## Regeln und Einschränkungen

Regeländerung, von Ralf angesagt. Gilt nur mit `native_rules`; eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,combat,boss}/**`, `docs/rules/kampf.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Zwischen Tor und Kristallherz-Wächter stehen drei Kristallspinnen: Der Trupp erledigt sie nacheinander und erreicht danach den Boss.

## Ausnahme- und Fehlerfälle

Kommen aus einem Portal am Weg ständig neue Gegner, hält der Trupp dort die Stellung und rückt in jeder Lücke vor. Bosse und fliegende Gegner außerhalb der Reichweite halten niemanden auf.

## Akzeptanzkriterien

- **AC-01** Test: Ein Krieger trifft auf dem Weg zum Boss auf einen Gegner, bleibt stehen, besiegt ihn und geht danach weiter.
- **AC-02** Test: Dasselbe gilt für Schützen in ihrer Reichweite.
- **AC-03** Test: Ohne Gegner am Weg kommt der Trupp so schnell an wie bisher.
- **AC-04** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
