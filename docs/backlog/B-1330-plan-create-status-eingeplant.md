# B-1330 · plan_create legt Tickets sofort mit Status eingeplant an, offen entfällt

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** NAC
- **Erstellt:** 2026-12-08
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Regel 🧑 2026-12-08 (CLAUDE.md, docs/arbeitsweise.md): Status `offen` ist kein Dauerzustand, jedes Ticket ist eingeplant oder verworfen. `plan_create` legt Tickets heute mit Status `offen` an; die Regel hängt an der Disziplin des Aufrufers (`plan_set Status: eingeplant` direkt danach).

## Ziel

`plan_create` setzt bei Tickets mit Projekt und Sprint den Status sofort auf `eingeplant`; die Vorlage `docs/vorlagen/ticket.md` und `plan_list` zeigen `offen` nur noch für Altbestände oder nicht mehr.

## Beteiligte und Zielgruppen

Entwicklung: Ralf und Claude.

## Anforderungen

- `plan_create` setzt ein Ticket mit Projekt und Sprint sofort auf `eingeplant`.
- Vorlage und Anleitung nennen `offen` nicht mehr als Anfangsstand.

## Nicht-Ziele

Den Status `offen` aus alten Tickets entfernen.

## Regeln und Einschränkungen

Klasse A.

- **Bereich:** `rust/tools/crates/k3c-workbench/src/planning/**`, `rust/tools/crates/k3c-workbench/src/mcp/instructions.md`, `docs/vorlagen/ticket.md`
- **Abhängig von:** B-1276
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

`plan_create` mit Projekt und Sprint: Die Datei steht sofort auf `eingeplant`.

## Ausnahme- und Fehlerfälle

Ohne Projekt oder Sprint lehnt `plan_create` wie bisher ab.

## Akzeptanzkriterien

- **AC-01** Test: Ein neues Ticket steht mit Status `eingeplant` in Datei und Index.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Am Code geprüft, gilt weiter (`planning/create.rs`).
