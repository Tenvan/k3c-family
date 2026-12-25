# B-1412 · Meteor, Gewitter und Eisenwall klingen nach dem, was man sieht

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Durchhören der Vorschau fehlt dem Meteor (K221) der Wumms, das Gewitter (K223) klingt wie ein umfallender Stuhl, der Eisenwall (K226) wie ein Glockenspiel. Ralf hat im Dialog alle drei zur Überarbeitung freigegeben.

## Ziel

Jeder der drei Zauber klingt so wuchtig, wie er aussieht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Meteor: tiefer Einschlag mit Druck, Trümmern und Nachhall.
- Gewitter: Knall des Blitzes, dann rollender Donner.
- Eisenwall: schwere Schilde, die nebeneinander aufschlagen und einrasten.
- Neue Fassungen erscheinen zuerst in der Vorschau unter denselben Codes; ins Spiel kommen sie nach Ralfs Ja.

## Nicht-Ziele

Andere Zauberklänge, Lautstärke der Musik.

## Regeln und Einschränkungen

Klänge entstehen aus Code (`docs/rules/klang.md`), keine fremden Aufnahmen.

- **Bereich:** `rust/crates/k3c-game/src/audio/**`, `data/sounds.json`, `tools/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

–

## Ausnahme- und Fehlerfälle

Fallen mehrere Zauber zugleich, übersteuert nichts und die Musik bleibt hörbar.

## Akzeptanzkriterien

- **AC-01** Test: Spitzenpegel und Lautheit der drei Klänge liegen im Rahmen der übrigen Zauber.
- **AC-02** 🧑 Ralf gefallen K221, K223 (3 Sekunden) und K226 (erfüllt 2026-12-24, Dialog).

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
