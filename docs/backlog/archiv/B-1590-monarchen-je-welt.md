# B-1590 · Eigene Monarchen für jede Welt

- **Domäne:** PAP
- **Typ:** Idee
- **Prio:** hoch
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

In allen vier Welten reitet derselbe König des Königswalds, auch zwischen Pyramiden und Pagoden.

## Ziel

Jede Welt hat ihr eigenes Herrscherpaar.

## Beteiligte und Zielgruppen

Spieler am Fernseher, Abnahme durch 🧑.

## Anforderungen

- Ägypten: Pharao und Königin vom Nil; Sengoku: Shogun und Fürstin; Britannien: König mit Lilienkrone und Kriegerkönigin.
- Eigene Kronen, Schwerter und Schildwappen, Umhang in der Spielerfarbe.
- Beim Wechsel der Welt steht nie jemand ohne Bild da.
- Der Grafikspeicher bleibt unter 1050 MiB.

## Nicht-Ziele

Eigene Stimmen, Geschichten oder Werte je Monarch; Figuren je Welt für die Begleiter.

## Regeln und Einschränkungen

Nur Grafik und Anzeige (Entscheidungen 013, 015), die Simulation bleibt unberührt.

- **Bereich:** `tools/paint/assets/**`, `rust/crates/k3c-game/src/art/**`, `data/painted-packs.json`, `tools/preview/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Neues Spiel in Ägypten → der Pharao mit Doppelkrone reitet los und schlägt mit dem Sichelschwert.

## Ausnahme- und Fehlerfälle

Ist das Bild einer Welt kaputt → das gemeinsame Bild erscheint, das Protokoll nennt den Grund.

## Akzeptanzkriterien

- **AC-01** Jede Welt lädt ihr eigenes Paar, beim Wechsel bleibt das alte Bild bis zum neuen (Test `jede_welt_kleidet_den_monarchen`).
- **AC-02** Zwei Spieler auf den schwersten Tieren bleiben in jeder Welt unter 1050 MiB (`levels_painted_spare_tests`).
- **AC-03** Die Vorschau zeigt alle vier Paare (Codes F962 bis F965).
- **AC-04** 🧑: Die Paare passen zu ihren Welten.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

**AC-01** umgesetzt, geprüft mit `jede_welt_kleidet_den_monarchen` und Bildern aus dem Spiel in allen vier Welten, zu Pferd und auf den Welttieren. **AC-02** geprüft mit `levels_painted_spare_tests`. **AC-03** F962 bis F965 gebaut. **AC-04** offen bei 🧑. Kosten: rund 600 MB mehr gemalte Grafik auf der Platte.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: nil-monarch, sen-monarch, bri-monarch). Befunde daraus werden neue Tickets.
