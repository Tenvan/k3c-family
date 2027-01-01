# B-1432 · Ein kleines Schild neben jedem Gebäude öffnet eine Tafel mit allem Wichtigen

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW3
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Vor dem Kauf der Reittiere soll jeweils ein zur Umgebung passendes Schild im Boden stecken, dass den Preis und die Features des Tieres anzeigt. Gleiches bei Gebäuden, ein kleines Info-Schild neben dem Gebäude, zeigt einen schicken Popup mit Infos zum Gebäude.“

## Ziel

Wer vor einem Gebäude steht, versteht ohne Anleitung, wozu es da ist und was der nächste Ausbau bringt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Neben jedem Gebäude steckt ein kleines gemaltes Info-Schild im Boden, passend zur Welt und zur Ebene.
- Bleibt ein Monarch am Schild stehen, klappt eine gemalte Tafel auf: Name, Zweck in einem Satz, heutige Stufe, was die nächste Stufe bringt, Preis und was noch fehlt.
- Reitet er weiter, schließt sich die Tafel von selbst. Es braucht keine eigene Taste (Default Claude, im Nachgang gemeldet).
- Zu zweit hat jede Bildhälfte ihre eigene Tafel.
- Texte auf Deutsch und Englisch, Werte aus `data/`, nichts doppelt gepflegt.
- Erst Skizzen in der Vorschau, dann ins Spiel.

## Nicht-Ziele

Regeln und Preise ändern, Schilder an Reittier-Gattern (eigenes Ticket in TI5).

## Regeln und Einschränkungen

Je Weltposition höchstens ein Anzeige-Element (Glossar „Weltposition“): Die Tafel ersetzt dort den kurzen Hinweis und das Preisschild. Das Spiel zeichnet nur, die Simulation bleibt unverändert.

- **Bereich:** `rust/crates/k3c-game/src/{hud,props,art}/**`, `tools/paint/assets/**`, `data/painted-packs.json`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf hält neben dem Turm. Die Tafel zeigt „Wachturm, Stufe 1“, darunter den nächsten Ausbau mit Preis und „Es fehlt: Hub-Stufe 2“.

## Ausnahme- und Fehlerfälle

Höchste Stufe erreicht: Die Tafel sagt das statt eines Preises. Stehen zwei Gebäude dicht beieinander, gilt das nächste Schild. In der Nacht mit Gegnern im Bild bleibt die Tafel zu.

## Akzeptanzkriterien

- **AC-01** Test: Jedes Gebäude jeder Welt und Ebene hat ein Schild und einen Text in beiden Sprachen.
- **AC-02** Test: Die Tafel öffnet beim Stehen, schließt beim Weiterreiten und passt in die halbe Bildhöhe, zu zweit unabhängig.
- **AC-03** Test: Preis, Stufe und fehlende Voraussetzung stimmen mit der Simulation überein.
- **AC-04** 🧑 Ralf gefallen Schild und Tafel.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Jedes Gebäude, jeder Bauplatz und die Burg haben ein Schild; hält der König davor, klappt die Tafel mit Aufgabe, Zustand und nächstem Schritt auf. Besondere Bauten und Dojo nennen Handlung und Stand, die Kaserne das neue Kämpfer-Limit, das Schiff den Bauabschnitt. Nach einer Zahlung klappt die Tafel mindestens 3 s zu. Beide Reviews abgearbeitet, auch die Verwechslung der Tafeln auf verschiedenen Ebenen. Offen: Abnahme durch 🧑, auch zu zweit auf zwei Ebenen.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: tafel). Befunde daraus werden neue Tickets.
