# B-1347 · Gemalte Ebenen werden als Paket vorgeladen und wieder freigegeben

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** TI1
- **Projekt:** TIE
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-24
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Alle gemalten Blätter werden beim Start geladen (837 MiB, `art/painted.rs`), freigegeben wird nichts. Mit fünf Ebenen wären es rund 1,8 GiB.

## Ziel

Gemeinsames bleibt geladen, jede Ebene ist ein Paket, höchstens zwei liegen zugleich im Grafikspeicher, der Wechsel ruckelt nicht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Vorladen ab 30 Units vor einem Reisepunkt, Lesen und Entpacken in höchstens drei Fäden.
- Hochladen höchstens 8 MiB je Bild, große Blätter in Streifen.
- Freigeben 20 s nach dem Verlassen durch beide Spieler, sofort bei Inselwechsel oder drittem Paket.
- Ist das Paket noch nicht oben, bleibt die Blende nur in der betroffenen Hälfte zu (E4).
- Grafikspeicher höchstens 1,1 GiB mit zwei Ebenen (E3).

## Nicht-Ziele

Die doppelten Monarch-Blätter für Spieler 2 zusammenlegen (eigenes Ticket, wenn E3 nicht reicht).

## Regeln und Einschränkungen

Entscheidung 015. Nur Darstellung und Klang, die Simulation bleibt unberührt.

- **Bereich:** `rust/crates/k3c-game/src/art/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-game/src/fx/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/world/**`, `rust/crates/k3c-game/src/menu/**`, `rust/crates/k3c-platform/src/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Spieler 1 reitet in die Höhle, Spieler 2 bleibt im Wald: Wald- und Höhlenpaket liegen geladen, beide Hälften sind gemalt.

## Ausnahme- und Fehlerfälle

Paket fehlt oder ist kaputt: Diese Ebene zeigt Papier, das Spiel läuft weiter.

## Akzeptanzkriterien

- **AC-01** Test: Nie liegen mehr als zwei Ebenenpakete geladen, nach der Frist ist das verlassene frei.
- **AC-02** Test: Je Bild werden höchstens 8 MiB hochgeladen.
- **AC-03** Test über die Manifeste: Gemeinsam ≤ 600, Landschaft je Ebene ≤ 80, drei Gegner ≤ 60, Miniboss ≤ 25, Endboss ≤ 35, Ebene ≤ 200, Gemeinsam mit zwei Ebenen ≤ 1.050, Einzelblatt ≤ 16 MiB; die heutigen Überschreitungen (Wald, Monarch, Waldhäuptling) stehen als feste Ausnahmen mit ihrem Wert darin.
- **AC-04** Messung mit zwei Ansichten auf dem PC: Das schlechteste Bild beim Ebenenwechsel dauert höchstens 16,7 ms, der Grafikspeicher bleibt unter 1,1 GiB.
- **AC-05** Test: Kommt der Spieler vor dem Paket an, bleibt nur seine Hälfte in der Blende und zeigt kein Papierbild.

## Offene Fragen

keine

## Notizen

–
