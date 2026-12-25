# B-1427 · Das Spiel lädt nur noch gemalte Bilder, Papier und Rig sind entfernt

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW14
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Am besten guckst du alle Stellen nach, wo die alten Grafiken noch drin sind, entfernst die alten Grafiken und prüfst die Stellen, die noch nicht umgesetzt wurden.“ Sichtbare Reste ersetzt NW8.6. Darunter lädt das Spiel weiterhin die Papierblätter und Rigs als Rückfall. Der Abbauplan (gelesen und gegengeprüft, nicht gebaut) rechnet mit rund 18.000 Zeilen Rust, 140 MB im Paket, 205 bis 220 MiB Grafikspeicher und 30 % des Ladebalkens.

## Ziel

Das Spiel startet schneller, das Paket ist kleiner, und es kann keine alte Grafik mehr auftauchen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Fehlt ein gemaltes Stück, meldet es der Bau oder der Start, nicht ein Mischbild im Spiel. Geht eine Datei erst im Spiel kaputt, fehlt nur dieses Stück; ist es die Landschaft, sichert das Spiel den Stand und endet mit einer Meldung.
- Das Spiel lädt kein Papierblatt und kein Rig mehr.
- Zeichenwege, Bibliotheken, `k3c-rig`, `public/rig`, `tools/rigexport` und die Papierbilder im Paket sind entfernt.
- `data/paper.json` behält nur Namen, Höhen, Reittiere und Weltbilder.

## Nicht-Ziele

Papier-Renderer und Vorgaben des Studios (NW12); neue Bilder.

## Regeln und Einschränkungen

Entscheidung 015. `testdata/` bleibt unverändert; die Bildvergleiche gegen das alte Go-Spiel entfallen, weil es diese Bilder nicht mehr gibt.

- **Bereich:** `rust/crates/{k3c-game,k3c-rig,k3c-data,k3c-platform,k3c-balance}/**`, `data/{paper,look,sizes,native,mounts}.json`, `tools/{rigexport,rustpaket,sync}/**`, `public/rig/**`, Taskfiles, `.github/workflows/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein Blatt fehlt im Paket: Der Paketbau bricht mit dem Namen des Stücks ab.

## Ausnahme- und Fehlerfälle

Ein Reittier ist noch nicht gemalt: Der König reitet das Pferd.

## Akzeptanzkriterien

- **AC-01** Test: Ein fehlendes Stück nennt der Start mit Namen; eine kaputte Landschaft im Spiel sichert den Stand ohne Absturz.
- **AC-02** Test: Über alle Welten und Ebenen wird kein Papierblatt und kein Rig geladen.
- **AC-03** Messung: Startzeit, Grafikspeicher und Paketgröße vorher und nachher.
- **AC-04** `testdata/` ist unverändert, alle Prüfungen sind grün.
- **AC-05** Beobachtung: Ralf startet das neue Paket und spielt eine Nacht ohne Auffälligkeit.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
