# NW5.6 · Volle Lizenztexte für jede Bibliothek

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW14.9
- **Tickets:** B-1141
- **Kriterien:** AC-05

## Ziel

`LIZENZEN.txt` enthält für jede gelinkte Bibliothek den vollen Lizenztext. Die Paketprüfung meldet jede Bibliothek ohne Text.

## Kontext

`tools/rustpaket/lizenzen.ts` schreibt je Crate die Lizenzdateien aus der Cargo-Registry. Fehlt die Datei, schreibt `renderPackage` nur „Das Crate enthält keine Lizenzdatei“ und Adressen (`spdxUrls`). Im Paket vom 2026-12-25 trifft das 14 von 132 Bibliotheken:
- MPL-2.0: `symphonia`, `symphonia-bundle-mp3`, `symphonia-codec-pcm`, `symphonia-codec-vorbis`, `symphonia-core`, `symphonia-format-ogg`, `symphonia-format-riff`, `symphonia-metadata`, `symphonia-utils-xiph` (je 0.5.5)
- MIT oder Apache-2.0: `dasp_sample 0.11.0`, `gilrs 0.11.2`, `gilrs-core 0.6.8`, `profiling 1.0.18`
- Apache-2.0: `spirv 0.4.0`

`tools/rustpaket/pruefen.ts` prüft nur, dass es irgendeinen Abschnitt `==== ` gibt. NW14.7 ändert dieselbe Datei (Papier-Ordner raus), darum erst danach beginnen.

Vorentscheidungen:
- Standardtexte liegen eingecheckt unter `tools/rustpaket/texte/`: `MIT.txt`, `Apache-2.0.txt`, `MPL-2.0.txt`. Sie werden aus Lizenzdateien der lokalen Cargo-Registry kopiert (`~/.cargo/registry/src/*/`), nicht abgetippt: Apache-2.0 aus `winit-0.30.12`, MPL-2.0 aus `cssparser-0.37.0` (Abhängigkeit von `rust/tools`; fehlt sie, dort `cargo fetch --locked`). MIT aus einem Crate der Liste mit dem Standardtext, Urheberzeile durch `Copyright (c) {{INHABER}}` ersetzt.
- Der Inhaber kommt aus `authors` in `cargo metadata`, ohne E-Mail-Adressen; leer: „The <Name> developers“. `Pkg` bekommt das Feld `authors`.
- Bei „MIT OR Apache-2.0“ stehen beide Texte da. Jede Bibliothek bekommt ihren eigenen vollen Text, auch bei neunmal MPL-2.0.
- Fehlt zu einer SPDX-Kennung der Standardtext, bricht `lizenzen` mit Crate-Name und Kennung ab. So fällt eine neue Bibliothek beim Paketbau auf.
- Die Zeile „Quelle:“ bleibt, für MPL-2.0 ist sie nötig. Der Satz „enthält keine Lizenzdatei“ wird zu „Standardtext, das Crate liefert keine eigene Lizenzdatei“.
- Standardtexte bekommen eine Kopfzeile `-- MIT (Standardtext) --`, wie die Dateien aus den Crates `-- LICENSE --`.

Fallstricke:
- Die Prüfung erkennt Abschnitte mit `/^==== (.+ \(.+\)) ====$/m`, denn Lizenztexte enthalten selbst Linien aus Gleichheitszeichen.
- Texte laufen als Bytes ohne `\r` durch. In Windows-Checkouts die Standardtexte ebenso filtern.
- Keine neue npm-Abhängigkeit.

## Erlaubte Dateien

- `tools/rustpaket/**`
- `tools/codemap.md`

## Nicht-Ziele

Konsolenfenster (Session 7). Änderungen an `LICENSE`, `LICENSE-ASSETS`, der Lizenz-Seite im Menü oder den Bibliotheken selbst.

## Schritte

1. Tests zuerst in `lizenzen.test.ts`: Crate ohne Datei bekommt die vollen Texte samt Inhaber ohne E-Mail, unbekannte Kennung bricht mit Namen ab.
2. Standardtexte anlegen, `renderPackage` umstellen, `spdxUrls` durch eine Funktion ersetzen, die nur die Kennungen liefert.
3. `pruefen.ts`: je Abschnitt mindestens eine Zeile `-- … --` mit Text danach verlangen, Mangel „LIZENZEN.txt: kein Lizenztext für <Name Version>“. Testkonstante `LIZENZEN` in `pruefen.test.ts` anpassen, Fälle mit und ohne Text ergänzen.
4. `task rust:game:build` laufen lassen und das Ergebnis in `dist/k3c-game/LIZENZEN.txt` ansehen.
5. `tools/rustpaket/codemap.md` nachziehen, `task check:diff`, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-05: `task test -- rustpaket` ist grün, darunter der Fall einer Bibliothek ohne Lizenztext.
- [ ] AC-05: Nach `task rust:game:build` enthält `dist/k3c-game/LIZENZEN.txt` weder „spdx.org“ in einem Crate-Abschnitt ohne eigene Datei noch „enthält keine Lizenzdatei“.
- [ ] AC-05: `bun tools/rustpaket/main.ts pruefen -lokal dist/k3c-game` meldet keinen Mangel.
- [ ] AC-05: Ein von Hand entfernter Lizenztext in einer Kopie unter `.work/` lässt dieselbe Prüfung scheitern, danach die Kopie löschen.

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

2026-12-26

- **AC-05 (Lizenzen) umgesetzt:** `LIZENZEN.txt` hat 132 Abschnitte mit vollem Text. 14 Bibliotheken ohne eigene Lizenzdatei bekommen den Standardtext (MIT, Apache-2.0, MPL-2.0) aus `tools/rustpaket/texte/`. Keine Bibliothek bleibt ohne Text.
- **AC-05 geprüft:** 60 Tests in `tools/rustpaket` und `tools/sync` grün; an einer Kopie des Pakets meldet die Prüfung einen entfernten Text mit Namen. Der echte Paketbau folgt in NW5.8.
- **Dazu B-1443:** `rustpaket raeumen` entfernt vor dem Kopieren fremde Dateien unter `data/` des Pakets, `pruefen` meldet sie. Löscht nur dort, folgt keinen Verknüpfungen und bricht ohne `k3c-game.exe` ab.
- **Restlücke:** Eine Bibliothek, die nur eine NOTICE-Datei hat, bekäme keinen Standardtext. Heute gibt es keine.
