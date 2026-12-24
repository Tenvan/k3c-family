# B-1391 · Das Lager steht auf beiden Seiten hinter der äußersten Mauer

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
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

Ralf am 2026-12-24: „Wenn die Handwerker Holz und Stein holen, laufen sie immer bis zur Burg.“ und, vor dem Lager stehend: „Dieses Lager können wir immer nach außen hinter der äußersten Mauer schieben, als letztes Gebäude, wo die Handwerker ihre Materialien abgeben können, statt im Zentrum. Auf beiden Seiten.“ Heute steht ein Lager fest bei −24 Units (`data/hub.json`), ab Hub-Stufe 2.

## Ziel

Kurze Wege: Wer draußen sammelt, ist schnell wieder bei der Arbeit.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Auf jeder Seite gibt es einen Platz für ein Lager, immer als letztes Gebäude hinter der äußersten gebauten Mauer.
- Wird weiter außen eine Mauer fertig, zieht das Lager samt Ausbaustufe mit nach außen.
- Handwerker liefern am nächsten Abgabeort ab: Lager oder Burg.
- Jedes Lager wird einzeln gebaut und zählt einzeln für das Fassungsvermögen. Preis und Hub-Stufe bleiben.

## Nicht-Ziele

Neues Gebäude neben dem Lager, andere Preise.

## Regeln und Einschränkungen

Regeländerung, von Ralf angesagt. Gilt nur mit `native_rules`; `testdata/golden/` und `testdata/rust/` bleiben eingefroren.

- **Bereich:** `rust/crates/k3c-sim/src/{island,unit,world,state}/**`, `rust/crates/k3c-game/src/props/**`, `tools/paint/assets/**`, `data/painted/**`, `docs/rules/materialien-gebaeude.md`, `docs/glossar.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein Handwerker schlägt rechts vor der Mauer Holz, legt es direkt hinter dem Tor im rechten Lager ab und geht zurück in den Wald.

## Ausnahme- und Fehlerfälle

Die äußerste Mauer fällt: Das Lager steht wieder hinter der nächsten stehenden Mauer. Ohne Mauer auf einer Seite steht es dort, wo die innerste Mauer stünde. Zieht es um, während jemand etwas trägt, geht er zum neuen Ort.

## Akzeptanzkriterien

- **AC-01** Test: Auf beiden Seiten steht das Lager hinter der äußersten gebauten Mauer, kein Gebäude steht zwischen beiden.
- **AC-02** Test: Nach Bau oder Verlust einer äußeren Mauer steht das Lager richtig, Stufe und HP bleiben erhalten, auch nach Speichern und Laden.
- **AC-03** Test: Handwerker liefern im Lager ihrer Seite ab, nicht an der Burg.
- **AC-04** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
