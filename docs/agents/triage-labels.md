# Triage Labels

Die Skills sprechen in fünf Triage-Rollen. K3C hat keine Labels; die Rollen ergeben sich aus Feldern der Ticket-Vorlage
(`docs/vorlagen/ticket.md`), gesetzt nur über `plan_set` bzw. `plan_section`.

| Rolle in mattpocock/skills | Im K3C-Ticket | Bedeutung |
| -------------------------- | ------------- | --------- |
| `needs-triage`    | `Status: offen` und `Spec: Entwurf` | Ralf muss das Ticket bewerten und freigeben |
| `needs-info`      | Abschnitt `## Offene Fragen` ist nicht `keine` | Wartet auf Antwort oder Entscheidung (🧑) |
| `ready-for-agent` | `Spec: freigegeben` und `Braucht 🧑: –` | Vollständig spezifiziert, autonom umsetzbar |
| `ready-for-human` | `Braucht 🧑: Abnahme` oder `Gerät` (auch Projekt `ABN`) | Braucht Ralf am Gerät oder für die Abnahme |
| `wontfix`         | `Status: verworfen` | Wird nicht umgesetzt (Grund in `## Notizen`, Duplikat über `Duplikat von:`) |

Freigabe (`Spec: freigegeben`) setzt nur Ralf. Ausnahmen: „autonom abarbeiten“ und Klasse A (`docs/arbeitsweise.md` › SDD).
