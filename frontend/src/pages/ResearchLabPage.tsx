import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  FlaskConical,
  Loader2,
  Play,
  RotateCcw,
  StopCircle,
} from 'lucide-react';
import { apiClient, ApiError } from '../services/apiClient';
import { EvidenceRecord, Investigation, ResearchMode, SourceRecord } from '../types';
import { DiscoveryReactor } from '../components/DiscoveryReactor';
import { EvidenceClassificationBadge, ExtractionStatusBadge, InvestigationStatusBadge } from '../components/StatusBadge';
import { ScientistCharacterId, ScientistPortrait } from '../components/ScientistIllustrations';

const PIPELINE_AGENTS: Array<{ key: ScientistCharacterId; name: string; stage: string }> = [
  { key: 'query_understanding', name: 'Query Understanding', stage: 'Topic & ambiguity framing' },
  { key: 'research_planning', name: 'Research Planning', stage: 'Query & source strategy' },
  { key: 'web_research', name: 'Web Research (TinyFish)', stage: 'Live external retrieval' },
  { key: 'evidence_analysis', name: 'Evidence Analysis', stage: 'Methodology & sample extraction' },
  { key: 'contradiction_detection', name: 'Contradiction Detection', stage: 'Cross-study conflict audit' },
  { key: 'intelligence_report', name: 'Intelligence Report', stage: 'Citation-locked synthesis' },
];

