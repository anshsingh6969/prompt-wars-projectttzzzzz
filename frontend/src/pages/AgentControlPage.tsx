import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { AgentRoleStatus } from '../types';
import { ScientistCharacterId, ScientistPortrait } from '../components/ScientistIllustrations';

export const AgentControlPage: React.FC = () => {
  const [agents, setAgents] = useState<AgentRoleStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAgents = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getAgentStatuses();
      setAgents(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAgents();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">
            7-STAGE INTELLIGENCE ARCHITECTURE
          </p>
          <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
            Agent Control
          </h1>
        </div>
        <button type="button" onClick={() => void loadAgents()} className="btn-cyan">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh States
        </button>
      </div>

      <div className="rounded-lg border border-[#53D4DE]/30 bg-[#19352F]/50 px-4 py-3 text-xs text-[#D8D2B5] flex items-center gap-2.5">
        <ShieldAlert className="h-4 w-4 text-[#53D4DE] shrink-0" />
        <span>
          These seven Science Kingdom personas represent automated AI research pipeline modules. They are software agents, not human clinicians or licensed medical experts.
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {agents.map((ag) => (
          <div key={ag.agentKey} className="lab-panel-parchment p-5 flex gap-4">
            <ScientistPortrait
              characterId={ag.agentKey as ScientistCharacterId}
              active={ag.status === 'ACTIVE'}
              size="lg"
              className="shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
                    {ag.characterName}
                  </h2>
                  <p className="font-mono text-xs text-[#53D4DE]">
                    {ag.agentName} · {ag.characterTitle}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                    ag.status === 'ACTIVE'
                      ? 'border-[#A8D96C] bg-[#A8D96C]/20 text-[#A8D96C]'
                      : ag.status === 'ERROR'
                      ? 'border-red-400 bg-red-500/20 text-red-300'
                      : 'border-[#53D4DE]/35 bg-[#101819] text-[#D8D2B5]'
                  }`}
                >
                  {ag.status}
                </span>
              </div>

              <ul className="list-disc pl-4 text-xs text-[#D8D2B5]/85 space-y-0.5">
                {ag.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>

              <div className="pt-2 border-t border-[#D8D2B5]/15 font-mono text-[11px] text-[#D8D2B5]/65 space-y-0.5">
                <div>LAST SUMMARY: {ag.lastSummary || 'Standby'}</div>
                {ag.currentInvestigationId && <div>INVESTIGATION: {ag.currentInvestigationId}</div>}
                {ag.errorMessage && <div className="text-red-300">ERROR: {ag.errorMessage}</div>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
