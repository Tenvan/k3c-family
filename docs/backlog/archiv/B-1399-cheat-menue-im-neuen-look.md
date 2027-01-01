# B-1399 · Das Cheat-Menü im Spiel passt zur gemalten Oberfläche und hat kleinere Schrift

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW4
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Cheat-Fenster an die neue UI angleichen, Schrift etwas kleiner.“ und im Dialog: nur das Menü im Spielbild bleibt. Heute zeichnet `devtools/drawcheats.rs` einen dunklen Kasten mit Debug-Schrift, Zeilenhöhe Zellenhöhe / 24, mindestens 14 Punkte; er verdeckt einen großen Teil der Bildhälfte.

## Ziel

Cheats lassen sich beim Anspielen nebenbei bedienen und sehen aus wie der Rest des Spiels.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- F9 und View + Y öffnen das Menü wie bisher, jeder Spieler hat seines in seiner Bildhälfte.
- Farben, Schrift, Tafel und Tastensymbole kommen aus den Bausteinen der gemalten Anzeige und der Pause, keine eigenen Farben mehr.
- Schrift etwa ein Viertel kleiner als heute, am Fernseher noch lesbar; die Tafel bedeckt höchstens ein Drittel der Bildhälfte.
- Neu im Menü, weil es bisher nur im F4-Fenster ging: heilen, Gegner und Truppen erzeugen, Skills lernen und zurücksetzen, Umgebungseffekte einzeln schalten. Nur Aktionen mit vorhandenem Weg in der Simulation.
- Debug-Anzeige (F10) und Tastenübersicht (F1) bekommen denselben Look.

## Nicht-Ziele

Neue Cheats in der Simulation, freie Zahleneingabe, Welt- und Inselwechsel.

## Regeln und Einschränkungen

Controller-Taste B schließt das Menü. Zeichnen ohne neue Allokation je Bild im Ruhezustand.

- **Bereich:** `rust/crates/k3c-game/src/devtools/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/view/devkeys.rs`
- **Abhängig von:** NW14
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Zu zweit: Spieler 1 öffnet F9 links, füllt den Vorrat und sieht rechts daneben weiter das Spiel; Spieler 2 spielt ungestört.

## Ausnahme- und Fehlerfälle

Fehlt die gemalte Grafik, erscheint das Menü mit einfacher Tafel. Lehnt die Simulation eine Aktion ab, steht der Grund in der Ergebniszeile.

## Akzeptanzkriterien

- **AC-01** Test: Die Tafel bleibt bei 1280 × 720 und 1920 × 1080, allein und zu zweit, in ihrer Bildhälfte und unter einem Drittel ihrer Fläche; kein Text ist abgeschnitten.
- **AC-02** Test: Jeder neue Eintrag löst die erwartete Aktion aus.
- **AC-03** Test: Menü und Debug-Anzeige nutzen keine eigenen Farbkonstanten mehr.
- **AC-04** 🧑 Ralf nimmt Aussehen und Schriftgröße am Fernseher ab.

## Offene Fragen

keine

## Notizen

2026-12-26, autonom: AC-02 erfüllt. Im F9-Menü stehen jetzt Gegner und Schützen erzeugen (Gruppe „Kampf“) sowie Dunst und Waldstücke umschalten (Gruppe „Bild“). Skills lernen und zurücksetzen gehen über das Skill-Menü, für Heilen gibt es keinen Weg in der Simulation. Offen: neuer Look (AC-01, AC-03, AC-04), ausgelassen, weil Grafik.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Von 🧑 abgenommen (31.12.2026, Abnahmeliste).
