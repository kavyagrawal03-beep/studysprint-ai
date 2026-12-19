import React from 'react';

export type SubjectMotifKind =
  | 'math'
  | 'science'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'history'
  | 'geography'
  | 'english'
  | 'cs'
  | 'general';

export interface SubjectThemeMeta {
  kind: SubjectMotifKind;
  label: string;
  symbol: string;
  accentHex: string;
  starterPrompt: string;
}

export function resolveSubjectKind(name: string): SubjectMotifKind {
  const n = name.toLowerCase();
  if (/math|algebra|geometry|calculus|trig|stat/.test(n)) return 'math';
  if (/physic|mechanic|optic|electro|thermo/.test(n)) return 'physics';
  if (/chem|organic|inorganic|periodic|mol/.test(n)) return 'chemistry';
  if (/bio|botany|zoology|genetics|anatomy|cell/.test(n)) return 'biology';
  if (/computer|cs|code|coding|python|dsa|program|it|informatics/.test(n)) return 'cs';
  if (/hist|civics|politic|social/.test(n)) return 'history';
  if (/geo|earth|map|climate|econ/.test(n)) return 'geography';
  if (/eng|lit|grammar|writing|hindi|sanskrit|language/.test(n)) return 'english';
  if (/sci/.test(n)) return 'science';
  return 'general';
}

export function getSubjectThemeMeta(name: string): SubjectThemeMeta {
  const kind = resolveSubjectKind(name);
  switch (kind) {
    case 'math':
      return {
        kind,
        label: 'Mathematics',
        symbol: '∑',
        accentHex: '#6B8AFD',
        starterPrompt: 'Walk me through a step-by-step quadratic equation problem and verify the roots.',
      };
    case 'physics':
      return {
        kind,
        label: 'Physics',
        symbol: 'ω',
        accentHex: '#38BDF8',
        starterPrompt: 'Explain Newton’s laws with one real-world numerical solved step by step.',
      };
    case 'chemistry':
      return {
        kind,
        label: 'Chemistry',
        symbol: 'H₂',
        accentHex: '#A78BFA',
        starterPrompt: 'Explain chemical balancing and give me 2 practice reactions to solve.',
      };
    case 'biology':
      return {
        kind,
        label: 'Biology',
        symbol: 'DNA',
        accentHex: '#34D399',
        starterPrompt: 'Compare mitosis and meiosis in a crisp exam-ready comparison table.',
      };
    case 'science':
      return {
        kind,
        label: 'Science',
        symbol: '⚛',
        accentHex: '#60A5FA',
        starterPrompt: 'Break down photosynthesis vs cellular respiration with simple key takeaways.',
      };
    case 'history':
      return {
        kind,
        label: 'History',
        symbol: '⏳',
        accentHex: '#FBBF24',
        starterPrompt: 'Create a chronological timeline of the key events of the French Revolution.',
      };
    case 'geography':
      return {
        kind,
        label: 'Geography',
        symbol: '◎',
        accentHex: '#2DD4BF',
        starterPrompt: 'Explain the major soil types and their distribution in India in bullet points.',
      };
    case 'english':
      return {
        kind,
        label: 'Language & Literature',
        symbol: 'Aa',
        accentHex: '#F472B6',
        starterPrompt: 'Help me structure a concise, high-scoring analytical paragraph with strong transitions.',
      };
    case 'cs':
      return {
        kind,
        label: 'Computer Science',
        symbol: '</>',
        accentHex: '#818CF8',
        starterPrompt: 'Explain binary search time complexity with a clean dry-run example.',
      };
    default:
      return {
        kind: 'general',
        label: 'Academic Study',
        symbol: '✦',
        accentHex: '#6B8AFD',
        starterPrompt: `Summarize the core concepts I should revise first for ${name || 'my exam'}.`,
      };
  }
}

export interface SubjectMotifProps {
  subjectName: string;
  size?: number;
  color?: string;
  animated?: boolean;
  className?: string;
}

/**
 * Lightweight, education-authentic inline SVG subject motif.
 * Uses subtle CSS transform/stroke animations honoring prefers-reduced-motion.
 */
