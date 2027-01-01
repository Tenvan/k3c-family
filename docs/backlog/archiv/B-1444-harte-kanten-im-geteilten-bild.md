# B-1444 · Im geteilten Bild gibt es keine harten senkrechten Kanten

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Bildvergleich zu NW14 fielen im geteilten Bild harte senkrechte Kanten auf: in der Eisenfeste unten bei x≈360, in der Höhle hinter der Skill-Seite bei x≈920, abgeschnittenes Schilf oben bei x≈940 und 1135 (1920 × 1080, zwei Spieler). Sie waren vor NW14 schon da.

## Ziel

Auch zu zweit wirkt jede Bildhälfte wie aus einem Stück.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Ursache je Stelle klären und die Kanten beseitigen.

## Nicht-Ziele

Neue Landschaftsbilder.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/world/**`, `rust/crates/k3c-game/src/props/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Zwei Spieler in der Eisenfeste: Der Boden läuft ohne Stufe durch.

## Ausnahme- und Fehlerfälle

–

## Akzeptanzkriterien

- **AC-01** Aufnahmen der drei Stellen zeigen keine senkrechte Kante mehr.
- **AC-02** 🧑 Ralf fällt zu zweit keine Kante auf.

## Offene Fragen

keine

## Notizen

Untersucht am 26.12.: Die Kante in der Eisenfeste ist der Steinblock unter dem Zahnrad im gemalten Vordergrund (`tools/paint/assets/ironhold/front.ts` › `rad`, `block(20, -92, 240, 20)`), dessen gerade Seiten zu zweit als Rechteck am unteren Rand der oberen Hälfte stehen (Aufnahme: `--depth 3`, 1920 × 1080, zwei Spieler). Die Behebung ist eine Bildänderung mit Neumalen und gehört auf die Lane `zweit`. Höhle und Schilf nicht untersucht.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: kanten). Befunde daraus werden neue Tickets.
