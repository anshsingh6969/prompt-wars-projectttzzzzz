import React, { useEffect, useState } from 'react';
import { Activity, AlertCircle, Cpu, Database, RefreshCw, Server, Terminal } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { ScienceConsoleStatus } from '../types';

export const ScienceConsolePage: React.FC = () => {
  const [status, setStatus] = useState<ScienceConsoleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConsole = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getScienceConsole();
      setStatus(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch Science Console telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConsole();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#E8A64D]">
            AUTHORIZED ADMINISTRATOR TELEMETRY
          </p>
          <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3] flex items-center gap-2">
            <Terminal className="h-7 w-7 text-[#E8A64D]" />
            Science Console
          </h1>
        </div>
        <button type="button" onClick={() => void loadConsole()} className="btn-cyan">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Poll Telemetry
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>
      )}

      {status && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lab-panel p-4">
              <p className="font-mono text-[11px] text-[#53D4DE] flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5" /> SPRING BOOT
              </p>
              <p className="mt-2 heading-condensed text-2xl font-bold text-[#A8D96C]">{status.springBootStatus}</p>
              <p className="font-mono text-[11px] text-[#D8D2B5]/70">Avg latency: {status.averageLatencyMs} ms</p>
            </div>
            <div className="lab-panel p-4">
              <p className="font-mono text-[11px] text-[#53D4DE] flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" /> PYTHON AI ENGINE
              </p>
              <p className="mt-2 heading-condensed text-2xl font-bold text-[#EAE6D3]">{status.pythonServiceStatus}</p>
              <p className="font-mono text-[11px] text-[#D8D2B5]/70">
                Queue: {status.queueDepth} · Workers: {status.activeWorkers}
              </p>
            </div>
            <div className="lab-panel p-4">
              <p className="font-mono text-[11px] text-[#53D4DE] flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5" /> DATA LAYER
              </p>
              <p className="mt-2 heading-condensed text-xl font-bold text-[#EAE6D3]">
                Mongo: {status.mongoStatus}
              </p>
              <p className="font-mono text-[11px] text-[#D8D2B5]/70">Redis: {status.redisStatus}</p>
            </div>
            <div className="lab-panel p-4">
              <p className="font-mono text-[11px] text-[#E8A64D] flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5" /> EXTERNAL PROVIDERS
              </p>
              <p className="mt-2 text-sm font-bold text-[#EAE6D3]">
                TinyFish: {status.tinyfishConfigured ? status.tinyfishConnectivity : 'UNCONFIGURED'}
              </p>
              <p className="font-mono text-[11px] text-[#D8D2B5]/70">
                LLM ({status.llmProvider}): {status.llmConfigured ? status.llmModel : 'UNCONFIGURED'}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <section className="lab-panel p-5 space-y-3">
              <h2 className="heading-condensed text-xl font-bold uppercase text-[#E8A64D] flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                Recent Service Failures
              </h2>
              {status.recentFailures.length === 0 ? (
                <p className="text-xs text-[#D8D2B5]/70">No recent operational failures reported.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {status.recentFailures.map((f, i) => (
                    <div key={i} className="rounded border border-red-400/25 bg-[#0D1415] p-3 text-xs">
                      <div className="flex justify-between font-mono text-[10px] text-red-300">
                        <span>{f.service}</span>
                        <span>{new Date(f.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="mt-1 text-[#EAE6D3]">{f.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lab-panel p-5 space-y-3">
              <h2 className="heading-condensed text-xl font-bold uppercase text-[#53D4DE]">
                Recent Security Events
              </h2>
              {status.recentSecurityEvents.length === 0 ? (
                <p className="text-xs text-[#D8D2B5]/70">No recent security events.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {status.recentSecurityEvents.map((ev) => (
                    <div key={ev.id} className="rounded border border-[#53D4DE]/20 bg-[#0D1415] p-3 text-xs">
                      <div className="flex justify-between font-mono text-[10px] text-[#53D4DE]">
                        <span>{ev.eventType}</span>
                        <span>{new Date(ev.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="mt-1 text-[#EAE6D3]">{ev.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
};
