# B-908 · Die Präsentationsseite zeigt das gemalte Spiel und den heutigen Weg zum Bauen

- **Domäne:** PLAT
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW13
- **Projekt:** NAC
- **Erstellt:** 2026-11-14
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Seite `site/` ist öffentlich, beschreibt aber den alten Stand: Spiel in Go mit Ebitengine, Befehle `task native:game`, Papierschnitt-Bilder, Studio-Seiten und Werkzeuge `assets_*`. Nichts davon gibt es noch so.

## Ziel

Wer die Seite öffnet, sieht das Spiel, wie es heute aussieht, und kann es nach der Anleitung bauen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- Aktuelle Bilder aus der gemalten Welt: Oberwelt, Tiefe, Nacht, zwei Spieler.
- Bauanleitung mit Rust, Bun und Task; Plattform nur Windows.
- Eigene Welten: Daten ändern im Gespräch mit Claude, ansehen in der Vorschau. Studio, Papierschnitt und alte Werkzeuge entfallen.
- Lizenztext wie bisher, nirgends „Open Source“.

## Nicht-Ziele

Ein neues Layout, Download-Paket.

## Regeln und Einschränkungen

Rein statisch, ohne Script und Fremdadressen (`tests/pagesSite.test.ts`). Nach dem Einmergen ist die Seite sofort öffentlich.

- **Bereich:** `site/**`, `tests/pagesSite.test.ts`
- **Abhängig von:** NW12
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Die Befehle der Anleitung laufen auf einem frischen Klon.

## Ausnahme- und Fehlerfälle

Handy mit 375 px Breite: kein Querscrollen.

## Akzeptanzkriterien

- **AC-01** Test: `tests/pagesSite.test.ts` ist grün, die Seite nennt weder Go noch Ebitengine, Studio oder Papierschnitt.
- **AC-02** Jeder Befehl der Anleitung existiert in `task --list`.
- **AC-03** 🧑 Ralf gibt Text und Bilder vor dem Veröffentlichen frei.

## Offene Fragen

keine

## Notizen

2026-12-24, AB1/BAL11 aufgeräumt: Der alte Entwurf „Bausatz“ ist veröffentlicht, sein Inhalt überholt.

Stand 2026-12-30: Texte, Bilder und Bauanleitung sind erneuert (25 neue Bilder, Seite 1,6 MB), `tests/pagesSite.test.ts` 9 von 9 grün (AC-01, AC-02). Die Anleitung ist nicht auf einem frischen Klon ausprobiert, belegt ist nur, dass die Befehle existieren. Offen: AC-03, Freigabe von Text und Bildern durch 🧑. Die Seite kommt darum in einen eigenen PR, der bis dahin offen bleibt.
