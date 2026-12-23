# B-1333 · Dritter Spieler als Begleiter, der per Taste zwischen den zwei Monarchen wechselt

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** KO1
- **Projekt:** KOP
- **Erstellt:** 2026-12-23
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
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
- Ein Tastendruck lässt den Begleiter zum anderen Monarchen springen; er erscheint dann in dessen Bildhälfte.
- Das Bild bleibt bei höchstens zwei Hälften.
- Jeder Begleiter hat eine eigene Eingabe am eigenen Controller.

## Nicht-Ziele

Dritter Monarch; mehr als zwei Bildhälften; Handy als zweiter Bildschirm.

## Regeln und Einschränkungen

Logik in `k3c-sim`, deterministisch; keine Sprünge der Figur im Sinne von Hüpfen, gemeint ist der Ortswechsel.

- **Bereich:** `rust/crates/k3c-sim/**`, `rust/crates/k3c-game/src/input/**`, `rust/crates/k3c-game/src/view/**`
- **Abhängig von:** –
- **Braucht 🧑:** Entscheidung
- **Größe:** L
- **Sperre:** –

## Beispiele

Links greifen Gierlinge an, rechts wird gebaut: Spieler 3 hilft links beim Schießen, drückt eine Taste und steht rechts beim zweiten Monarchen.

## Ausnahme- und Fehlerfälle

Nur ein Monarch im Spiel: kein Wechsel möglich. Monarch des Begleiters verliert die Krone: Verhalten offen.

## Akzeptanzkriterien

- **AC-01** Test: Ein Begleiter wechselt per Taste zum anderen Monarchen und steht danach in dessen Bildhälfte.
- **AC-02** Test: Mit drei und vier Controllern bleibt es bei zwei Bildhälften.

## Offene Fragen

Was kann der Begleiter (schießen, bauen, heilen, Münzen tragen)? Braucht der Wechsel eine Wartezeit? Entscheidet 🧑 vor der Freigabe.

## Notizen

Herkunft: Sprachnachricht 🧑 2026-12-23: „Begleiter und springen zwischen den beiden Monarchen hin und her per Tastendruck. Ziel ist es, über einen PC am Fernseher mit drei Controllern zu spielen.“
