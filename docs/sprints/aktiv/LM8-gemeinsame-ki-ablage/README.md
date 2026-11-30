# LM8 · DEV · Modelle und Laufzeiten aus der gemeinsamen KI-Ablage

- **Status:** aktiv
- **Projekt:** LOK
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** B-1310
- **Start-Commit:** 3a2444551
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude, 2026-11-30 (B-1310 Revision 1)

## Ausgangslage

Siehe B-1310: K3C sucht Modelle flach unter `models/` und die Laufzeit in `vision/llama`; der Rechner ist bereits auf die gemeinsame Ablage `LOCAL_AI_HOME` umgestellt, K3C findet derzeit weder Laufzeit noch Modelle.

## Ziel

Studio und Workbench finden Modelle und llama.cpp in der gemeinsamen KI-Ablage nach `local-ai.md`. Am Ende sichtbar: Studio › Lokale Modelle zeigt Modelle und Laufzeit aus `C:\WORKSPACE\AI` samt Herkunft der Pfade.

## Beteiligte und Zielgruppen

🧑 im Studio und in der Workbench.

## Anforderungen

B-1310 › Anforderungen.

## Nicht-Ziele

B-1310 › Nicht-Ziele.

## Regeln und Einschränkungen

Wie in B-1310.

- **Bereich:** wie B-1310
- **Abhängig von:** LM7
- **Braucht 🧑:** Abnahme AC-02
- **Sperre:** –

## Beispiele

Siehe B-1310.

## Ausnahme- und Fehlerfälle

Siehe B-1310.

## Akzeptanzkriterien

- **AC-01** B-1310/AC-01 bis AC-05.
- **AC-02** B-1310/AC-06 (🧑).

## Offene Fragen

Siehe B-1310 › Offene Fragen (Defaults vorhanden, nicht blockierend).

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| LM8.1 | `LM8.1-aufloesung-kit.md` | Umsetzung | autonom | in Arbeit |
| LM8.2 | `LM8.2-studio-downloads.md` | Umsetzung | autonom | offen |
| LM8.3 | `LM8.3-review.md` | Review | autonom | offen |

Keine eigenen Sim- oder Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
