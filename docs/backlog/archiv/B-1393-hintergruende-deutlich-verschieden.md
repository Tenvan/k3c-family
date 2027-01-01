# B-1393 · Jede Landschaft hat mehrere deutlich verschiedene Hintergründe

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI3
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 in der Höhle: „Die ist sehr langläufig und gleich. Wir brauchen viel mehr deutlich unterschiedlichere Hintergrundbilder für alle Landschaften, nicht nur durch kleine Hügel, die anders sind.“ Ausdrücklich nach hinten geschoben.

## Ziel

Wer eine Ebene durchreitet, kommt durch erkennbar verschiedene Gegenden.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Jede der fünf Ebenen hat mehrere Gegenden mit eigenem Hintergrund, eigener Form und eigener Lichtstimmung.
- Die Gegenden gehen fließend ineinander über und liegen je Welt fest.

## Nicht-Ziele

Neue Spielregeln je Gegend.

## Regeln und Einschränkungen

Entscheidung 015, Speichergrenzen der Pakete je Ebene.

- **Bereich:** `tools/paint/assets/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/world/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Höhle: Tropfsteinhalle, unterirdischer See, enger Spalt mit Wurzeln, Pilzwald, eingestürzte Kuppel mit Tageslicht.

## Ausnahme- und Fehlerfälle

Zu zweit in verschiedenen Gegenden: Beide Bildhälften zeigen ihre eigene, der Speicher reicht für beide.

## Akzeptanzkriterien

- **AC-01** Test: Auf jeder Ebene einer Standardinsel kommen mindestens drei verschiedene Gegenden vor.
- **AC-02** Beobachtung: Ralf erkennt die Gegenden auf den ersten Blick auseinander.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: 27 Gegenden sind im Spiel: Wald 3, Höhle, Mine, Eisenstollen und Kristallhöhle je 4, Ägypten 3, Sengoku 4, Britannien 4 (einschließlich Reisterrassen und Klippen an der Siedlung). Lage fest aus dem Seed, weiche Übergänge, jede Bildhälfte zeigt ihre Gegend (AC-01, Tests). Landschaft je Ebene 60 bis 78 MiB, die Grenze 80 blieb. Offen: Review, danach AC-02 durch 🧑, dabei auf Ruckler zu zweit achten.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: tiefen-gegenden, nil-welt, sen-welt, bri-welt, zwei-gegenden). Befunde daraus werden neue Tickets.
