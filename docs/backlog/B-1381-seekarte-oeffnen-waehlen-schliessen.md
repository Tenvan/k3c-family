# B-1381 · Die Seekarte lässt sich öffnen, bedienen und schließen

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ist der Endboss besiegt und das Schiff fertig, liegt die Karte dauerhaft über dem Bild, egal wo der Monarch steht. Tasten nimmt sie nur an, wenn er höchstens 3 Units am Schiff steht; Esc öffnet nur die Pause. Am Steg legt das Schiff nach 2 Sekunden von selbst ab, noch vor einer Wahl (Protokoll 2026-12-24, 10:55 bis 10:57).

## Ziel

Der Spieler bestimmt, wann die Karte offen ist und wohin die Reise geht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Die Karte öffnet mit der Aktionstaste am Schiff, nie von selbst; davor steht dort ein Hinweis mit Taste.
- Offen verbraucht sie die Eingabe ihres Spielers: Der Monarch steht, Links/Rechts wählen, Bestätigen legt das Ziel fest.
- Esc und B schließen sie, auch nach einer Wahl; die Pause öffnet sich dabei nicht.
- Mit den nativen Regeln legt das Schiff erst ab, wenn ein Ziel bestätigt ist und alle lebenden Monarchen `hub.travel.seconds` am Steg stehen. Verlässt der Wählende den Steg oder schließt er die Karte vor dem Ablegen, verfällt die Wahl.
- Fehlt jemand am Steg, sagt die Karte das.

## Nicht-Ziele

Neue Reisewege, andere Etappen-Regel.

## Regeln und Einschränkungen

Regeländerung, freigegeben im Dialog: „Erst nach deiner Wahl“. Gilt nur mit `native_rules`.

- **Bereich:** `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-room/src/room/**`, `rust/crates/k3c-game/src/{hud,game,local,view}/**`, `docs/rules/stufen.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Zu zweit: Spieler 1 wählt am Steg die zweite Insel, Spieler 2 reitet heran, 2 Sekunden später legt das Schiff ab.

## Ausnahme- und Fehlerfälle

Der Wählende verliert die Krone oder sein Gerät: Karte zu, Wahl verfällt. Beide wählen verschieden: Die letzte Bestätigung gilt, im selben Takt der höhere Spieler-Index.

## Akzeptanzkriterien

- **AC-01** Test: Ohne Tastendruck am Schiff bleibt die Karte zu, auch wenn der Wechselpunkt offen ist.
- **AC-02** Test: Esc und B schließen die Karte, ohne die Pause zu öffnen; der Monarch lässt sich danach bewegen.
- **AC-03** Test: Ohne bestätigtes Ziel legt das Schiff nie ab, mit Ziel nach der Wartezeit, sobald alle am Steg stehen.
- **AC-04** Test: Bei nur einem Ziel und bei mehreren Zielen lässt sich bestätigen, mit Tastatur und Gamepad.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
