# B-1576 · Die Tageszeit-Uhr wird gemalt

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Tageszeit-Uhr oben rechts (B-1517, B-1530) ist nur mit Code gezeichnet, ein Prototyp vom anderen Rechner. Sie passt nicht zum gemalten Look der übrigen Anzeige.

## Ziel

Die Uhr ist gemalt wie Beutel und Medaillons und in Spielgröße auf einen Blick lesbar.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Gemaltes Stück `anzeige/uhr` mit Scheibe und eigenem Zeiger, den das Spiel dreht.
- Die Scheibe steht fest: Mittag oben, Abend rechts, Mitternacht unten, Morgen links (Abnahme 28.12.).
- Platz und Größe bleiben etwa wie heute, auch bei zwei Bildhälften.

## Nicht-Ziele

Andere Dauer der Tageszeiten, Uhr unter Tage.

## Regeln und Einschränkungen

- **Bereich:** `tools/paint/assets/hud/**`, `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** –
- **Braucht 🧑:** Entscheidung
- **Größe:** S
- **Sperre:** –

## Beispiele

nicht relevant

## Ausnahme- und Fehlerfälle

Fehlt das gemalte Bild, zeichnet das Spiel die bisherige Scheibe.

## Akzeptanzkriterien

- **AC-01** Test: Der Zeiger steht zu jeder Tageszeit im richtigen Viertel.
- **AC-02** Mit einem und mit zwei Spielern überdeckt die Uhr nichts und wird nicht abgeschnitten.
- **AC-03** 🧑 Ralf gefällt die Uhr.

## Offene Fragen

keine

## Notizen

2026-12-31, Rückmeldung 🧑 bei der Abnahme: „die können wir natürlich jetzt grafisch ein bisschen schicker gestalten“.

2026-12-31, Entscheidung 🧑 zwischen zwei Entwürfen: „B gefällt mir am besten“ (Himmelskreis mit Burg, ein Edelstein wandert auf dem Goldreif). Gegenüber dem Entwurf ist der Stein größer und heller, damit man ihn in Spielgröße sieht. Eingebaut in `hud/dayclock.rs`; AC-01 und AC-02 belegt durch `hud/dayclock_tests.rs` und Bilder allein und zu zweit.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: uhr-neu). Befunde daraus werden neue Tickets.
