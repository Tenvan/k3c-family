# B-1421 · Die Vorschau hat eine Seite Reittiere

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „In der Vorschau fehlt noch eine Kategorie ‚Mounts‘ oder ‚Reittiere‘, am besten unter König und Volk. Da waren ja auch schon einige definiert, die noch neu gemalt werden und in der Welt verteilt werden müssen.“

Definiert sind zwölf Tiere (`data/paper.json › reittiere`). Gemalt sind Pferd, Rappe und Kamel; es fehlen Schimmel, Einhorn, Pegasus, Hirsch, Elefant, Wolf, weißer Wolf, Höllenhund und Albtraum. Im Spiel stehen nur Rappe (Sengoku) und Kamel (Ägypten), je Welt ein Tier an einem Gatter.

## Ziel

Ralf sieht alle Reittiere an einer Stelle, mit Stand, Ort und Werten.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Eigener Menüpunkt „Reittiere“ direkt unter „König und Volk“.
- Ansicht „Stall“ aus den Spieldaten: jedes Tier mit Bild, Welt, Ort, Preis und Stärke, dazu der Stand „im Spiel“, „Entwurf“ oder „wird noch gemalt“.
- Die vorhandenen Reittier-Filme ziehen um, ihre Codes bleiben.

## Nicht-Ziele

Werte in der Oberfläche ändern; alte Papierbilder zeigen.

## Regeln und Einschränkungen

Ohne Framework und ohne Build.

- **Bereich:** `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Der Stall zeigt das Kamel mit „im Spiel“, Ägypten und 30 Gold.

## Ausnahme- und Fehlerfälle

Fehlt ein Bild, steht dort „wird noch gemalt“.

## Akzeptanzkriterien

- **AC-01** Test: Die Seite Reittiere steht unter König und Volk, die alten Codes führen dorthin.
- **AC-02** Test: Der Stall zeigt alle zwölf Tiere mit Werten und Ort aus den Spieldaten.
- **AC-03** Beobachtung: Ralf findet jedes Reittier und seinen Stand.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
