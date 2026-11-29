# B-1303 · Ein Vorschlag zu einer Figur dauert Minuten, weil alles gerendert wird

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** offen
- **Sprint:** LM5
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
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
2. „Übernehmen“ rendert wie bisher vollständig und zeigt, dass es läuft.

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

## Offene Fragen

keine

## Notizen

Warum der Monarch so lange rendert (Posen, Animationen, Varianten), ist nicht untersucht.
