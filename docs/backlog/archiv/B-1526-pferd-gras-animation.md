# B-1526 · Das stehende Pferd grast sichtbar am Boden

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-28
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit B-1515 erholt sich das Pferd im Stand an der Oberfläche dreimal so schnell (Abnahme 2026-12-28: funktioniert). Man sieht es dem Pferd nicht an.

## Ziel

Das stehende Pferd senkt den Kopf und grast am Boden. Beim Grasen liegt ein leichtes Flimmern wie eine Aura um das Pferd; ist die Ausdauer voll, blitzt sie kurz auf.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Gilt für alle Reittiere, für jeden Spieler einzeln.

## Nicht-Ziele

Andere Werte für die Ausdauer.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/king/**`, `tools/paint/assets/mounts-worlds/**`, `rust/crates/k3c-game/src/actors/**`
- **Abhängig von:** B-1422
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Der König hält auf der Wiese an: Das Pferd grast und flimmert leicht, bei voller Ausdauer blitzt es einmal.

## Ausnahme- und Fehlerfälle

Fehlt einem Tier die Bewegung, steht es still.

## Akzeptanzkriterien

- **AC-01** Steht das Pferd an der Oberfläche, spielt eine Gras-Animation; beim Losreiten endet sie sofort.
- **AC-02** Während des Grasens flimmert eine leichte Aura um das Pferd.
- **AC-03** Wird die Ausdauer voll, blitzt die Aura einmal auf und ist danach weg.

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Pferd und alle neuen Reittiere grasen oder ruhen sichtbar. Offen: Abnahme durch 🧑.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Von 🧑 abgenommen (31.12.2026, Abnahmeliste).
