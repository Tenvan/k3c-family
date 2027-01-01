# B-1583 · Controller-Info in den Optionen zeigt gedrückte Tasten

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-31
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-31, im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-31, Ralf: „Wenn’s nicht drin ist, dann bau’s rein. Mach ein Ticket dafür. Ein Controller-Info. In den Optionen.“ Der Tasten-Test liegt nur im Testing-Menü der Entwickler, und seine Quelle ist im Spiel nicht angeschlossen: Er meldet immer „keines verbunden“.

## Ziel

Jeder sieht in den Optionen, ob sein Controller erkannt ist und was jede Taste sendet.

## Beteiligte und Zielgruppen

Spieler am Gamepad, Ralf bei der Abnahme.

## Anforderungen

- Neue Zeile „Controller-Info“ in den Optionen, auch aus der Pause.
- Je Controller Art, Nummer und ein Bild, auf dem gedrückte Tasten leuchten und Sticks sich bewegen.
- Zusatztasten, die Windows einzeln meldet, erscheinen mit ihrer Nummer.
- Dazu die Aktion, die der Druck im Menü auslöst.
- Ohne Controller steht dort, wie man ihn verbindet.

## Nicht-Ziele

Freie Tastenbelegung, Vibration, Ladestand.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-platform/src`, `rust/crates/k3c-game/src/menu`, `rust/crates/k3c-game/src/game`, `docs/rules/bedienung.md`
- **Abhängig von:** B-1575, B-1580
- **Braucht 🧑:** Abnahme am Controller
- **Größe:** M
- **Sperre:** –

## Beispiele

Ralf drückt am Pro Controller X, auf dem Bild leuchtet X.

## Ausnahme- und Fehlerfälle

B leuchtet kurz und geht dann zurück, denn B geht in jedem Menü zurück. Trennt sich der Controller, erscheint wieder die Hilfe.

## Akzeptanzkriterien

- **AC-01** Test: Die Zeile in den Optionen öffnet die Seite, B und Esc schließen sie, andere Tasten nicht.
- **AC-02** Test: Die Seite bekommt im Spiel die echten Pads samt Art und Zusatztasten.
- **AC-03** Bildkontrolle: ohne, mit einem und mit zwei Controllern lesbar.
- **AC-04** 🧑 Ralf sieht seinen Controller und jede gedrückte Taste.

## Offene Fragen

–

## Notizen

Die Seite ersetzt den alten Tasten-Test; die Zeile im Testing-Menü öffnet dieselbe Seite. Erfüllt zugleich B-1582 AC-03.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: pad-info). Befunde daraus werden neue Tickets.
