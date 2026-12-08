import type { SVGProps } from 'react';

export type LunaMood = 'happy' | 'thinking' | 'celebrating' | 'sleepy' | 'cheering';

export interface LunaMascotProps {
  mood?: LunaMood;
  size?: number;
  className?: string;
  label?: string;
}

const MOOD_LABELS: Readonly<Record<LunaMood, string>> = {
  happy: 'Luna the cat smiling happily',
  thinking: 'Luna the cat thinking curiously',
  celebrating: 'Luna the cat celebrating with stars',
  sleepy: 'Luna the cat taking a cozy nap',
  cheering: 'Luna the cat cheering you on',
};

function renderEyes(mood: LunaMood): React.ReactNode {
  switch (mood) {
    case 'celebrating':
      return (
        <g stroke="#2B213A" strokeWidth="3.6" strokeLinecap="round" fill="none">
          <path d="M40 62 Q47 52 54 62" />
          <path d="M74 62 Q81 52 88 62" />
        </g>
      );
    case 'sleepy':
      return (
        <g stroke="#2B213A" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M40 63 Q47 69 54 63" />
          <path d="M74 63 Q81 69 88 63" />
        </g>
      );
    case 'thinking':
      return (
        <g>
          <circle cx="47" cy="61" r="6.5" fill="#2B213A" />
          <circle cx="81" cy="61" r="6.5" fill="#2B213A" />
          <circle cx="49" cy="58" r="2.3" fill="#FFFFFF" />
          <circle cx="83" cy="58" r="2.3" fill="#FFFFFF" />
          <path
            d="M39 51 Q47 47 54 50"
            stroke="#5B3E96"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M74 50 Q81 45 89 49"
            stroke="#5B3E96"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case 'cheering':
      return (
        <g>
          <circle cx="47" cy="61" r="7" fill="#2B213A" />
          <circle cx="81" cy="61" r="7" fill="#2B213A" />
          <path
            d="M47 55.5 L48.6 59 L52 59.5 L49.3 61.8 L50 65.2 L47 63.4 L44 65.2 L44.7 61.8 L42 59.5 L45.4 59 Z"
            fill="#FFE066"
          />
          <path
            d="M81 55.5 L82.6 59 L86 59.5 L83.3 61.8 L84 65.2 L81 63.4 L78 65.2 L78.7 61.8 L76 59.5 L79.4 59 Z"
            fill="#FFE066"
          />
        </g>
      );
    case 'happy':
    default:
      return (
        <g>
          <circle cx="47" cy="61" r="6.8" fill="#2B213A" />
          <circle cx="81" cy="61" r="6.8" fill="#2B213A" />
          <circle cx="45" cy="58.5" r="2.4" fill="#FFFFFF" />
          <circle cx="79" cy="58.5" r="2.4" fill="#FFFFFF" />
          <circle cx="49.5" cy="63.5" r="1.2" fill="#FFFFFF" />
          <circle cx="83.5" cy="63.5" r="1.2" fill="#FFFFFF" />
        </g>
      );
  }
}

function renderMouth(mood: LunaMood): React.ReactNode {
  switch (mood) {
    case 'celebrating':
    case 'cheering':
      return (
        <g>
          <path
            d="M55 72 Q64 85 73 72 Z"
            fill="#F472B6"
            stroke="#2B213A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M58 77 Q64 82 70 77"
            fill="#FDA4AF"
          />
        </g>
      );
    case 'thinking':
      return (
        <path
          d="M58 75 Q64 73 70 76"
          stroke="#2B213A"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'sleepy':
      return (
        <ellipse
          cx="64"
          cy="76"
          rx="4.2"
          ry="3.2"
          fill="#F9A8D4"
          stroke="#2B213A"
          strokeWidth="2.2"
        />
      );
    case 'happy':
    default:
      return (
        <path
          d="M55 72 Q60 79 64 74 Q68 79 73 72"
          stroke="#2B213A"
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
  }
}

function renderMoodAccents(mood: LunaMood): React.ReactNode {
  switch (mood) {
    case 'celebrating':
      return (
        <g>
          <path
            d="M17 26 L20 18 L23 26 L31 29 L23 32 L20 40 L17 32 L9 29 Z"
            fill="#FBBF24"
          />
          <path
            d="M107 20 L109.5 14 L112 20 L118 22.5 L112 25 L109.5 31 L107 25 L101 22.5 Z"
            fill="#F472B6"
          />
          <circle cx="24" cy="14" r="3" fill="#34D399" />
          <circle cx="114" cy="39" r="3.2" fill="#60A5FA" />
        </g>
      );
    case 'cheering':
      return (
        <g>
          <circle cx="19" cy="86" r="11" fill="#FDE047" stroke="#F59E0B" strokeWidth="2.2" />
          <circle cx="109" cy="86" r="11" fill="#F9A8D4" stroke="#EC4899" strokeWidth="2.2" />
          <path
            d="M19 78 L21 84 L27 86 L21 88 L19 94 L17 88 L11 86 L17 84 Z"
            fill="#FFFFFF"
          />
          <path
            d="M109 78 L111 84 L117 86 L111 88 L109 94 L107 88 L101 86 L107 84 Z"
            fill="#FFFFFF"
          />
          <path
            d="M64 8 L66.2 13.8 L72 16 L66.2 18.2 L64 24 L61.8 18.2 L56 16 L61.8 13.8 Z"
            fill="#FBBF24"
          />
        </g>
      );
    case 'thinking':
      return (
        <g>
          <circle cx="103" cy="36" r="3.5" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="1.8" />
          <circle cx="112" cy="24" r="9.5" fill="#F5F3FF" stroke="#7C3AED" strokeWidth="2" />
          <text
            x="112"
            y="28.5"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#6D28D9"
          >
            ?
          </text>
        </g>
      );
    case 'sleepy':
      return (
        <g fill="#7C3AED" fontWeight="800">
          <text x="98" y="34" fontSize="11">
            z
          </text>
          <text x="108" y="23" fontSize="15">
            Z
          </text>
        </g>
      );
    case 'happy':
    default:
      return (
        <g>
          <path
            d="M106 24 L108 19 L110 24 L115 26 L110 28 L108 33 L106 28 L101 26 Z"
            fill="#FBBF24"
          />
        </g>
      );
  }
}

export function LunaMascot({
  mood = 'happy',
  size = 96,
  className = '',
  label,
}: LunaMascotProps) {
  const svgProps: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 128 128',
    role: 'img',
    'aria-label': label ?? MOOD_LABELS[mood],
  };

  return (
    <svg
      {...svgProps}
      data-mood={mood}
      className={`select-none drop-shadow-sm ${className}`.trim()}
    >
      {/* Cozy pastel aura */}
      <circle cx="64" cy="68" r="52" fill="#F3E8FF" />

      {/* Swishing tail */}
      <path
        d="M95 98 Q115 96 112 77 Q110 67 103 72"
        stroke="#7C3AED"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Rounded body */}
      <ellipse cx="64" cy="98" rx="31" ry="22" fill="#8B5CF6" />
      <ellipse cx="64" cy="102" rx="18" ry="14" fill="#FFF7ED" />

      {/* Collar + golden crescent moon charm */}
      <path
        d="M42 86 Q64 95 86 86"
        stroke="#EC4899"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="64" cy="94" r="6" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
      <path
        d="M65.8 90.2 A4 4 0 1 0 65.8 97.8 A3.1 3.1 0 1 1 65.8 90.2 Z"
        fill="#FFFBEB"
      />

      {/* Cat ears */}
      <path
        d="M32 52 L28 22 Q28 18 33 20 L54 34 Z"
        fill="#8B5CF6"
        stroke="#6D28D9"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M35 45 L33 27 L48 36 Z" fill="#FBCFE8" />

      <path
        d="M96 52 L100 22 Q100 18 95 20 L74 34 Z"
        fill="#8B5CF6"
        stroke="#6D28D9"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M93 45 L95 27 L80 36 Z" fill="#FBCFE8" />

      {/* Head */}
      <ellipse
        cx="64"
        cy="62"
        rx="36"
        ry="30"
        fill="#A78BFA"
        stroke="#6D28D9"
        strokeWidth="2.5"
      />

      {/* Forehead crescent marking */}
      <path
        d="M67 38 A5.5 5.5 0 1 0 67 48 A4.2 4.2 0 1 1 67 38 Z"
        fill="#FEF08A"
      />

      {/* Creamy muzzle patch */}
      <ellipse cx="64" cy="71" rx="17" ry="12" fill="#FFF7ED" />

      {/* Rosy cheeks */}
      <ellipse cx="38" cy="70" rx="6" ry="3.8" fill="#F9A8D4" opacity="0.75" />
      <ellipse cx="90" cy="70" rx="6" ry="3.8" fill="#F9A8D4" opacity="0.75" />

      {/* Whiskers */}
      <g stroke="#4C1D95" strokeWidth="2" strokeLinecap="round">
        <line x1="20" y1="64" x2="34" y2="66" />
        <line x1="20" y1="72" x2="34" y2="71" />
        <line x1="94" y1="66" x2="108" y2="64" />
        <line x1="94" y1="71" x2="108" y2="72" />
      </g>

      {/* Cute pink nose */}
      <path d="M60.5 66.5 L67.5 66.5 L64 70.5 Z" fill="#F472B6" />

      {/* Expressive mood eyes & mouth */}
      {renderEyes(mood)}
      {renderMouth(mood)}

      {/* Paws */}
      {mood === 'celebrating' ? (
        <g>
          <ellipse cx="36" cy="84" rx="8" ry="6.5" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="2" />
          <ellipse cx="92" cy="84" rx="8" ry="6.5" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="2" />
        </g>
      ) : (
        <g>
          <ellipse cx="47" cy="112" rx="8" ry="5.5" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="2" />
          <ellipse cx="81" cy="112" rx="8" ry="5.5" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="2" />
        </g>
      )}

      {/* Mood sparkles & props */}
      {renderMoodAccents(mood)}
    </svg>
  );
}
