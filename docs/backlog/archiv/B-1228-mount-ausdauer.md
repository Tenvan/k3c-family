# B-1228 · Reittiere haben Ausdauer: Sprint verbraucht sie, Pausen laden sie auf

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** AU1
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Heute sprintet jedes Reittier ohne Dauer (`docs/rules/monarch.md` § 7: „das Kamel sprintet nicht länger, es sprintet schneller; eine Sprint-Ausdauer für alle Reittiere wäre eine eigene Regel, Entscheidung 🧑 offen“). Der Galopp (Pad RT) kostet nichts. Auftrag Ralf 2026-11-22: Die Ausdauer-Funktion für das Mount fehlt noch und wird eingeplant.

## Ziel

Jedes Reittier hat eine Ausdauer: Galopp (Sprint) verbraucht sie, ohne Galopp lädt sie wieder auf, leer endet der Galopp bis zu einem Mindestwert. Die Stärken der Tiere (Sengoku-Pferd, Kamel) können darüber wirken, zum Beispiel längerer Galopp.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Ausdauer 0 bis 100; Galopp verbraucht 25 je Sekunde, ohne Galopp lädt sie 15 je Sekunde auf; nach dem Leerlaufen ist der Galopp erst ab Mindestwert 30 wieder möglich (Startwerte, Balancing später).
- Werte je Reittier in `data/mounts.json` (`staminaMax`, `drainPerSec`, `regenPerSec`, `resumeAt`) mit Vorgabe für Tiere ohne Eintrag; Sengoku-Pferd `staminaMax` 130, Kamel 100.
- Logik und Test in `rust/crates/k3c-sim` (Entscheidung 013), das Spiel zeichnet nur eine kleine Anzeige am Monarchen.
- Gilt mit 2 Spielern gleichzeitig, bleibt bei Stufen- und Inselwechsel, Speichern und Laden erhalten (alte Stände: volle Ausdauer).
- Regeltext `docs/rules/monarch.md` § 7 nachziehen.

## Nicht-Ziele

Ausdauer für andere Aktionen (Schlag, Skills), Nachteile je Reittier, Balancing der Werte (Abnahme-Ticket).

## Regeln und Einschränkungen

Entscheidung 013, deterministisch, Spielstand-Format um ein Feld erweitert.

- **Bereich:** `rust/crates/k3c-sim/src/monarch/**`, `rust/crates/k3c-sim/src/mounts/**`, `rust/crates/k3c-sim/src/state/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-room/src/**`, `rust/crates/k3c-game/src/hud/**`, `data/mounts.json`, `docs/rules/monarch.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (Spielgefühl)
- **Größe:** M
- **Sperre:** spielstand

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Galopp verbraucht Ausdauer, ohne Galopp lädt sie auf, leer endet der Galopp (Test in `k3c-sim`).
- **AC-02** Werte je Reittier aus `data/mounts.json`, Faktoren ≥ 0.
- **AC-03** Anzeige am Monarchen, 2 Spieler getrennt; Speichern und Laden erhalten den Wert.
- **AC-04** `task check:diff` grün.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
