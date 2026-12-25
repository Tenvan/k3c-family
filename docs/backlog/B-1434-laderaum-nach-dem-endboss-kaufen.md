# B-1434 · Der Laderaum am Schiff lässt sich auch nach dem Endboss kaufen

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW16
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Befund aus dem Review von NW8: Ist der Weg zur nächsten Insel frei, öffnet jeder Druck am Schiff die Seekarte. Der freiwillige Laderaum (20 Gold, 60 Holz, nur Sengoku und Ägypten) liegt am selben Platz und ist danach praktisch nicht mehr zu bezahlen. Vor dem Endboss geht es. Das war schon vor NW8 so.

## Ziel

Wer den Laderaum erst vor der Abreise kaufen will, kann das.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Am Schiff mit offenem Weg öffnet ein kurzer Druck der Aktionstaste die Seekarte, Halten bezahlt den Laderaum.
- Der Hinweis am Schiff nennt beides, solange es etwas zu bezahlen gibt; sonst öffnet jeder Druck die Karte sofort.
- Gilt für Tastatur und Controller, je Spieler für sich.

## Nicht-Ziele

Andere Preise, andere Zahlstellen.

## Regeln und Einschränkungen

Nur Bedienung und Anzeige, keine neue Spielregel.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`, `docs/rules/bedienung.md`
- **Abhängig von:** B-1381
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

In Ägypten ist der Endboss besiegt. Der König hält die Taste am Schiff, Münzen fliegen in den Laderaum. Danach drückt er kurz und wählt die nächste Insel.

## Ausnahme- und Fehlerfälle

Reicht das Gold nicht, bleibt das Halten ohne Wirkung und die Karte zu. Hält der König die Taste schon beim Heranreiten, zählt das als Halten.

## Akzeptanzkriterien

- **AC-01** Test: Kurzer Druck öffnet die Karte, Halten bezahlt den Laderaum, bei beiden Spielern.
- **AC-02** Test: Ohne offenen Laderaum öffnet der Druck die Karte sofort.
- **AC-03** Test: Der Hinweis nennt beide Wege in beiden Sprachen.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
