import { useState, type ReactNode } from 'react';
import { backend, type PlanningData, type PlanSprint, type PlanTicket } from '../api';
import { Button, Text } from '@webkit/atoms';
import { FoldButton, useFold } from './fold';
import { ProjectCard } from './ProjectCard';
import { groupProjects, moveRank, rankedCount, type ProjectGroups } from './projects';
import { DepLinks } from './PromptParts';

interface Props {
  data: PlanningData;
  /** Gefilterte Sprints und Tickets; Projekte zeigen nur diese. */
  sprints: PlanSprint[];
  tickets: PlanTicket[];
  sel: string;
  onPick: (id: string) => void;
  renderSprint: (s: PlanSprint) => ReactNode;
  /** Lädt die Planung neu (nach einer Rang-Änderung). */
  reload: () => Promise<unknown>;
}

/** Arbeit nach Projekten (B-358): aktive nach Rang, ABN, „Ohne Projekt“, je Status ein- und ausblendbar (aktiv, aktiv ohne offenen Sprint, ruht, erledigt). */
export function ProjectsView({ data, sprints, tickets, sel, onPick, renderSprint, reload }: Props) {
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [shown, setShown] = useState<ProjectStatus[]>(DEFAULT_SHOWN);
  const toggle = (s: ProjectStatus) => setShown((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const move = (id: string, to: number) =>
    void moveRank((i, f, v) => backend.planningSet(i, f, v), id, to, reload).then((text) => setError(text ? { id, text } : null));
  return (
    <ProjectSections groups={groupProjects(data, sprints, tickets)} count={rankedCount(data.projects)} error={error}
      onMove={move} shown={shown} onToggle={toggle} data={data} sel={sel} onPick={onPick} renderSprint={renderSprint} />
  );
}

/** Status-Gruppen der Projekte, einzeln ein- und ausblendbar. */
export type ProjectStatus = 'aktiv' | 'idle' | 'ruht' | 'erledigt';
const STATUS_LABEL: Record<ProjectStatus, string> = { aktiv: 'Aktiv', idle: 'Aktiv ohne offenen Sprint', ruht: 'Ruht', erledigt: 'Erledigt' };
const STATUSES = Object.keys(STATUS_LABEL) as ProjectStatus[];
const DEFAULT_SHOWN: ProjectStatus[] = ['aktiv', 'idle'];

const listOf = (g: ProjectGroups, s: ProjectStatus) => (s === 'aktiv' ? g.active : s === 'idle' ? g.idle : s === 'ruht' ? g.paused : g.done);

interface SectionProps extends Pick<Props, 'data' | 'sel' | 'renderSprint'>, Partial<Pick<Props, 'onPick'>> {
  groups: ProjectGroups;
  count: number;
  error: { id: string; text: string } | null;
  onMove: (id: string, to: number) => void;
  /** Gezeigte Status-Gruppen; ohne Angabe alle. */
  shown?: ProjectStatus[];
  onToggle?: (s: ProjectStatus) => void;
}

/** Bereiche der Projekt-Ansicht ohne Zustand, damit ein Test sie statisch rendert. */
export function ProjectSections({ groups: g, count, error, onMove, data, sel, onPick, renderSprint, shown = STATUSES, onToggle }: SectionProps) {
  const card = { data, sel, onPick, renderSprint };
  return (
    <>
      <div className="pl-status-filter" data-area="status-filter" role="group" aria-label="Projekte nach Status">
        {STATUSES.map((s) => (
          <Button key={s} size="1" variant={shown.includes(s) ? 'solid' : 'soft'} color="gray" highContrast={shown.includes(s)}
            aria-pressed={shown.includes(s)} onClick={() => onToggle?.(s)}>
            {STATUS_LABEL[s]} ({listOf(g, s).length})
          </Button>
        ))}
      </div>
      {shown.includes('aktiv') && g.active.map((v) => (
        <ProjectCard key={v.project.id} view={v} count={count} error={error?.id === v.project.id ? error.text : undefined}
          onMove={(to) => onMove(v.project.id, to)} {...card} />
      ))}
      {g.abn && (
        <FoldSection id="ABN" area="abn" className="pl-card pl-project is-abn"
          title={<>Abnahmen am Gerät (ABN) <small>ohne Rang · {g.abnOpen.length} offen</small></>}>
          {g.abnOpen.map(({ sprint, session }) => (
            <Button key={session.nr} size="1" variant="ghost" color="gray" highContrast className="pl-abn-row" onClick={() => onPick?.(session.nr)}>
              {session.nr} · {session.titel} <Text color="gray">({sprint.id})</Text>
            </Button>
          ))}
          {g.abnOpen.length === 0 && <Text size="1" color="gray">Keine offene Abnahme.</Text>}
        </FoldSection>
      )}
      {(g.without.sprints.length > 0 || g.without.tickets.length > 0) && (
        <FoldSection id="ohne" area="ohne" className="pl-card pl-project is-loose"
          title={<>Ohne Projekt <small>{g.without.sprints.length} Sprints · {g.without.tickets.length} Tickets</small></>}>
          {g.without.sprints.map(renderSprint)}
          {g.without.tickets.length > 0 && (
            <span className="pl-sprint-tickets">
              Tickets: <DepLinks ids={g.without.tickets.map((t) => t.nr)} lead="" title="Tickets ohne Projekt" onPick={(id) => onPick?.(id)} />
            </span>
          )}
        </FoldSection>
      )}
      {(['idle', 'ruht', 'erledigt'] as const).filter((s) => shown.includes(s) && listOf(g, s).length > 0).map((s) => (
        <section key={s} data-area={`status-${s}`}>
          <h3 className="pl-h">{STATUS_LABEL[s]} ({listOf(g, s).length})</h3>
          <div className="pl-folded-list">{listOf(g, s).map((v) => <ProjectCard key={v.project.id} view={v} {...card} />)}</div>
        </section>
      ))}
    </>
  );
}

/** Bereich mit Pfeil zum Einklappen (ABN, Ohne Projekt; B-364). */
function FoldSection({ id, area, className, title, children }:
  { id: string; area: string; className?: string; title: ReactNode; children: ReactNode }) {
  const [folded, toggle] = useFold(`area:${id}`);
  return (
    <section className={className} data-area={area}>
      <h3 className="pl-h pl-area-head"><FoldButton folded={folded} onToggle={toggle} what={id} />{title}</h3>
      {!folded && children}
    </section>
  );
}
