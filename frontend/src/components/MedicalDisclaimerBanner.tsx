import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const MedicalDisclaimerBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div
    className={`rounded-lg border border-[#E8A64D]/35 bg-[#E8A64D]/10 text-[#EAE6D3] ${
      compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
    } flex items-start gap-2.5`}
    role="note"
    aria-label="Medical research disclaimer"
  >
    <ShieldAlert className="h-4 w-4 shrink-0 text-[#E8A64D] mt-0.5" />
    <p className="leading-relaxed text-[#D8D2B5]">
      <strong className="text-[#E8A64D]">Scientific Research Only:</strong> MEDISCOPE AI synthesizes publicly available biomedical literature for general research intelligence. It does not diagnose conditions, prescribe treatments, store patient records, or replace licensed clinical advice.
    </p>
  </div>
);
