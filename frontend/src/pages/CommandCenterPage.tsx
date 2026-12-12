import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  FlaskConical,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { apiClient } from '../services/apiClient';
import { AgentRoleStatus, BookmarkRecord, Investigation, ResearchReport } from '../types';
import { DiscoveryReactor } from '../components/DiscoveryReactor';
import { InvestigationStatusBadge } from '../components/StatusBadge';
import { ScientistPortrait, ScientistCharacterId } from '../components/ScientistIllustrations';

export const CommandCenterPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [reports, setReports] = useState<ResearchReport[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [agents, setAgents] = useState<AgentRoleStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [invData, repData, bmData, agentData] = await Promise.all([
        apiClient.listInvestigations(),
        apiClient.listReports(),
        apiClient.listBookmarks(),
        apiClient.getAgentStatuses(),
      ]);
      setInvestigations(invData);
      setReports(repData);
      setBookmarks(bmData);
      setAgents(agentData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load laboratory telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const primaryInvestigation = useMemo(() => {
    const active = investigations.find((i) =>
      ['QUEUED', 'PLANNING', 'RESEARCHING', 'ANALYZING', 'GENERATING_REPORT'].includes(i.status)
    );
    return active || investigations[0] || null;
  }, [investigations]);

  const completedCount = investigations.filter((i) => i.status === 'COMPLETED' || i.status === 'PARTIAL').length;
  const totalSourcesCollected = investigations.reduce((acc, i) => acc + (i.sourcesCollectedCount || 0), 0);

  const chartData = useMemo(() => {
    if (investigations.length === 0) return [];
    return investigations.slice(0, 6).reverse().map((inv) => ({
      name: inv.title.slice(0, 14) + (inv.title.length > 14 ? '…' : ''),
      sources: inv.sourcesCollectedCount || 0,
      evidence: inv.evidenceCount || 0,
    }));
  }, [investigations]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">
            SCIENCE KINGDOM // COMMAND CENTER
          </p>
          <h1 className="heading-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#EAE6D3]">
            Welcome back, {user?.displayName || 'Researcher'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => void loadDashboard()} className="btn-cyan">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/research-lab')}
            className="btn-science"
          >
            <Plus className="h-4 w-4" />
            Start New Experiment
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Signature Centerpiece: Discovery Reactor */}
      <DiscoveryReactor
        status={primaryInvestigation?.status}
        currentStage={primaryInvestigation?.currentStage}
        progressPercent={primaryInvestigation?.progressPercent || 0}
        sourcesCollected={primaryInvestigation?.sourcesCollectedCount || 0}
        sourcesTarget={primaryInvestigation?.sourcesTargetCount || 0}
        title={primaryInvestigation ? `Active Core: ${primaryInvestigation.title}` : undefined}
      />

      {/* Authentic Telemetry Cards (no fabricated counts) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lab-panel p-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#53D4DE]">
            <span>INVESTIGATIONS</span>
            <FlaskConical className="h-4 w-4" />
          </div>
          <p className="mt-2 heading-condensed text-3xl font-bold text-[#EAE6D3]">{investigations.length}</p>
          <p className="text-xs text-[#D8D2B5]/70">Total runs recorded</p>
        </div>
        <div className="lab-panel p-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#A8D96C]">
            <span>COMPLETED</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 heading-condensed text-3xl font-bold text-[#EAE6D3]">{completedCount}</p>
          <p className="text-xs text-[#D8D2B5]/70">Reports generated: {reports.length}</p>
        </div>
        <div className="lab-panel p-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#E8A64D]">
            <span>SOURCES RETRIEVED</span>
            <Activity className="h-4 w-4" />
          </div>
          <p className="mt-2 heading-condensed text-3xl font-bold text-[#EAE6D3]">{totalSourcesCollected}</p>
          <p className="text-xs text-[#D8D2B5]/70">Verified external captures</p>
        </div>
        <div className="lab-panel p-4">
          <div className="flex items-center justify-between text-xs font-mono text-[#53D4DE]">
            <span>SAVED ARCHIVES</span>
            <Bookmark className="h-4 w-4" />
          </div>
          <p className="mt-2 heading-condensed text-3xl font-bold text-[#EAE6D3]">{bookmarks.length}</p>
          <p className="text-xs text-[#D8D2B5]/70">Bookmarked discoveries</p>
        </div>
      </div>

      {/* Main Grid: Recent Investigations & Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 lab-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Recent Investigations
            </h2>
            <Link to="/app/research-lab" className="text-xs font-mono text-[#53D4DE] hover:underline">
              OPEN RESEARCH LAB →
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-[#D8D2B5]/70 py-8 text-center">Loading laboratory records...</p>
          ) : investigations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#53D4DE]/30 p-8 text-center space-y-3">
              <Sparkles className="h-8 w-8 text-[#A8D96C] mx-auto" />
              <p className="text-sm font-medium text-[#EAE6D3]">No investigations recorded yet.</p>
              <p className="text-xs text-[#D8D2B5]/75 max-w-md mx-auto">
                Start your first medical literature experiment in the Research Lab to populate real sources, evidence analysis, and reports.
              </p>
              <button
                type="button"
                onClick={() => navigate('/app/research-lab')}
                className="btn-science"
              >
                Launch First Experiment
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {investigations.slice(0, 5).map((inv) => (
                <Link
                  key={inv.id}
                  to={`/app/research-lab?id=${encodeURIComponent(inv.id)}`}
                  className="block rounded-lg border border-[#53D4DE]/15 bg-[#0D1415]/80 p-3.5 hover:border-[#A8D96C]/45 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#EAE6D3] truncate">{inv.title}</p>
                      <p className="text-xs text-[#D8D2B5]/70 truncate mt-0.5">{inv.question}</p>
                    </div>
                    <InvestigationStatusBadge status={inv.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#D8D2B5]/60">
                    <span>MODE: {inv.mode}</span>
                    <span>SOURCES: {inv.sourcesCollectedCount}</span>
                    <span>EVIDENCE: {inv.evidenceCount}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Research Activity Chart + Saved Reports */}
        <div className="lg:col-span-5 space-y-6">
          <div className="lab-panel p-5 space-y-3">
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
              Source & Evidence Yield
            </h2>
            {chartData.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/65 py-10 text-center font-mono">
                Chart renders automatically once investigations run.
              </p>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#D8D2B5" fontSize={10} />
                    <YAxis stroke="#D8D2B5" fontSize={10} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101819',
                        borderColor: '#53D4DE',
                        color: '#EAE6D3',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="sources" name="Sources" fill="#53D4DE" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="evidence" name="Evidence Claims" fill="#A8D96C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lab-panel-parchment p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
                Saved Discoveries
              </h2>
              <Link to="/app/knowledge-archive" className="text-xs font-mono text-[#A8D96C] hover:underline">
                ARCHIVE →
              </Link>
            </div>
            {bookmarks.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/70">
                Bookmark completed investigations from the Research Lab or Knowledge Archive.
              </p>
            ) : (
              <ul className="space-y-2">
                {bookmarks.slice(0, 3).map((bm) => (
                  <li key={bm.id} className="rounded-lg border border-[#D8D2B5]/20 bg-[#101819]/75 p-2.5">
                    <Link
                      to={`/app/reports/${encodeURIComponent(bm.investigationId)}`}
                      className="flex items-center justify-between text-xs font-medium text-[#EAE6D3] hover:text-[#A8D96C]"
                    >
                      <span className="truncate">{bm.investigationTitle}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                    <p className="font-mono text-[10px] text-[#E8A64D] mt-0.5">{bm.collectionName}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Agent Activity Overview */}
      <div className="lab-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
            AI Research Unit Overview
          </h2>
          <Link to="/app/agent-control" className="text-xs font-mono text-[#53D4DE] hover:underline">
            AGENT CONTROL →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {agents.slice(0, 4).map((ag) => (
            <div key={ag.agentKey} className="rounded-lg border border-[#53D4DE]/20 bg-[#0D1415] p-3 flex items-center gap-3">
              <ScientistPortrait
                characterId={ag.agentKey as ScientistCharacterId}
                active={ag.status === 'ACTIVE'}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#EAE6D3] truncate">{ag.characterName}</p>
                <p className="font-mono text-[10px] text-[#53D4DE] truncate">{ag.agentName}</p>
                <p className="font-mono text-[10px] text-[#A8D96C] mt-0.5">{ag.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
