# B-1313 · Der Katalog erzeugt neue Figuren und baut bestehende komplett um, wahlweise mit Claude CLI

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM9
- **Projekt:** LOK
- **Erstellt:** 2026-11-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-11-30 Chat-Auftrag
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Bisher darf das Modell im Katalog nur Material, Ton und Übernahmen ändern (change.rs) bzw. Kopie, Farbvariante und Stufe ableiten (derive.rs). Auftrag 🧑 2026-11-30 im Chat: neue Figuren und Komplett-Umbau technisch möglich machen, zusätzlich Claude CLI als Modell; Qualität und Dauer bewertet Ralf selbst, keine Messung.

## Ziel

Neue Figur als ganze Spec erzeugen oder ein Asset komplett umbauen, mit lokalem llama.cpp oder dem Claude CLI.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Claude CLI ohne Shell als Argumentliste, nur Tool `Read` auf den Auftragsordner `.cache/paper/revise`. Geschrieben wird erst bei „anlegen“/„ersetzen“, nach Prüfung und Render wie bei den Variationen. Dateien ≤ 400 Zeilen, Funktionen ≤ 60 Zeilen.

- **Bereich:** `rust/tools/crates/k3c-studio/src/revise/**`, `rust/tools/crates/k3c-studio/src/app/revise.rs`, `tools/k3c-studio/frontend/src/api/**`, `tools/k3c-studio/frontend/src/assets/redraw/**`
- **Abhängig von:** LM8
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Art `new`: das Modell liefert eine ganze Spec; sie wird geprüft und gerendert und erst per „anlegen“ als neues Asset geschrieben.
- **AC-02** Art `rewrite`: ganze neue Spec für dasselbe Asset; „ersetzen“ schreibt die Spec des Assets.
- **AC-03** Modellwahl lokal (llama.cpp, Kontext 32k für ganze Specs) oder Claude CLI (`claude -p`, nur Tool Read, ohne Shell); fehlt der CLI, nennt der Fehler das.
- **AC-04** Die Oberfläche bietet beide Arten und „Claude CLI“ in der Modellwahl.
- **AC-05** Tests mit Attrappen-Modell für beide Arten, Ablehnung ohne Teile oder JSON, JSON hinter freiem Text.
- **AC-06** Abnahme durch Ralf im Studio (manuell).

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
