# TI1.4 · Blätter der Höhle malen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/4-blaetter-der-hoehle
- **Abhängig von:** TI1.3
- **Tickets:** B-1348
- **Kriterien:** AC-12, AC-13, AC-14, AC-15

## Ziel

Alle Schichten der Höhle liegen als gemalte Blätter vor, Figuren sind vor allen vier Farbtafeln lesbar.

## Kontext

Bildrichtung `.work/auftrag-tiefen.md` (Vorbilder S1, S2, Höhle), Stückliste Plan Abschnitt 3.2, Proben `.work/stilproben/tiefen/`. Gruppen findet `tools/paint/registry.ts` selbst. Änderungen an `core/` und `assets/shared/` malen alles neu und sind nur in TI1 erlaubt. Zwischenstände Ralf in der Vorschau zeigen.

## Erlaubte Dateien

- `tools/paint/assets/cave/**`
- `tools/paint/assets/shared/**`
- `tools/paint/core/**`
- `tools/paint/make.ts`
- `tools/preview/**`
- `tools/paint/codemap.md`

## Nicht-Ziele

Gegner, Bosse, Rohstoffe, Orte.

## Schritte

1. Leere Bühne: König, Bürger, Gegner mit den Farbtafeln aller vier Ebenen.
2. Fern, Säulen, Boden, Ufer, Vordergrund, Licht malen.
3. Tests für Budget und Schichtzahl, Bild je Schicht in die Vorschau.

## Fertig, wenn

- [ ] AC-12, AC-13: Vitest `tools/paint` grün.
- [ ] AC-14, AC-15: Bilder in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
