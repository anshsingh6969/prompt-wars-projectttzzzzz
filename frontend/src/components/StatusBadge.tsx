import React from 'react';
import { EvidenceClassification, ExtractionStatus, InvestigationStatus } from '../types';

export const InvestigationStatusBadge: React.FC<{ status: InvestigationStatus }> = ({ status }) => {
  const styles: Record<InvestigationStatus, string> = {
    QUEUED: 'border-[#53D4DE]/40 bg-[#53D4DE]/10 text-[#53D4DE]',
    PLANNING: 'border-[#53D4DE]/60 bg-[#53D4DE]/15 text-[#7CE4EC]',
    RESEARCHING: 'border-[#A8D96C]/60 bg-[#A8D96C]/15 text-[#A8D96C]',
    ANALYZING: 'border-[#E8A64D]/60 bg-[#E8A64D]/15 text-[#F4BE72]',
    GENERATING_REPORT: 'border-[#A8D96C]/60 bg-[#A8D96C]/15 text-[#BCE884]',
    COMPLETED: 'border-[#A8D96C] bg-[#A8D96C]/20 text-[#A8D96C]',
    PARTIAL: 'border-[#E8A64D] bg-[#E8A64D]/20 text-[#E8A64D]',
    FAILED: 'border-red-400/60 bg-red-500/15 text-red-300',
    CANCELLED: 'border-[#D8D2B5]/40 bg-[#D8D2B5]/10 text-[#D8D2B5]',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${styles[status]}`}>
      {status}
    </span>
  );
};

export const EvidenceClassificationBadge: React.FC<{ classification: EvidenceClassification }> = ({ classification }) => {
  const styles: Record<EvidenceClassification, string> = {
    SUPPORTING: 'border-[#A8D96C]/60 bg-[#A8D96C]/15 text-[#A8D96C]',
    CONTRADICTING: 'border-[#E8A64D]/70 bg-[#E8A64D]/20 text-[#F4BE72]',
    MIXED: 'border-[#53D4DE]/60 bg-[#53D4DE]/15 text-[#7CE4EC]',
    INCONCLUSIVE: 'border-[#D8D2B5]/40 bg-[#D8D2B5]/10 text-[#D8D2B5]',
    NOT_RELEVANT: 'border-slate-500/40 bg-slate-500/10 text-slate-300',
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${styles[classification]}`}>
      {classification.replace('_', ' ')}
    </span>
  );
};

export const ExtractionStatusBadge: React.FC<{ status: ExtractionStatus }> = ({ status }) => {
  const styles: Record<ExtractionStatus, string> = {
    SUCCESS: 'text-[#A8D96C] border-[#A8D96C]/40 bg-[#A8D96C]/10',
    PARTIAL: 'text-[#E8A64D] border-[#E8A64D]/40 bg-[#E8A64D]/10',
    FAILED: 'text-red-300 border-red-400/40 bg-red-500/10',
    TIMEOUT: 'text-[#E8A64D] border-[#E8A64D]/40 bg-[#E8A64D]/10',
    BLOCKED: 'text-red-300 border-red-400/40 bg-red-500/10',
  };
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] ${styles[status]}`}>
      {status}
    </span>
  );
};
