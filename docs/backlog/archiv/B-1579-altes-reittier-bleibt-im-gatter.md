# B-1579 · Altes Reittier bleibt im Gatter stehen

- **Domäne:** SIM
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

Abnahme 2026-12-31, Ralf: „Da, wo man ein Tier holt, müsste das alte stehen bleiben, das man vorher gehalten hat. In dem Gatter.“ Heute verschwindet das alte Tier beim Kauf, das Gatter ist danach leer.

## Ziel

Beim Kauf tauscht der König: Sein altes Tier bleibt im Gatter und lässt sich zurückholen.

## Beteiligte und Zielgruppen

Alle Spieler.

## Anforderungen

- Das bisherige Reittier steht nach dem Kauf im Gatter, auch das Standard-Pferd.
- Der Rücktausch geht mit derselben Taste, kostet nichts und ist beliebig oft möglich.
- Jeder König hat sein eigenes zurückgelassenes Tier; der andere kauft wie bisher.
- Schild und Tafel zeigen das Tier im Gatter; der Stand übersteht Speichern und Laden.

## Nicht-Ziele

Preise, Fähigkeiten und Lage der Gatter; Tiere zwischen Gattern verschieben.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-sim/src/mounts`, `rust/crates/k3c-sim/src/state`, `rust/crates/k3c-sim/src/island/save_parse.rs`, `rust/crates/k3c-game/src/props`, `docs/rules/monarch.md`
- **Abhängig von:** B-970, B-1433
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Der König kauft den Hirsch für 40 Münzen. Sein Pferd steht im Gatter. Ein Druck später reitet er wieder das Pferd, der Hirsch steht im Gatter.

## Ausnahme- und Fehlerfälle

Alte Spielstände ohne das Feld laden; das Gatter ist dann leer wie bisher. Ein unbekanntes Tier im Gatter lehnt das Laden ab.

## Akzeptanzkriterien

- **AC-01** Test: Kauf lässt das alte Tier zurück, Rücktausch ist frei und beliebig oft, der andere König bleibt unberührt.
- **AC-02** Test: Speichern und Laden erhalten das Tier im Gatter.
- **AC-03** Test und Bild: Gatter, Schild und Tafel zeigen das zurückgelassene Tier.
- **AC-04** 🧑 Ralf tauscht am Gatter hin und zurück.

## Offene Fragen

keine

## Notizen

Default von Claude: Der Rücktausch ist kostenlos, weil beide Tiere dem König schon gehören. Ralf kann das bei der Abnahme ändern.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: gatter). Befunde daraus werden neue Tickets.
