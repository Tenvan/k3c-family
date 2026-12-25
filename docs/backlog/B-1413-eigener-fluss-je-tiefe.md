# B-1413 · Jede Tiefe hat ihren eigenen Höhlenfluss

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

In den Tiefen fließt derselbe Fluss wie im Wald, nur anders gefärbt. Ralf hat sich im Dialog für einen eigenen Höhlenfluss entschieden.

## Ziel

Das Wasser unter Tage gehört sichtbar zur Höhle.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Höhle, Mine, Eisenstollen und Kristallhöhle haben dunkles, ruhiges Wasser mit eigenem Ufer.
- Der Fluss bleibt überall gleich hoch, damit das Radar im Fluss (B-1387) passt.
- Lava in den Tiefen bleibt, wie sie ist.

## Nicht-Ziele

Fluss im Wald.

## Regeln und Einschränkungen

Entscheidung 015, Bildzeit wie bisher.

- **Bereich:** `rust/crates/k3c-game/src/world/**`, `rust/crates/k3c-platform/src/**`, `data/painted/**`, `tools/paint/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

In der Höhle tropft Wasser von der Decke und zieht Ringe, am Ufer liegt nasser Fels statt Gras.

## Ausnahme- und Fehlerfälle

Fehlen die Bilder, gilt der bisherige Fluss.

## Akzeptanzkriterien

- **AC-01** Test: Jede Tiefe lädt ein eigenes Ufer und eigene Wasserwerte.
- **AC-02** Messung: Die Bildzeit steigt gegenüber vorher nicht messbar.
- **AC-03** 🧑 Ralf gefällt der Fluss in allen vier Tiefen.

## Offene Fragen

keine

## Notizen

Entwürfe vom 2026-12-24, von 🧑 am 2026-12-24 bestätigt („Ja, eigene Flüsse“): L500 Höhle, L501 Mine, L502 Eisenstollen, L503 Kristallhöhle, L504 Höhle ohne Fluss (verworfen). Malskripte in `.work/fluss/`.

- Wasserwerte gehören nach `data/painted/{cave,mine,ironhold,crystal}.json`. Startwerte water / waterK / calm: Höhle #06202a / 0.36 / 0.94, Mine #5e3e16 / 0.36 / 0.76 (glint #ffd28c), Eisenstollen #16303f / 0.24 / 0.42 (glint #ffc27a), Kristallhöhle #0b3a66 / 0.12 / 0.97 (glint #c4f2fa).
- Der Shader spiegelt an einer festen Achse. Was im Wasser steht (Steg, Lore, Tropfstein), braucht sein Spiegelbild im Bild selbst.
- Shader neu: Tropfenringe (Höhle, Eisenstollen), Durchsicht auf den Grund und Lichtnetze als Kacheltextur (Kristallhöhle). Mine kommt ohne Shader aus und ist zuerst dran.
- Stege, Lore und Kristallnester stehen nicht unter dem Radar. Die Höhle ist sehr dunkel, am Fernseher prüfen.
