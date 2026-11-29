# B-1296 · Der Katalog im Studio verliert „Im Spiel ansehen“ und die Prompt-Kopierknöpfe

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM1
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-11-29 🧑 Chat
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der Katalog im Studio hat den Knopf „Im Spiel ansehen“ und unter Asset und Teil Knöpfe, die Prompts für Claude in die Zwischenablage kopieren. Beides soll nicht mehr dort stehen (🧑 2026-11-29).

## Ziel

Der Katalog zeigt nur, was zum Ansehen und Neuzeichnen eines Assets gehört.

## Beteiligte und Zielgruppen

🧑 als Designer; Agenten behalten `assets_*` und die MCP-Prompts.

## Anforderungen

- Als Designer will ich den Knopf „Im Spiel ansehen“ nicht mehr im Katalog haben.
- Als Designer will ich die Prompt-Kopierknöpfe (Asset und Teil) nicht mehr im Katalog haben.

## Nicht-Ziele

Die Review-Seite, `data/asset-prompts.json` und die MCP-Prompts ändern.

## Regeln und Einschränkungen

- Entscheidung 005 bekommt einen Nachtrag (Abschnitt 5 verlangt die Kopierknöpfe und nennt „Im Spiel ansehen“); Erwähnung in `CLAUDE.md` anpassen.
- Backend `StudioGameOpen` nur entfernen, wenn sonst ungenutzt; Eintrag in `assets/readonly.test.tsx` mitziehen.

- **Bereich:** `tools/k3c-studio/frontend/**`, `rust/tools/crates/k3c-studio/**`, `docs/decisions/005-papierschnitt-assets-mcp.md`, `CLAUDE.md`
- **Abhängig von:** –
- **Braucht 🧑:** Freigabe
- **Größe:** S
- **Sperre:** –

## Beispiele

Asset `priesterin` öffnen → weder „Im Spiel ansehen“ noch „Material ändern“, „Variante anlegen“ usw.

## Ausnahme- und Fehlerfälle

nicht relevant: es entfällt nur Oberfläche.

## Akzeptanzkriterien

- **AC-01** Der Katalog hat keinen Knopf „Im Spiel ansehen“ (Frontend-Test).
- **AC-02** Der Katalog zeigt keine Kopierknöpfe für Prompts; die Review-Seite behält ihre (Frontend-Tests).

## Offene Fragen

keine

## Notizen

Design: `docs/decisions/005/mockup-katalog-neuzeichnen.html`.
