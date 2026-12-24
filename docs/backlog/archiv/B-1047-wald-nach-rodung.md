# B-1047 · Der Wald wird mit dem Roden offener und heller

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** verworfen
- **Sprint:** AB1
- **Projekt:** RSU
- **Erstellt:** 2026-11-17
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** autonom, Claude, 2026-11-19
- **Duplikat von:** B-1335
- **Ersetzt:** –

## Ausgangslage

`docs/standards/bildaufbau.md` § 5: In K2C ist der ungerodete Wald dunkel und geschlossen, das gerodete Land um den Hub hell und offen mit Blick auf das Leitmotiv. Bei uns sieht der Wald überall gleich aus, gerodete Flächen verändern das Bild kaum.

## Ziel

Fortschritt sieht man als Licht und Weite: Je mehr gerodet ist, desto offener und heller wird das Bild an dieser Stelle.

## Beteiligte und Zielgruppen

Spieler am TV. Umsetzung: Claude (CLI, Rust-Client), Fachprüfung `k3c-welten`. Abnahme: 🧑.

## Anforderungen

- Das Spiel bestimmt je Bildausschnitt die Walddichte aus dem Zustand (Bäume im Umkreis) und zeichnet danach die Waldwand (B-1041) dichter oder lässt den Blick auf die Ferne frei.
- Im dichten Wald dunklere Tönung, nur die Fackel als Licht; gerodet heller, Leitmotiv (B-1042) sichtbar.
- Übergänge weich, kein Springen beim Fällen eines Baums.

## Nicht-Ziele

Änderung der Rodungs-Regeln in der Engine.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/world/backdrop.rs`, `rust/crates/k3c-game/src/world/layers.rs`, `rust/crates/k3c-game/src/world/forest.rs`, `rust/crates/k3c-game/src/props/decor.rs`, `data/look.json`, `data/paper.json`
- **Abhängig von:** B-1046
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –
- Das Spiel liest nur den Zustand, rechnet keine Regeln. Die Waldwand nutzt die vorhandenen Baum- und Kulissen-Assets; neue Varianten und Leitmotive aus BB1 (B-1041, B-1042) werden über `data/paper.json` und den Gruppen-Index aufgenommen, sobald sie vorliegen (keine harte Abhängigkeit). Je Welt ein Parallax-Satz (Ebenen, Dunst, Leitmotiv-Platz) aus `data/look.json` (`worlds`), Standard für Welten ohne Eintrag.

## Beispiele

Monarch reitet vom Hub nach außen: Himmel und Berg verschwinden hinter einer dunkler werdenden Waldwand.

## Ausnahme- und Fehlerfälle

Plantagen (Baumschule) zählen als licht, nicht als Wald.

## Akzeptanzkriterien

- **AC-01** Test: Walddichte aus einem Zustand mit vielen und mit wenigen Bäumen ergibt dunkle bzw. offene Darstellung.
- **AC-02** Am TV (🧑): Übergang Hub → Wald wirkt wie K2C, kein Springen.

## Offene Fragen

keine

## Notizen

Gedächtnis `reference_k2c-bildauswertung` (Bilder 1, 2, 8).
- Spieltest 2026-11-22-10, Befund f3: „Ach so, hier fehlt noch der Dunkeleffekt, wenn man in der Wald ist. Das ist aber, glaube ich, in der Planung schon mit drin.“ (Welt standard, Insel 1 Stufe 0, Tag 1 Tag, Oberwelt (Wald), Spieler 1. Der Wald ist hell und gleichmäßig ausgeleuchtet. Ralf nimmt an, es sei geplant; passt zu B-1047 (der Wald wird mit dem Roden offener und heller, also im dichten Zustand dunkler) und B-1046 (Tageszeit und Licht tönen das Bild).)

2026-12-24, AB1/BAL11 aufgeräumt: Papierschnitt-Vorgabe, abgelöst durch den gemalten Look (Entscheidung 015). Licht und Dichte des Waldes kommen aus der gemalten Welt.