export const SubjectMotif: React.FC<SubjectMotifProps> = ({
  subjectName,
  size = 28,
  color,
  animated = true,
  className = '',
}) => {
  const meta = getSubjectThemeMeta(subjectName);
  const stroke = color || meta.accentHex;
  const anim = animated;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {meta.kind === 'math' && (
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="6" y1="26" x2="30" y2="26" strokeOpacity="0.45" />
          <line x1="10" y1="8" x2="10" y2="30" strokeOpacity="0.45" />
          <path
            d="M10 24C14 10 20 30 28 11"
            className={anim ? 'ss-motif-draw' : undefined}
            strokeDasharray="42"
          />
          <polygon
            points="23,8 29,8 26,13"
            fill={stroke}
            fillOpacity="0.22"
            strokeWidth="1.2"
            className={anim ? 'ss-motif-float' : undefined}
          />
        </g>
      )}

      {meta.kind === 'science' && (
        <g stroke={stroke} strokeWidth="1.6">
          <circle cx="18" cy="18" r="2.8" fill={stroke} />
          <g className={anim ? 'ss-motif-orbit' : undefined} style={{ transformOrigin: '18px 18px' }}>
            <ellipse cx="18" cy="18" rx="13" ry="5.5" transform="rotate(30 18 18)" strokeOpacity="0.8" />
            <ellipse cx="18" cy="18" rx="13" ry="5.5" transform="rotate(-30 18 18)" strokeOpacity="0.55" />
          </g>
          <circle cx="28" cy="13" r="1.8" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
        </g>
      )}

      {meta.kind === 'physics' && (
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round">
          <path
            d="M4 18Q9 7 14 18T24 18T32 18"
            className={anim ? 'ss-motif-wave' : undefined}
          />
          <ellipse cx="18" cy="18" rx="11" ry="11" strokeOpacity="0.25" strokeDasharray="3 3" />
          <circle cx="18" cy="7" r="2.2" fill={stroke} className={anim ? 'ss-motif-orbit' : undefined} style={{ transformOrigin: '18px 18px' }} />
        </g>
      )}

      {meta.kind === 'chemistry' && (
        <g stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <polygon
            points="18,6 27,11.5 27,22.5 18,28 9,22.5 9,11.5"
            fill={stroke}
            fillOpacity="0.1"
          />
          <circle cx="18" cy="6" r="2" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
          <circle cx="27" cy="22.5" r="2" fill={stroke} />
          <circle cx="9" cy="22.5" r="2" fill={stroke} />
          <line x1="18" y1="10" x2="23.5" y2="13.5" strokeOpacity="0.65" />
          <line x1="12.5" y1="20.5" x2="18" y2="24" strokeOpacity="0.65" />
        </g>
      )}

      {meta.kind === 'biology' && (
        <g stroke={stroke} strokeWidth="1.6" strokeLinecap="round">
          <path
            d="M18 6C26 6 30 12 29 19C28 26 22 30 15 29C8 28 5 22 7 15C9 9 12 6 18 6Z"
            fill={stroke}
            fillOpacity="0.1"
            className={anim ? 'ss-motif-float' : undefined}
          />
          <circle cx="16" cy="17" r="4.5" fill={stroke} fillOpacity="0.28" />
          <circle cx="23" cy="14" r="1.7" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
          <circle cx="21" cy="23" r="1.4" fill={stroke} fillOpacity="0.7" />
        </g>
      )}

      {meta.kind === 'history' && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round">
          <line x1="7" y1="18" x2="29" y2="18" strokeOpacity="0.55" />
          <circle cx="9" cy="18" r="2.2" fill={stroke} />
          <circle cx="18" cy="18" r="3" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
          <circle cx="27" cy="18" r="2.2" fill={stroke} />
          <line x1="9" y1="18" x2="9" y2="11" strokeOpacity="0.7" />
          <line x1="18" y1="18" x2="18" y2="26" strokeOpacity="0.7" />
          <line x1="27" y1="18" x2="27" y2="11" strokeOpacity="0.7" />
        </g>
      )}

      {meta.kind === 'geography' && (
        <g stroke={stroke} strokeWidth="1.5" strokeLinecap="round">
          <circle cx="18" cy="18" r="11" fill={stroke} fillOpacity="0.08" />
          <ellipse cx="18" cy="18" rx="5.2" ry="11" strokeOpacity="0.7" />
          <line x1="7" y1="18" x2="29" y2="18" strokeOpacity="0.6" />
          <line x1="9" y1="13" x2="27" y2="13" strokeOpacity="0.35" />
          <line x1="9" y1="23" x2="27" y2="23" strokeOpacity="0.35" />
          <circle cx="22" cy="13" r="1.8" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
        </g>
      )}

      {meta.kind === 'english' && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M18 11C15 9 10 9 7 10.5V25C10 23.5 15 23.5 18 25.5C21 23.5 26 23.5 29 25V10.5C26 9 21 9 18 11Z"
            fill={stroke}
            fillOpacity="0.1"
          />
          <line x1="18" y1="11" x2="18" y2="25.5" />
          <line x1="10.5" y1="15" x2="14.5" y2="15" strokeOpacity="0.65" />
          <line x1="21.5" y1="15" x2="25.5" y2="15" strokeOpacity="0.65" />
          <line x1="10.5" y1="19" x2="14.5" y2="19" strokeOpacity="0.45" />
        </g>
      )}

      {meta.kind === 'cs' && (
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="12,12 6,18 12,24" />
          <polyline points="24,12 30,18 24,24" />
          <line x1="20" y1="10" x2="16" y2="26" strokeOpacity="0.7" />
          <circle cx="18" cy="18" r="1.8" fill={stroke} className={anim ? 'ss-motif-pulse-node' : undefined} />
        </g>
      )}

      {meta.kind === 'general' && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M18 8L20.8 14.8L28 15.5L22.5 20.2L24.2 27.3L18 23.5L11.8 27.3L13.5 20.2L8 15.5L15.2 14.8L18 8Z"
            fill={stroke}
            fillOpacity="0.12"
            className={anim ? 'ss-motif-float' : undefined}
          />
        </g>
      )}
    </svg>
  );
};
