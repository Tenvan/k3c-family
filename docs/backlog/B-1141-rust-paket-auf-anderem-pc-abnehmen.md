# B-1141 · Das Spielpaket startet auf einem anderen PC

- **Domäne:** INF
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** live
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** NAC
- **Erstellt:** 2026-11-19
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Der zweite Rechner hat das Paket am 2026-11-19 aus der Konsole gestartet (`docs/messung/abnahme-b-1141.md`), noch mit Papiergrafik. Doppelklick und Ton auf einem fremden PC sind ungeprüft.

## Ziel

Ralf kann das Spiel weitergeben, ohne etwas zu erklären.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Das Paket startet per Doppelklick auf einem PC ohne Entwicklungswerkzeuge, mit Bild und Ton.
- Beim Start erscheint kein Konsolenfenster; Meldungen stehen in der Logdatei.
- `LIZENZEN.txt` enthält für jede Bibliothek den vollen Lizenztext, auch für die 14 ohne eigene Lizenzdatei.

## Nicht-Ziele

Installationsprogramm.

## Regeln und Einschränkungen

Keine neue Abhängigkeit.

- **Bereich:** `tools/rustpaket/**`, `rust/crates/k3c-game/src/main.rs`, `rust/Taskfile.yml`
- **Abhängig von:** NW14
- **Braucht 🧑:** Abnahme | Gerät
- **Größe:** S
- **Sperre:** –

## Beispiele

Ordner auf den Fernseh-PC kopieren, Doppelklick, Hauptmenü mit Musik.

## Ausnahme- und Fehlerfälle

Aus einer Konsole gestartet erscheinen die Meldungen weiter dort.

## Akzeptanzkriterien

- **AC-01** Die Paketprüfung meldet keine Bibliothek ohne Lizenztext.
- **AC-02** Test oder Prüfung im Paket: Die EXE ist ohne Konsolenfenster gebaut.
- **AC-03** 🧑 Das Paket startet auf Ralfs zweitem PC mit Bild und Ton.

## Offene Fragen

keine

## Notizen

Station 70–72 in `docs/messung/rust-abnahme.md`.
**Teil Second Worker (Sprint RU64, Session RU64.7):** Der zweite Rechner kann das Paket in einen fremden Ordner kopieren und aus einer Konsole starten (Dateiliste, Start, `saves\\` neben der EXE, Beendigung ohne Fehler, Lizenzdateien vorhanden), nicht aber Doppelklick, Ton am Gerät oder die Entscheidungen. Ergebnis `docs/messung/abnahme-b-1141.md`. Doppelklick, Ton, Mini-PC und AC-02 bleiben bei Ralf; das Ticket bleibt offen.

2026-12-24, AB1/BAL11 aufgeräumt: Die offenen Fragen sind mit Default entschieden (voller Lizenztext, kein Konsolenfenster), Ralf kann bei der Freigabe widersprechen. Der Go-Kopf der Lizenzliste ist weg.
