# TI1.4 · Blätter der Höhle malen

- **Status:** fertig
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

- [x] AC-12 nachgewiesen.
- [x] AC-13 nachgewiesen.
- [x] AC-14 nachgewiesen.
- [x] AC-15 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-12: tools/paint/assets/cave/cave.test.ts: bleibt unter 80 MiB Grafikspeicher; levels_painted_tests.rs: Zeile Landschaft cave <= 80
- AC-13: tools/paint/assets/cave/cave.test.ts: zeigt hinter dem Weg mindestens drei Schichten der Höhle in verschiedener Tiefe
- AC-14: L278 bis L284 (Schicht 1 bis 7) und L351 (Schicht 8, Orte); Bilder liegen in .preview/media, Stand 24.12. 04:12
- AC-15: König und Gegner: S372, S374, S376, S378; mit Bürgern: S290, S339, S329, S404. Dazu painted_tests.rs: figurenlicht_laesst_fell_und_mantel_lesen
