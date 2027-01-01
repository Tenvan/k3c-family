# B-1333 · Dritter Spieler als Begleiter, der per Taste zwischen den zwei Monarchen wechselt

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** KO1
- **Projekt:** KOP
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude (Fähigkeiten 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit 2026-10-11 sind höchstens zwei Spieler vorgesehen, das Bild teilt sich in zwei Hälften. Beide Monarchen arbeiten an entgegengesetzten Enden der Welt; für einen dritten Spieler fehlen Bild und Aufgabe.

## Ziel

Ein dritter (und vierter) Spieler spielt am selben Fernseher mit, ohne eigene Bildhälfte.

## Beteiligte und Zielgruppen

Spieler am PC mit drei Controllern am Fernseher; 🧑 entscheidet über Fähigkeiten und Regeln der Begleiter.

## Anforderungen

- Spieler 3 und 4 steuern je einen Begleiter, der bei einem Monarchen ist (mitreitend oder neben ihm).
- Entfernt sich der Begleiter von seinem Monarchen, zieht sich das Bild dieser Hälfte in festen Grenzen auf, damit beide sichtbar bleiben; kommt er zurück, zieht es sich wieder zusammen.
- Läuft er über diese Grenze hinaus weiter, springt er von selbst zum anderen Monarchen, erscheint in dessen Bildhälfte und hilft dort weiter.
- Ein Tastendruck lässt den Begleiter auch ohne Weg zum anderen Monarchen springen.
- Das Bild bleibt bei höchstens zwei Hälften.
- Jeder Begleiter hat eine eigene Eingabe am eigenen Controller.

## Nicht-Ziele

Dritter Monarch; mehr als zwei Bildhälften; Handy als zweiter Bildschirm.

## Regeln und Einschränkungen

Nur mit `native_rules`, Werte vorläufig in `data/`. Zwei Teile: Simulation und Raum, danach das Spiel.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-room/**`, `rust/crates/k3c-game/src/input/**`, `rust/crates/k3c-game/src/view/**`, `rust/crates/k3c-game/src/actors/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** spielstand

## Beispiele

- Links greifen Gierlinge an, rechts wird gebaut: Spieler 3 hilft links beim Schießen, drückt eine Taste und steht rechts beim zweiten Monarchen.
- Spieler 3 läuft vom linken Monarchen weg: Die linke Hälfte zeigt mehr von der Welt. Er läuft weiter, springt zum rechten Monarchen und hilft dort.

## Ausnahme- und Fehlerfälle

Nur ein Monarch im Spiel: kein Wechsel möglich, Verhalten an der Grenze offen. Monarch des Begleiters verliert die Krone: Verhalten offen.

## Akzeptanzkriterien

- **AC-01** Test: Ein Begleiter wechselt per Taste zum anderen Monarchen und steht danach in dessen Bildhälfte.
- **AC-02** Test: Mit drei und vier Controllern bleibt es bei zwei Bildhälften.
- **AC-03** Test: Entfernt sich der Begleiter, zeigt seine Bildhälfte mehr Welt, höchstens bis zur festen Grenze; kommt er zurück, gilt wieder der normale Ausschnitt.
- **AC-04** Test: Läuft der Begleiter über die Grenze hinaus, steht er danach beim anderen Monarchen.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Regeln, Steuerung, Kamera und Figur sind im Spiel, beide Reviews abgearbeitet. Beitreten mit A (erst zweiter Monarch, dann Begleiter) oder X (sofort Begleiter), LB heilt, RB wechselt den Monarchen, Abmelden im Pause-Menü. Er bezahlt jeden Bau mit, benutzen darf sie nur der Monarch. Nach einem Controller-Ausfall holt X (oder A, wenn beide Monarchen spielen) den wartenden Begleiter samt Beutel zurück; von selbst geht es nicht, weil der PC jedem Pad bei jeder Verbindung eine neue Nummer gibt. Offen: Abnahme durch 🧑 mit drei Controllern.

Ablauf-Referenz `testdata/rust/e2e/flow.json` mit diesem Ticket neu aufgenommen: Alle 14 Stationen fallen auf denselben Takt wie vorher, nur die Welt-Hashes ab `spielstart` sind neu. Darin stecken die neuen Felder der Begleiter und die übrigen Sim-Änderungen dieses Stands (unter anderem B-1418, B-1431).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: begleiter-beitritt, begleiter-tun, begleiter-weg). Befunde daraus werden neue Tickets.
