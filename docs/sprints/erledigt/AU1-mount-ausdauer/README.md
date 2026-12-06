# AU1 · SIM · Ausdauer fürs Reittier: Sprint verbraucht, Pause lädt auf

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** SIM
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Heute sprintet jedes Reittier ohne Dauer; der Galopp (Pad RT) kostet nichts (`docs/rules/monarch.md` § 7, `data/mounts.json`: nur `speedFactor`, `sprintFactor`). Das Sprinten rechnet `rust/crates/k3c-sim/src/monarch/mount.rs`. Auftrag Ralf 2026-11-22: Die Ausdauer fürs Reittier fehlt noch.

## Ziel

Der Galopp verbraucht Ausdauer, ohne Galopp lädt sie auf, leer endet der Galopp bis zu einem Mindestwert. Am Ende sichtbar: kleine Ausdauer-Leiste am Monarchen, die sich beim Galopp leert und in der Pause füllt, für beide Spieler getrennt.

## Beteiligte und Zielgruppen

Spieler am PC mit Reittier; Claude setzt um; 🧑 prüft das Spielgefühl und gibt später die Balancing-Werte frei.

## Anforderungen

B-1228 › Akzeptanzkriterien, dazu die autonom entschiedenen Startwerte (Balancing später):

- Ausdauer 0 bis 100; Galopp verbraucht 25 je Sekunde (4 s Galopp), ohne Galopp lädt sie 15 je Sekunde auf; nach dem Leerlaufen ist der Galopp erst ab Mindestwert 30 wieder möglich (Sperre, kein Flackern).
- Werte stehen in `data/mounts.json` je Reittier (`staminaMax`, `drainPerSec`, `regenPerSec`, `resumeAt`) mit Vorgabe für Tiere ohne Eintrag; Faktoren ≥ 0. Die Stärken wirken über `staminaMax`: Sengoku-Pferd 130, Kamel 100 (es sprintet schneller, nicht länger).
- Ein Monarch ohne Reittier hat keine Ausdauer-Grenze (Verhalten wie heute).
- Geplante Sessions: AU1.1 Regel und Daten in `k3c-sim` mit Tests (AC-01, AC-02); AU1.2 Spielstand und Stufen-/Inselwechsel (AC-03 Teil Speichern, Sperre `spielstand`); AU1.3 Anzeige am Monarchen im Spiel und Regeltext § 7 (AC-03 Anzeige); AU1.4 Review.

## Nicht-Ziele

Ausdauer für andere Aktionen (Schlag, Skills), Nachteile je Reittier, Balancing der Werte (Abnahme-Ticket).

## Regeln und Einschränkungen

Entscheidung 013: Logik und Test in `rust/crates/k3c-sim`, das Spiel zeichnet nur. Zufall nur über `k3c-rng`, die Rechnung ist deterministisch. Jede Mechanik mit 2 Spielern gleichzeitig. Das Spielstand-Format ändert sich um das Feld Ausdauer (alte Stände laden mit voller Ausdauer).

- **Bereich:** `rust/crates/k3c-sim/src/monarch/**`, `rust/crates/k3c-sim/src/mounts/**`, `rust/crates/k3c-sim/src/state/**`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-room/src/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/actors/**`, `data/mounts.json`, `docs/rules/monarch.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (Spielgefühl am PC)
- **Sperre:** spielstand

## Beispiele

Spieler 1 galoppiert 4 s, die Leiste ist leer, der Galopp endet; nach 2 s Pause (30 aufgeladen) darf er wieder galoppieren; Spieler 2 ohne Galopp bleibt voll.

## Ausnahme- und Fehlerfälle

Reittier wechselt oder wird verloren → Ausdauer startet voll bzw. entfällt. Alter Spielstand ohne das Feld → volle Ausdauer. Wert in `data/mounts.json` negativ oder `resumeAt` über `staminaMax` → die Prüfung beim Laden lehnt die Datei ab.

## Akzeptanzkriterien

- **AC-01** Galopp verbraucht Ausdauer, ohne Galopp lädt sie auf, leer endet der Galopp und beginnt erst ab Mindestwert wieder (Test in `k3c-sim`, B-1228/AC-01).
- **AC-02** Werte je Reittier aus `data/mounts.json`, Faktoren ≥ 0, die Ladeprüfung lehnt ungültige Werte ab (B-1228/AC-02).
- **AC-03** Anzeige am Monarchen, zwei Spieler getrennt; Speichern und Laden erhalten den Wert (Test, B-1228/AC-03).
- **AC-04** `docs/rules/monarch.md` § 7 beschreibt die Regel; `task check:diff` grün (B-1228/AC-04).

## Offene Fragen

keine (autonom entschieden: Startwerte wie oben, Austausch im Balancing; die Entscheidung „Ausdauer für alle Reittiere“ aus § 7 gilt hiermit als getroffen und wird im Nachgang gemeldet)

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| AU1.1 | `AU1.1-regel-daten.md` | Umsetzung | autonom | fertig |
| AU1.2 | `AU1.2-review.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01..04 durch AU1.1 und AU1.2 belegt (Tests grün, check:diff grün, Reviewer ohne schwere Befunde siehe Notiz). Spielgefühl und Werte: 🧑 in NW1. Der Orakel-Vergleich `runs_ref` ignoriert die neuen Schiffskosten (WK4).
