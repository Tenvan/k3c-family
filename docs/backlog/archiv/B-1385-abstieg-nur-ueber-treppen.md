# B-1385 · In die Tiefe geht es nur über Treppen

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
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Am Ende jeder Stufe steht ein Portal nach unten (Tiefen-Eingang). Die Treppe im Wald braucht Hub-Stufe 2 und damit 120 Stein, den es fast nur in der Höhle gibt.

Mit demselben Tor für beide Richtungen (B-1411) spränge man beim Stehenbleiben hin und her. Ralf am 2026-12-24: „Ich würde das so machen, dass wir in die Treppe nur noch runtergehen, wenn man die Leertaste drückt, die Aktionstaste. Und nicht mehr automatisch.“

## Ziel

Ein klarer Weg nach unten: die Treppe.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Mit den nativen Regeln gibt es keinen Tiefen-Eingang mehr: kein Wechsel, kein Bild, kein Schild, kein Punkt im Radar, kein Ton.
- Die Treppe nach unten ist auf der obersten Stufe ab Hub-Stufe 1 baubar, Preis unverändert; tiefere Treppen bleiben ab Hub-Stufe 2.
- Eine fertige Treppe geht in beide Richtungen: Mit ihr steht auf der Stufe darunter die Treppe nach oben.
- Die Bots steigen über die Treppe ab.
- Mit den nativen Regeln geht man eine Treppe nur mit der Aktionstaste, hinab wie hinauf; Stehenbleiben allein wechselt nie die Stufe. Nach der Ankunft zählt erst ein neuer Druck.
- An einer fertigen Treppe zeigt die Anzeige die Taste und die Richtung.
- Fällt die Burg einer Tiefe, bleibt dort die Treppe nach oben stehen (🧑 2026-12-24: „Ja, stehen lassen“); nur die Treppe nach unten geht verloren.
- Entscheidung 🧑 2026-12-24 (Dialog „Ja, unzerstörbar“): Die Treppe nach oben nimmt keinen Schaden, auch nicht durch Flächenschläge.

## Nicht-Ziele

Andere Preise. Gemeinsames Reisen der Spieler.

## Regeln und Einschränkungen

Regeländerung, freigegeben in Ansage und Dialog. Gilt nur mit `native_rules`; Level und Goldens bleiben gleich.

- **Bereich:** `data/hub.json`, `rust/crates/k3c-sim/src/**`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/src/{props,hud,audio,game}/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Wald, Hub-Stufe 1: 100 Holz und 10 Gold in die Treppe, 20 Sekunden Bau, davor stehen und die Aktionstaste drücken, man ist in der Höhle. Dort passiert beim Stehen nichts; ein neuer Druck führt zurück.

## Ausnahme- und Fehlerfälle

Geht die Treppe nach unten verloren, ist nur ihre Richtung weg und sie lässt sich wie heute wieder aufbauen. Nach oben kommt man immer. Eine Stufe ohne tiefere Stufe hat keine Treppe nach unten. Hält ein Spieler die Taste beim Ankommen noch gedrückt, geht er nicht gleich zurück.

## Akzeptanzkriterien

- **AC-01** Test: Am alten Tiefen-Eingang wechselt mit nativen Regeln niemand die Stufe.
- **AC-02** Test: Auf Hub-Stufe 1 lässt sich im Wald mit dem Startvorrat die Treppe bauen und führt in die Höhle.
- **AC-03** Test: Nach dem Bau steht unten die Treppe nach oben und führt zurück, auch nach Speichern und Laden.
- **AC-04** Test: Bild, Radar und Ton zeigen keinen Tiefen-Eingang mehr.
- **AC-05** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.
- **AC-06** Test: Ohne Tastendruck wechselt an der Treppe niemand die Stufe, auch nicht nach langem Stehen; ein Druck wechselt genau einmal, gehaltene Taste führt nicht zurück; zwei Spieler sind unabhängig.
- **AC-07** Test: Nach dem Fall der Burg in einer Tiefe steht dort die Treppe nach oben weiter und führt hinauf, auch nach Speichern und Laden.
- **AC-08** Test: Ein Flächenschlag auf die Treppe nach oben lässt sie stehen, mit vollem Leben; andere Gebäude daneben nehmen weiter Schaden.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