export const ResearchLabPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeIdParam = searchParams.get('id');

  const [question, setQuestion] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [mode, setMode] = useState<ResearchMode>('QUICK_DISCOVERY');
  const [comparisonTargetsText, setComparisonTargetsText] = useState('');

  const [activeInvestigation, setActiveInvestigation] = useState<Investigation | null>(null);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<Array<{ time: string; message: string }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sseRef = useRef<EventSource | null>(null);

  const loadInvestigationDetails = async (id: string) => {
    try {
      const [inv, srcList, evList] = await Promise.all([
        apiClient.getInvestigation(id),
        apiClient.getInvestigationSources(id),
        apiClient.getInvestigationEvidence(id),
      ]);
      setActiveInvestigation(inv);
      setSources(srcList);
      setEvidence(evList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load investigation');
    }
  };

  useEffect(() => {
    if (!activeIdParam) return;
    void loadInvestigationDetails(activeIdParam);

    if (sseRef.current) {
      sseRef.current.close();
    }

    const es = apiClient.subscribeInvestigationEvents(
      activeIdParam,
      (eventName, payload) => {
        const msg =
          typeof payload.stage === 'string'
            ? payload.stage
            : typeof payload.message === 'string'
            ? payload.message
            : `Event: ${eventName}`;
        setTimelineEvents((prev) => [
          { time: new Date().toLocaleTimeString(), message: msg },
          ...prev.slice(0, 24),
        ]);

        if (payload.investigation && typeof payload.investigation === 'object') {
          setActiveInvestigation(payload.investigation as Investigation);
        } else {
          void loadInvestigationDetails(activeIdParam);
        }

        if (eventName === 'completed' || eventName === 'failed') {
          void loadInvestigationDetails(activeIdParam);
        }
      },
      () => {
        // SSE auto-reconnects; fallback refresh handles any missed state
      }
    );
    sseRef.current = es;

    return () => {
      es.close();
    };
  }, [activeIdParam]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setTimelineEvents([]);

    try {
      const objectives = objectivesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const comparisonTargets =
        mode === 'COMPARATIVE_EXPERIMENT'
          ? comparisonTargetsText
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : undefined;

      const created = await apiClient.createInvestigation({
        question: question.trim(),
        objectives,
        mode,
        comparisonTargets,
      });

      setActiveInvestigation(created);
      setSources([]);
      setEvidence([]);
      setSearchParams({ id: created.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start investigation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!activeInvestigation) return;
    try {
      const updated = await apiClient.cancelInvestigation(activeInvestigation.id);
      setActiveInvestigation(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel investigation.');
    }
  };

  const handleRetry = async () => {
    if (!activeInvestigation) return;
    try {
      const updated = await apiClient.retryInvestigation(activeInvestigation.id);
      setActiveInvestigation(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry investigation.');
    }
  };

  const isRunning =
    activeInvestigation != null &&
    ['QUEUED', 'PLANNING', 'RESEARCHING', 'ANALYZING', 'GENERATING_REPORT'].includes(activeInvestigation.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#A8D96C]">
            AUTONOMOUS BIOMEDICAL WORKBENCH
          </p>
          <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
            Research Lab
          </h1>
        </div>
        {activeInvestigation &&
          (activeInvestigation.status === 'COMPLETED' || activeInvestigation.status === 'PARTIAL') && (
            <Link to={`/app/reports/${encodeURIComponent(activeInvestigation.id)}`} className="btn-science">
              <FileText className="h-4 w-4" />
              Open Full Intelligence Report
            </Link>
          )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3.5 text-sm text-red-200" role="alert">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Query Workspace */}
        <form onSubmit={handleStart} className="lg:col-span-5 lab-panel p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#53D4DE]">
            <FlaskConical className="h-5 w-5" />
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Experiment Configuration
            </h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="lab-question">
              Medical / Scientific Research Question
            </label>
            <textarea
              id="lab-question"
              required
              minLength={10}
              maxLength={1000}
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., What does current clinical trial evidence say about GLP-1 receptor agonists and cardiovascular outcomes in non-diabetic adults?"
              className="lab-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="lab-mode">
              Research Mode
            </label>
            <div className="grid grid-cols-1 gap-2" id="lab-mode">
              {[
                {
                  value: 'QUICK_DISCOVERY' as ResearchMode,
                  title: 'Quick Discovery',
                  sub: 'Target 3–5 credible sources · Concise synthesis',
                },
                {
                  value: 'DEEP_INVESTIGATION' as ResearchMode,
                  title: 'Deep Investigation',
                  sub: 'Target 5–12 sources · Full contradiction & limitation audit',
                },
                {
                  value: 'COMPARATIVE_EXPERIMENT' as ResearchMode,
                  title: 'Comparative Experiment',
                  sub: 'Compare interventions, populations, and outcomes head-to-head',
                },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  className={`text-left rounded-lg border p-3 transition-all ${
                    mode === opt.value
                      ? 'border-[#A8D96C] bg-[#19352F]/90 text-[#EAE6D3]'
                      : 'border-[#53D4DE]/20 bg-[#0D1415] text-[#D8D2B5]/80 hover:border-[#53D4DE]/45'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="text-xs text-[#D8D2B5]/70">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {mode === 'COMPARATIVE_EXPERIMENT' && (
            <div>
              <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="lab-compare">
                Comparison Targets (comma-separated)
              </label>
              <input
                id="lab-compare"
                type="text"
                value={comparisonTargetsText}
                onChange={(e) => setComparisonTargetsText(e.target.value)}
                placeholder="e.g., Semaglutide, Tirzepatide"
                className="lab-input"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#D8D2B5] mb-1.5" htmlFor="lab-objectives">
              Research Objectives (one per line, optional)
            </label>
            <textarea
              id="lab-objectives"
              rows={2}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
              placeholder="Evaluate randomized controlled trials&#10;Identify reported adverse event limitations"
              className="lab-input"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button type="submit" disabled={submitting} className="btn-science flex-1">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {submitting ? 'Dispatching...' : 'Run Investigation'}
            </button>

            {isRunning && (
              <button type="button" onClick={() => void handleCancel()} className="btn-amber">
                <StopCircle className="h-4 w-4" />
                Cancel
              </button>
            )}

            {activeInvestigation &&
              ['FAILED', 'CANCELLED', 'PARTIAL'].includes(activeInvestigation.status) && (
                <button type="button" onClick={() => void handleRetry()} className="btn-cyan">
                  <RotateCcw className="h-4 w-4" />
                  Retry
                </button>
              )}
          </div>
        </form>

        {/* Live Telemetry & Agent Activity */}
        <div className="lg:col-span-7 space-y-6">
          <DiscoveryReactor
            status={activeInvestigation?.status}
            currentStage={activeInvestigation?.currentStage}
            progressPercent={activeInvestigation?.progressPercent || 0}
            sourcesCollected={activeInvestigation?.sourcesCollectedCount || 0}
            sourcesTarget={activeInvestigation?.sourcesTargetCount || 0}
            title={activeInvestigation?.title}
          />

          {activeInvestigation?.errorMessage && (
            <div className="rounded-lg border border-[#E8A64D]/50 bg-[#E8A64D]/10 p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#E8A64D] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[#E8A64D]">Execution Notice</p>
                <p className="text-[#EAE6D3]">{activeInvestigation.errorMessage}</p>
              </div>
            </div>
          )}

          {/* Pipeline Agent Activity */}
          <div className="lab-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
                AI Agent Pipeline
              </h2>
              {activeInvestigation && <InvestigationStatusBadge status={activeInvestigation.status} />}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {PIPELINE_AGENTS.map((agent) => {
                const statusVal = activeInvestigation?.activeAgents?.[agent.key] || 'IDLE';
                const isActive = statusVal === 'ACTIVE';
                return (
                  <div
                    key={agent.key}
                    className={`rounded-lg border p-3 flex items-center gap-3 transition-colors ${
                      isActive
                        ? 'border-[#53D4DE] bg-[#19352F]/70'
                        : 'border-[#53D4DE]/15 bg-[#0D1415]/80'
                    }`}
                  >
                    <ScientistPortrait characterId={agent.key} active={isActive} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#EAE6D3] truncate">{agent.name}</p>
                      <p className="text-[11px] text-[#D8D2B5]/70 truncate">{agent.stage}</p>
                      <p className="font-mono text-[10px] text-[#A8D96C] mt-0.5">{statusVal}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Event Timeline */}
          {timelineEvents.length > 0 && (
            <div className="lab-panel p-4 space-y-2">
              <p className="font-mono text-xs text-[#53D4DE]">LIVE SSE TELEMETRY STREAM</p>
              <div className="max-h-36 overflow-y-auto space-y-1 font-mono text-xs">
                {timelineEvents.map((ev, i) => (
                  <div key={i} className="text-[#D8D2B5]/85">
                    <span className="text-[#53D4DE]">[{ev.time}]</span> {ev.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Collected Sources & Extracted Evidence */}
      {activeInvestigation && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="lab-panel p-5 space-y-3">
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Retrieved Sources ({sources.length})
            </h2>
            {sources.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/70">
                No external source records persisted yet for this investigation.
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {sources.map((src) => (
                  <div key={src.id} className="rounded-lg border border-[#53D4DE]/20 bg-[#0D1415] p-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#EAE6D3]">{src.title || src.url}</p>
                      <ExtractionStatusBadge status={src.extractionStatus} />
                    </div>
                    <p className="font-mono text-[11px] text-[#53D4DE] truncate">{src.domain}</p>
                    {src.errorMessage && <p className="text-xs text-red-300">{src.errorMessage}</p>}
                    {src.abstractText && <p className="text-xs text-[#D8D2B5]/80 line-clamp-3">{src.abstractText}</p>}
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#A8D96C] hover:underline"
                    >
                      Open Original Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lab-panel p-5 space-y-3">
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Extracted Evidence Preview ({evidence.length})
            </h2>
            {evidence.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/70">
                Extracted claims and study metadata will appear after evidence analysis completes.
              </p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {evidence.map((ev) => (
                  <div key={ev.id} className="rounded-lg border border-[#53D4DE]/20 bg-[#0D1415] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#53D4DE]">{ev.studyType}</span>
                      <EvidenceClassificationBadge classification={ev.classification} />
                    </div>
                    <p className="text-sm font-medium text-[#EAE6D3]">{ev.claim}</p>
                    {ev.supportingPassage && (
                      <blockquote className="border-l-2 border-[#A8D96C]/60 pl-2.5 text-xs italic text-[#D8D2B5]/80">
                        “{ev.supportingPassage}”
                      </blockquote>
                    )}
                    <div className="flex flex-wrap gap-3 font-mono text-[10px] text-[#D8D2B5]/65">
                      {ev.population && <span>POP: {ev.population}</span>}
                      {ev.sampleSize && <span>N: {ev.sampleSize}</span>}
                      <span>CAUSAL: {ev.isCausal ? 'YES' : 'OBSERVATIONAL / NON-CAUSAL'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
