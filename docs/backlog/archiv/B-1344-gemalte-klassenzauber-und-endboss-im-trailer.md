# B-1344 · Gemalte Zauber aller Klassen im Spiel, Trailer mit Klassen und Waldhäuptling

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** GM4
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die 14 Zauber sind nur in der Vorschau gemalt, im Spiel gibt es einen allgemeinen Lichtschein. Ralf am 2026-12-23: „Bitte den Trailer nur noch ausführlicher, die Zauber Klassen und den Boss der oberen Ebene könntest du noch präsentieren.“ Die Bossmusik ist noch ein altes 8-Bit-Stück.

## Ziel

Jede Klasse zeigt ihre Zauber gemalt und mit eigenem Klang, im Spiel und im Trailer. Der Trailer endet mit dem Kampf gegen den Waldhäuptling.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Gemalte Blätter für alle 14 aktiven Fertigkeiten mit Punktlichtern, Gesten des Königs und gemeinsamer Zeittafel.
- Gegner fallen im Bild erst, wenn der Zauber trifft.
- Trailer: je eine Einstellung für Tank, Zauberer, Heiler und Dieb, danach Auftritt und Kampf des Waldhäuptlings.
- Eigene Bossmusik und ein Klang je Zauber aus dem Klangerzeuger.

## Nicht-Ziele

Neue Zauber, Werte, Verhalten; Zauberbilder in Papierschnitt-Welten.

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/{fx,actors,art,audio,game}/**`, `tools/paint/assets/spells/**`, `tools/soundpaint/**`, `public/audio/**`, `data/sounds.json`
- **Abhängig von:** B-1342
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Feuerball: Der König hebt die Hand, die Kugel fliegt, bei 0,62 Sekunden schlägt sie ein, dann fallen die Gierlinge.

## Ausnahme- und Fehlerfälle

Blatt fehlt: der bisherige Lichtschein. Blitze aus: Gewitter ohne Blitze. Zwei Spieler zaubern zugleich: Beide Zauber laufen getrennt.

## Akzeptanzkriterien

- **AC-01** Test: Jede aktive Fertigkeit hat ein Blatt mit allen Bewegungen, zusammen höchstens 160 MiB Grafikspeicher.
- **AC-02** Test: Jede aktive Fertigkeit hat Zeiten, und ein getroffener Gegner fällt erst beim Einschlag.
- **AC-03** Test: Im Trailer wirkt jede Klasse ihre Zauber, und der Waldhäuptling fällt durch den Meteor.
- **AC-04** Test: Bossmusik und Zauberklänge stammen aus dem Klangerzeuger.
- **AC-05** Beobachtung: Der ganze Trailer mit Ton steht in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
