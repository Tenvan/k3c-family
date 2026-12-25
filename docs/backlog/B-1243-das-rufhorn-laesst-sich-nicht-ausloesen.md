# B-1243 · Am Rufhorn steht, was zum Auslösen fehlt

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW16
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f4 (Zeitpunkt 1795364783591 ms Unix).

> Rufhorn funktioniert noch nicht. Ich weiß noch nicht, wann das funktionieren soll, was man dafür braucht, aber ich kann es bisher noch nicht einmal ausführen können.

- **Spielkontext:** Insel 1 Stufe 0, Welt standard, Tag, Tag 1, Spieler 1

## Ziel

Wer vor dem Horn steht, weiß sofort, was er noch braucht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Steht ein Monarch am Horn und es lässt sich nicht auslösen, nennt die Hinweiszeile den Grund: kein Gruppenführer mit Schild, zu wenige Soldaten, zu wenig Gold oder kein Ziel voraus.
- Der Schild wird erst ab Hub-Stufe 2 an der Burg verkauft; auch das steht im Hinweis.
- Regel und Preise bleiben (`docs/rules/kampf.md` § 3.1).

## Nicht-Ziele

Andere Voraussetzungen für den Angriff.

## Regeln und Einschränkungen

Nutzt den festen Platz der Hinweiszeile (`hud/tip.rs`). Texte deutsch und englisch.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-sim/src/combat/spots.rs`
- **Abhängig von:** NW10
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Hub-Stufe 1, 20 Gold im Beutel, Monarch am Horn: „Braucht einen Gruppenführer mit Schild (Burg ab Hub-Stufe 2)“.

## Ausnahme- und Fehlerfälle

Fehlt mehreres, steht nur der erste offene Schritt da. Zu zweit sieht jeder den Hinweis in seiner Bildhälfte.

## Akzeptanzkriterien

- **AC-01** Test: Für jeden Grund erscheint der passende Hinweis, sind alle erfüllt, erscheint die Taste mit Preis.
- **AC-02** Test: Deutsche und englische Texte passen in die Hinweiszeile, allein und zu zweit.
- **AC-03** 🧑 Ralf löst das Horn ohne Nachfragen aus.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Am Code geprüft: Das Horn funktioniert nach Regel, es fehlt nur die Erklärung.
