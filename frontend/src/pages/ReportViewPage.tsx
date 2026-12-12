import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Download, ExternalLink, MessageSquare, Printer, Send } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { ConversationMessage, ResearchReport } from '../types';
import { EvidenceClassificationBadge } from '../components/StatusBadge';
import { ScientistPortrait } from '../components/ScientistIllustrations';

export const ReportViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [followUp, setFollowUp] = useState('');
  const [asking, setAsking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [rep, conv] = await Promise.all([
          apiClient.getInvestigationReport(id),
          apiClient.getConversation(id).catch(() => []),
        ]);
        setReport(rep);
        setMessages(conv);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load intelligence report.');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id]);

  const handleAskFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !followUp.trim()) return;
    const q = followUp.trim();
    setFollowUp('');
    setAsking(true);

    const optimisticUser: ConversationMessage = {
      id: `local-${Date.now()}`,
      role: 'USER',
      content: q,
      citations: [],
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const reply = await apiClient.askFollowUp(id, q);
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Follow-up conversation failed.');
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return <div className="lab-panel p-8 text-center text-sm text-[#D8D2B5]">Loading structured research report...</div>;
  }

  if (error || !report) {
    return (
      <div className="rounded-lg border border-red-400/50 bg-red-500/10 p-6 text-sm text-red-200">
        {error || 'Report not available for this investigation yet.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#A8D96C]">
            CITATION-LOCKED INTELLIGENCE REPORT
          </p>
          <h1 className="heading-condensed text-3xl font-extrabold uppercase text-[#EAE6D3]">{report.title}</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => window.print()} className="btn-cyan">
            <Printer className="h-4 w-4" />
            Print Layout
          </button>
          <a
            href={apiClient.getReportPdfUrl(report.investigationId)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-science"
          >
            <Download className="h-4 w-4" />
            Export PDF
          </a>
        </div>
      </div>

      {/* Report Document */}
      <article className="lab-panel-parchment print-report p-6 sm:p-8 space-y-6">
        <div className="border-b border-[#D8D2B5]/25 pb-4 space-y-2">
          <div className="flex flex-wrap gap-4 font-mono text-xs text-[#53D4DE]">
            <span>DATE: {report.researchDate}</span>
            <span>MODE: {report.mode}</span>
            <span>SOURCES SEARCHED: {report.sourcesSearchedCount}</span>
          </div>
          <p className="text-sm text-[#D8D2B5]">
            <strong>Research Question:</strong> {report.researchQuestion}
          </p>
          <p className="text-xs text-[#D8D2B5]/80">
            <strong>Methodology:</strong> {report.methodology}
          </p>
        </div>

        {/* Key Findings */}
        <section className="space-y-3">
          <h2 className="heading-condensed text-2xl font-bold uppercase text-[#A8D96C]">Key Findings</h2>
          {report.keyFindings.length === 0 ? (
            <p className="text-sm text-[#D8D2B5]/75">Insufficient verified findings extracted from retrieved sources.</p>
          ) : (
            <div className="space-y-2.5">
              {report.keyFindings.map((item, idx) => (
                <div key={idx} className="rounded-lg border border-[#D8D2B5]/20 bg-[#101819]/75 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <EvidenceClassificationBadge classification={item.classification} />
                    <span className="font-mono text-xs text-[#53D4DE]">
                      Citations: {item.citationIndices.map((c) => `[${c}]`).join(', ') || 'None'}
                    </span>
                  </div>
                  <p className="text-sm text-[#EAE6D3]">{item.statement}</p>
                  {item.supportingPassage && (
                    <p className="text-xs italic text-[#D8D2B5]/80">“{item.supportingPassage}”</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Supporting vs Contradicting */}
        <div className="grid md:grid-cols-2 gap-5">
          <section className="space-y-2">
            <h3 className="heading-condensed text-xl font-bold uppercase text-[#A8D96C]">Supporting Evidence</h3>
            {report.supportingEvidence.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/70">No supporting claims classified.</p>
            ) : (
              report.supportingEvidence.map((item, idx) => (
                <div key={idx} className="rounded border border-[#A8D96C]/25 bg-[#101819]/60 p-3 text-xs text-[#EAE6D3]">
                  {item.statement}{' '}
                  <span className="font-mono text-[#A8D96C]">
                    {item.citationIndices.map((c) => `[${c}]`).join('')}
                  </span>
                </div>
              ))
            )}
          </section>

          <section className="space-y-2">
            <h3 className="heading-condensed text-xl font-bold uppercase text-[#E8A64D]">Contradicting Evidence</h3>
            {report.contradictingEvidence.length === 0 ? (
              <p className="text-xs text-[#D8D2B5]/70">No direct contradicting claims classified.</p>
            ) : (
              report.contradictingEvidence.map((item, idx) => (
                <div key={idx} className="rounded border border-[#E8A64D]/30 bg-[#101819]/60 p-3 text-xs text-[#EAE6D3]">
                  {item.statement}{' '}
                  <span className="font-mono text-[#E8A64D]">
                    {item.citationIndices.map((c) => `[${c}]`).join('')}
                  </span>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Mixed / Inconclusive + Contradiction Analysis */}
        <section className="space-y-2">
          <h3 className="heading-condensed text-xl font-bold uppercase text-[#53D4DE]">
            Study Comparison & Contradiction Analysis
          </h3>
          <p className="text-sm text-[#D8D2B5]/90 leading-relaxed">{report.studyComparison}</p>
          {report.contradictions.map((c) => (
            <div key={c.id} className="rounded-lg border border-[#E8A64D]/35 bg-[#E8A64D]/10 p-3.5 space-y-1">
              <div className="flex items-center justify-between font-mono text-xs text-[#E8A64D]">
                <span>{c.topic}</span>
                <span>{c.conflictType}</span>
              </div>
              <p className="text-xs text-[#EAE6D3]">{c.explanation}</p>
            </div>
          ))}
        </section>

        {/* Limitations & Uncertainties */}
        <div className="grid md:grid-cols-2 gap-5">
          <section className="space-y-2">
            <h3 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">Limitations</h3>
            <ul className="list-disc pl-5 text-xs space-y-1 text-[#D8D2B5]/85">
              {report.limitations.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>
          <section className="space-y-2">
            <h3 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">Uncertainties</h3>
            <ul className="list-disc pl-5 text-xs space-y-1 text-[#D8D2B5]/85">
              {report.uncertainties.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Final Summary */}
        <section className="rounded-lg border border-[#A8D96C]/35 bg-[#19352F]/50 p-4 space-y-1.5">
          <h3 className="heading-condensed text-xl font-bold uppercase text-[#A8D96C]">
            Final Evidence-Based Summary
          </h3>
          <p className="text-sm leading-relaxed text-[#EAE6D3]">{report.finalSummary}</p>
        </section>

        {/* References */}
        <section className="space-y-2">
          <h3 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3]">
            References ({report.references.length})
          </h3>
          {report.references.length === 0 ? (
            <p className="text-xs text-[#E8A64D]">
              No verified references were retrieved for this investigation.
            </p>
          ) : (
            <ol className="space-y-2 text-xs">
              {report.references.map((ref) => (
                <li key={ref.index} className="flex items-start gap-2 text-[#D8D2B5]">
                  <span className="font-mono text-[#53D4DE]">[{ref.index}]</span>
                  <div>
                    <p className="font-medium text-[#EAE6D3]">{ref.title}</p>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#A8D96C] hover:underline break-all"
                    >
                      {ref.url}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <p className="text-[11px] font-mono text-[#E8A64D]/90 border-t border-[#D8D2B5]/20 pt-3">
          {report.disclaimer}
        </p>
      </article>

      {/* Conversational Research Assistant */}
      <section className="no-print lab-panel p-5 space-y-4">
        <div className="flex items-center gap-3">
          <ScientistPortrait characterId="conversational_research" active={asking} size="sm" />
          <div>
            <h2 className="heading-condensed text-xl font-bold uppercase text-[#EAE6D3] flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#53D4DE]" />
              Conversational Research Follow-Up (Nori-7)
            </h2>
            <p className="text-xs text-[#D8D2B5]/75">
              Grounded strictly in this investigation’s retrieved sources and report sections.
            </p>
          </div>
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="text-xs text-[#D8D2B5]/65">
              Ask a follow-up question about study sample sizes, contradictions, or limitations in this investigation.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-lg p-3.5 text-sm ${
                  m.role === 'USER'
                    ? 'bg-[#19352F]/80 border border-[#A8D96C]/30 ml-8'
                    : 'bg-[#0D1415] border border-[#53D4DE]/25 mr-8'
                }`}
              >
                <p className="font-mono text-[10px] text-[#53D4DE] mb-1">
                  {m.role === 'USER' ? 'RESEARCHER' : 'NORI-7 // EVIDENCE COMPANION'}
                </p>
                <p className="text-[#EAE6D3] whitespace-pre-wrap">{m.content}</p>
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.citations.map((c, idx) => (
                      <a
                        key={idx}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded border border-[#A8D96C]/40 px-2 py-0.5 font-mono text-[10px] text-[#A8D96C] hover:underline"
                      >
                        [{c.index}] {c.domain || c.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAskFollowUp} className="flex gap-2">
          <input
            type="text"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            placeholder="Ask about findings, population differences, or missing evidence..."
            className="lab-input flex-1"
          />
          <button type="submit" disabled={asking || !followUp.trim()} className="btn-science">
            <Send className="h-4 w-4" />
            {asking ? 'Analyzing...' : 'Ask'}
          </button>
        </form>
      </section>
    </div>
  );
};
