# 016 · Kein Studio: Änderungen im Gespräch, Vorschau nur zum Zeigen

- **Status:** beschlossen (🧑, 2026-12-24, B-1406 freigegeben); umgesetzt mit B-1405 (2026-12-26). Annahme dieses Textes: 🧑 offen (B-1406/AC-02)
- **Datum:** 2026-12-26
- **Projekt:** NAC · Tickets: B-1404, B-1405, B-1406
- **Löst ab:** [004](004-studio-getrennt-datei-watch.md) ganz; aus [005](005-papierschnitt-assets-mcp.md), [014](014-rust-backend-fuer-werkzeuge.md) und [015](015-gemalter-look.md) alles, was ein Studio voraussetzt

## Kontext

Das Studio (eigene Tauri-App mit Welten-Editor, Gebäude-Planer, Asset-Seiten, Balancing und eigenem MCP-Server) war nach
dem Wechsel zum gemalten Look (015) ein zweiter Weg für alles, was auch im Gespräch geht, und kostete Pflege.

## Entscheidung

1. Die **Vorschau** (`task vorschau`) zeigt nur: Bilder, Filme, Klänge, Welten und Gebäude mit festen Codes. Sie ändert nichts.
2. Änderungen an Spiel, Welten und Gebäuden entstehen **im Gespräch mit Claude**: Datei unter `data/` ändern, mit
   `k3c-game sim world` bzw. `sim hub` prüfen, Ralf den Code in der Vorschau nennen.
3. Es gibt **kein Studio** und keine Dungeon-Master-Seite. Cheats gibt es nur im Spielbild (F9).
4. Läufe, Level und Berichte gehen über `task balance:…` (`tools/simrun`, B-1404). Sim-Sperre und Schreibgrenze des
   Balancings stehen in `docs/arbeitsweise.md` › Sim, Balance und Gen.

## Folgen

- `tools/k3c-studio`, die Crates `k3c-studio` und `k3c-assetkit` und der MCP-Server `k3c-studio` sind entfernt; letzter Stand
  im Tag `studio-final`. Der Ticket-Kern liegt jetzt in `k3c-workbench` (Modul `ticket`).
- Die Papierschnitt-Quellen und `tools/paper` bleiben, bis die alte Grafik fällt (NW12); sie werden von Hand bzw. mit dem
  CLI `bun tools/paper/bin/paper.ts` gepflegt.
