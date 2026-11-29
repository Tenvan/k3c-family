# LM2.1 · Einzelteile und neu rendern

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm2/1-einzelteile-neu-rendern
- **Abhängig von:** –
- **Tickets:** B-1298
- **Kriterien:** AC-01

## Ziel

Der Katalog zeigt alle Einzelteile eines Assets und rendert es ohne Modell neu.

## Kontext

B-1298, Design `docs/decisions/005/mockup-katalog-neuzeichnen.html`. `assets/catalog/AssetDetail.tsx`, `paperassets/job.rs` (rendern), `app/assets.rs`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/frontend/**`
- `tools/paper/fixtures/ui/**`
- `docs/decisions/005-papierschnitt-assets-mcp.md`

## Nicht-Ziele

Modelllauf und Vorschlag (LM2.3).

## Schritte

1. Tests, dann Teileliste und „Nur neu rendern“.

## Fertig, wenn

- [ ] AC-01: Tests belegen B-1298/AC-01 und AC-02; `check_run task:check:diff` grün.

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

- AC-01 umgesetzt: Teileliste (Bild, Elternteil, Lagen, Materialien, Wahl wie in der Vorschau) und „Nur neu rendern“ (`AssetsRender`); Welten-Editor ohne Schreib-Control; Nachtrag zu 005.
- AC-01 geprüft: `TeileListe.test.tsx`, `readonly.test.tsx`, Rust-Test `neu_rendern_mit_echter_cli`, Sichtprüfung mit Mock (Teilbilder dort Platzhalter).
- Satzvorlagen für das Prompt-Feld (B-1298/AC-01) folgen mit dem Feld in LM2.3.
