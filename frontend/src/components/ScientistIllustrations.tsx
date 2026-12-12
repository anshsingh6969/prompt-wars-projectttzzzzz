import React from 'react';

export type ScientistCharacterId =
  | 'query_understanding'
  | 'research_planning'
  | 'web_research'
  | 'evidence_analysis'
  | 'contradiction_detection'
  | 'intelligence_report'
  | 'conversational_research';

interface PortraitProps {
  characterId: ScientistCharacterId;
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const CHARACTER_PALETTES: Record<
  ScientistCharacterId,
  { accent: string; hair: string; coat: string; badge: string; label: string }
> = {
  query_understanding: {
    accent: '#A8D96C',
    hair: '#2B3A35',
    coat: '#D8D2B5',
    badge: 'Q-01',
    label: 'Chief Scientist',
  },
  research_planning: {
    accent: '#53D4DE',
    hair: '#1D2C3A',
    coat: '#C9D6D4',
    badge: 'P-02',
    label: 'Strategy Architect',
  },
  web_research: {
    accent: '#E8A64D',
    hair: '#3A2A1E',
    coat: '#26443D',
    badge: 'F-03',
    label: 'Field Researcher',
  },
  evidence_analysis: {
    accent: '#53D4DE',
    hair: '#222831',
    coat: '#EAE6D3',
    badge: 'E-04',
    label: 'Evidence Analyst',
  },
  contradiction_detection: {
    accent: '#E8A64D',
    hair: '#3B4248',
    coat: '#19352F',
    badge: 'C-05',
    label: 'Critical Thinker',
  },
  intelligence_report: {
    accent: '#A8D96C',
    hair: '#2F2622',
    coat: '#D8D2B5',
    badge: 'R-06',
    label: 'Research Archivist',
  },
  conversational_research: {
    accent: '#53D4DE',
    hair: '#203E42',
    coat: '#1C2B2E',
    badge: 'S-07',
    label: 'Science Companion',
  },
};

export const ScientistPortrait: React.FC<PortraitProps> = ({
  characterId,
  active = false,
  size = 'md',
  className = '',
}) => {
  const palette = CHARACTER_PALETTES[characterId];
  const dims = size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-28 h-28' : 'w-20 h-20';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl border ${
        active
          ? 'border-[#53D4DE] shadow-[0_0_20px_rgba(83,212,222,0.3)]'
          : 'border-[#53D4DE]/25'
      } bg-[#0D1415] overflow-hidden select-none ${dims} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full" role="img" aria-label={palette.label}>
        <defs>
          <radialGradient id={`bg-${characterId}`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor={palette.accent} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#101819" stopOpacity="1" />
          </radialGradient>
          <linearGradient id={`coat-${characterId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.coat} />
            <stop offset="100%" stopColor="#19352F" />
          </linearGradient>
        </defs>

        {/* Background blueprint halo */}
        <rect width="120" height="120" fill={`url(#bg-${characterId})`} />
        <circle
          cx="60"
          cy="56"
          r="46"
          fill="none"
          stroke={palette.accent}
          strokeWidth="0.8"
          strokeDasharray="4 4"
          opacity={active ? 0.85 : 0.35}
        />

        {/* Lab coat shoulders */}
        <path
          d="M20 120 C22 90, 38 82, 60 82 C82 82, 98 90, 100 120 Z"
          fill={`url(#coat-${characterId})`}
          stroke="#101819"
          strokeWidth="2"
        />
        {/* Collar & inner shirt */}
        <path d="M46 82 L60 105 L74 82 Z" fill="#101819" />
        <path d="M44 82 L53 102 L42 104 Z" fill={palette.accent} opacity="0.85" />
        <path d="M76 82 L67 102 L78 104 Z" fill={palette.accent} opacity="0.85" />

        {/* Neck */}
        <rect x="53" y="69" width="14" height="16" rx="5" fill="#E9C7AE" />
        <path d="M53 75 Q60 80 67 75 L67 69 L53 69 Z" fill="#D2AC92" />

        {/* Character-specific back hair */}
        {characterId === 'evidence_analysis' && (
          <path d="M31 44 C26 70, 29 90, 36 96 L84 96 C91 90, 94 70, 89 44 Z" fill={palette.hair} />
        )}
        {characterId === 'intelligence_report' && (
          <path d="M34 46 C30 68, 34 86, 42 90 L78 90 C86 86, 90 68, 86 46 Z" fill={palette.hair} />
        )}

        {/* Anime Face */}
        <path
          d="M38 42 C38 25, 82 25, 82 42 C82 58, 74 72, 60 75 C46 72, 38 58, 38 42 Z"
          fill="#F2D4BE"
          stroke="#2A1E17"
          strokeWidth="1.6"
        />

        {/* Anime Eyes */}
        <g>
          <path d="M44 48 Q49 44 54 48" fill="none" stroke="#101819" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M66 48 Q71 44 76 48" fill="none" stroke="#101819" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="49" cy="51" rx="3.4" ry="3.8" fill="#101819" />
          <ellipse cx="71" cy="51" rx="3.4" ry="3.8" fill="#101819" />
          <circle cx="49" cy="51" r="2.1" fill={palette.accent} />
          <circle cx="71" cy="51" r="2.1" fill={palette.accent} />
          <circle cx="47.8" cy="49.5" r="1.1" fill="#FFFFFF" />
          <circle cx="69.8" cy="49.5" r="1.1" fill="#FFFFFF" />
        </g>

        {/* Eyebrows & Expression */}
        {characterId === 'contradiction_detection' ? (
          <>
            <path d="M43 43 L54 45" stroke="#101819" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M77 43 L66 45" stroke="#101819" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M55 64 Q60 63 65 64" fill="none" stroke="#8E5A47" strokeWidth="1.6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M43 43 Q49 41 54 43" fill="none" stroke="#101819" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M66 43 Q71 41 77 43" fill="none" stroke="#101819" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M55 63 Q60 67 65 63" fill="none" stroke="#8E5A47" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}

        {/* Character-specific Glasses / Goggles / Visor */}
        {characterId === 'research_planning' && (
          <g stroke="#53D4DE" strokeWidth="1.5" fill="rgba(83,212,222,0.12)">
            <rect x="42" y="45" width="14" height="10" rx="2" />
            <rect x="64" y="45" width="14" height="10" rx="2" />
            <line x1="56" y1="50" x2="64" y2="50" />
          </g>
        )}
        {characterId === 'evidence_analysis' && (
          <g stroke="#D8D2B5" strokeWidth="1.4" fill="rgba(168,217,108,0.1)">
            <circle cx="49" cy="50" r="6.5" />
            <circle cx="71" cy="50" r="6.5" />
            <line x1="55.5" y1="50" x2="64.5" y2="50" />
          </g>
        )}
        {characterId === 'web_research' && (
          /* Forehead field-scout goggles */
          <g>
            <rect x="38" y="26" width="44" height="11" rx="4" fill="#19352F" stroke="#E8A64D" strokeWidth="1.5" />
            <circle cx="49" cy="31.5" r="4" fill="#53D4DE" opacity="0.85" />
            <circle cx="71" cy="31.5" r="4" fill="#53D4DE" opacity="0.85" />
          </g>
        )}
        {characterId === 'conversational_research' && (
          /* Cyber-earpiece comms link */
          <g>
            <rect x="33" y="46" width="5" height="11" rx="2" fill="#53D4DE" />
            <path d="M36 56 Q44 65 53 64" fill="none" stroke="#53D4DE" strokeWidth="1.3" />
          </g>
        )}

        {/* Front Hair Silhouette (original Science Kingdom designs) */}
        {characterId === 'query_understanding' && (
          <path
            d="M34 45 C32 22, 52 14, 64 16 C78 16, 89 26, 86 46 C82 34, 74 30, 67 37 C63 29, 53 31, 48 39 C44 33, 38 37, 34 45 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'research_planning' && (
          <path
            d="M35 44 C35 20, 58 16, 72 20 C85 24, 86 38, 84 46 C77 33, 66 28, 54 35 C46 31, 40 36, 35 44 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'web_research' && (
          <path
            d="M35 42 C33 20, 55 15, 70 18 C84 21, 86 34, 85 43 C77 35, 65 34, 57 38 C49 34, 41 37, 35 42 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'evidence_analysis' && (
          <path
            d="M35 46 C34 21, 56 16, 70 18 C84 21, 86 36, 85 47 C79 34, 70 30, 60 35 C50 30, 41 34, 35 46 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'contradiction_detection' && (
          <path
            d="M34 46 C33 20, 50 15, 62 17 C79 18, 87 28, 86 45 C78 32, 68 38, 58 30 C49 39, 41 36, 34 46 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'intelligence_report' && (
          <path
            d="M35 46 C35 22, 54 16, 68 18 C82 20, 86 34, 85 46 C78 34, 67 28, 59 35 C51 28, 42 33, 35 46 Z"
            fill={palette.hair}
          />
        )}
        {characterId === 'conversational_research' && (
          <path
            d="M35 45 C35 20, 56 15, 71 19 C83 23, 86 34, 85 45 C76 32, 63 32, 54 37 C46 32, 40 36, 35 45 Z"
            fill={palette.hair}
          />
        )}

        {/* Lab Badge Tag */}
        <rect x="6" y="6" width="28" height="14" rx="3" fill="#101819" stroke={palette.accent} strokeWidth="0.9" opacity="0.9" />
        <text x="20" y="16" textAnchor="middle" fill={palette.accent} fontSize="8" fontFamily="monospace" fontWeight="bold">
          {palette.badge}
        </text>
      </svg>

      {active && (
        <span className="absolute bottom-1.5 right-1.5 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#53D4DE] opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#A8D96C]" />
        </span>
      )}
    </div>
  );
};

export const ChiefScientistHeroIllustration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 640 460"
    className={`w-full h-auto drop-shadow-[0_18px_40px_rgba(0,0,0,0.6)] ${className}`}
    role="img"
    aria-label="Chief Scientist in the MEDISCOPE Science Kingdom Laboratory"
  >
    <defs>
      <radialGradient id="hero-glow" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stopColor="#53D4DE" stopOpacity="0.25" />
        <stop offset="55%" stopColor="#A8D96C" stopOpacity="0.1" />
        <stop offset="100%" stopColor="#101819" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="lab-glass" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#53D4DE" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#19352F" stopOpacity="0.85" />
      </linearGradient>
      <linearGradient id="coat-hero" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#EAE6D3" />
        <stop offset="65%" stopColor="#D8D2B5" />
        <stop offset="100%" stopColor="#8E967E" />
      </linearGradient>
    </defs>

    {/* Ambient Reactor Glow */}
    <circle cx="320" cy="220" r="210" fill="url(#hero-glow)" />

    {/* Background Blueprint Frame & Orbital Formula Rings */}
    <rect x="24" y="24" width="592" height="412" rx="20" fill="#101819" fillOpacity="0.65" stroke="#53D4DE" strokeOpacity="0.25" />
    <circle cx="320" cy="225" r="165" fill="none" stroke="#53D4DE" strokeWidth="1" strokeDasharray="6 8" opacity="0.4" />
    <circle cx="320" cy="225" r="135" fill="none" stroke="#A8D96C" strokeWidth="1.2" strokeDasharray="16 6 4 6" opacity="0.5" />

    {/* Laboratory Glassware & Beakers (Left & Right) */}
    <g opacity="0.9">
      {/* Left Erlenmeyer Flask */}
      <path d="M90 365 L112 315 L112 285 L128 285 L128 315 L150 365 Z" fill="url(#lab-glass)" stroke="#53D4DE" strokeWidth="1.6" />
      <path d="M96 362 L106 340 L134 340 L144 362 Z" fill="#A8D96C" fillOpacity="0.6" />
      <circle cx="116" cy="330" r="3" fill="#BCE884" />
      <circle cx="124" cy="322" r="2" fill="#53D4DE" />

      {/* Right Molecular Column */}
      <rect x="495" y="255" width="36" height="110" rx="18" fill="url(#lab-glass)" stroke="#53D4DE" strokeWidth="1.6" />
      <path d="M503 285 Q513 295 523 285 Q513 305 503 315 Q513 325 523 315" fill="none" stroke="#A8D96C" strokeWidth="2" />
      <circle cx="513" cy="272" r="4" fill="#E8A64D" />
    </g>

    {/* Handwritten Blueprint Annotations */}
    <g fill="#D8D2B5" opacity="0.55" fontFamily="monospace" fontSize="11">
      <text x="52" y="62">EXP-01 // EVIDENCE SYNTHESIS</text>
      <text x="430" y="62">TINYFISH-SSE :: LIVE</text>
      <text x="52" y="405">H0: CONTRADICTION AUDIT</text>
      <text x="442" y="405">CITATIONS VERIFIED</text>
    </g>

    {/* Chief Scientist Figure (Original Science Kingdom Design) */}
    {/* Flowing Lab Coat */}
    <path
      d="M210 436 C215 320, 245 275, 320 275 C395 275, 425 320, 430 436 Z"
      fill="url(#coat-hero)"
      stroke="#101819"
      strokeWidth="2.5"
    />
    {/* Inner Forest Jacket & Science Tie */}
    <path d="M278 275 L320 355 L362 275 Z" fill="#19352F" />
    <path d="M313 285 L327 285 L324 345 L320 355 L316 345 Z" fill="#A8D96C" />
    {/* Coat Lapels */}
    <path d="M275 275 L298 335 L264 342 Z" fill="#EAE6D3" stroke="#19352F" strokeWidth="1.5" />
    <path d="M365 275 L342 335 L376 342 Z" fill="#EAE6D3" stroke="#19352F" strokeWidth="1.5" />
    {/* Science Kingdom Chest Emblem */}
    <circle cx="368" cy="368" r="14" fill="#101819" stroke="#E8A64D" strokeWidth="1.8" />
    <path d="M368 359 L373 368 L368 377 L363 368 Z" fill="#A8D96C" />

    {/* Neck */}
    <rect x="304" y="232" width="32" height="48" rx="10" fill="#ECC5AA" />
    <path d="M304 246 Q320 258 336 246 L336 232 L304 232 Z" fill="#D2A58A" />

    {/* Head / Anime Jawline */}
    <path
      d="M265 162 C265 112, 375 112, 375 162 C375 208, 352 238, 320 245 C288 238, 265 208, 265 162 Z"
      fill="#F3D2BC"
      stroke="#231914"
      strokeWidth="2.2"
    />

    {/* Confident Eyes */}
    <g>
      <path d="M281 174 Q294 166 306 174" fill="none" stroke="#101819" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M334 174 Q346 166 359 174" fill="none" stroke="#101819" strokeWidth="3.2" strokeLinecap="round" />
      <ellipse cx="294" cy="182" rx="7" ry="8" fill="#101819" />
      <ellipse cx="346" cy="182" rx="7" ry="8" fill="#101819" />
      <circle cx="294" cy="182" r="4.5" fill="#A8D96C" />
      <circle cx="346" cy="182" r="4.5" fill="#A8D96C" />
      <circle cx="291" cy="179" r="2" fill="#FFFFFF" />
      <circle cx="343" cy="179" r="2" fill="#FFFFFF" />
    </g>

    {/* Eyebrows & Smile */}
    <path d="M278 161 Q293 156 307 162" fill="none" stroke="#192824" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M333 162 Q347 156 362 161" fill="none" stroke="#192824" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M308 214 Q320 222 333 213" fill="none" stroke="#8C5440" strokeWidth="2.4" strokeLinecap="round" />

    {/* Swept Scientific Hair (Original Silhouette) */}
    <path
      d="M254 168 C246 112, 286 78, 326 82 C368 85, 396 118, 386 168 C378 140, 362 128, 344 142 C336 122, 314 126, 302 146 C290 128, 270 136, 254 168 Z"
      fill="#1E312B"
      stroke="#101819"
      strokeWidth="2"
    />
    <path d="M312 85 Q326 105 322 124" fill="none" stroke="#A8D96C" strokeWidth="2.5" strokeLinecap="round" />

    {/* Holographic Science Tablet Held in Foreground */}
    <g transform="translate(178, 330)">
      <rect x="0" y="0" width="136" height="86" rx="10" fill="#0F1B1D" fillOpacity="0.92" stroke="#53D4DE" strokeWidth="1.8" />
      <line x1="14" y1="22" x2="88" y2="22" stroke="#A8D96C" strokeWidth="3" strokeLinecap="round" />
      <line x1="14" y1="36" x2="114" y2="36" stroke="#53D4DE" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="14" y1="48" x2="98" y2="48" stroke="#D8D2B5" strokeWidth="2" strokeOpacity="0.55" />
      <circle cx="110" cy="64" r="10" fill="none" stroke="#E8A64D" strokeWidth="2" />
      <path d="M106 64 L110 68 L116 60" fill="none" stroke="#A8D96C" strokeWidth="2" strokeLinecap="round" />
    </g>
  </svg>
);
