# B-1589 · Monarchin als zweiter Monarch

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** hoch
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

Beide Spieler sehen heute denselben König, nur die Farbe des Umhangs unterscheidet sie (`rust/crates/k3c-game/src/art/riders.rs`).

## Ziel

Zu zweit sitzt eine Königin neben dem König, auf einen Blick zu unterscheiden.

## Beteiligte und Zielgruppen

Spieler am Fernseher, Abnahme durch 🧑.

## Anforderungen

- Spieler 2 ist die Königin, mit allen Gangarten, Gesten und Reittieren.
- In den Optionen lässt sich tauschen, damit auch ein einzelner Spieler sie spielen kann.
- Umhang und Kleid tragen die Spielerfarbe.

## Nicht-Ziele

Eigene Werte oder Skills für die Königin; neue Begleiter.

## Regeln und Einschränkungen

Nur Grafik und Anzeige (Entscheidungen 013, 015), die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/**`, `rust/crates/k3c-game/src/**`, `data/painted-packs.json`, `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Spieler 2 tritt bei → eine Königin mit langem Haar und Zackenkrone im roten Kleid reitet neben dem König.

## Ausnahme- und Fehlerfälle

Fehlt ihr Blatt zu einem Tier → sie reitet das Pferd, fehlt auch das → der König erscheint.

## Akzeptanzkriterien

- **AC-01** Der zweite Spieler zeigt `figuren/monarchin…`, der gehobene Arm ist ihr eigener (Tests `riders_tests`, `figures_tests`).
- **AC-02** Optionen › „Spieler 1 spielt“ tauscht König und Königin und bleibt gespeichert (Test `settings_controls_tests`).
- **AC-03** Der König im Königswald sieht aus wie vorher (Bildvergleich).
- **AC-04** 🧑: Zu zweit gefällt die Königin und ist sofort zu erkennen.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

**AC-01, AC-02** umgesetzt, geprüft mit `riders_tests`, `figures_tests`, `gestures_tests`, `settings_controls_tests` und einem ganzen Spielbild mit eingestelltem Tausch (`shots_art_tests`). **AC-03** geprüft: Alle Bilder des Königs sind nach dem Umbau byte-gleich. Fehlt ihr Tier, nimmt sie ihr Pferd (`koenigin_ohne_ihr_tier_nimmt_das_pferd`). **AC-04** offen bei 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: monarchin). Befunde daraus werden neue Tickets.
