import React from 'react';
import { InvestigationStatus } from '../types';

export type ReactorState =
  | 'STANDBY'
  | 'PLANNING'
  | 'RESEARCHING'
  | 'ANALYZING'
  | 'COMPLETED'
  | 'FAILED';

interface DiscoveryReactorProps {
  status?: InvestigationStatus | null;
  currentStage?: string;
  progressPercent?: number;
  sourcesCollected?: number;
  sourcesTarget?: number;
  title?: string;
}

export function mapInvestigationStatusToReactor(status?: InvestigationStatus | null): ReactorState {
  switch (status) {
    case 'QUEUED':
    case 'PLANNING':
      return 'PLANNING';
    case 'RESEARCHING':
      return 'RESEARCHING';
    case 'ANALYZING':
    case 'GENERATING_REPORT':
      return 'ANALYZING';
    case 'COMPLETED':
    case 'PARTIAL':
      return 'COMPLETED';
    case 'FAILED':
    case 'CANCELLED':
      return 'FAILED';
    default:
      return 'STANDBY';
  }
}

const STATE_CONFIG: Record<
  ReactorState,
  {
    label: string;
    ringColor: string;
    coreColor: string;
    glowClass: string;
    badgeClass: string;
    description: string;
  }
> = {
  STANDBY: {
    label: 'STANDBY // AMBIENT CORE',
    ringColor: '#53D4DE',
    coreColor: '#19352F',
    glowClass: 'shadow-[0_0_28px_rgba(83,212,222,0.16)]',
    badgeClass: 'border-[#53D4DE]/40 text-[#53D4DE] bg-[#53D4DE]/10',
    description: 'Awaiting active medical research investigation.',
  },
  PLANNING: {
    label: 'PLANNING // STRATEGY MATRIX',
    ringColor: '#53D4DE',
    coreColor: '#22473F',
    glowClass: 'shadow-[0_0_38px_rgba(83,212,222,0.35)]',
    badgeClass: 'border-[#53D4DE] text-[#53D4DE] bg-[#53D4DE]/15',
    description: 'Decomposing scientific concepts and source targets.',
  },
  RESEARCHING: {
    label: 'RESEARCHING // TINYFISH LIVE',
    ringColor: '#A8D96C',
    coreColor: '#265339',
    glowClass: 'shadow-[0_0_46px_rgba(168,217,108,0.4)]',
    badgeClass: 'border-[#A8D96C] text-[#A8D96C] bg-[#A8D96C]/15',
    description: 'Collecting verified external scientific passages.',
  },
  ANALYZING: {
    label: 'ANALYZING // CONTRADICTION AUDIT',
    ringColor: '#E8A64D',
    coreColor: '#3B3520',
    glowClass: 'shadow-[0_0_46px_rgba(232,166,77,0.38)]',
    badgeClass: 'border-[#E8A64D] text-[#E8A64D] bg-[#E8A64D]/15',
    description: 'Evaluating study methodology, limitations, and conflicts.',
  },
  COMPLETED: {
    label: 'DISCOVERY LOCKED // VERIFIED',
    ringColor: '#A8D96C',
    coreColor: '#2A5934',
    glowClass: 'shadow-[0_0_38px_rgba(168,217,108,0.35)]',
    badgeClass: 'border-[#A8D96C] text-[#A8D96C] bg-[#A8D96C]/20',
    description: 'Evidence-linked research synthesis ready for review.',
  },
  FAILED: {
    label: 'FAULT CONTAINED // REVIEW LOGS',
    ringColor: '#E8A64D',
    coreColor: '#3A1F1F',
    glowClass: 'shadow-[0_0_24px_rgba(232,166,77,0.22)]',
    badgeClass: 'border-red-400/60 text-red-300 bg-red-500/15',
    description: 'Investigation halted or interrupted; partial data preserved if available.',
  },
};

