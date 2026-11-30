# LM7.2 · Modell-Ordner wählbar

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** lm7/2-modell-ordner-waehlbar
- **Abhängig von:** –
- **Tickets:** B-1309
- **Kriterien:** B-1309/AC-01 bis AC-04

## Ziel

Der Modell-Ordner ist in den Einstellungen wählbar, vorhandene Modelle ziehen um (B-1309/AC-01 bis AC-04).

## Kontext

Logische Pfade `models/…` bleiben; `k3c_kit::llm::models_root` löst sie über `models/ordner.json` auf.

## Erlaubte Dateien

B-1309 › Bereich.

## Nicht-Ziele

B-1309 › Nicht-Ziele.

## Schritte

1. `llm`: `FOLDER_FILE`, `models_root`, `resolve`, `folder_problem`.
2. Workbench: Spracherkennung über `models_root`.
3. Studio: `localmodels/folder.rs` (prüfen, verschieben, Zeiger), RPC `ModelsFolder`.
4. Karte „Modell-Ordner“ mit Rückfrage.

## Fertig, wenn

AC-01 bis AC-04 belegt.

## Prüfen

`task tools-rust:test -- -p k3c-kit -p k3c-studio -p k3c-workbench`, `task k3c-studio:vitest`, `task check:diff`.

## Ergebnis

2026-11-30: umgesetzt. AC-01: `gewaehlter_ordner_lenkt_liste_und_laufzeit_um` (k3c-kit), `gewaehlter_modell_ordner_gilt` (Workbench). AC-02: `verschiebt_ueberschreibt_und_kehrt_zurueck`. AC-03: `lehnt_ab_relativ_im_alten_ordner_im_repo_und_waehrend_downloads`, `fehlender_bisheriger_ordner_wird_gemeldet_und_nicht_umgestellt`. AC-04: Vitest `B-1309/AC-04`. Review (Sonnet) eingearbeitet: Zeiger atomar, unlesbarer Zeiger im Status gemeldet, fehlender bisheriger Ordner abgelehnt, Sperre zwischen Wechsel und Download, Vorfahren von Quelle und Repo abgelehnt, Meldung bei Teilverschiebung. `check:diff`: fmt, Lint, Regeln, Vitest grün; `tools-rust-test` rot nur in Workbench-Tests ohne Bezug: `taskrun::erfolg_und_fehler` und `app::tasks::fuenf_commands` durch cmd-AutoRun `%USERPROFILE%\startup.cmd` (HKLM) auf diesem Rechner, `record`- und `checkout`-Tests nur unter Last (einzeln grün). AC-05 offen für 🧑.
