import { useEffect, useState } from 'react';

/**
 * Handcrafted editorial paper-cut / Nordic stationery SVG illustrations
 * for the Christmas & Winter 2026 theme.
 * Zero emojis, zero external stock images — crisp vector linework tuned
 * for both Warm Ivory (light) and Midnight Pine (dark) modes.
 */

export function BotanicalPineCorner({
  className = '',
  flipX = false,
}: {
  className?: string;
  flipX?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 220 150"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flipX ? { transform: 'scaleX(-1)' } : undefined}
    >
      {/* Main curved pine branch */}
      <path
        d="M-6 -4C38 22 76 34 128 38C152 40 176 48 198 62"
        stroke="#5C4432"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="dark:stroke-[#8C7056]"
      />
      <path
        d="M36 16C48 44 58 68 78 96"
        stroke="#5C4432"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="dark:stroke-[#8C7056]"
      />
      <path
        d="M84 31C96 52 108 66 126 84"
        stroke="#5C4432"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="dark:stroke-[#8C7056]"
      />

      {/* Layered pine needle tufts */}
      <g className="text-[#1F4234] dark:text-[#2D624C]" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        {/* Top sprig */}
        <path d="M18 8L28 -6M18 8L36 0M18 8L12 24M18 8L28 22" />
        <path d="M44 20L52 4M44 20L62 12M44 20L38 38M44 20L56 34" />
        <path d="M74 28L82 10M74 28L94 18M74 28L68 46M74 28L88 42" />
        <path d="M108 35L118 16M108 35L130 22M108 35L102 52M108 35L122 48" />
        <path d="M142 42L152 24M142 42L164 32M142 42L136 60M142 42L156 56" />
        <path d="M174 50L188 34M174 50L198 44M174 50L168 68M174 50L188 68" />
        {/* Lower secondary branch */}
        <path d="M52 52L36 46M52 52L38 66M52 52L68 48M52 52L66 64" />
        <path d="M68 82L50 78M68 82L56 98M68 82L84 78M68 82L82 96" />
        <path d="M104 60L90 74M104 60L118 54M104 60L116 74" />
        <path d="M124 80L110 92M124 80L138 76M124 80L136 94" />
      </g>

      {/* Secondary lighter sage/evergreen needles for depth */}
      <g className="text-[#3C6A55] dark:text-[#4D8A70]" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.85">
        <path d="M30 14L40 0M60 24L72 10M92 32L104 18M124 38L138 24M156 44L170 30" />
        <path d="M46 38L34 52M60 66L46 78M96 46L84 62M114 70L100 84" />
      </g>

      {/* Soft snow dust along top of pine boughs */}
      <g className="fill-white/90 dark:fill-[#EFF5F7]/70">
        <ellipse cx="30" cy="11" rx="7" ry="2.2" transform="rotate(14 30 11)" />
        <ellipse cx="66" cy="24" rx="8" ry="2.4" transform="rotate(12 66 24)" />
        <ellipse cx="108" cy="32" rx="9" ry="2.3" transform="rotate(8 108 32)" />
        <ellipse cx="152" cy="40" rx="8" ry="2.2" transform="rotate(16 152 40)" />
        <ellipse cx="182" cy="52" rx="6" ry="2" transform="rotate(24 182 52)" />
      </g>

      {/* Holly leaves */}
      <path
        d="M52 28C42 32 38 42 44 50C52 48 58 40 58 32L52 28Z"
        className="fill-[#25513E] dark:fill-[#336B53]"
        stroke="#183629"
        strokeWidth="0.8"
      />
      <path
        d="M62 28C72 30 78 38 76 48C68 46 60 40 58 32L62 28Z"
        className="fill-[#1F4234] dark:fill-[#295A45]"
        stroke="#183629"
        strokeWidth="0.8"
      />

      {/* Crimson winter berries with crisp white highlight */}
      <g>
        <circle cx="56" cy="30" r="5" fill="#A52B35" className="dark:fill-[#CF3F4C]" />
        <circle cx="64" cy="34" r="4.4" fill="#8C1F28" className="dark:fill-[#B8323E]" />
        <circle cx="53" cy="38" r="4.2" fill="#B8323D" className="dark:fill-[#DD525F]" />
        <circle cx="54.4" cy="28.3" r="1.2" fill="#FFF7EC" opacity="0.85" />
        <circle cx="62.5" cy="32.4" r="1" fill="#FFF7EC" opacity="0.8" />
        <circle cx="51.6" cy="36.5" r="1" fill="#FFF7EC" opacity="0.8" />
      </g>

      {/* Small distant berry cluster */}
      <g>
        <circle cx="128" cy="40" r="3.6" fill="#A52B35" className="dark:fill-[#CF3F4C]" />
        <circle cx="135" cy="44" r="3.2" fill="#8C1F28" className="dark:fill-[#B8323E]" />
        <circle cx="126.8" cy="38.8" r="0.9" fill="#FFF7EC" opacity="0.8" />
      </g>

      {/* Antique gold bow accent */}
      <g opacity="0.92">
        <path
          d="M57 25C48 16 39 19 42 26C44 30 51 28 57 25Z"
          fill="#C9AE74"
          stroke="#9B7E47"
          strokeWidth="0.9"
        />
        <path
          d="M59 25C68 16 77 19 74 26C72 30 65 28 59 25Z"
          fill="#B49A65"
          stroke="#9B7E47"
          strokeWidth="0.9"
        />
        <circle cx="58" cy="25" r="2.6" fill="#DEC084" stroke="#9B7E47" strokeWidth="0.8" />
      </g>
    </svg>
  );
}

