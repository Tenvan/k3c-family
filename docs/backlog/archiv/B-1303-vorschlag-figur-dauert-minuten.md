# B-1303 · Ein Vorschlag zu einer Figur dauert Minuten, weil alles gerendert wird

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM5
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** Klasse A, Claude, 2026-11-29
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Probelauf zu LM3.1 gemessen: `paper.ts render monarch` dauert 166 s (Schmiede unter 1 s), die Prüfung `validate` 1 s. „Neu zeichnen → Überarbeiten“ (B-1298) rendert jeden Vorschlag vollständig (`paperassets::probiere`), bevor er erscheint. Variationen (B-1299) prüfen seit LM3.1 nur und rendern einzelne Frames.

## Ziel

Ein Vorschlag zu einer Figur erscheint in Sekunden.

## Beteiligte und Zielgruppen

🧑 als Designer.

## Anforderungen

1. Überarbeiten prüft den Vorschlag und rendert nur die gezeigten Frames; die geänderten Felder bleiben sichtbar.
2. „Übernehmen“ und „anlegen“ rendern wie bisher vollständig und zeigen, dass es läuft.
3. Volles Rendern hat genug Zeit auch für den Monarchen (heute 120 s Limit bei 166 s Dauer, „Nur neu rendern“ bricht dort ab; vermutet aus der Messung, nicht im Studio nachgestellt).

## Nicht-Ziele

Den Renderer selbst beschleunigen.

## Regeln und Einschränkungen

Schreibweg wie in B-1298.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`
- **Abhängig von:** B-1299
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

`monarch`, „Der Rock blau“ → Vorschlag sichtbar nach der Modellzeit (rund 10 s) statt nach mehreren Minuten.

## Ausnahme- und Fehlerfälle

Fehler, die erst das volle Rendern findet, lehnt „Übernehmen“ ab, ohne etwas zu schreiben.

## Akzeptanzkriterien

- **AC-01** Ein Vorschlag ruft kein volles Rendern auf (Backend-Test).
- **AC-02** Geänderte Felder und Vorschaubild erscheinen wie bisher (Tests).
- **AC-03** Das Zeitlimit für volles Rendern liegt bei mindestens 600 s; während „Übernehmen“ und „anlegen“ steht ein Hinweis (Tests).

## Offene Fragen

keine

## Notizen

Warum der Monarch so lange rendert (Posen, Animationen, Varianten), ist nicht untersucht.
