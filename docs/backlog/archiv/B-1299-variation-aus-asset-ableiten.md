# B-1299 · Aus einem Asset lassen sich Variationen mit einem lokalen Modell ableiten

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM3
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** autonom, Claude (2026-11-29, Ziel „Projekt LOK abarbeiten“)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Neue Fassungen eines Assets (verbesserte Einheit, ausgebautes Gebäude, Farbvariante) entstehen nur im Chat. Gebäude kennen Ausbaustufen (`stufen`: Materialtausch und Zusatzteile), Assets Varianten (`varianten`: Materialtausch).

## Ziel

Im Katalog lassen sich aus einem vorhandenen Asset Variationen mit einem lokalen Modell ableiten.

## Beteiligte und Zielgruppen

🧑 als Designer.

## Anforderungen

1. Aus einem Asset eine Variation ableiten und per Prompt beschreiben, wie sie sich unterscheidet.
2. Art wählen: neues Asset als Kopie, Farbvariante im selben Asset, Ausbaustufe (nur Gebäude).
3. 1 bis 3 Vorschläge nebeneinander sehen und nur die gewählten anlegen.
4. Jeder angelegten Variation eine ID geben (Vorschlag aus dem Namen, änderbar).
5. Teile eines anderen Assets übernehmen lassen, weil kleine Modelle neue Formen schlecht erzeugen.
6. Mit einem Vorbild (`@id`) auch Details, Teile und Aussehen übernehmen, beim Überarbeiten und beim Ableiten, z. B. „die Schmiede soll ähnlich wie @werkstatt aussehen“ (🧑 2026-11-29).

## Nicht-Ziele

Abgeleitete Assets ins Spiel einbinden (`data/paper.json`, Werte in `data/`); neue Assets ohne Ausgangs-Asset.

## Regeln und Einschränkungen

- Design: `docs/decisions/005/mockup-katalog-neuzeichnen.html`, Teil „Variation ableiten“ (🧑 abgenommen 2026-11-29).
- Regeln zu Vorschlag und Modellantwort aus B-1298.
- „Anlegen“ braucht einen eigenen Schreibweg mit Prüfung auf vergebene ID (`set` verlangt ein vorhandenes Asset).
- „Teil übernehmen“: Das Modell nennt Asset und Teil, das Backend kopiert den Eintrag (`teile.rs` lehnt unbekannte Teil-IDs im Patch ab).
- Begriff „Variation“ zuerst ins Glossar.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`, `docs/glossar.md`
- **Abhängig von:** B-1298
- **Braucht 🧑:** Freigabe, Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

- „Zwei Tempelvarianten: eine mit blauer, eine mit grüner Hakama“ → zwei Vorschläge, angelegt wird nur der gewählte.
- `schmiede`, „Ähnlich wie @werkstatt aussehen“ → Vorschlag mit übernommenen Materialien und Lagen, die Schmiede bleibt erkennbar; `werkstatt` unverändert.

## Ausnahme- und Fehlerfälle

Vergebene oder ungültige ID → abgelehnt; Ausbaustufe bei Nicht-Gebäuden nicht wählbar; unbekanntes Asset oder Teil → abgelehnt mit Grund.

## Akzeptanzkriterien

- **AC-01** Aus einem Asset entstehen 1 bis 3 Vorschläge; erst „anlegen“ schreibt, nur den gewählten (Backend- und Frontend-Test).
- **AC-02** Die Art ist wählbar; „Teil übernehmen“ kopiert ein Teil eines anderen Assets (Backend-Test).
- **AC-03** Ausbaustufe nur bei Gebäuden; vergebene oder ungültige ID wird abgelehnt (Tests).
- **AC-04** 🧑 leitet im Studio eine Variation mit echtem Modell ab (manuelle Abnahme).
- **AC-05** Lagen oder Teile eines Vorbilds lassen sich übernehmen, auch bei Gebäuden mit nur einem Teil (Backend-Test).

## Offene Fragen

Wie weit gelingt „soll so aussehen wie“ bei Gebäuden? Default (autonom entschieden, 2026-11-29): Das Modell nennt nur Vorbild, Teil und wahlweise ein Material; das Backend kopiert das ganze Teil oder die Lagen dieses Materials. Formen und Positionen erzeugt das Modell nie; wie gut das aussieht, prüft die manuelle Abnahme.

## Notizen

–
