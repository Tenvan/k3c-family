# B-1325 · Dem Kamel fehlt der Rig-Export, ein gekaufter Kamelreiter bleibt vermutlich unsichtbar

- **Domäne:** PAP
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** PN1
- **Projekt:** NAC
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`data/paper.json` ordnet `camel` dem Asset `reittiere/kamel` zu; Spec und Sheet liegen unter `public/grafik/reittiere/`, aber `public/rig/reittiere/kamel/` fehlt (die anderen Reittiere haben ein Rig). Vermutet (nur Code gelesen): nach dem Kauf in Nil scheitert `new_actor`, der Monarch ist unsichtbar, nur ein Log (`rust/crates/k3c-game/src/actors/figures_pose.rs`, `actors/draw.rs`). Außerdem zeichnet das Gatter das Tier nur als Rechteck (`props/plan_sites_gate.rs`).

## Ziel

Wer das Kamel kauft, reitet sichtbar ein Kamel; am Gatter steht das Reittier der Welt.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

- **Bereich:** `public/rig/reittiere/**`, `tools/rigexport/**`, `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-game/src/props/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** golden

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Ein Monarch mit Reittier `camel` bekommt einen zeichenbaren Akteur (erst rot, wenn die Vermutung stimmt).
- **AC-02** Das Gatter zeichnet das Reittier der Welt statt eines Rechtecks (Test).
- **AC-03** Sichtprüfung 🧑 am PC.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
