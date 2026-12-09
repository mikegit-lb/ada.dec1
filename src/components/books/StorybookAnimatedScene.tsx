'use client';

import { useEffect, useRef, useState } from 'react';
import type { Storybook, StorybookPage } from '@/content/types';

export interface StorybookAnimatedSceneProps {
  book: Storybook;
  page: StorybookPage;
  isReadingAloud: boolean;
}

type SceneTheme =
  | 'park'
  | 'night_starlight'
  | 'sea_coast'
  | 'cappadocia_sky'
  | 'music_cozy'
  | 'magic_garden'
  | 'rainy_fort';

function resolveSceneTheme(book: Storybook): SceneTheme {
  switch (book.id) {
    case 'book-15-kopuk-starlight':
    case 'book-10-star-station':
      return 'night_starlight';
    case 'book-03-bosphorus-breakfast':
    case 'book-04-milo-turtle':
    case 'book-11-antalya-lanterns':
    case 'book-14-sunken-pier':
      return 'sea_coast';
    case 'book-08-cappadocia-balloon':
      return 'cappadocia_sky';
    case 'book-07-kopuk-music':
    case 'book-02-secret-bakery':
      return 'music_cozy';
    case 'book-05-rainbow-paintbrush':
    case 'book-12-clockwork-garden':
      return 'magic_garden';
    case 'book-06-rainy-fort':
      return 'rainy_fort';
    default:
      return 'park';
  }
}

const BARK_CHEERS = ['Woof! 🐾', 'Let’s read! ✨', 'Yay! 🌟', 'Good job! 💚'] as const;

