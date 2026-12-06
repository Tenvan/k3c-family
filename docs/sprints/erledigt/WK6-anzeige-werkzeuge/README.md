# WK6 · DEV · Anzeige und Werkzeuge: Siegel-Anzeige, Icons, Gamepad, Welten im Paket, Spielstart-Dienste

- **Status:** erledigt
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

Sechs kleine Tickets aus WIR und WL1 betreffen Anzeige und Werkzeuge: Siegel-Anzeige (B-1192), Gegenstands-Icons (B-1207), Welten im Paket mit Repo-Vorrang (B-1210), alle Welten im Editor wählbar (B-1211), Gamepad-Hotplug ohne Beitreten-Meldung (B-1212), Spielstart als Workbench-Dienste (B-1214). Ticket-Pfade nennen teils Go (`tools/k3c-workbench/internal`, `engine/devrun`); es gilt Rust: Studio `rust/tools/crates/k3c-studio`, Workbench `rust/tools/crates/k3c-workbench`.

## Ziel

Siegel, Icons und Welten erscheinen dort, wo sie gebraucht werden; das Gamepad geht auch nach dem Start; der Spielstart ist ein Dienst der Workbench. Am Ende sichtbar: Siegel in Auswahl, Spielstandliste und HUD; Icons am Regal; ein später eingestecktes Gamepad steuert; Dev- und Release-Start in der Workbench.

## Beteiligte und Zielgruppen

Spieler am PC, Entwickler in Workbench und Studio; Claude setzt um; 🧑 nimmt Anzeige und Gamepad (Gerät) ab.

## Anforderungen

B-1192, B-1207, B-1210, B-1211, B-1212, B-1214 › Akzeptanzkriterien (ohne Abnahmen 🧑).

Geplante Sessions:
- WK6.1 B-1192 Siegel-Anzeige (braucht die Siegel aus WK5.1; vorher Platzhalter-Siegel, siehe Ausnahme) und B-1207 Icons am Regal und im Holen-Hinweis.
- WK6.2 B-1210 Welten im Paket und Repo-Vorrang; B-1211 Welten-Editor: alle Welten anwählbar (Studio).
- WK6.3 B-1212 Gamepad-Hotplug und Wegfall der Beitreten-Meldung.
- WK6.4 B-1214 Spielstart (Dev, Release) als Workbench-Dienste mit Logs.
- WK6.5 Review.

## Nicht-Ziele

Siegel-Grafik (WK5), Neuer Eingabe-Umbau, Bedienung der Workbench jenseits der Dienste.

## Regeln und Einschränkungen

Controller-Taste B geht in Menüs zurück. Jede Mechanik mit 2 Spielern, beide Eingaben getrennt. Logs mit Emoji-Thema (`conlog.rs`). Oberflächen nur über `@webkit`. Sperre `exe` für B-1214: laufende EXE vorher schließen, Bau `k3c-workbench:build`.

- **Bereich:** `rust/crates/k3c-game/src/menu/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/local/**`, `rust/crates/k3c-game/src/input/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-platform/**`, `rust/Taskfile.yml`, `tools/rustpaket/**`, `rust/tools/crates/k3c-studio/src/world/**`, `tools/k3c-studio/frontend/src/world/**`, `rust/tools/crates/k3c-workbench/**`, `tools/k3c-workbench/**`
- **Abhängig von:** B-1191 (nur für B-1192)
- **Braucht 🧑:** Abnahme, Gerät (Gamepad, B-1212)
- **Sperre:** exe

## Beispiele

Gamepad nach dem Spielstart eingesteckt → Spieler 2 kann beitreten, keine Beitreten-Meldung im HUD. Spiel aus `dist/k3c-game` gestartet → Welten aus dem Paket; aus dem Repo-dist gestartet → Repo-Welten mit Dev-Symbol.

## Ausnahme- und Fehlerfälle

Siegel-Asset fehlt (WK5 noch nicht gemergt) → Textmarke statt Siegel, B-1192 bleibt dann bis zum Merge offen. Gamepad wird getrennt → Spieler bleibt, Eingabe pausiert ohne Absturz.

## Akzeptanzkriterien

- **AC-01** Das Siegel steht in Auswahl, Spielstandliste und HUD (Tests, B-1192).
- **AC-02** Regal und Holen-Hinweis zeigen das Gegenstands-Icon (Test, B-1207).
- **AC-03** Paket enthält alle Welten, Repo-Vorrang beim Start aus dem Repo-dist (Test, B-1210); alle Welten im Editor wählbar (Vitest, B-1211).
- **AC-04** Hotplug-Gamepad funktioniert, Beitreten-Meldung entfällt (Test, B-1212).
- **AC-05** Dev- und Release-Start sind Workbench-Dienste mit Logs (Test, B-1214).
- **AC-06** `task check:diff` und `task check:dev` grün.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WK6.1 | `WK6.1-stand-abgleich.md` | Umsetzung | autonom | fertig |
| WK6.2 | `WK6.2-review.md` | Umsetzung | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-06: AC-01..06 durch vorhandene Tests belegt (WK6.1, WK6.2), nichts neu gebaut. Offen für 🧑: Sicht (Siegel, Regal-Icons, Pad-Hotplug, Dev-Symbol), Messung alloc_je_bild. B-1251 (Hinweis am Turm) liegt in NW1.
