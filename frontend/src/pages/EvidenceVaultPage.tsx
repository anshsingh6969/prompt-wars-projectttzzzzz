import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Filter, GitCompare, Search } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { EvidenceClassification, EvidenceRecord } from '../types';
import { EvidenceClassificationBadge } from '../components/StatusBadge';

const CLASSIFICATIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'All Findings' },
  { value: 'SUPPORTING', label: 'Supporting' },
  { value: 'CONTRADICTING', label: 'Contradicting' },
  { value: 'MIXED', label: 'Mixed' },
  { value: 'INCONCLUSIVE', label: 'Inconclusive' },
  { value: 'NOT_RELEVANT', label: 'Not Relevant' },
];

export const EvidenceVaultPage: React.FC = () => {
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([]);
  const [classification, setClassification] = useState('');
  const [query, setQuery] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvidence = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getAllEvidence({
        classification: classification || undefined,
        q: query.trim() || undefined,
      });
      setEvidence(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch evidence vault.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvidence();
  }, [classification]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const comparedItems = useMemo(
    () => evidence.filter((e) => compareIds.includes(e.id)),
    [evidence, compareIds]
  );

  const counts = useMemo(() => {
    const map: Record<EvidenceClassification, number> = {
      SUPPORTING: 0,
      CONTRADICTING: 0,
      MIXED: 0,
      INCONCLUSIVE: 0,
      NOT_RELEVANT: 0,
    };
    evidence.forEach((item) => {
      map[item.classification] = (map[item.classification] || 0) + 1;
    });
    return map;
  }, [evidence]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">
          SCIENTIFIC EVIDENCE BOARD
        </p>
        <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">
          Evidence Vault
        </h1>
        <p className="text-sm text-[#D8D2B5]/80 mt-1">
          Source reliability is tracked independently from whether a finding supports or contradicts a hypothesis.
        </p>
      </div>

      {/* Classification Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(['SUPPORTING', 'CONTRADICTING', 'MIXED', 'INCONCLUSIVE', 'NOT_RELEVANT'] as EvidenceClassification[]).map(
          (cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setClassification(classification === cls ? '' : cls)}
              className={`lab-panel p-3 text-left transition-all ${
                classification === cls ? 'border-[#A8D96C] bg-[#19352F]/70' : ''
              }`}
            >
              <p className="font-mono text-[10px] text-[#D8D2B5]/70">{cls.replace('_', ' ')}</p>
              <p className="heading-condensed text-2xl font-bold text-[#EAE6D3] mt-1">{counts[cls]}</p>
            </button>
          )
        )}
      </div>

      {/* Search & Filter */}
      <div className="lab-panel p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#53D4DE] absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void loadEvidence()}
            placeholder="Search claims, passages, populations, interventions..."
            className="lab-input pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#D8D2B5]/70" />
          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value)}
            className="lab-input w-48"
            aria-label="Filter by evidence classification"
          >
            {CLASSIFICATIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => void loadEvidence()} className="btn-cyan">
            Search
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-3.5 text-sm text-red-200">{error}</div>
      )}

      {/* Side-by-Side Comparison Board */}
      {comparedItems.length > 0 && (
        <div className="lab-panel-parchment p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#E8A64D]">
              <GitCompare className="h-5 w-5" />
              <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
                Study Comparison Board ({comparedItems.length}/2)
              </h2>
            </div>
            <button type="button" onClick={() => setCompareIds([])} className="text-xs font-mono text-[#53D4DE] hover:underline">
              CLEAR COMPARISON
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {comparedItems.map((item) => (
              <div key={item.id} className="rounded-lg border border-[#D8D2B5]/25 bg-[#101819] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#53D4DE]">{item.studyType}</span>
                  <EvidenceClassificationBadge classification={item.classification} />
                </div>
                <p className="text-sm font-semibold text-[#EAE6D3]">{item.claim}</p>
                <p className="text-xs text-[#D8D2B5]/80">
                  <strong>Population:</strong> {item.population || 'Not explicitly reported'} ·{' '}
                  <strong>Sample:</strong> {item.sampleSize || 'Not reported'}
                </p>
                <p className="text-xs text-[#D8D2B5]/80">
                  <strong>Outcomes:</strong> {item.outcomes}
                </p>
                <p className="text-xs text-[#E8A64D]">
                  <strong>Reliability:</strong> {item.reliabilityNote}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Evidence Cards */}
      {loading ? (
        <div className="lab-panel p-8 text-center text-sm text-[#D8D2B5]/70">Loading evidence records...</div>
      ) : evidence.length === 0 ? (
        <div className="lab-panel p-8 text-center text-sm text-[#D8D2B5]/70">
          No evidence records match the current filter. Run an investigation in the Research Lab to populate verified findings.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {evidence.map((ev) => {
            const selected = compareIds.includes(ev.id);
            return (
              <div key={ev.id} className="lab-panel-parchment p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#53D4DE]">{ev.studyType}</span>
                    <EvidenceClassificationBadge classification={ev.classification} />
                  </div>
                  <h3 className="text-base font-semibold text-[#EAE6D3]">{ev.claim}</h3>

                  {ev.supportingPassage && (
                    <blockquote className="rounded bg-[#101819]/85 border-l-2 border-[#A8D96C] px-3 py-2 text-xs italic text-[#D8D2B5]/90">
                      “{ev.supportingPassage}”
                    </blockquote>
                  )}

                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-[#D8D2B5]/75">
                    <div>POPULATION: {ev.population || 'Unspecified'}</div>
                    <div>SAMPLE SIZE: {ev.sampleSize || 'Unspecified'}</div>
                    <div>EVIDENCE TYPE: {ev.isCausal ? 'Causal / Trial' : 'Observational'}</div>
                    <div>RELIABILITY: {ev.reliabilityNote}</div>
                  </div>

                  {ev.limitations && ev.limitations.length > 0 && (
                    <div className="text-xs text-[#E8A64D]/90">
                      <span className="font-semibold">Limitations:</span> {ev.limitations.join('; ')}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#D8D2B5]/15 flex items-center justify-between gap-3">
                  <a
                    href={ev.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#A8D96C] hover:underline truncate"
                  >
                    {ev.sourceTitle || ev.sourceUrl}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleCompare(ev.id)}
                    className={`rounded px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                      selected
                        ? 'border-[#E8A64D] bg-[#E8A64D]/20 text-[#E8A64D]'
                        : 'border-[#53D4DE]/30 text-[#53D4DE] hover:border-[#53D4DE]'
                    }`}
                  >
                    {selected ? 'Selected' : 'Compare'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
