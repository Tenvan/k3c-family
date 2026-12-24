# B-1389 · Die Flaschenpost ist komplett entfernt

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Das Thema Flaschenpost nehmen wir komplett raus. Das kriegen wir nicht ordentlich hier mit rein.“ Sie steckt in Simulation, Daten, Anzeige, Radar, Spielstand, Welt-Dateien und Studio.

## Ziel

Nichts im Spiel und in den Werkzeugen weiß noch von der Flaschenpost.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Simulation, Daten, Bild, Pfeil, Radar-Marke, Klang, Texte, Welt-Dateien, Studio-Felder und Regeltexte sind entfernt.
- Truhen und Geschichten der Inseln bleiben.

## Nicht-Ziele

Ersatz für die Flaschenpost.

## Regeln und Einschränkungen

Regeländerung, von Ralf angesagt. Alte Spielstände müssen nicht mehr laden. `testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `rust/crates/**`, `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/**`, `tools/paint/**`, `data/**`, `docs/rules/**`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

–

## Ausnahme- und Fehlerfälle

Nennt eine eingefrorene Vergleichsdatei die Flaschenpost, bleibt die Datei unverändert und der Vergleich blendet das Feld aus.

## Akzeptanzkriterien

- **AC-01** Test: Auch nach vielen Tagen erscheint keine Flaschenpost.
- **AC-02** Test: Code, Daten und Regeltexte nennen die Flaschenpost nicht mehr, außer Archiv und eingefrorenen Daten.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