export const DiscoveryReactor: React.FC<DiscoveryReactorProps> = ({
  status,
  currentStage,
  progressPercent = 0,
  sourcesCollected = 0,
  sourcesTarget = 0,
  title,
}) => {
  const reactorState = mapInvestigationStatusToReactor(status);
  const cfg = STATE_CONFIG[reactorState];
  const isRunning = reactorState === 'PLANNING' || reactorState === 'RESEARCHING' || reactorState === 'ANALYZING';

  return (
    <div
      className={`lab-panel relative overflow-hidden p-6 transition-all duration-500 ${cfg.glowClass}`}
      data-testid="discovery-reactor"
      data-reactor-state={reactorState}
    >
      <div className="flex flex-col md:flex-row items-center gap-6">
        {/* Animated Reactor Core Visual */}
        <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <defs>
              <radialGradient id="reactor-core-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={cfg.ringColor} stopOpacity="0.85" />
                <stop offset="60%" stopColor={cfg.coreColor} stopOpacity="0.9" />
                <stop offset="100%" stopColor="#101819" stopOpacity="1" />
              </radialGradient>
            </defs>

            {/* Outer Blueprint Ring */}
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke={cfg.ringColor}
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              className={isRunning ? 'origin-center animate-reactor-spin' : ''}
            />

            {/* Middle Energy Ring */}
            <circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke={cfg.ringColor}
              strokeOpacity={isRunning ? 0.85 : 0.45}
              strokeWidth="3"
              strokeDasharray="34 12 10 12"
              className={
                reactorState === 'RESEARCHING'
                  ? 'origin-center animate-reactor-spin-fast'
                  : isRunning
                  ? 'origin-center animate-reactor-spin-reverse'
                  : ''
              }
            />

            {/* Source Indicator Nodes around the ring */}
            {Array.from({ length: 8 }).map((_, idx) => {
              const angle = (idx * 45 * Math.PI) / 180;
              const cx = 100 + Math.cos(angle) * 72;
              const cy = 100 + Math.sin(angle) * 72;
              const lit = idx < sourcesCollected || reactorState === 'COMPLETED';
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={lit ? 4.5 : 3}
                  fill={lit ? '#A8D96C' : '#19352F'}
                  stroke={cfg.ringColor}
                  strokeWidth="1.2"
                />
              );
            })}

            {/* Core Sphere */}
            <circle
              cx="100"
              cy="100"
              r="44"
              fill="url(#reactor-core-grad)"
              stroke={cfg.ringColor}
              strokeWidth="2"
              className={isRunning || reactorState === 'STANDBY' ? 'origin-center animate-reactor-pulse' : ''}
            />

            {/* Inner Hex Scientific Emblem */}
            <polygon
              points="100,68 127,84 127,116 100,132 73,116 73,84"
              fill="none"
              stroke="#EAE6D3"
              strokeOpacity="0.6"
              strokeWidth="1.4"
            />
            <text
              x="100"
              y="98"
              textAnchor="middle"
              fill="#EAE6D3"
              fontSize="16"
              fontFamily="monospace"
              fontWeight="bold"
            >
              {isRunning ? `${progressPercent}%` : reactorState === 'COMPLETED' ? '100%' : 'IDLE'}
            </text>
            <text x="100" y="114" textAnchor="middle" fill="#D8D2B5" fontSize="8" fontFamily="monospace">
              {status || 'STANDBY'}
            </text>
          </svg>
        </div>

        {/* Telemetry Readout */}
        <div className="flex-1 space-y-3 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs ${cfg.badgeClass}`}>
              <span className={`h-2 w-2 rounded-full ${isRunning ? 'animate-ping bg-current' : 'bg-current'}`} />
              {cfg.label}
            </span>
            {sourcesTarget > 0 && (
              <span className="rounded-full border border-[#53D4DE]/25 bg-[#101819] px-3 py-1 font-mono text-xs text-[#D8D2B5]">
                Sources: {sourcesCollected}/{sourcesTarget}
              </span>
            )}
          </div>

          <div>
            <h3 className="heading-condensed text-2xl font-bold uppercase tracking-wide text-[#EAE6D3]">
              {title ? title : 'Discovery Reactor Core'}
            </h3>
            <p className="mt-1 text-sm text-[#D8D2B5]/85">
              {currentStage || cfg.description}
            </p>
          </div>

          {/* Real Progress Track */}
          <div className="space-y-1.5">
            <div className="flex justify-between font-mono text-xs text-[#D8D2B5]/70">
              <span>PIPELINE TELEMETRY</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#0D1415] border border-[#53D4DE]/20">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(reactorState === 'STANDBY' ? 8 : progressPercent, 4)}%`,
                  backgroundColor: cfg.ringColor,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
