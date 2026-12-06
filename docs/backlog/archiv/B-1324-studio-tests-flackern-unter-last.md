# B-1324 · Studio-Tests mit Datei- und git-Zugriffen scheitern unter Last sporadisch mit „Zugriff verweigert“

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** DN1
- **Projekt:** NAC
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`task:check:dev` scheiterte in WN4.4 zweimal an je einem anderen Test in `k3c-studio`: `assetsui::tests::assets_list_test_repo` (git im Fixture) und `localmodels::runtime_tests::ohne_laufzeit_laden_entpacken_zip_weg` („Zugriff verweigert“, os error 5); einzeln und mit `--test-threads=4` grün. Früher auch in `revise`/`review` (git add). Vermutet: Virenscanner hält frische Dateien offen.

## Ziel

`task:check:dev` ist auf Ralfs Rechner verlässlich.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Ursache belegen: welche Tests greifen auf Datei und git zu, wo erscheint „Zugriff verweigert“ (os error 5, 32), was hält die Datei offen (Virenscanner, paralleler Test, nicht geschlossener Handle).
- Behebung über eine gemeinsame Test-Hilfe mit begrenzter Wiederholung bei Datei-Sperren und Fixtures unter `.work/`; keine festen Wartezeiten.
- Echte Fehler schlagen weiter durch, die Wiederholung wird geloggt.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Schreiben nur im Repo (`.work/`). Keine neue Abhängigkeit.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `rust/tools/crates/k3c-workbench/**`, `rust/tools/Taskfile.yml`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Ursache belegt und behoben; drei Läufe `task:check:dev` in Folge grün.
- **AC-02** Die Wiederholung gilt nur für Datei-Sperren und ist durch einen Test belegt.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
