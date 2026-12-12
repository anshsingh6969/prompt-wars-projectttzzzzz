import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Compass,
  FlaskConical,
  GitCompare,
  Lock,
  SearchCheck,
  Sparkles,
} from 'lucide-react';
import { ChiefScientistHeroIllustration, ScientistPortrait } from '../components/ScientistIllustrations';
import { MedicalDisclaimerBanner } from '../components/MedicalDisclaimerBanner';
import { useAuth } from '../contexts/AuthContext';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Query & Strategy Blueprint',
    desc: 'Decomposes biomedical questions into clinical populations, interventions, comparators, and credible domain targets.',
    icon: Compass,
    accent: 'text-[#53D4DE]',
  },
  {
    step: '02',
    title: 'Live TinyFish Web Retrieval',
    desc: 'Dispatches autonomous browser agents to PubMed, NIH, WHO, CDC, and peer-reviewed pages with strict URL preservation.',
    icon: SearchCheck,
    accent: 'text-[#A8D96C]',
  },
  {
    step: '03',
    title: 'Evidence & Contradiction Audit',
    desc: 'Separates study facts from interpretation, classifies findings, and highlights methodological or population conflicts.',
    icon: GitCompare,
    accent: 'text-[#E8A64D]',
  },
  {
    step: '04',
    title: 'Citation-Locked Report & Chat',
    desc: 'Generates structured laboratory reports, ReportLab PDFs, and grounded follow-up Q&A tied exclusively to retrieved passages.',
    icon: BookOpen,
    accent: 'text-[#A8D96C]',
  },
];

