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
- Entfernt sich der Begleiter von seinem Monarchen, zieht sich das Bild dieser Hälfte in festen Grenzen auf, damit beide sichtbar bleiben; kommt er zurück, zieht es sich wieder zusammen.
- Läuft er über diese Grenze hinaus weiter, springt er von selbst zum anderen Monarchen, erscheint in dessen Bildhälfte und hilft dort weiter.
- Ein Tastendruck lässt den Begleiter auch ohne Weg zum anderen Monarchen springen.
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

Was kann der Begleiter (schießen, bauen, heilen, Münzen tragen)? Braucht der Wechsel eine Wartezeit? Wie weit darf sich das Bild aufziehen? Was passiert an der Grenze, wenn es nur einen Monarchen gibt? Bleibt die Taste neben dem automatischen Wechsel? Entscheidet 🧑 vor der Freigabe.

## Notizen

Herkunft: Sprachnachricht 🧑 2026-12-23: „Begleiter und springen zwischen den beiden Monarchen hin und her per Tastendruck. Ziel ist es, über einen PC am Fernseher mit drei Controllern zu spielen.“

Ergänzung, Sprachnachricht 🧑 2026-12-23: „Bildschirm zieht sich dann, wenn der Helfer weitergeht vom Monarchen, zieht sich das 'n bisschen in gewissen Rahmen auseinander. Und wenn er dann weiterläuft, dann springt er automatisch zum nächsten Monarchen und hilft bei dem weiter.“
