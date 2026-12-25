# B-1432 · Ein kleines Schild neben jedem Gebäude öffnet eine Tafel mit allem Wichtigen

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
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

Bestand am 2026-12-24 (Pfade unter `rust/crates/k3c-game/src`):

- Heute zeigt ein Bauplatz unter 6 Units Entfernung ein Preisschild mit Münzen, Name und Material (`props/plan_sites.rs`, `props/plan_cost.rs`, `props/sites.rs`). Ein fertiges Gebäude zeigt nur seinen Namen, die Burg dazu ihre Ausbaustufe (`props/plan_castle.rs`).
- Ist die Hub-Stufe zu niedrig, erscheint gar nichts (`props/buildings.rs`). Das Schild muss auch dort stehen und die fehlende Stufe nennen (zusammen mit B-1251).
- Zweck-Sätze für Spieler gibt es bisher nur auf Deutsch in `tools/preview/buildings.ts` (`EFFECTS`). Sie wandern in eine gemeinsame Quelle, die Vorschau liest dann von dort; Englisch fehlt ganz. `notes` in `data/buildings.json` sind Entwicklernotizen.
- Namen weichen ab: Die Weltschilder nehmen `name` aus `data/buildings.json`, das HUD eigene Texte `site.*` (`hud/texts_de.rs`), zum Beispiel „Handwerksmeister“ und „Werkstatt“. Mit der Tafel gilt überall ein Name.
- Schriftgröße zu zweit nach `docs/rules/bedienung.md`: Pflichtangaben mindestens 28 Punkte, Nebenangaben 24 Punkte.

Skizzen vom 2026-12-25 (Fassung 2, Ralf sieht sie noch an): B656 Schilder aller acht Umgebungen, B657 bei Nacht, B658 aus der Nähe, B659 Tafel am Turm, B661 geteilter Bildschirm, B662 Film. Malquellen `.work/schilder/{macharten,popup,behang,blatt,schrift}.ts` (nicht eingecheckt).

- Kleines Schild rund 75 Pixel hoch. Die Tafel hängt an einem Mast, der aus dem Schild wächst: auf in 0,43 s, zu in 0,37 s, erst wenn der König steht.
- Links steht die Stufe heute, rechts die nächste mit Bild, Preis und dem, was fehlt. Was fehlt, ist nur einmal rot.
- Geteilter Bildschirm: Pflichttext mindestens 28 px, Nebentext 24 px, die Tafel endet über der Krone. Die Zeile des Tages rückt bei offener Tafel zur breiteren freien Seite, so wie heute neben dem Bossbalken (`hud/leanplace.rs`).
- Die heutige Anzeige über dem Bauplatz weicht der Tafel, sonst steht beides übereinander.