const CHARACTER_SHOWCASE = [
  { id: 'query_understanding' as const, name: 'Dr. Renji Kurosawa', role: 'Chief Scientist // Orchestration' },
  { id: 'web_research' as const, name: 'Kaito Vance', role: 'Field Researcher // TinyFish Web Agent' },
  { id: 'evidence_analysis' as const, name: 'Dr. Mei Lin', role: 'Evidence Analyst // Study Critique' },
  { id: 'contradiction_detection' as const, name: 'Sora Lindqvist', role: 'Critical Thinker // Contradiction Audit' },
  { id: 'intelligence_report' as const, name: 'Hana Moreau', role: 'Research Archivist // Report Synthesis' },
  { id: 'conversational_research' as const, name: 'Nori-7', role: 'Science Companion // Grounded Q&A' },
];

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen lab-blueprint-bg text-[#EAE6D3]">
      {/* Top Bar */}
      <header className="border-b border-[#53D4DE]/20 bg-[#101819]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-[#19352F] border border-[#A8D96C]/60 flex items-center justify-center">
              <Atom className="h-5 w-5 text-[#A8D96C]" />
            </div>
            <div>
              <span className="heading-condensed text-xl font-extrabold tracking-wider text-[#EAE6D3]">MEDISCOPE AI</span>
              <span className="ml-2 hidden sm:inline-block rounded border border-[#53D4DE]/35 bg-[#53D4DE]/10 px-2 py-0.5 font-mono text-[10px] text-[#53D4DE]">
                SCIENCE KINGDOM EDITION
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/app/command-center" className="btn-science">
                Enter Command Center
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/auth?mode=login" className="btn-cyan">
                  Sign In
                </Link>
                <Link to="/auth?mode=register" className="btn-science">
                  Enter Laboratory
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A8D96C]/40 bg-[#19352F]/80 px-3.5 py-1.5 font-mono text-xs text-[#A8D96C]">
              <Sparkles className="h-3.5 w-3.5" />
              REAL WEB RESEARCH + CONTRADICTION DETECTION
            </div>

            <h1 className="heading-condensed text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight leading-[1.03] text-[#EAE6D3]">
              Rebuilding Medical Knowledge,{' '}
              <span className="text-[#A8D96C]">One Discovery</span> at a Time.
            </h1>

            <p className="text-base sm:text-lg text-[#D8D2B5]/90 leading-relaxed max-w-xl">
              MEDISCOPE AI is an autonomous biomedical research laboratory. Instead of guessing from static model weights, it dispatches real TinyFish web agents to gather primary sources, audits study designs for contradictions, and builds verifiable citation-linked intelligence reports.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link to={user ? '/app/research-lab' : '/auth?mode=register'} className="btn-science px-6 py-3 text-base">
                <FlaskConical className="h-5 w-5" />
                Launch Research Lab
              </Link>
              <a href="#workflow" className="btn-cyan px-6 py-3 text-base">
                Inspect Architecture
              </a>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3">
              <div className="lab-panel p-3">
                <p className="font-mono text-[11px] text-[#53D4DE]">RETRIEVAL</p>
                <p className="heading-condensed text-xl font-bold text-[#EAE6D3]">TinyFish SSE</p>
                <p className="text-xs text-[#D8D2B5]/70">Live external extraction</p>
              </div>
              <div className="lab-panel p-3">
                <p className="font-mono text-[11px] text-[#A8D96C]">ANALYSIS</p>
                <p className="heading-condensed text-xl font-bold text-[#EAE6D3]">7-Agent Core</p>
                <p className="text-xs text-[#D8D2B5]/70">Evidence & conflicts</p>
              </div>
              <div className="lab-panel p-3">
                <p className="font-mono text-[11px] text-[#E8A64D]">SECURITY</p>
                <p className="heading-condensed text-xl font-bold text-[#EAE6D3]">Zero-Trust</p>
                <p className="text-xs text-[#D8D2B5]/70">Owner-isolated records</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative">
              <div className="animate-float-subtle">
                <ChiefScientistHeroIllustration />
              </div>
              <div className="mt-3 flex items-center justify-between px-2 font-mono text-xs text-[#D8D2B5]/70">
                <span>CHIEF SCIENTIST // RESEARCH ORCHESTRATION UNIT</span>
                <span className="text-[#A8D96C]">STATUS: READY</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="border-t border-[#53D4DE]/15 bg-[#0D1415]/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#53D4DE]">SCIENTIFIC PIPELINE</p>
            <h2 className="heading-condensed mt-1 text-3xl sm:text-4xl font-bold uppercase text-[#EAE6D3]">
              From Research Question to Source-Locked Evidence
            </h2>
            <p className="mt-2 text-sm text-[#D8D2B5]/80">
              Every investigation progresses asynchronously through Redis-queued Celery pipelines, streaming live telemetry back to the Discovery Reactor via Server-Sent Events.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="lab-panel p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#D8D2B5]/60">STAGE {item.step}</span>
                    <Icon className={`h-5 w-5 ${item.accent}`} />
                  </div>
                  <div>
                    <h3 className="heading-condensed text-xl font-bold text-[#EAE6D3]">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#D8D2B5]/80">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Science Kingdom Research Team */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#A8D96C]">ORIGINAL RESEARCH PERSONAS</p>
            <h2 className="heading-condensed mt-1 text-3xl font-bold uppercase text-[#EAE6D3]">
              The Science Kingdom Intelligence Unit
            </h2>
          </div>
          <p className="font-note text-lg text-[#D8D2B5]/80">
            * Stylized AI pipeline roles — not human clinicians.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHARACTER_SHOWCASE.map((char) => (
            <div key={char.id} className="lab-panel-parchment p-4 flex items-center gap-4">
              <ScientistPortrait characterId={char.id} size="md" />
              <div className="min-w-0">
                <h3 className="heading-condensed text-lg font-bold text-[#EAE6D3]">{char.name}</h3>
                <p className="font-mono text-xs text-[#53D4DE] truncate">{char.role}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 space-y-4">
          <MedicalDisclaimerBanner />
          <div className="flex items-center justify-between text-xs text-[#D8D2B5]/60 font-mono">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[#53D4DE]" />
              HttpOnly Session Cookies · Argon2id / BCrypt · SSRF Guarded
            </span>
            <span>MEDISCOPE AI // SCIENCE KINGDOM EDITION</span>
          </div>
        </div>
      </section>
    </div>
  );
};
