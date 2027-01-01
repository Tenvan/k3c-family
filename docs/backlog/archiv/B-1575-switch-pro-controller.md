# B-1575 · Switch Pro Controller steuert das Spiel

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-31 🧑 Auftrag im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Spiel liest Gamepads nur über XInput (B-1458). Ein Switch Pro Controller ist per Bluetooth mit Windows verbunden, das Spiel zeigt trotzdem „Pads 0“.

## Ziel

Ein per Bluetooth verbundener Switch Pro Controller steuert das Spiel wie ein Xbox-Controller.

## Beteiligte und Zielgruppen

Alle Spieler mit einem Switch Pro Controller.

## Anforderungen

- Erkennen beim Start und beim späteren Einschalten, Trennen und Wiederverbinden.
- Alle Tasten, Steuerkreuz und beide Sticks; Belegung nach Aufschrift der Tasten (A ist A, B ist B, X ist X, Y ist Y), passend zu den Xbox-Symbolen im Bild.
- Xbox-Controller bleiben unverändert und gehen gleichzeitig.

## Nicht-Ziele

Joy-Cons, Anschluss per USB-Kabel, Vibration, Bewegungssensor, Nintendo-Symbole.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-platform/src/backend/**`, `rust/crates/k3c-winconsole/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme am Gerät
- **Größe:** S
- **Sperre:** –

## Beispiele

nicht relevant

## Ausnahme- und Fehlerfälle

Antwortet der Controller rund 0,2 Sekunden nicht, gilt er als getrennt; seine Tasten sind dann losgelassen.

## Akzeptanzkriterien

- **AC-01** Test: Jede Taste, das Steuerkreuz und beide Sticks landen auf genau dem Gegenstück des Xbox-Pads.
- **AC-02** Das Spiel erkennt den verbundenen Controller, ohne ein Bild aufzuhalten (eigener Thread).
- **AC-03** 🧑 Ralf steuert das Spiel damit: reiten, zahlen, schlagen, Menü und zurück.

## Offene Fragen

keine

## Notizen

2026-12-31, Auftrag 🧑 im Gespräch. Umgesetzt über die Joystick-Schnittstelle von Windows (winmm) in `k3c-winconsole/src/joystick.rs` und `k3c-platform/src/backend/switchpad.rs`. Abfrage im Mittel 0,02 ms, Neusuche rund 25 ms im eigenen Thread.

2026-12-31, Befund 🧑 am Gerät: „A und B und X und Y sind jeweils vertauscht.“ Die erste Fassung belegte nach Lage (unten war A); jetzt zählt die Aufschrift.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: pad). Befunde daraus werden neue Tickets.
