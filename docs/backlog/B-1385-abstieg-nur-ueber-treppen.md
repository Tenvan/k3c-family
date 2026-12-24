# B-1385 · In die Tiefe geht es nur über Treppen

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Am Ende jeder Stufe steht ein Portal nach unten (Tiefen-Eingang). Die Treppe im Wald braucht Hub-Stufe 2 und damit 120 Stein, den es fast nur in der Höhle gibt.

## Ziel

Ein klarer Weg nach unten: die Treppe.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Mit den nativen Regeln gibt es keinen Tiefen-Eingang mehr: kein Wechsel, kein Bild, kein Schild, kein Punkt im Radar, kein Ton.
- Die Treppe nach unten ist auf der obersten Stufe ab Hub-Stufe 1 baubar, Preis unverändert; tiefere Treppen bleiben ab Hub-Stufe 2.
- Eine fertige Treppe geht in beide Richtungen: Mit ihr steht auf der Stufe darunter die Treppe nach oben.
- Die Bots steigen über die Treppe ab.

## Nicht-Ziele

Andere Preise, andere Wartezeit.

## Regeln und Einschränkungen

Regeländerung, freigegeben in Ansage und Dialog. Gilt nur mit `native_rules`; Level und Goldens bleiben gleich.

- **Bereich:** `data/hub.json`, `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/src/{props,hud,audio,game}/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Wald, Hub-Stufe 1: 100 Holz und 10 Gold in die Treppe, 20 Sekunden Bau, 2 Sekunden davor stehen, man ist in der Höhle und kann dort über die Treppe zurück.

## Ausnahme- und Fehlerfälle

Wird eine der beiden Treppen zerstört, ist nur ihre Richtung weg und sie lässt sich wie heute wieder aufbauen. Eine Stufe ohne tiefere Stufe hat keine Treppe nach unten.

## Akzeptanzkriterien

- **AC-01** Test: Am alten Tiefen-Eingang wechselt mit nativen Regeln niemand die Stufe.
- **AC-02** Test: Auf Hub-Stufe 1 lässt sich im Wald mit dem Startvorrat die Treppe bauen und führt in die Höhle.
- **AC-03** Test: Nach dem Bau steht unten die Treppe nach oben und führt zurück, auch nach Speichern und Laden.
- **AC-04** Test: Bild, Radar und Ton zeigen keinen Tiefen-Eingang mehr.
- **AC-05** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
