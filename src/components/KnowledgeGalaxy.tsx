import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Clock, List, Network, RefreshCw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { LEARNING_TOPICS } from '../data/learningData';
import { TopicMasteryState } from '../types/studysprint';

const STATE_META: Record<TopicMasteryState, { label: string; color: string }> = {
  not_started: { label: 'Not started', color: '#64748b' },
  in_progress: { label: 'In progress', color: '#3b82f6' },
  practised: { label: 'Practised', color: '#06b6d4' },
  completed: { label: 'Completed', color: '#10b981' },
  needs_revision: { label: 'Needs revision', color: '#f59e0b' },
};

export const KnowledgeGalaxy: React.FC = () => {
  const { subjects, studyLogs, learningProgress, revisions, setLearningState } = useStudy();
  const [viewMode, setViewMode] = useState<'galaxy' | 'list'>('galaxy');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const activeSubjects = subjects.filter((s) => !s.archived);

  const nodes = useMemo(() => {
    const cx = 360;
    const cy = 230;
    const subRadius = 128;

    return activeSubjects.map((sub, sIdx) => {
      const angle = (Math.PI * 2 * sIdx) / Math.max(1, activeSubjects.length) - Math.PI / 2;
      const sx = cx + Math.cos(angle) * subRadius;
      const sy = cy + Math.sin(angle) * subRadius;

      // Combine subject topics + Learning Center topics for this subject
      const lcTopics = LEARNING_TOPICS.filter(
        (lt) => lt.subjectName.toLowerCase() === sub.name.toLowerCase()
      );
      const allTopicNames = Array.from(
        new Set([...sub.topics, ...lcTopics.map((lt) => lt.title)])
      ).slice(0, 6);

      const topicNodes = allTopicNames.map((tName, tIdx) => {
        const spread = 0.9;
        const tAngle =
          angle + ((tIdx - (allTopicNames.length - 1) / 2) * spread) / Math.max(1, allTopicNames.length - 1);
        const tr = 74;
        const tx = sx + Math.cos(tAngle) * tr;
        const ty = sy + Math.sin(tAngle) * tr;

        const matchingLc = lcTopics.find((lt) => lt.title === tName);
        const progressRec = matchingLc
          ? learningProgress.find((p) => p.topicId === matchingLc.id)
          : learningProgress.find((p) => p.topicId === `${sub.id}:${tName}`);

        const revDue = revisions.some(
          (r) => !r.completed && r.subjectId === sub.id && r.topic.toLowerCase() === tName.toLowerCase()
        );
        const logged = studyLogs.some(
          (l) => l.subjectId === sub.id && l.topic.toLowerCase() === tName.toLowerCase()
        );

        let state: TopicMasteryState = progressRec?.state || 'not_started';
        if (!progressRec) {
          if (revDue) state = 'needs_revision';
          else if (logged) state = 'in_progress';
        }

        return {
          id: matchingLc?.id || `${sub.id}:${tName}`,
          title: tName,
          subjectId: sub.id,
          subjectName: sub.name,
          x: tx,
          y: ty,
          state,
        };
      });

      return {
        subject: sub,
        x: sx,
        y: sy,
        topics: topicNodes,
      };
    });
  }, [activeSubjects, learningProgress, revisions, studyLogs]);

  const allTopicNodes = useMemo(() => nodes.flatMap((n) => n.topics), [nodes]);
  const selectedTopic = allTopicNodes.find((t) => t.id === selectedNodeId) || allTopicNodes[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Knowledge Galaxy
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Visual map of subjects and topic mastery states computed from your saved study logs, learning progress, and revisions.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1 border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setViewMode('galaxy')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              viewMode === 'galaxy'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            <span>Constellation View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Accessible List</span>
          </button>
        </div>
      </div>

      {/* Legend (dual-coded color + text, never color alone) */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
        {(Object.keys(STATE_META) as TopicMasteryState[]).map((key) => (
          <div key={key} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATE_META[key].color }} />
            <span>{STATE_META[key].label}</span>
          </div>
        ))}
      </div>

      {viewMode === 'galaxy' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="ss-card rounded-2xl p-3 lg:col-span-2 overflow-hidden">
            <svg viewBox="0 0 720 460" className="w-full h-auto" role="img" aria-label="Knowledge Galaxy subject and topic map">
              {/* Center Hub */}
              <circle cx={360} cy={230} r={30} fill="var(--accent-soft)" stroke="var(--accent-primary)" strokeWidth={1.5} />
              <text x={360} y={233} textAnchor="middle" className="fill-[var(--text-primary)] font-display text-[11px] font-bold">
                Syllabus
              </text>

              {nodes.map((sNode) => (
                <g key={sNode.subject.id}>
                  <line
                    x1={360}
                    y1={230}
                    x2={sNode.x}
                    y2={sNode.y}
                    stroke="var(--border-strong)"
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                  />
                  {sNode.topics.map((tNode) => (
                    <g key={tNode.id}>
                      <line
                        x1={sNode.x}
                        y1={sNode.y}
                        x2={tNode.x}
                        y2={tNode.y}
                        stroke={STATE_META[tNode.state].color}
                        strokeOpacity={0.55}
                        strokeWidth={1.4}
                      />
                      <g
                        tabIndex={0}
                        role="button"
                        aria-label={`${sNode.subject.name} — ${tNode.title}: ${STATE_META[tNode.state].label}`}
                        onClick={() => setSelectedNodeId(tNode.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedNodeId(tNode.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <circle
                          cx={tNode.x}
                          cy={tNode.y}
                          r={selectedTopic?.id === tNode.id ? 10 : 7.5}
                          fill={STATE_META[tNode.state].color}
                          stroke="var(--bg-surface)"
                          strokeWidth={2}
                        />
                        <text
                          x={tNode.x}
                          y={tNode.y + 18}
                          textAnchor="middle"
                          className="fill-[var(--text-secondary)] text-[9px] font-medium"
                        >
                          {tNode.title.length > 15 ? `${tNode.title.slice(0, 14)}…` : tNode.title}
                        </text>
                      </g>
                    </g>
                  ))}

                  <circle
                    cx={sNode.x}
                    cy={sNode.y}
                    r={22}
                    fill="var(--bg-surface)"
                    stroke={sNode.subject.color}
                    strokeWidth={2.5}
                  />
                  <text
                    x={sNode.x}
                    y={sNode.y + 3}
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] font-display text-[10px] font-bold"
                  >
                    {sNode.subject.name.slice(0, 7)}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="ss-card rounded-2xl p-5 flex flex-col justify-between">
            {selectedTopic ? (
              <div>
                <p className="text-xs text-[var(--text-muted)]">{selectedTopic.subjectName}</p>
                <h4 className="mt-1 font-display text-base font-bold text-[var(--text-primary)]">
                  {selectedTopic.title}
                </h4>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Current status:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {STATE_META[selectedTopic.state].label}
                  </strong>
                </p>

                <div className="mt-4 space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--text-muted)]">
                    Update Topic Mastery State
                  </span>
                  {(Object.keys(STATE_META) as TopicMasteryState[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLearningState(selectedTopic.id, st)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        selectedTopic.state === st
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{STATE_META[st].label}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: STATE_META[st].color }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Add topics to your subjects in Profile to map your Knowledge Galaxy.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {nodes.map((sNode) => (
            <div key={sNode.subject.id} className="ss-card rounded-2xl p-5">
              <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] pb-3">
                <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: sNode.subject.color }} />
                <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {sNode.subject.name}
                </h4>
              </div>
              <div className="mt-3 space-y-2">
                {sNode.topics.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No topics configured yet.</p>
                ) : (
                  sNode.topics.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {t.state === 'completed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        ) : t.state === 'needs_revision' ? (
                          <RefreshCw className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        ) : t.state === 'in_progress' || t.state === 'practised' ? (
                          <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span className="truncate font-medium text-[var(--text-primary)]">{t.title}</span>
                      </div>
                      <select
                        value={t.state}
                        aria-label={`State for ${t.title}`}
                        onChange={(e) => setLearningState(t.id, e.target.value as TopicMasteryState)}
                        className="ss-input rounded-md px-2 py-1 text-[11px]"
                      >
                        {(Object.keys(STATE_META) as TopicMasteryState[]).map((st) => (
                          <option key={st} value={st}>
                            {STATE_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