export function HangingOrnament({
  variant = 'crimson',
  stringLength = 24,
  className = '',
  delay = '0s',
}: {
  variant?: 'crimson' | 'gold' | 'pine';
  stringLength?: number;
  className?: string;
  delay?: string;
}) {
  const fill =
    variant === 'crimson'
      ? '#A52B35'
      : variant === 'gold'
        ? '#C9AE74'
        : '#1F4234';
  const stroke =
    variant === 'crimson'
      ? '#7B1C24'
      : variant === 'gold'
        ? '#967942'
        : '#142B22';
  const accent = variant === 'gold' ? '#FFF5DE' : '#E7CA8E';
  const totalH = stringLength + 28;

  return (
    <div
      aria-hidden="true"
      className={`pfd-ornament-sway origin-top ${className}`}
      style={{ animationDelay: delay }}
    >
      <svg width="24" height={totalH} viewBox={`0 0 24 ${totalH}`} fill="none">
        <line
          x1="12"
          y1="0"
          x2="12"
          y2={stringLength}
          stroke="#B49A65"
          strokeWidth="1"
          strokeOpacity="0.85"
        />
        {/* Brass cap */}
        <rect
          x="9"
          y={stringLength}
          width="6"
          height="4"
          rx="1"
          fill="#C9AE74"
          stroke="#8E723E"
          strokeWidth="0.7"
        />
        {/* Bauble body */}
        {variant === 'gold' ? (
          <path
            d={`M12 ${stringLength + 4}C18 ${stringLength + 10} 20 ${stringLength + 16} 12 ${stringLength + 25}C4 ${stringLength + 16} 6 ${stringLength + 10} 12 ${stringLength + 4}Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth="0.9"
          />
        ) : (
          <circle
            cx="12"
            cy={stringLength + 14}
            r="9.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="0.9"
          />
        )}
        {/* Delicate horizontal band */}
        {variant !== 'gold' && (
          <path
            d={`M3.5 ${stringLength + 14}Q12 ${stringLength + 17.5} 20.5 ${stringLength + 14}`}
            stroke={accent}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.85"
          />
        )}
        {/* Crisp tiny star & highlight */}
        <path
          d={`M12 ${stringLength + 10.5}L12.6 ${stringLength + 12.2}L14.3 ${stringLength + 12.8}L12.6 ${stringLength + 13.4}L12 ${stringLength + 15.1}L11.4 ${stringLength + 13.4}L9.7 ${stringLength + 12.8}L11.4 ${stringLength + 12.2}Z`}
          fill={accent}
          opacity={variant === 'gold' ? 0.92 : 0.72}
        />
        <ellipse
          cx="8.6"
          cy={stringLength + 10.4}
          rx="1.6"
          ry="2.6"
          transform={`rotate(25 8.6 ${stringLength + 10.4})`}
          fill="white"
          opacity="0.32"
        />
      </svg>
    </div>
  );
}

/**
 * Hand-illustrated Scandinavian paper-cut Winter Village horizon sitting
 * seamlessly above the footer ribbon. Includes:
 * - Crescent moon & twinkling North Star
 * - Santa's sleigh pulled by two reindeer arcing across a dashed gold sky trail
 * - Cozy snow-roofed Nordic cabin with warm glowing windows & rising chimney smoke
 * - Layered snow-capped pine trees
 * - Classic Snowman with top hat, carrot nose, coal eyes & crimson knit scarf
 * - Jolly Santa Claus waving beside a burlap gift sack & wrapped presents
 * - Vintage lamppost casting soft warm light onto the snowbank
 */
export function WinterVillageHorizon({ className = '' }: { className?: string }) {
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileView(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden select-none pointer-events-none leading-[0] ${className}`}
    >
      <svg
        viewBox={isMobileView ? '672 0 506 248' : '0 0 1440 248'}
        preserveAspectRatio="xMidYMax slice"
        className="block w-full h-[180px] sm:h-[188px] lg:h-[224px]"
        fill="none"
      >
        <defs>
          <linearGradient id="wv-sky-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBF7F0" stopOpacity="0" />
            <stop offset="62%" stopColor="#E4ECF0" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#D7E4EB" stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id="wv-sky-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0C1411" stopOpacity="0" />
            <stop offset="60%" stopColor="#132520" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#1A322B" stopOpacity="0.92" />
          </linearGradient>
          <radialGradient id="wv-lamp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F7DC94" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#E8C26E" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#E8C26E" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft atmospheric winter horizon haze */}
        <rect x="0" y="0" width="1440" height="248" fill="url(#wv-sky-light)" className="dark:hidden" />
        <rect x="0" y="0" width="1440" height="248" fill="url(#wv-sky-dark)" className="hidden dark:block" />

        {/* Subtle crescent moon & North Star */}
        <g transform="translate(210, 50)">
          <path
            d="M12 -18C-2 -15 -10 -1 -6 13C-2 27 12 34 26 29C14 29 5 20 4 8C3 -3 7 -12 12 -18Z"
            className="fill-[#D7BA7A] dark:fill-[#F2DCA4]"
            opacity="0.9"
          />
          <g className="pfd-star-twinkle" style={{ transformOrigin: '34px -2px' }}>
            <path
              d="M34 -12L35.8 -4.2L43.5 -2L35.8 0.2L34 8L32.2 0.2L24.5 -2L32.2 -4.2Z"
              className="fill-[#B49A65] dark:fill-[#F8E7B9]"
            />
          </g>
        </g>

        {/* Scattered sky stars & delicate snowflakes */}
        <g className="fill-[#B49A65]/55 dark:fill-[#F5E7C4]/65">
          <circle cx="96" cy="48" r="1.8" />
          <circle cx="152" cy="84" r="1.4" />
          <circle cx="340" cy="38" r="1.6" />
          <circle cx="430" cy="64" r="1.3" />
          <circle cx="620" cy="28" r="1.8" />
          <circle cx="768" cy="54" r="1.5" />
          <circle cx="920" cy="32" r="1.6" />
          <circle cx="1064" cy="48" r="1.4" />
          <circle cx="1220" cy="36" r="1.8" />
          <circle cx="1340" cy="68" r="1.5" />
        </g>
        <g className="stroke-[#9EB6C2] dark:stroke-[#EBF3F7]" strokeWidth="1.2" strokeLinecap="round" opacity="0.72">
          <path d="M510 46v10M505 51h10M506.5 47.5l7 7M513.5 47.5l-7 7" />
          <path d="M1142 66v10M1137 71h10M1138.5 67.5l7 7M1145.5 67.5l-7 7" />
          <path d="M138 112v8M134 116h8M135 113l6 6M141 113l-6 6" />
          <path d="M1316 102v9M1311.5 106.5h9M1313 103.5l6 6M1319 103.5l-6 6" />
        </g>

        {/* Dashed antique-gold flight trail behind Santa's sleigh */}
        <path
          d="M420 112C540 84 656 78 764 76C820 75 870 68 912 58"
          stroke="#B49A65"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          strokeLinecap="round"
          opacity="0.58"
          className="dark:stroke-[#DEC084]"
        />

        {/* Santa's Sleigh & Two Leaping Reindeer Silhouette */}
        <g transform="translate(888, 40) rotate(-6)" className="pfd-sleigh-drift">
          <g className="fill-[#24322B] dark:fill-[#F3E6CC]">
            {/* Sleigh body */}
            <path d="M0 30H34C38 30 42 26 42 21V18H36C34 23 28 24 22 24H8C4 24 2 21 0 18Z" />
            <path
              d="M-4 35C-2 38 4 39 10 39H36C41 39 45 36 46 31"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="stroke-[#24322B] dark:stroke-[#F3E6CC]"
            />
            <line x1="8" y1="30" x2="8" y2="38" stroke="currentColor" strokeWidth="1.8" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
            <line x1="30" y1="30" x2="30" y2="38" stroke="currentColor" strokeWidth="1.8" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
            {/* Gift sack */}
            <ellipse cx="11" cy="21" rx="8" ry="6" />
            {/* Santa seated in sleigh */}
            <path d="M18 24C18 16 22 12 27 12C31 12 33 16 33 24Z" />
            <circle cx="26" cy="9.5" r="3.6" />
            {/* Santa pointed hat */}
            <path d="M23 7L27 2L31 7Z" />
            <circle cx="26.5" cy="1.8" r="1.4" />
            {/* Reins */}
            <path
              d="M32 16C50 20 74 18 96 17"
              fill="none"
              stroke="#B49A65"
              strokeWidth="1.1"
              className="dark:stroke-[#DEC084]"
            />
            {/* Reindeer 1 */}
            <g transform="translate(60, 14)">
              <ellipse cx="12" cy="10" rx="10" ry="4.5" />
              <path d="M20 8L25 1L28 3L24 10Z" />
              <ellipse cx="26" cy="2" rx="3.4" ry="2.1" />
              <path d="M25 0L23 -5M25 -2L28 -4M27 0L30 -4" fill="none" stroke="currentColor" strokeWidth="1.1" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
              <path d="M5 13L0 20M10 14L9 21M18 13L23 19M20 12L26 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
            </g>
            {/* Reindeer 2 (lead Rudolph!) */}
            <g transform="translate(94, 8)">
              <ellipse cx="12" cy="10" rx="10" ry="4.5" />
              <path d="M20 8L25 1L28 3L24 10Z" />
              <ellipse cx="26" cy="2" rx="3.4" ry="2.1" />
              <circle cx="29.6" cy="2.2" r="1.5" fill="#C63643" />
              <path d="M25 0L23 -5M25 -2L28 -4M27 0L30 -4" fill="none" stroke="currentColor" strokeWidth="1.1" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
              <path d="M5 13L0 20M10 14L9 21M18 13L23 19M20 12L26 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="stroke-[#24322B] dark:stroke-[#F3E6CC]" />
            </g>
          </g>
        </g>

        {/* Distant rolling snow hill layer */}
        <path
          d="M0 184C180 144 360 148 540 176C720 204 920 146 1120 162C1260 173 1360 158 1440 144V248H0V184Z"
          className="fill-[#E1EAEF] dark:fill-[#162C25]"
        />

        {/* Far distant miniature pine silhouettes */}
        <g className="fill-[#5D7B73]/55 dark:fill-[#1F3F34]">
          <path d="M98 164L112 132L126 164Z" />
          <path d="M122 162L134 138L146 162Z" />
          <path d="M520 176L534 144L548 176Z" />
          <path d="M542 178L554 152L566 178Z" />
          <path d="M968 162L982 130L996 162Z" />
          <path d="M1292 162L1308 124L1324 162Z" />
        </g>

        {/* Mid rolling snowbank */}
        <path
          d="M0 198C160 172 340 186 520 198C720 212 880 172 1080 182C1240 190 1350 174 1440 182V248H0V198Z"
          className="fill-[#EEF3F6] dark:fill-[#1C352C]"
        />

        {/* Cozy Nordic Wooden Cabin on Left-Center Hill */}
        <g transform="translate(278, 130)">
          {/* Curling chimney smoke */}
          <g className="pfd-smoke-rise">
            <circle cx="54" cy="-6" r="5" className="fill-white/75 dark:fill-[#D9E6EC]/35" />
            <circle cx="62" cy="-16" r="6.5" className="fill-white/60 dark:fill-[#D9E6EC]/28" />
            <circle cx="56" cy="-27" r="4.5" className="fill-white/45 dark:fill-[#D9E6EC]/20" />
          </g>
          {/* Chimney */}
          <rect x="46" y="4" width="13" height="22" rx="1" fill="#7D3338" />
          <rect x="44" y="2" width="17" height="4" rx="1.5" className="fill-[#FAF8F4] dark:fill-[#DDE7EC]" />
          {/* Cabin walls */}
          <rect x="10" y="34" width="68" height="44" fill="#8C5942" className="dark:fill-[#684333]" />
          {/* Subtle wood plank lines */}
          <path d="M10 46H78M10 58H78M10 68H78" stroke="#6E422E" strokeWidth="0.9" opacity="0.5" />
          {/* Pitched Roof */}
          <path d="M-2 38L44 4L90 38Z" fill="#6E282E" className="dark:fill-[#7E2832]" />
          {/* Thick snow cap on roof */}
          <path
            d="M-5 39L44 2L93 39C89 44 83 41 79 38C74 42 66 36 58 32L44 16L26 32C18 37 12 42 6 38C2 41 -2 43 -5 39Z"
            className="fill-[#FAF8F4] dark:fill-[#E3ECEF]"
          />
          {/* Crimson Door with tiny wreath */}
          <rect x="36" y="51" width="16" height="27" rx="1" fill="#A52B35" stroke="#5E1D22" strokeWidth="1" />
          <circle cx="44" cy="60" r="3.4" fill="none" stroke="#2D624C" strokeWidth="2.1" />
          <circle cx="44" cy="57.2" r="0.9" fill="#F0CE86" />
          <circle cx="48.5" cy="66" r="1.1" fill="#E8C67A" />
          {/* Warm glowing golden windows */}
          <rect x="17" y="47" width="13" height="14" rx="1" fill="#F5D37E" stroke="#5D3B2C" strokeWidth="1.2" />
          <path d="M23.5 47V61M17 54H30" stroke="#7A4C38" strokeWidth="1" />
          <rect x="58" y="47" width="13" height="14" rx="1" fill="#F5D37E" stroke="#5D3B2C" strokeWidth="1.2" />
          <path d="M64.5 47V61M58 54H71" stroke="#7A4C38" strokeWidth="1" />
          {/* Attic round window */}
          <circle cx="44" cy="26" r="4.8" fill="#F5D37E" stroke="#5D3B2C" strokeWidth="1.2" />
          {/* Draped warm twinkling fairy lights along cabin roof eave */}
          <path d="M2 38Q23 45 44 39Q65 45 86 38" stroke="#244536" strokeWidth="0.9" opacity="0.85" />
          {[
            { x: 10, y: 40.5, c: '#F6D372', d: '0s' },
            { x: 22, y: 42.5, c: '#CF4652', d: '0.6s' },
            { x: 34, y: 41.2, c: '#FFF5DC', d: '1.1s' },
            { x: 54, y: 41.2, c: '#F6D372', d: '0.4s' },
            { x: 66, y: 42.5, c: '#CF4652', d: '1.3s' },
            { x: 78, y: 40.5, c: '#FFF5DC', d: '0.8s' },
          ].map((b) => (
            <circle
              key={b.x}
              cx={b.x}
              cy={b.y}
              r="1.7"
              fill={b.c}
              className="pfd-fairy-bulb"
              style={{ transformOrigin: `${b.x}px ${b.y}px`, '--bulb-delay': b.d, '--bulb-dur': '2.6s' } as React.CSSProperties}
            />
          ))}
        </g>

        {/* Snow-capped Pine Tree Cluster (Left) */}
        <g transform="translate(86, 118)">
          <rect x="26" y="76" width="8" height="18" fill="#5D3E2E" />
          <path d="M30 8L8 46H52Z" className="fill-[#1F4234] dark:fill-[#2B5D48]" />
          <path d="M30 26L4 66H56Z" className="fill-[#1B3A2E] dark:fill-[#24523F]" />
          <path d="M30 44L0 82H60Z" className="fill-[#173228] dark:fill-[#1F4737]" />
          {/* Snow scallops */}
          <path d="M30 8L20 26C24 29 27 26 30 29C33 26 36 29 40 26Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" />
          <path d="M16 48C21 53 26 48 30 52C35 48 39 53 45 48L41 42H19Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" opacity="0.92" />
        </g>

        <g transform="translate(154, 134)">
          <rect x="20" y="58" width="7" height="14" fill="#5D3E2E" />
          <path d="M23.5 6L5 38H42Z" className="fill-[#2A5844] dark:fill-[#316851]" />
          <path d="M23.5 22L2 54H45Z" className="fill-[#224B39] dark:fill-[#295945]" />
          <path d="M23.5 38L0 66H47Z" className="fill-[#1D4031] dark:fill-[#234C3B]" />
          <path d="M23.5 6L15 21C18 23 21 21 23.5 23C26 21 29 23 32 21Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" />
        </g>

        {/* Vintage Lamppost with warm golden paper glow (Center-Left) */}
        <g transform="translate(462, 132)">
          <circle cx="8" cy="14" r="30" fill="url(#wv-lamp-glow)" />
          <rect x="6.5" y="18" width="3" height="62" fill="#2A322E" className="dark:fill-[#3E4C46]" />
          <path d="M2 78H14L12 72H4Z" fill="#2A322E" className="dark:fill-[#3E4C46]" />
          <path d="M2 12H14L12 22H4Z" fill="#F8DF95" stroke="#2A322E" strokeWidth="1.2" />
          <path d="M0 12L8 4L16 12Z" fill="#2A322E" className="dark:fill-[#495B53]" />
          {/* Snow tuft on lamp hat */}
          <path d="M2 9L8 3L14 9Z" className="fill-[#FAF8F4] dark:fill-[#E3ECEF]" />
        </g>

        {/* Snow-capped Pine Tree (Center) */}
        <g transform="translate(690, 128)">
          <rect x="24" y="64" width="7" height="16" fill="#5D3E2E" />
          <path d="M27.5 6L8 40H47Z" className="fill-[#224B39] dark:fill-[#2B5D48]" />
          <path d="M27.5 24L4 56H51Z" className="fill-[#1B3A2E] dark:fill-[#24523F]" />
          <path d="M27.5 40L0 72H55Z" className="fill-[#163026] dark:fill-[#1D4334]" />
          {/* Tiny vintage ornaments on center tree */}
          <circle cx="22" cy="36" r="2.2" fill="#C63643" />
          <circle cx="34" cy="48" r="2.1" fill="#E3C175" />
          <circle cx="18" cy="56" r="2" fill="#E3C175" />
          <circle cx="38" cy="62" r="2.2" fill="#C63643" />
          {/* Tree topper star */}
          <path d="M27.5 0L29 4.2L33.2 5.2L29.8 7.5L30.8 11.4L27.5 9L24.2 11.4L25.2 7.5L21.8 5.2L26 4.2Z" fill="#DEC084" />
          <path d="M27.5 8L19 23C22 25 25 22 27.5 25C30 22 33 25 36 23Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" />
        </g>

        {/* CLASSIC CHARMING SNOWMAN (Center-Right Hero!) */}
        <g transform="translate(804, 128)">
          {/* Twig arms */}
          <path d="M12 52L-8 38M-3 42L-1 33M-5 40L-12 42" stroke="#5A3D2B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M52 52L72 36M66 40L64 31M68 38L76 41" stroke="#5A3D2B" strokeWidth="2.4" strokeLinecap="round" />
          {/* Ground shadow */}
          <ellipse cx="32" cy="86" rx="26" ry="5" className="fill-[#BFCED6]/55 dark:fill-black/35" />
          {/* Bottom snowball */}
          <circle cx="32" cy="69" r="19" className="fill-[#FFFFFF] dark:fill-[#EFF4F6]" stroke="#C9D6DE" strokeWidth="1" />
          <path d="M17 77C22 86 42 86 47 77C42 81 24 81 17 77Z" className="fill-[#DCE7EE] dark:fill-[#CFDCE3]" />
          {/* Middle snowball */}
          <circle cx="32" cy="46" r="14.5" className="fill-[#FFFFFF] dark:fill-[#EFF4F6]" stroke="#C9D6DE" strokeWidth="1" />
          {/* 3 coal buttons */}
          <circle cx="32" cy="44" r="1.8" fill="#2A2421" />
          <circle cx="32" cy="52" r="1.8" fill="#2A2421" />
          <circle cx="32" cy="64" r="2" fill="#2A2421" />
          {/* Crimson knitted scarf */}
          <path
            d="M19 36C24 41 40 41 45 36L46 42C39 46 25 46 18 42Z"
            fill="#A52B35"
            stroke="#7B1D25"
            strokeWidth="0.9"
          />
          <path d="M39 40L47 58L40 60L35 42Z" fill="#B8323D" stroke="#7B1D25" strokeWidth="0.9" />
          {/* Scarf stripes */}
          <path d="M22 39.5H42" stroke="#E8C983" strokeWidth="1.2" opacity="0.8" />
          <path d="M38 51L44 49.5M40 56L46 54.5" stroke="#E8C983" strokeWidth="1.2" opacity="0.85" />
          {/* Head snowball */}
          <circle cx="32" cy="24" r="11.5" className="fill-[#FFFFFF] dark:fill-[#EFF4F6]" stroke="#C9D6DE" strokeWidth="1" />
          {/* Rosy cheeks */}
          <circle cx="25" cy="26.5" r="2.1" fill="#E39095" opacity="0.6" />
          <circle cx="39" cy="26.5" r="2.1" fill="#E39095" opacity="0.6" />
          {/* Coal eyes & gentle smile */}
          <circle cx="28" cy="21" r="1.5" fill="#241C18" />
          <circle cx="36" cy="21" r="1.5" fill="#241C18" />
          <path d="M27.5 29.5Q32 32.5 36.5 29.5" stroke="#241C18" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          {/* Carrot nose */}
          <path d="M32 23.5L43 26L32 27Z" fill="#D96B27" stroke="#A84B14" strokeWidth="0.6" strokeLinejoin="round" />
          {/* Classic Dark Top Hat with crimson ribbon & holly */}
          <rect x="17" y="12.5" width="30" height="3.8" rx="1.5" fill="#241C18" />
          <rect x="22" y="-1" width="20" height="14" rx="2" fill="#2F2622" />
          <rect x="22" y="9" width="20" height="3.6" fill="#A52B35" />
          <circle cx="26" cy="9" r="2" fill="#1F4234" />
          <circle cx="27.5" cy="10.2" r="1.2" fill="#E8C983" />
        </g>

        {/* JOLLY SANTA CLAUS WITH GIFT SACK & PRESENTS (Right-Center Hero!) */}
        <g transform="translate(1058, 128)">
          {/* Ground shadow */}
          <ellipse cx="34" cy="84" rx="34" ry="5.5" className="fill-[#BFCED6]/55 dark:fill-black/35" />
          {/* Burlap Gift Sack behind Santa */}
          <ellipse cx="14" cy="59" rx="15" ry="19" transform="rotate(-12 14 59)" fill="#A98256" stroke="#7A5A37" strokeWidth="1" />
          <path d="M10 42L6 34M14 41L16 33" stroke="#7A5A37" strokeWidth="1.4" strokeLinecap="round" />
          {/* Boots */}
          <ellipse cx="29" cy="80" rx="6.5" ry="4" fill="#241C18" />
          <ellipse cx="44" cy="80" rx="6.5" ry="4" fill="#241C18" />
          {/* Waving arm (left/outer) */}
          <path d="M47 45C56 41 62 34 62 28" stroke="#A52B35" strokeWidth="8.5" strokeLinecap="round" />
          <circle cx="62" cy="26" r="4.2" fill="#FAF6EE" />
          <circle cx="62.5" cy="24.5" r="3.4" fill="#241C18" />
          {/* Holding sack arm */}
          <path d="M26 46L18 49" stroke="#A52B35" strokeWidth="8" strokeLinecap="round" />
          <circle cx="17" cy="49" r="3.4" fill="#241C18" />
          {/* Crimson Coat */}
          <path
            d="M19 74C19 49 24 38 36 38C48 38 53 49 53 74Z"
            fill="#A52B35"
            stroke="#7B1D25"
            strokeWidth="1"
          />
          {/* White fur coat trim (bottom + center strip) */}
          <rect x="17" y="70" width="38" height="7" rx="3.5" fill="#FAF7F0" stroke="#DDD4C7" strokeWidth="0.8" />
          <rect x="33.5" y="40" width="5" height="32" rx="2" fill="#FAF7F0" />
          {/* Belt & antique-gold buckle */}
          <rect x="20" y="57" width="32" height="5.5" rx="1" fill="#241C18" />
          <rect x="31.5" y="56.2" width="9" height="7" rx="1.2" fill="none" stroke="#DEC084" strokeWidth="2" />
          {/* Head */}
          <circle cx="36" cy="28" r="10.5" fill="#F2C8AA" stroke="#D3A281" strokeWidth="0.8" />
          {/* Fluffy white beard */}
          <path
            d="M25.5 29C25.5 40 31 46 36 46C41 46 46.5 40 46.5 29C44 33 40 34 36 34C32 34 28 33 25.5 29Z"
            fill="#FFFFFF"
            stroke="#DCE3E8"
            strokeWidth="0.8"
          />
          {/* Eyes & rosy nose */}
          <circle cx="32.5" cy="25.5" r="1.2" fill="#241C18" />
          <circle cx="39.5" cy="25.5" r="1.2" fill="#241C18" />
          <circle cx="36" cy="29" r="2.1" fill="#DE8C84" />
          {/* Iconic Santa Hat with cream brim & pom-pom */}
          <path d="M25.5 21C27 10 38 6 47 13L53 19C47 15 41 18 36 21Z" fill="#A52B35" stroke="#7B1D25" strokeWidth="0.8" />
          <rect x="24" y="18.5" width="24" height="5.2" rx="2.6" fill="#FAF7F0" stroke="#DDD4C7" strokeWidth="0.7" />
          <circle cx="53" cy="20" r="3.4" fill="#FAF7F0" stroke="#DDD4C7" strokeWidth="0.7" />

          {/* Wrapped Holiday Gifts beside Santa */}
          <g transform="translate(62, 62)">
            <rect x="0" y="6" width="18" height="16" rx="1.5" fill="#1F4234" stroke="#142B22" strokeWidth="0.8" />
            <rect x="7.5" y="6" width="3" height="16" fill="#DEC084" />
            <rect x="0" y="12.5" width="18" height="3" fill="#DEC084" />
            <path d="M9 6C5 1 3 5 9 6ZM9 6C13 1 15 5 9 6Z" fill="#DEC084" />
          </g>
          <g transform="translate(82, 68)">
            <rect x="0" y="2" width="15" height="14" rx="1.5" fill="#C9AE74" stroke="#9A7D43" strokeWidth="0.8" />
            <rect x="6" y="2" width="3" height="14" fill="#A52B35" />
            <rect x="0" y="7.5" width="15" height="2.8" fill="#A52B35" />
          </g>
        </g>

        {/* Snow-capped Pine Grove (Far Right) */}
        <g transform="translate(1224, 114)">
          <rect x="28" y="80" width="8" height="18" fill="#5D3E2E" />
          <path d="M32 6L9 46H55Z" className="fill-[#1F4234] dark:fill-[#2B5D48]" />
          <path d="M32 26L4 68H60Z" className="fill-[#1B3A2E] dark:fill-[#24523F]" />
          <path d="M32 46L0 86H64Z" className="fill-[#173228] dark:fill-[#1F4737]" />
          <path d="M32 6L21 25C25 28 29 25 32 28C35 25 39 28 43 25Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" />
          <path d="M18 49C23 54 28 49 32 53C37 49 41 54 47 49L43 43H21Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" opacity="0.92" />
        </g>

        <g transform="translate(1312, 138)">
          <rect x="20" y="54" width="6" height="12" fill="#5D3E2E" />
          <path d="M23 4L5 36H41Z" className="fill-[#2B5A46] dark:fill-[#316851]" />
          <path d="M23 22L2 52H44Z" className="fill-[#214837] dark:fill-[#295945]" />
          <path d="M23 36L0 62H46Z" className="fill-[#1A3B2D] dark:fill-[#234C3B]" />
          <path d="M23 4L15 19C18 21 21 19 23 21C25 19 28 21 31 19Z" className="fill-[#FBF9F5] dark:fill-[#E3ECEF]" />
        </g>

        {/* Foreground Soft Snowdrift seamlessly meeting the footer surface */}
        <path
          d="M0 218C180 202 360 226 560 212C760 198 940 228 1140 214C1280 204 1370 218 1440 210V248H0V218Z"
          className="fill-[#FAF4EA] dark:fill-[#0D1613]"
        />
        {/* Delicate highlight crest along the foreground snowbank */}
        <path
          d="M0 218C180 202 360 226 560 212C760 198 940 228 1140 214C1280 204 1370 218 1440 210"
          className="stroke-white/90 dark:stroke-[#DCE7EC]/18"
          strokeWidth="2.5"
          fill="none"
        />
      </svg>
    </div>
  );
}

/**
 * Delicate twinkling fairy-light string garland stretched beneath the navbar
 * (full desktop width or compact mobile header). Zero emojis, pure crisp SVG.
 */
export function FairyLightsGarland({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const bulbs = compact
    ? [
        { x: 26, y: 12, color: '#F2C96B', delay: '0s', dur: '2.4s' },
        { x: 64, y: 15, color: '#CF4652', delay: '0.5s', dur: '2.9s' },
        { x: 104, y: 14, color: '#FBF5E6', delay: '1.1s', dur: '2.6s' },
        { x: 148, y: 11, color: '#F2C96B', delay: '0.3s', dur: '3.1s' },
        { x: 194, y: 14, color: '#3F8E6E', delay: '0.9s', dur: '2.7s' },
        { x: 238, y: 15, color: '#CF4652', delay: '1.4s', dur: '2.5s' },
        { x: 282, y: 12, color: '#FBF5E6', delay: '0.7s', dur: '3.0s' },
        { x: 326, y: 14, color: '#F2C96B', delay: '1.2s', dur: '2.8s' },
        { x: 364, y: 11, color: '#CF4652', delay: '0.4s', dur: '2.6s' },
      ]
    : [
        { x: 60, y: 11, color: '#F2C96B', delay: '0s', dur: '2.5s' },
        { x: 132, y: 15, color: '#CF4652', delay: '0.4s', dur: '3.0s' },
        { x: 204, y: 17, color: '#FBF5E6', delay: '0.9s', dur: '2.6s' },
        { x: 276, y: 14, color: '#3F8E6E', delay: '1.3s', dur: '2.8s' },
        { x: 348, y: 10, color: '#F2C96B', delay: '0.2s', dur: '3.1s' },
        { x: 420, y: 14, color: '#CF4652', delay: '0.7s', dur: '2.4s' },
        { x: 492, y: 17, color: '#FBF5E6', delay: '1.5s', dur: '2.9s' },
        { x: 564, y: 14, color: '#F2C96B', delay: '0.6s', dur: '2.7s' },
        { x: 636, y: 10, color: '#3F8E6E', delay: '1.1s', dur: '3.2s' },
        { x: 708, y: 14, color: '#CF4652', delay: '0.3s', dur: '2.5s' },
        { x: 780, y: 17, color: '#FBF5E6', delay: '1.2s', dur: '2.8s' },
        { x: 852, y: 14, color: '#F2C96B', delay: '0.8s', dur: '2.6s' },
        { x: 924, y: 10, color: '#CF4652', delay: '1.6s', dur: '3.0s' },
        { x: 996, y: 14, color: '#3F8E6E', delay: '0.5s', dur: '2.7s' },
        { x: 1068, y: 17, color: '#F2C96B', delay: '1.0s', dur: '2.4s' },
        { x: 1140, y: 14, color: '#FBF5E6', delay: '0.2s', dur: '2.9s' },
        { x: 1212, y: 11, color: '#CF4652', delay: '1.4s', dur: '2.6s' },
      ];

  const vb = compact ? '0 0 390 26' : '0 0 1280 28';
  const wirePath = compact
    ? 'M0 4Q48 20 96 10Q144 20 192 10Q240 20 288 10Q336 20 390 6'
    : 'M0 4Q90 22 180 12Q270 22 360 8Q450 22 540 12Q630 22 720 8Q810 22 900 12Q990 22 1080 8Q1170 22 1280 6';

  return (
    <svg
      aria-hidden="true"
      viewBox={vb}
      preserveAspectRatio="none"
      fill="none"
      className={`pointer-events-none block w-full overflow-visible ${compact ? 'h-[20px]' : 'h-[24px]'} ${className}`}
    >
      {/* Draped dark pine wire */}
      <path
        d={wirePath}
        stroke="#244536"
        strokeWidth={compact ? '1.3' : '1.6'}
        strokeOpacity="0.82"
        className="dark:stroke-[#54836E]"
      />
      {/* Twinkling vintage teardrop bulbs */}
      {bulbs.map((b, i) => (
        <g
          key={i}
          className="pfd-fairy-bulb"
          style={{
            transformOrigin: `${b.x}px ${b.y}px`,
            '--bulb-dur': b.dur,
            '--bulb-delay': b.delay,
          } as React.CSSProperties}
        >
          {/* Soft warm halo */}
          <circle cx={b.x} cy={b.y + 3} r={compact ? 5.5 : 7} fill={b.color} opacity="0.26" />
          {/* Tiny brass socket */}
          <rect x={b.x - 1.4} y={b.y - 2} width="2.8" height="2.8" rx="0.6" fill="#B49A65" />
          {/* Teardrop glass bulb */}
          <circle cx={b.x} cy={b.y + 3} r={compact ? 2.4 : 3.1} fill={b.color} />
          <circle cx={b.x - 0.8} cy={b.y + 2.2} r={compact ? 0.7 : 0.9} fill="#FFFFFF" opacity="0.72" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Real-time holiday countdown target:
 * - Before Dec 25, 2026: counts down to Christmas Day
 * - On Dec 25, 2026: displays festive Merry Christmas 2026 state
 * - After Dec 25, 2026: counts down to New Year 2027
 */
function useHolidayCountdown() {
  const compute = () => {
    const now = new Date();
    const xmasStart = new Date('2026-12-25T00:00:00+07:00').getTime();
    const xmasEnd = new Date('2026-12-26T00:00:00+07:00').getTime();
    const newYear = new Date('2027-01-01T00:00:00+07:00').getTime();
    const ms = now.getTime();
    if (ms < xmasStart) {
      const diff = xmasStart - ms;
      return {
        mode: 'xmas' as const,
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
      };
    }
    if (ms < xmasEnd) {
      return { mode: 'merry' as const, days: 0, hours: 0, mins: 0, secs: 0 };
    }
    if (ms < newYear) {
      const diff = newYear - ms;
      return {
        mode: 'newyear' as const,
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
      };
    }
    return { mode: 'celebrated' as const, days: 0, hours: 0, mins: 0, secs: 0 };
  };

  const [state, setState] = useState(compute);
  useEffect(() => {
    let id: number | null = null;
    const tick = () => {
      const next = compute();
      setState((prev) =>
        prev.mode === next.mode &&
        prev.days === next.days &&
        prev.hours === next.hours &&
        prev.mins === next.mins &&
        prev.secs === next.secs
          ? prev
          : next
      );
    };
    const start = () => {
      if (id !== null || document.visibilityState === 'hidden') return;
      id = window.setInterval(tick, 1000);
    };
    const stop = () => {
      if (id !== null) {
        window.clearInterval(id);
        id = null;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
        start();
      } else {
        stop();
      }
    };
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return state;
}

/**
 * Grand editorial Winter Wonderland holiday showcase card displayed
 * directly beneath the Hero banner on Desktop and Mobile.
 */
export function WinterGreetingStrip({ isEn = false }: { isEn?: boolean }) {
  const cd = useHolidayCountdown();

  return (
    <div
      aria-label={isEn ? 'Winter & Christmas 2026 Greeting' : 'ต้อนรับฤดูหนาวและคริสต์มาส 2026'}
      className="relative w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-3 pb-1 sm:pt-7 sm:pb-3"
    >
      <div className="pfd-xmas-card relative overflow-hidden rounded-[22px] sm:rounded-[28px] border border-[#DFCBB0] dark:border-[#D4B77A]/30 bg-gradient-to-br from-[#FAF2E6]/96 via-[#FFFDF8]/96 to-[#E7F0EC]/96 dark:from-[#10201A]/96 dark:via-[#152820]/96 dark:to-[#221415]/95 px-4 py-4 sm:px-8 sm:py-6">
        {/* Candy-cane & pine micro ribbon along top edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[4px] pfd-candy-stripe opacity-90"
        />

        {/* Delicate drifting snowflakes inside card backdrop */}
        <svg aria-hidden="true" viewBox="0 0 600 120" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 w-full h-full opacity-50 dark:opacity-35">
          <g className="fill-[#9FB9C6] dark:fill-[#EFF5F7]">
            <circle cx="48" cy="24" r="2.2" />
            <circle cx="132" cy="72" r="1.6" />
            <circle cx="240" cy="18" r="2" />
            <circle cx="342" cy="86" r="1.8" />
            <circle cx="458" cy="28" r="2.2" />
            <circle cx="536" cy="76" r="1.6" />
          </g>
          <g className="stroke-[#9EB7C4] dark:stroke-[#EBF3F7]" strokeWidth="1" strokeLinecap="round">
            <path d="M180 34v12M174 40h12M175.8 35.8l8.4 8.4M184.2 35.8l-8.4 8.4" />
            <path d="M402 44v10M397 49h10M398.5 45.5l7 7M405.5 45.5l-7 7" />
          </g>
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
          {/* Left: Snow-Globe Wreath Crest featuring Santa & Snowman together! */}
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              <svg viewBox="0 0 88 88" fill="none" className="w-[68px] h-[68px] sm:w-[84px] sm:h-[84px]" aria-hidden="true">
                {/* Outer wreath ring */}
                <circle cx="44" cy="42" r="36" className="fill-[#E4EFF4] dark:fill-[#1A332B]" stroke="#1F4234" strokeWidth="4.5" />
                <circle cx="44" cy="42" r="36" stroke="#2D624C" strokeWidth="2.5" strokeDasharray="6 5" />
                {/* Top crimson velvet bow */}
                <path d="M44 9C36 2 28 5 31 11C33 14 39 12 44 9Z" fill="#A52B35" stroke="#781C23" strokeWidth="0.9" />
                <path d="M44 9C52 2 60 5 57 11C55 14 49 12 44 9Z" fill="#B8323D" stroke="#781C23" strokeWidth="0.9" />
                <circle cx="44" cy="9" r="3" fill="#DEC084" />
                {/* Inside Snow Globe: snow hill */}
                <path d="M12 58C26 51 62 51 76 58A34 34 0 0 1 12 58Z" className="fill-white dark:fill-[#E5EEF2]" />
                {/* Mini Snowman (left) */}
                <circle cx="32" cy="54" r="9" className="fill-white dark:fill-[#EFF4F6]" stroke="#C5D4DC" strokeWidth="0.9" />
                <circle cx="32" cy="42" r="6.2" className="fill-white dark:fill-[#EFF4F6]" stroke="#C5D4DC" strokeWidth="0.9" />
                <path d="M26 47.5C29 50 35 50 38 47.5L38.5 50C35 52 29 52 25.5 50Z" fill="#A52B35" />
                <circle cx="30" cy="40.5" r="0.9" fill="#241C18" />
                <circle cx="34" cy="40.5" r="0.9" fill="#241C18" />
                <path d="M32 42L38 43.2L32 44Z" fill="#D96B27" />
                <rect x="24.5" y="34.5" width="15" height="2.2" rx="1" fill="#241C18" />
                <rect x="27" y="27.5" width="10" height="7" rx="1" fill="#2F2622" />
                <rect x="27" y="32" width="10" height="2.2" fill="#A52B35" />
                {/* Mini Santa (right) */}
                <path d="M47 62C47 48 50 42 56 42C62 42 65 48 65 62Z" fill="#A52B35" stroke="#7A1C24" strokeWidth="0.8" />
                <rect x="54" y="43" width="4" height="19" fill="#FAF6EE" />
                <rect x="47" y="53" width="18" height="3.2" fill="#241C18" />
                <rect x="54" y="52.5" width="4" height="4.2" rx="0.6" fill="none" stroke="#DEC084" strokeWidth="1.2" />
                <circle cx="56" cy="37" r="6" fill="#F2C8AA" />
                <path d="M50 38C50 44 53 47 56 47C59 47 62 44 62 38C60 40 52 40 50 38Z" fill="#FFFFFF" />
                <circle cx="54" cy="35.8" r="0.8" fill="#241C18" />
                <circle cx="58" cy="35.8" r="0.8" fill="#241C18" />
                <path d="M50 32.5C51 25 58 23 64 28L67 32C62 29 55 31 50 32.5Z" fill="#A52B35" />
                <rect x="49" y="31.5" width="14" height="3" rx="1.5" fill="#FAF6EE" />
                <circle cx="67.5" cy="32.5" r="2.2" fill="#FAF6EE" />
                {/* Falling snow specks inside globe */}
                <circle cx="24" cy="24" r="1.4" className="fill-white" />
                <circle cx="44" cy="20" r="1.2" className="fill-white" />
                <circle cx="64" cy="22" r="1.1" className="fill-white" />
                {/* Snow-globe wooden pedestal */}
                <path d="M22 76H66L62 84H26Z" fill="#784C35" stroke="#533322" strokeWidth="1" />
                <rect x="28" y="78" width="32" height="2" rx="1" fill="#DEC084" opacity="0.85" />
              </svg>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-xmas-serif text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-[#A52B35] dark:text-[#DEC084]">
                  Season&apos;s Greetings · Winter &amp; Christmas 2026
                </span>
              </div>
              <h2 className="text-sm sm:text-lg lg:text-xl font-bold text-[#1F4234] dark:text-[#F7F1E7] leading-snug">
                {isEn
                  ? 'Warm Winter Wishes for PRIZE & DICE'
                  : 'สุขสันต์เทศกาลคริสต์มาสและฤดูหนาว 2026 แด่พี่ไพรซ์และน้องไดซ์'}
              </h2>
              <p className="text-[11.5px] sm:text-xs text-[#62544A] dark:text-[#BEB3A2] leading-relaxed">
                {isEn
                  ? 'Celebrating the holiday season together with snowfall, songs, and memories.'
                  : 'ร่วมส่งต่อความอบอุ่นด้วยหิมะ เพลงเพราะ ๆ และความทรงจำดี ๆ ของวง DICE ตลอดเทศกาล'}
              </p>
            </div>
          </div>

          {/* Right: Live Real-time Holiday Countdown + Decorated Tree & Gifts */}
          <div className="flex items-center justify-between lg:justify-end gap-3 sm:gap-5 pt-2 border-t border-[#E3D5C1]/80 dark:border-[#D4B77A]/18 lg:pt-0 lg:border-t-0 shrink-0">
            {cd.mode === 'merry' ? (
              <div className="px-4 py-2 rounded-2xl bg-[#A52B35] text-[#FFF8EE] font-xmas-serif text-sm sm:text-base font-bold tracking-wider shadow-[0_8px_20px_-8px_rgba(165,43,53,0.55)]">
                Merry Christmas 2026
              </div>
            ) : cd.mode === 'celebrated' ? (
              <div className="px-4 py-2 rounded-2xl bg-[#1F4234] text-[#DEC084] font-xmas-serif text-sm sm:text-base font-bold tracking-wider">
                Happy New Year 2027
              </div>
            ) : (
              <div className="flex flex-col items-start lg:items-end gap-1">
                <span className="text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#A52B35] dark:text-[#DEC084]">
                  {cd.mode === 'xmas'
                    ? isEn
                      ? 'Countdown to Christmas Day'
                      : 'นับถอยหลังสู่วันคริสต์มาส'
                    : isEn
                      ? 'Countdown to New Year 2027'
                      : 'นับถอยหลังสู่ปีใหม่ 2027'}
                </span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {[
                    { val: cd.days, label: isEn ? 'D' : 'วัน' },
                    { val: cd.hours, label: isEn ? 'H' : 'ชม.' },
                    { val: cd.mins, label: isEn ? 'M' : 'น.' },
                    { val: cd.secs, label: isEn ? 'S' : 'วิ' },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="min-w-[44px] sm:min-w-[50px] px-2 py-1.5 rounded-xl bg-white/90 dark:bg-[#0C1713]/90 border border-[#DFCEB7] dark:border-[#D4B77A]/30 text-center shadow-[0_4px_12px_-6px_rgba(31,66,52,0.18)]"
                    >
                      <div className="text-sm sm:text-base font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums leading-none">
                        {String(unit.val).padStart(2, '0')}
                      </div>
                      <div className="text-[9px] font-medium text-[#62544A] dark:text-[#BEB3A2] mt-0.5 leading-none">
                        {unit.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mini ornamented Christmas tree & presents */}
            <svg viewBox="0 0 64 76" fill="none" className="w-[46px] h-[56px] sm:w-[58px] sm:h-[68px] shrink-0 pfd-xmas-gift-bob" aria-hidden="true">
              <rect x="28" y="59" width="8" height="12" fill="#63402D" />
              <path d="M32 10L12 38H52Z" className="fill-[#25513E] dark:fill-[#2E6850]" />
              <path d="M32 24L8 51H56Z" className="fill-[#1F4234] dark:fill-[#265844]" />
              <path d="M32 37L4 62H60Z" className="fill-[#173429] dark:fill-[#1D4636]" />
              {/* Snow edge scallops */}
              <path d="M32 10L23 24C26 26 29 24 32 26C35 24 38 26 41 24Z" className="fill-white/95" />
              {/* Garland gold chain */}
              <path d="M18 36Q32 42 46 36M12 50Q32 58 52 50" stroke="#DEC084" strokeWidth="1.3" strokeLinecap="round" opacity="0.88" />
              {/* Ornaments */}
              <circle cx="24" cy="31" r="2.6" fill="#C63643" />
              <circle cx="38" cy="44" r="2.5" fill="#DEC084" />
              <circle cx="20" cy="54" r="2.6" fill="#DEC084" />
              <circle cx="44" cy="55" r="2.6" fill="#C63643" />
              <circle cx="31" cy="46" r="2.2" fill="#FFFFFF" opacity="0.9" />
              {/* Glowing gold star */}
              <g className="pfd-star-twinkle" style={{ transformOrigin: '32px 7px' }}>
                <path d="M32 0L34 5.2L39.5 6.2L35.2 9.2L36.5 14.5L32 11.4L27.5 14.5L28.8 9.2L24.5 6.2L30 5.2Z" fill="#E8C779" />
              </g>
              {/* Tiny presents under tree */}
              <rect x="6" y="61" width="14" height="12" rx="1.5" fill="#A52B35" stroke="#751B22" strokeWidth="0.8" />
              <rect x="11.5" y="61" width="3" height="12" fill="#DEC084" />
              <rect x="44" y="62" width="14" height="11" rx="1.5" fill="#C9AE74" stroke="#8F733E" strokeWidth="0.8" />
              <rect x="49.5" y="62" width="3" height="11" fill="#A52B35" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
