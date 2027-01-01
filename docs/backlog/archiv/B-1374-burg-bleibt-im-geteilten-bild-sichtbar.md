# B-1374 · Die Burg bleibt im geteilten Bild ganz sichtbar

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Zu zweit ist jede Bildhälfte halb so hoch. Ab Ausbaustufe 2 ragt die Burg dort oben aus dem Bild.

## Ziel

Auch zu zweit sieht man, was man gebaut hat.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Kamera oder Ausschnitt der geteilten Ansicht so wählen, dass die höchste Stufe hineinpasst.
- König und Gegner bleiben gut lesbar.

## Nicht-Ziele

Kleinere Burg, andere Größen in `data/sizes.json`.

## Regeln und Einschränkungen

Entscheidung 015 (gemalter Look), zwei Spieler gleichzeitig.

- **Bereich:** `rust/crates/k3c-game/src/view/**`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Zu zweit vor der Burg der Stufe 5: Die Spitze ist zu sehen.

## Ausnahme- und Fehlerfälle

Ein Spieler: Das Bild bleibt, wie es ist.

## Akzeptanzkriterien

- **AC-01** Test: Die Oberkante der Burg liegt in jeder Stufe im geteilten Bild.
- **AC-02** Beobachtung: Ralf findet den Ausschnitt am Fernseher angenehm.

## Offene Fragen

keine

## Notizen

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: burg-geteilt). Befunde daraus werden neue Tickets.