function AnimatedKopukPoodle({
  isExcited,
  isJumping,
}: {
  isExcited: boolean;
  isJumping: boolean;
}) {
  const bodyAnim = isJumping
    ? 'animate-kopuk-jump'
    : isExcited
      ? 'animate-kopuk-excited'
      : 'animate-kopuk-bob';

  const tailAnim =
    isExcited || isJumping ? 'animate-kopuk-tail-fast' : 'animate-kopuk-tail';

  return (
    <g transform="translate(152, 134)">
      {/* Soft grounded shadow */}
      <ellipse
        cx="58"
        cy="126"
        rx="44"
        ry="9"
        fill="#14371D"
        className="animate-kopuk-shadow"
      />

      {/* Living articulated brown poodle */}
      <g className={bodyAnim}>
        {/* Wagging fluffy pom-pom tail */}
        <g className={tailAnim}>
          <path
            d="M93 92 Q114 78 112 58"
            stroke="#8B532B"
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="114" cy="54" r="13" fill="url(#kopukFurMain)" />
          <circle cx="109" cy="49" r="7" fill="#C98D59" opacity="0.7" />
          <circle cx="120" cy="58" r="6" fill="#7D4924" opacity="0.45" />
        </g>

        {/* Back Paws */}
        <ellipse cx="42" cy="116" rx="11" ry="8" fill="#8C542C" />
        <ellipse cx="78" cy="116" rx="11" ry="8" fill="#8C542C" />

        {/* Fluffy curly body */}
        <ellipse cx="60" cy="96" rx="34" ry="26" fill="url(#kopukFurMain)" />
        <circle cx="36" cy="92" r="14" fill="url(#kopukFurMain)" />
        <circle cx="84" cy="92" r="14" fill="url(#kopukFurMain)" />
        <circle cx="60" cy="108" r="16" fill="#B97B47" />
        <circle cx="48" cy="102" r="11" fill="#C98E5B" opacity="0.65" />
        <circle cx="72" cy="102" r="11" fill="#C98E5B" opacity="0.65" />

        {/* Front Paws */}
        <ellipse cx="45" cy="119" rx="10" ry="7.5" fill="#B57542" stroke="#7A4520" strokeWidth="1.4" />
        <ellipse cx="74" cy="119" rx="10" ry="7.5" fill="#B57542" stroke="#7A4520" strokeWidth="1.4" />

        {/* Forest-green collar + golden star charm (matches Köpük portrait!) */}
        <path
          d="M35 76 Q60 88 85 76"
          stroke="#00652C"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M37 75 Q60 85 83 75"
          stroke="#15803D"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="60" cy="83" r="3" fill="#D97706" />
        <path
          d="M60 83 L62.6 89 L69 89.6 L64 93.8 L65.5 100 L60 96.7 L54.5 100 L56 93.8 L51 89.6 L57.4 89 Z"
          fill="#FBBF24"
          stroke="#B45309"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />

        {/* Floppy curly ears with subtle bob */}
        <g className="animate-kopuk-ear-l">
          <ellipse cx="22" cy="54" rx="14" ry="22" transform="rotate(14 22 54)" fill="url(#kopukFurDark)" />
          <circle cx="15" cy="48" r="9" fill="#9D6236" />
          <circle cx="17" cy="64" r="9" fill="#8C532B" />
          <circle cx="25" cy="70" r="7.5" fill="#A96C3E" />
        </g>

        <g className="animate-kopuk-ear-r">
          <ellipse cx="98" cy="54" rx="14" ry="22" transform="rotate(-14 98 54)" fill="url(#kopukFurDark)" />
          <circle cx="105" cy="48" r="9" fill="#9D6236" />
          <circle cx="103" cy="64" r="9" fill="#8C532B" />
          <circle cx="95" cy="70" r="7.5" fill="#A96C3E" />
        </g>

        {/* Curly cloud crown & head */}
        <circle cx="60" cy="48" r="32" fill="url(#kopukFurMain)" />
        <circle cx="42" cy="24" r="13" fill="url(#kopukFurLight)" />
        <circle cx="60" cy="18" r="15" fill="url(#kopukFurLight)" />
        <circle cx="78" cy="24" r="13" fill="url(#kopukFurLight)" />
        <circle cx="33" cy="36" r="11" fill="#B57542" />
        <circle cx="87" cy="36" r="11" fill="#B57542" />
        <circle cx="52" cy="22" r="7" fill="#D7A170" opacity="0.65" />
        <circle cx="69" cy="23" r="6" fill="#D7A170" opacity="0.55" />

        {/* Soft creamy-caramel muzzle */}
        <ellipse cx="60" cy="58" rx="19" ry="15" fill="url(#kopukMuzzle)" />
        <ellipse cx="38" cy="56" rx="6" ry="3.5" fill="#F472B6" opacity="0.28" />
        <ellipse cx="82" cy="56" rx="6" ry="3.5" fill="#F472B6" opacity="0.28" />

        {/* Blinking shiny dark eyes */}
        <g className="animate-kopuk-blink">
          <circle cx="46" cy="45" r="5.8" fill="#23140C" />
          <circle cx="74" cy="45" r="5.8" fill="#23140C" />
          <circle cx="44" cy="43" r="2.1" fill="#FFFFFF" />
          <circle cx="72" cy="43" r="2.1" fill="#FFFFFF" />
          <circle cx="48" cy="47.2" r="1" fill="#FFFFFF" opacity="0.85" />
          <circle cx="76" cy="47.2" r="1" fill="#FFFFFF" opacity="0.85" />
        </g>

        {/* Shiny button nose */}
        <ellipse cx="60" cy="54" rx="6.4" ry="4.8" fill="#2B1810" />
        <ellipse cx="58" cy="52.4" rx="2.2" ry="1.1" fill="#7D6B63" opacity="0.7" />

        {/* Mouth: joyful open tongue when excited/reading/jumping, gentle smile at rest */}
        {isExcited || isJumping ? (
          <g>
            <path
              d="M50 61 Q60 72 70 61 Z"
              fill="#9F1239"
              stroke="#3B1F11"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <ellipse cx="60" cy="67" rx="5.2" ry="4" fill="#FB7185" />
          </g>
        ) : (
          <path
            d="M51 61 Q55.5 66 60 61.5 Q64.5 66 69 61"
            stroke="#3B1F11"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
      </g>
    </g>
  );
}

export function StorybookAnimatedScene({
  book,
  page,
  isReadingAloud,
}: StorybookAnimatedSceneProps) {
  const [jumpCount, setJumpCount] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [cheerBubble, setCheerBubble] = useState<string | null>(null);
  const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const theme = resolveSceneTheme(book);
  const isNight = theme === 'night_starlight';
  const showParkBall =
    book.id === 'book-01-kopuk-park' && page.pageNumber >= 2 && page.pageNumber <= 4;

  const handleStageTap = () => {
    const nextCount = jumpCount + 1;
    setJumpCount(nextCount);
    setIsJumping(true);
    const cheer = BARK_CHEERS[nextCount % BARK_CHEERS.length] ?? 'Woof! 🐾';
    setCheerBubble(cheer);

    if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);

    jumpTimerRef.current = setTimeout(() => {
      setIsJumping(false);
    }, 750);

    bubbleTimerRef.current = setTimeout(() => {
      setCheerBubble(null);
    }, 1350);
  };

  return (
    <div
      key={`${book.id}-p-${page.pageNumber}`}
      className="animate-page-reveal relative overflow-hidden rounded-xl border border-light-outline-variant shadow-xs"
    >
      {/* Interactive Full-Bleed Animated Storybook Stage */}
      <button
        type="button"
        onClick={handleStageTap}
        aria-label={`Animated storybook scene for ${page.headingEn}. Tap to make Köpük jump!`}
        className="group relative block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-light-primary"
      >
        <svg
          viewBox="0 0 420 280"
          role="img"
          aria-label={`Köpük the brown poodle in ${page.headingEn}`}
          className="block h-64 w-full sm:h-72 lg:h-80"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            {/* Sky Gradients per Theme */}
            <linearGradient id="skyPark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="55%" stopColor="#FEF9C3" />
              <stop offset="100%" stopColor="#DCFCE7" />
            </linearGradient>
            <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="55%" stopColor="#312E81" />
              <stop offset="100%" stopColor="#1E3A5F" />
            </linearGradient>
            <linearGradient id="skySea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="55%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#FEF3C7" />
            </linearGradient>
            <linearGradient id="skyCappadocia" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBCFE8" />
              <stop offset="50%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#FFEDD5" />
            </linearGradient>
            <linearGradient id="skyCozy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="60%" stopColor="#FFEDD5" />
              <stop offset="100%" stopColor="#FDE68A" />
            </linearGradient>
            <linearGradient id="skyMagic" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="55%" stopColor="#FCE7F3" />
              <stop offset="100%" stopColor="#DCFCE7" />
            </linearGradient>
            <linearGradient id="skyRainy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="55%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#F1F5F9" />
            </linearGradient>

            {/* Köpük Warm Gouache Fur Gradients */}
            <radialGradient id="kopukFurMain" cx="42%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#CF915B" />
              <stop offset="58%" stopColor="#A56738" />
              <stop offset="100%" stopColor="#7E4822" />
            </radialGradient>
            <radialGradient id="kopukFurLight" cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#DDA26D" />
              <stop offset="65%" stopColor="#B37443" />
              <stop offset="100%" stopColor="#8E542B" />
            </radialGradient>
            <radialGradient id="kopukFurDark" cx="45%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#A96B3D" />
              <stop offset="100%" stopColor="#73401D" />
            </radialGradient>
            <radialGradient id="kopukMuzzle" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ECC094" />
              <stop offset="100%" stopColor="#C58854" />
            </radialGradient>
          </defs>

          {/* 1. Sky Backdrop */}
          <rect
            width="420"
            height="280"
            fill={
              theme === 'night_starlight'
                ? 'url(#skyNight)'
                : theme === 'sea_coast'
                  ? 'url(#skySea)'
                  : theme === 'cappadocia_sky'
                    ? 'url(#skyCappadocia)'
                    : theme === 'music_cozy'
                      ? 'url(#skyCozy)'
                      : theme === 'magic_garden'
                        ? 'url(#skyMagic)'
                        : theme === 'rainy_fort'
                          ? 'url(#skyRainy)'
                          : 'url(#skyPark)'
            }
          />

          {/* 2. Sky Celestial & Weather Elements */}
          {isNight ? (
            <g>
              {/* Glowing Moon */}
              <circle cx="348" cy="58" r="24" fill="#FEF08A" opacity="0.22" />
              <path
                d="M352 40 A17 17 0 1 0 352 74 A13 13 0 1 1 352 40 Z"
                fill="#FEF08A"
              />
              {/* Twinkling Stars */}
              {[
                [46, 36, 2.6, '0s'],
                [108, 52, 2, '0.7s'],
                [162, 28, 3, '1.3s'],
                [225, 46, 2.2, '0.4s'],
                [282, 30, 2.8, '1.8s'],
                [386, 92, 2, '0.9s'],
                [76, 86, 2.4, '1.5s'],
              ].map(([cx, cy, r, delay], i) => (
                <circle
                  key={i}
                  cx={Number(cx)}
                  cy={Number(cy)}
                  r={Number(r)}
                  fill="#FEF9C3"
                  className="animate-twinkle-soft"
                  style={{ animationDelay: String(delay) }}
                />
              ))}
            </g>
          ) : theme === 'rainy_fort' ? (
            <g>
              {/* Soft Rain Clouds */}
              <g className="animate-cloud-drift" opacity="0.92">
                <ellipse cx="95" cy="52" rx="34" ry="16" fill="#94A3B8" />
                <ellipse cx="75" cy="48" rx="20" ry="13" fill="#CBD5E1" />
                <ellipse cx="112" cy="49" rx="22" ry="13" fill="#CBD5E1" />
              </g>
              <g className="animate-cloud-drift-slow" opacity="0.88">
                <ellipse cx="315" cy="48" rx="38" ry="16" fill="#94A3B8" />
                <ellipse cx="298" cy="44" rx="22" ry="13" fill="#CBD5E1" />
              </g>
              {/* Falling Raindrops */}
              {[58, 108, 165, 224, 286, 344, 386].map((x, idx) => (
                <line
                  key={idx}
                  x1={x}
                  y1={64}
                  x2={x - 7}
                  y2={82}
                  stroke="#60A5FA"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="animate-rain-fall"
                  style={{ animationDelay: `${idx * 0.22}s` }}
                />
              ))}
            </g>
          ) : (
            <g>
              {/* Spinning Warm Sun */}
              <g transform="translate(64, 54)">
                <circle r="34" fill="#FDE047" opacity="0.22" />
                <g className="animate-sun-spin">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                    <line
                      key={deg}
                      x1="0"
                      y1="-25"
                      x2="0"
                      y2="-34"
                      stroke="#F59E0B"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      transform={`rotate(${deg})`}
                    />
                  ))}
                </g>
                <circle r="19" fill="#FDE047" />
              </g>

              {/* Drifting Fluffy Clouds */}
              <g className="animate-cloud-drift" opacity="0.9">
                <ellipse cx="290" cy="52" rx="32" ry="14" fill="#FFFFFF" />
                <ellipse cx="274" cy="48" rx="18" ry="12" fill="#FFFFFF" />
                <ellipse cx="308" cy="48" rx="19" ry="12" fill="#FFFFFF" />
              </g>
              <g className="animate-cloud-drift-slow" opacity="0.78">
                <ellipse cx="170" cy="72" rx="24" ry="10" fill="#FFFFFF" />
                <ellipse cx="158" cy="68" rx="14" ry="9" fill="#FFFFFF" />
                <ellipse cx="184" cy="69" rx="14" ry="9" fill="#FFFFFF" />
              </g>
            </g>
          )}

          {/* 3. Theme-Specific Midground World */}
          {theme === 'cappadocia_sky' ? (
            <g>
              {/* Fairy Chimneys Silhouette */}
              <path
                d="M0 225 L36 165 L60 165 L82 225 L118 175 L138 175 L164 225 L268 225 L292 160 L318 160 L345 225 L376 180 L398 180 L420 225 L420 280 L0 280 Z"
                fill="#FDBA74"
                opacity="0.75"
              />
              {/* Floating Hot Air Balloons */}
              <g className="animate-balloon-float" style={{ animationDelay: '0s' }}>
                <ellipse cx="105" cy="94" rx="20" ry="24" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
                <path d="M105 70 Q94 94 105 118 Q116 94 105 70" fill="#FB923C" opacity="0.75" />
                <rect x="99" y="121" width="12" height="8" rx="2" fill="#92400E" />
              </g>
              <g className="animate-balloon-float" style={{ animationDelay: '1.6s' }}>
                <ellipse cx="326" cy="84" rx="16" ry="20" fill="#FB7185" stroke="#BE123C" strokeWidth="1.5" />
                <rect x="321" y="106" width="10" height="7" rx="2" fill="#92400E" />
              </g>
            </g>
          ) : theme === 'sea_coast' ? (
            <g>
              {/* Sparkling Layered Sea Waves */}
              <path
                d="M-20 185 Q45 170 110 185 T240 185 T370 185 T450 185 L450 280 L-20 280 Z"
                fill="#38BDF8"
                className="animate-wave-rock-slow"
              />
              <path
                d="M-20 205 Q55 190 130 205 T280 205 T440 205 L440 280 L-20 280 Z"
                fill="#0EA5E9"
                opacity="0.75"
                className="animate-wave-rock"
              />
              {/* Little Sailing Boat */}
              <g className="animate-balloon-float" transform="translate(310, 144)">
                <path d="M0 24 L42 24 L35 34 L7 34 Z" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.5" />
                <path d="M20 4 L20 23 L36 23 Z" fill="#F43F5E" />
                <path d="M18 8 L18 23 L6 23 Z" fill="#FDE047" />
              </g>
              {/* Warm Sandy Shore Foreground */}
              <path
                d="M0 232 Q125 210 250 226 T420 222 L420 280 L0 280 Z"
                fill="#FDE68A"
              />
            </g>
          ) : theme === 'music_cozy' ? (
            <g>
              {/* Warm Hanging Lantern String */}
              <path d="M0 32 Q110 66 210 42 T420 34" stroke="#92400E" strokeWidth="2" fill="none" opacity="0.5" />
              {[70, 150, 260, 350].map((x, idx) => (
                <g key={idx} className="animate-twinkle-soft" style={{ animationDelay: `${idx * 0.5}s` }}>
                  <circle cx={x} cy={idx % 2 === 0 ? 52 : 46} r="10" fill={idx % 2 === 0 ? '#FDE047' : '#FDA4AF'} opacity="0.9" />
                </g>
              ))}
              {/* Cozy Mint Carpet Floor */}
              <path d="M0 218 Q210 198 420 218 L420 280 L0 280 Z" fill="#C4EDC6" />
              {/* Mini Piano Keys Motif on Left */}
              <g transform="translate(26, 178)">
                <rect x="0" y="0" width="84" height="44" rx="8" fill="#FFFFFF" stroke="#14371D" strokeWidth="2" />
                {[14, 28, 42, 56, 70].map((kx) => (
                  <line key={kx} x1={kx} y1="0" x2={kx} y2="44" stroke="#CBD5E1" strokeWidth="1.5" />
                ))}
                {[10, 24, 52, 66].map((bx) => (
                  <rect key={bx} x={bx} y="0" width="8" height="25" rx="2" fill="#181D17" />
                ))}
              </g>
              {/* Rising Musical Notes */}
              {['♪', '♫', '♩'].map((sym, idx) => (
                <text
                  key={idx}
                  x={78 + idx * 125}
                  y={145 - idx * 12}
                  fontSize="24"
                  fontWeight="700"
                  fill={idx === 1 ? '#B00032' : '#00652C'}
                  className="animate-note-rise"
                  style={{ animationDelay: `${idx * 0.85}s` }}
                >
                  {sym}
                </text>
              ))}
            </g>
          ) : theme === 'magic_garden' ? (
            <g>
              {/* Botanical Rolling Meadow */}
              <path d="M0 205 Q110 175 230 198 T420 186 L420 280 L0 280 Z" fill="#BBF7D0" />
              <path d="M0 228 Q160 206 310 226 T420 216 L420 280 L0 280 Z" fill="#86EFAC" />
              {/* Blooming Tulips */}
              {[48, 92, 336, 376].map((tx, idx) => (
                <g key={idx} transform={`translate(${tx}, 212)`}>
                  <line x1="0" y1="0" x2="0" y2="26" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="0" cy="-2" r="8" fill={idx % 2 === 0 ? '#F472B6' : '#FBBF24'} />
                </g>
              ))}
              {/* Fluttering Painted Butterflies */}
              <g className="animate-butterfly" transform="translate(82, 108)">
                <ellipse cx="-7" cy="0" rx="8" ry="6" fill="#A855F7" />
                <ellipse cx="7" cy="0" rx="8" ry="6" fill="#EC4899" />
                <ellipse cx="0" cy="0" rx="2.5" ry="7" fill="#3B0764" />
              </g>
              <g className="animate-butterfly" style={{ animationDelay: '2s' }} transform="translate(310, 92)">
                <ellipse cx="-6" cy="0" rx="7" ry="5" fill="#38BDF8" />
                <ellipse cx="6" cy="0" rx="7" ry="5" fill="#FACC15" />
                <ellipse cx="0" cy="0" rx="2" ry="6" fill="#0C4A6E" />
              </g>
            </g>
          ) : theme === 'night_starlight' ? (
            <g>
              {/* Moonlit Hills & Shimmering Pond */}
              <path d="M0 202 Q120 176 245 198 T420 188 L420 280 L0 280 Z" fill="#1E3A2F" />
              <ellipse cx="328" cy="236" rx="74" ry="18" fill="#38BDF8" opacity="0.35" />
              <path d="M0 228 Q160 208 320 232 T420 226 L420 280 L0 280 Z" fill="#14532D" />
              {/* Glowing Floating Fireflies */}
              {[
                [68, 152, '0s'],
                [128, 118, '0.8s'],
                [295, 134, '1.4s'],
                [356, 174, '0.4s'],
                [246, 98, '2.1s'],
              ].map(([fx, fy, delay], idx) => (
                <g key={idx} className="animate-firefly" style={{ animationDelay: String(delay) }}>
                  <circle cx={Number(fx)} cy={Number(fy)} r="8" fill="#FDE047" opacity="0.28" />
                  <circle cx={Number(fx)} cy={Number(fy)} r="3.2" fill="#FEF08A" />
                </g>
              ))}
            </g>
          ) : (
            /* Park & Rainy Meadow Default */
            <g>
              {/* Layered Botanical Hills */}
              <path
                d="M0 198 Q115 164 235 194 T420 182 L420 280 L0 280 Z"
                fill="#A7F3D0"
              />
              <path
                d="M0 222 Q155 198 305 224 T420 212 L420 280 L0 280 Z"
                fill="#6EE7B7"
              />
              {/* Storybook Trees on Left & Right */}
              <g transform="translate(50, 128)">
                <rect x="-6" y="42" width="12" height="42" rx="4" fill="#92400E" />
                <circle cx="0" cy="30" r="28" fill="#15803D" />
                <circle cx="-14" cy="38" r="18" fill="#16A34A" />
                <circle cx="14" cy="38" r="18" fill="#22C55E" />
              </g>
              <g transform="translate(366, 136)">
                <rect x="-5" y="38" width="10" height="36" rx="4" fill="#92400E" />
                <circle cx="0" cy="26" r="24" fill="#15803D" />
                <circle cx="-12" cy="34" r="15" fill="#22C55E" />
              </g>
              {/* Wooden Park Bench */}
              <g transform="translate(278, 192)" opacity="0.92">
                <rect x="0" y="6" width="52" height="7" rx="3" fill="#B45309" />
                <rect x="0" y="16" width="52" height="6" rx="3" fill="#D97706" />
                <rect x="6" y="22" width="5" height="14" rx="2" fill="#78350F" />
                <rect x="41" y="22" width="5" height="14" rx="2" fill="#78350F" />
              </g>
              {/* Little Meadow Daisies */}
              {[84, 118, 326, 360].map((dx, i) => (
                <g key={i} transform={`translate(${dx}, ${i % 2 === 0 ? 248 : 238})`}>
                  <circle r="4.5" fill="#FFFFFF" />
                  <circle r="2" fill="#FACC15" />
                </g>
              ))}
            </g>
          )}

          {/* 4. Interactive Bouncing Red Park Ball (Book 1 Pages 2–4) */}
          {showParkBall ? (
            <g transform="translate(268, 224)">
              <g className="animate-ball-bounce">
                <circle r="15" fill="#E11D48" stroke="#9F1239" strokeWidth="2" />
                <path d="M-11 -6 Q0 4 11 -6" stroke="#FFFFFF" strokeWidth="2.5" fill="none" opacity="0.85" />
                <circle cx="-4" cy="-6" r="3" fill="#FFFFFF" opacity="0.65" />
              </g>
            </g>
          ) : null}

          {/* 5. Audio-Reactive Sound Rings when Reading Aloud */}
          {isReadingAloud ? (
            <g transform="translate(210, 198)" opacity="0.45">
              <circle
                r="66"
                fill="none"
                stroke={isNight ? '#FEF08A' : '#00652C'}
                strokeWidth="2.5"
                strokeDasharray="8 8"
                className="animate-sun-spin"
              />
            </g>
          ) : null}

          {/* 6. Star of the Show: Living Animated Brown Poodle Köpük */}
          <AnimatedKopukPoodle
            isExcited={isReadingAloud}
            isJumping={isJumping}
          />

          {/* 7. Cheerful Page Scene Badge (Emoji Accent) */}
          <g transform="translate(362, 242)">
            <circle r="22" fill="#FFFFFF" opacity="0.92" />
            <text
              x="0"
              y="7"
              textAnchor="middle"
              fontSize="20"
            >
              {page.illustrationEmoji}
            </text>
          </g>
        </svg>

        {/* Top Overlay Pills */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-light-surface/92 px-3 py-1 font-mono text-mono-sm text-light-primary shadow-2xs backdrop-blur-xs">
            CHAPTER {page.pageNumber}
          </span>

          {isReadingAloud ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-3 py-1 font-label text-label-sm text-light-on-primary shadow-xs">
              <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                <span className="animate-eq-bar h-full w-0.5 rounded-full bg-light-on-primary" />
                <span
                  className="animate-eq-bar h-full w-0.5 rounded-full bg-light-on-primary"
                  style={{ animationDelay: '0.18s' }}
                />
                <span
                  className="animate-eq-bar h-full w-0.5 rounded-full bg-light-on-primary"
                  style={{ animationDelay: '0.36s' }}
                />
              </span>
              <span>Reading aloud...</span>
            </span>
          ) : (
            <span className="rounded-full bg-light-surface/90 px-3 py-1 font-label text-label-sm text-light-on-surface shadow-2xs backdrop-blur-xs transition-transform group-hover:scale-105">
              🐾 Tap Köpük!
            </span>
          )}
        </div>

        {/* Speech Bubble Pop on Tap */}
        {cheerBubble ? (
          <div
            role="status"
            className="animate-page-reveal pointer-events-none absolute bottom-4 left-4 rounded-2xl border border-light-primary/30 bg-light-surface/95 px-3.5 py-1.5 font-title text-title-md text-light-primary shadow-sm"
          >
            {cheerBubble}
          </div>
        ) : null}
      </button>
    </div>
  );
}
