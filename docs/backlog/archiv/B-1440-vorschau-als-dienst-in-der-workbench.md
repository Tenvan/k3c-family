# B-1440 · Die Vorschau läuft als Dienst in der Workbench

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW11
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-25 🧑 Ansage im Chat
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-25: „bitte noch einen Dienst für die Vorschau in die Workbench einbauen.“ Bisher lief die Vorschau nur aus der Konsole; auf 5198 lief noch ein alter Prozess mit der alten Seite.

## Ziel

Die Vorschau startet und stoppt wie die anderen Dienste, unter einer Adresse.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher; Umsetzung Claude.

## Anforderungen

- `services.json` führt den Dienst `vorschau` auf Port 5198.
- Die alte Seite `tools/preview/page/` ist entfernt.

## Nicht-Ziele

Änderungen an der Vorschau selbst.

## Regeln und Einschränkungen

Nur auf 127.0.0.1.

- **Bereich:** `tools/k3c-workbench/services.json`, `rust/tools/crates/k3c-workbench/src/services/**`, `tools/preview/page/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Seite Dienste, Start bei `vorschau`: Die Adresse öffnet die neue Vorschau.

## Ausnahme- und Fehlerfälle

Läuft schon eine Vorschau, übernimmt die Workbench sie.

## Akzeptanzkriterien

- **AC-01** Test: `services.json` lädt mit dem Dienst `vorschau`, Port 5198.
- **AC-02** Beobachtung: Start, Stopp und Neustart über den Dienst liefern die neue Seite.

## Offene Fragen

keine

## Notizen

Umgesetzt 2026-12-25: AC-01 `services_json_im_modul` grün, AC-02 über `svc_start`, `svc_stop`, `svc_health` und im Browser geprüft.
