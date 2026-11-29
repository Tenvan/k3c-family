# LM1.1 · Katalog ohne „Im Spiel ansehen“ und Kopierknöpfe

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm1/1-katalog-aufraeumen
- **Abhängig von:** –
- **Tickets:** B-1296
- **Kriterien:** AC-01

## Ziel

Der Katalog im Studio hat weder „Im Spiel ansehen“ noch Prompt-Kopierknöpfe (B-1296).

## Kontext

`assets/catalog/AssetDetail.tsx` zeigt `PromptButtons` (Asset und Teil), auch im Katalog-Reiter des Welten-Editors. `assets/catalog/CatalogPage.tsx` bindet `assets/game/GameOpen.tsx` ein; Backend `StudioGameOpen` in `rust/tools/crates/k3c-studio/src/app/`. `PromptButtons` und `assetsPrompts` nutzen auch Sound, Quellen, Styleguide und Review: sie bleiben. Teil-Auswahl (`TeilLayer`, `TeilSicht`) bleibt.

## Erlaubte Dateien

- `tools/k3c-studio/frontend/**`
- `rust/tools/crates/k3c-studio/**`
- `docs/decisions/005-papierschnitt-assets-mcp.md`
- `docs/standards/k3c-game-laeufe.md`
- `CLAUDE.md`

## Nicht-Ziele

Einstellungsseite (LM1.2); Review-Seite, Sound, Quellen, Styleguide ändern.

## Schritte

1. Tests anpassen (kein Knopf, keine Kopierknöpfe).
2. Oberfläche, Mock, Typen und ungenutztes Backend entfernen.
3. Nachtrag zu 005, Erwähnungen in `CLAUDE.md` und Standard.

## Fertig, wenn

- [ ] AC-01: Frontend-Tests belegen B-1296/AC-01 und AC-02; `check_run task:check:dev` grün.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-01 umgesetzt: „Im Spiel ansehen“ (Oberfläche, Mock, Typen, `StudioGameOpen`, `studioview/game.rs`) und die Prompt-Knöpfe an Asset und Teil sind entfernt.
- AC-01 geprüft: `CatalogPrompts.test.tsx` (B-1296/AC-01, AC-02), `check_run task:check:dev` und `task:check:diff` grün, Sichtprüfung im Katalog (Mock).
- Abweichungen: ungenutztes `zustandVon`, `ui-methoden.txt` und Codemaps mit angepasst; `k3c-game sim save` hat im Studio keinen Aufrufer mehr (Hinweis im Standard). Kein Reviewer vor dem Commit (fast nur Löschungen), Review folgt in LM1.3.
