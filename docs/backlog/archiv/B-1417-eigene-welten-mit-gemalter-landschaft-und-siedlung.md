# B-1417 · Ägypten, Sengoku und Britannien haben ihre eigene gemalte Landschaft und Siedlung

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI4
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage im Anruf
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Könntest du in einer eigenen Session schon mal die anderen Welten, die Bilder generieren lassen?“ Landschaft, Burg, Turm, Mauern, Häuser, Hafen und Schiff der drei Welten sind gemalt (`tools/paint/assets/landscape-<welt>/`, `houses-<welt>/`). Im Spiel zeigen alle Welten noch Wald und Häuser des Königswalds.

## Ziel

Wer Ägypten, Sengoku oder Britannien wählt, reitet durch diese Welt.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Die Oberfläche jeder eigenen Welt zeigt ihre Landschaft, bei Tag, Dämmerung und Nacht.
- Gebäude, Mauern, Turm, Hafen und Schiff kommen aus der Welt; Treppen, Gerüste, Laternen, Schilder und Feuer bleiben gemeinsam.
- Bilder einer Welt sind nur geladen, solange sie gespielt wird.
- Leitmotive der vier Welten im Hintergrund und Palmen für Ägypten (aus B-1383 übernommen).
- Der Taifun in Sengoku zieht mit einer gemalten Wolkenbank auf (heute nur Verlauf und Schleier, `world/water_weather.rs`; Ausnahme in `game/old_art_tests.rs` danach streichen).

## Nicht-Ziele

Eigene Tiefen je Welt. Andere Werte oder Regeln.

## Regeln und Einschränkungen

Entscheidung 015. Rund 40 MB Bilder je Welt, das Speicherbudget der Pakete gilt.

- **Bereich:** `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-game/src/{art,world,props,game}/**`, `tools/paint/assets/**`, `tools/rustpaket/pruefen.ts`
- **Abhängig von:** B-1371
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Sengoku: Kirschbäume und Vulkan statt Tannen und Burgberg, die Burg ist eine Pagode.

## Ausnahme- und Fehlerfälle

Fehlt einer Welt ein Bild, steht dort das gemeinsame.

## Akzeptanzkriterien

- **AC-01** Test: Jede Welt lädt ihre Landschaft und Gebäude, fehlende Stücke fallen auf das gemeinsame zurück.
- **AC-02** Test: Beim Wechsel der Welt sind die Bilder der alten frei, das Budget hält.
- **AC-03** 🧑 Ralf gefallen die drei Welten im Spiel.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Ägypten, Sengoku und Britannien haben eigene gemalte Landschaft und Siedlung im Spiel (AC-01), Review abgearbeitet. Grafikspeicher (AC-02) in MiB: je Ebene ohne Siedlung 132 bis 165 (Grenze 200), Siedlung 28 bis 49 (Grenze 60), Gemeinsames 179 (Grenze 360, vorher 420 samt Siedlung), zwei Spieler mit Seekarte höchstens 873 (Grenze 1050). Offen: AC-03, Abnahme durch 🧑 je Welt am Tag, in der Dämmerung und in der Nacht, auch zu zweit.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: nil-welt, sen-welt, bri-welt). Befunde daraus werden neue Tickets.
