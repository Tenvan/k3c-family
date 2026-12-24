# B-960 · Inhalte für die neuen Welten: Assets, Events und Gegnerarten für Sengoku, Nil und Britannien

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** verworfen
- **Sprint:** AB1
- **Projekt:** NAC
- **Erstellt:** 2026-11-15
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Welten sengoku, nil, britannien (WE3) nutzen nur vorhandene Biome, Assets und Events.

## Ziel

Thematische Inhalte: Assets (Torii, Pagode, Palme, Barke, Obelisk, Steinkreis, Rundhaus) über `assets_*`; Events Sandsturm, Ninja-Überfall, Nebel; Gegner-Varianten Ninja, Samurai-Lager, Skorpion, Mumie, römischer Späher, Moorgeist.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

- **Bereich:** `public/grafik/**`, `data/**`
- **Abhängig von:** B-959
- **Braucht 🧑:** Abnahme
- **Größe:** L
- **Sperre:** golden

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Assets angelegt und in den Welten zugeordnet.
- **AC-02** Events und Gegner-Varianten (setzt B-959 voraus).
- **AC-03** Sichtprüfung 🧑.

## Offene Fragen

Zerlegt am 2026-11-15 (Planungs-Session): Dieses Ticket bleibt Sammelticket. Assets je Welt → B-988 (Sengoku), B-989 (Nil), B-990 (Britannien), Sprint WE7; Events → B-991 (Ninja-Überfall), B-992 (Sandsturm, Nebel), B-995 (Anzeige im Spiel); Zuordnung in den Welten und Sichtprüfung → B-996; Sprint WE8. Gegner-Varianten sind Skins einer Basisart (B-984).

## Notizen

2026-12-24, NAC aufgeräumt: Sammelticket, längst in B-988 bis B-996 zerlegt; der Rest an gemalten Stücken liegt in B-1383 und B-1371.
