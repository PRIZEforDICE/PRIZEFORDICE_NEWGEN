import type { CSSProperties, MouseEvent } from 'react';
import { useNewYearCountdown } from '../hooks/useSeasonalTheme';
import { getThaiZodiac, toThaiNumerals } from '../utils/seasonalTheme';

function SparkStar({
  cx,
  cy,
  r,
  fill = '#F4D890',
  opacity = 0.94,
  delay = '0s',
}: {
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  opacity?: number;
  delay?: string;
}) {
  const ir = r * 0.22;
  const d = `M${cx} ${cy - r} L${cx + ir} ${cy - ir} L${cx + r} ${cy} L${cx + ir} ${cy + ir} L${cx} ${cy + r} L${cx - ir} ${cy + ir} L${cx - r} ${cy} L${cx - ir} ${cy - ir} Z`;
  return (
    <path
      d={d}
      fill={fill}
      fillOpacity={opacity}
      className="pfd-star-twinkle"
      style={{ transformOrigin: `${cx}px ${cy}px`, animationDelay: delay }}
    />
  );
}

/**
 * Traditional Thai 4-petal Prachamyam (ดอกประจำยาม) rosette motif in gold leaf & jewel enamel.
 */
function PrachamyamRosette({
  cx,
  cy,
  size = 16,
  jewelFill = '#9E2436',
}: {
  cx: number;
  cy: number;
  size?: number;
  jewelFill?: string;
}) {
  const s = size;
  const h = s * 0.45;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      {/* Outer 4-petal golden diamond leaves */}
      <path d={`M0 ${-s} C${h} ${-h} ${h} ${-h} 0 0 C${-h} ${-h} ${-h} ${-h} 0 ${-s}Z`} fill="#E6C268" stroke="#8C651B" strokeWidth="0.7" />
      <path d={`M0 ${s} C${h} ${h} ${h} ${h} 0 0 C${-h} ${h} ${-h} ${h} 0 ${s}Z`} fill="#E6C268" stroke="#8C651B" strokeWidth="0.7" />
      <path d={`M${-s} 0 C${-h} ${-h} ${-h} ${-h} 0 0 C${-h} ${h} ${-h} ${h} ${-s} 0Z`} fill="#D4AE50" stroke="#8C651B" strokeWidth="0.7" />
      <path d={`M${s} 0 C${h} ${-h} ${h} ${-h} 0 0 C${h} ${h} ${h} ${h} ${s} 0Z`} fill="#D4AE50" stroke="#8C651B" strokeWidth="0.7" />
      {/* Corner minor gold leaf buds */}
      <circle cx={-s * 0.56} cy={-s * 0.56} r={s * 0.14} fill="#F9E7B6" />
      <circle cx={s * 0.56} cy={-s * 0.56} r={s * 0.14} fill="#F9E7B6" />
      <circle cx={-s * 0.56} cy={s * 0.56} r={s * 0.14} fill="#F9E7B6" />
      <circle cx={s * 0.56} cy={s * 0.56} r={s * 0.14} fill="#F9E7B6" />
      {/* Center Benjarong jewel */}
      <circle cx="0" cy="0" r={s * 0.3} fill={jewelFill} stroke="#FFF2CC" strokeWidth="0.8" />
      <circle cx="0" cy="0" r={s * 0.12} fill="#FFF7DF" />
    </g>
  );
}

/**
 * Hand-crafted Thai Lai Kanok (ลายกนก) gold-leaf flame scroll corner flourish
 * anchored by a Benjarong crimson/emerald Prachamyam rosette.
 */
export function NewYearCornerAccent({
  className = '',
  flipX = false,
}: {
  className?: string;
  flipX?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 250 200"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${flipX ? '-scale-x-100' : ''} ${className}`}
    >
      <defs>
        <linearGradient id="nyLaiThaiGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF0C4" stopOpacity="0.98" />
          <stop offset="45%" stopColor="#D7AE50" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#8F671B" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {/* Outer scalloped Benjarong gold border rails */}
      <path d="M4 176 L4 12 C4 8 8 4 12 4 L210 4" stroke="url(#nyLaiThaiGold)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 152 L12 18 C12 14 14 12 18 12 L180 12" stroke="#D4AE50" strokeOpacity="0.5" strokeWidth="0.9" strokeDasharray="3 4" />

      {/* Horizontal sweeping Lai Kanok flame vine (ลายกนกเปลว) */}
      <path
        d="M28 18 C58 14 78 30 96 26 C114 22 126 10 144 12 C132 22 122 30 108 32 C128 32 148 18 174 22 C160 32 144 40 124 40 C150 42 178 28 214 32 C190 46 164 52 134 50 C100 48 64 38 30 52 Z"
        fill="url(#nyLaiThaiGold)"
        fillOpacity="0.72"
        stroke="#8C651B"
        strokeWidth="0.65"
        strokeLinejoin="round"
      />
      {/* Delicate secondary upward flame tips (กาบไผ่ / กนกสามตัว) */}
      <path
        d="M44 58 C66 44 82 54 102 44 C94 56 80 66 64 68 C82 70 96 60 112 58 C100 72 82 82 58 80 Z"
        fill="#E9C66E"
        fillOpacity="0.55"
        stroke="#8C651B"
        strokeWidth="0.55"
      />

      {/* Vertical sweeping Lai Kanok flame vine */}
      <path
        d="M18 30 C16 62 32 84 26 104 C20 122 10 134 12 154 C24 140 32 128 34 114 C36 132 24 152 28 176 C40 156 46 132 46 108 C46 78 36 52 50 32 Z"
        fill="url(#nyLaiThaiGold)"
        fillOpacity="0.7"
        stroke="#8C651B"
        strokeWidth="0.65"
        strokeLinejoin="round"
      />

      {/* Benjarong emerald enamel accent leaf curl */}
      <path
        d="M36 36 C64 42 86 64 96 92 C72 84 52 72 42 52 C38 62 46 78 58 92 C42 86 30 70 30 48 Z"
        fill="#1E5B52"
        fillOpacity="0.42"
        stroke="#D4AE50"
        strokeWidth="0.7"
      />

      {/* Iconic corner Prachamyam rosette jewel */}
      <PrachamyamRosette cx={30} cy={30} size={20} jewelFill="#9E2436" />

      {/* Minor trailing gold sparks & lotus droplets */}
      <SparkStar cx={154} cy={62} r={7} fill="#F4D890" delay="0.2s" />
      <SparkStar cx={76} cy={104} r={6} fill="#E79EB0" delay="1.0s" />
      <SparkStar cx={218} cy={22} r={5.5} fill="#FFF2CA" delay="1.5s" />
      <SparkStar cx={22} cy={182} r={5} fill="#E6C268" delay="0.7s" />
    </svg>
  );
}

/**
 * Thai Phuang Malai (พวงมาลัยดอกมะลิ) & golden temple-lantern festoon garland
 * draped gracefully beneath the floating header and mobile bar.
 */
export function NewYearLightsGarland({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const count = compact ? 9 : 17;
  const width = compact ? 360 : 1020;
  const height = compact ? 26 : 32;
  const step = width / (count + 1);
  const items = Array.from({ length: count }, (_, i) => {
    const x = Math.round(step * (i + 1));
    const norm = (i + 1) / (count + 1);
    const wave = Math.sin(norm * Math.PI * (compact ? 2 : 3));
    const y = Math.round(5 + Math.abs(wave) * (compact ? 11 : 15));
    const kind: 'jasmine' | 'marigold' | 'rose' =
      i % 3 === 0 ? 'marigold' : i % 3 === 1 ? 'jasmine' : 'rose';
    return {
      x,
      y,
      kind,
      dur: `${(2.2 + (i % 4) * 0.45).toFixed(2)}s`,
      delay: `${((i * 0.24) % 2.2).toFixed(2)}s`,
    };
  });

  const wireD = compact
    ? `M0 4 Q90 24 180 6 Q270 24 360 4`
    : `M0 4 Q170 30 340 6 Q510 30 680 6 Q850 30 1020 4`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={`w-full ${compact ? 'h-[22px]' : 'h-[28px]'} overflow-visible ${className}`}
    >
      {/* Braided gold silk cord */}
      <path d={wireD} stroke="#C9A24E" strokeOpacity="0.72" strokeWidth="1.4" />
      <path d={wireD} stroke="#FFF7E2" strokeOpacity="0.6" strokeWidth="0.7" strokeDasharray="2 3" />
      {items.map((item, i) => {
        const fill =
          item.kind === 'marigold'
            ? '#F3C146'
            : item.kind === 'jasmine'
              ? '#FFFDF5'
              : '#D66982';
        const glow =
          item.kind === 'marigold'
            ? '#F7D26A'
            : item.kind === 'jasmine'
              ? '#FFFDF0'
              : '#EE95AA';
        return (
          <g
            key={i}
            className="pfd-fairy-bulb"
            style={
              {
                transformOrigin: `${item.x}px ${item.y + 3}px`,
                '--bulb-dur': item.dur,
                '--bulb-delay': item.delay,
              } as CSSProperties
            }
          >
            <circle cx={item.x} cy={item.y + 3} r={compact ? 5.8 : 7.5} fill={glow} fillOpacity="0.22" />
            {/* Tiny 4-petal jasmine/marigold blossom */}
            <circle cx={item.x} cy={item.y + 0.5} r={compact ? 1.7 : 2.1} fill={fill} />
            <circle cx={item.x + (compact ? 2.1 : 2.6)} cy={item.y + 3} r={compact ? 1.7 : 2.1} fill={fill} />
            <circle cx={item.x} cy={item.y + 5.5} r={compact ? 1.7 : 2.1} fill={fill} />
            <circle cx={item.x - (compact ? 2.1 : 2.6)} cy={item.y + 3} r={compact ? 1.7 : 2.1} fill={fill} />
            <circle
              cx={item.x}
              cy={item.y + 3}
              r={compact ? 1.2 : 1.4}
              fill={item.kind === 'jasmine' ? '#D4A843' : '#FFF7D6'}
            />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Swaying Thai Uba (อุบะไทย — beaded jasmine & rose-gold floral tassel drop)
 * suspended beneath the far edges of the floating navbar.
 */
export function NewYearHangingStar({
  variant = 'gold',
  stringLength = 20,
  delay = '0s',
}: {
  variant?: 'gold' | 'pearl' | 'rose';
  stringLength?: number;
  delay?: string;
}) {
  const palette = {
    gold: { crown: '#D4A843', petal: '#F7D26A', tip: '#9E2436' },
    pearl: { crown: '#1E5B52', petal: '#FFFDF6', tip: '#D4A843' },
    rose: { crown: '#9E2436', petal: '#EC8FA5', tip: '#F3C862' },
  }[variant];

  const totalH = stringLength + 38;
  const top = stringLength;

  return (
    <svg
      width="24"
      height={totalH}
      viewBox={`0 0 24 ${totalH}`}
      fill="none"
      aria-hidden="true"
      className="pfd-ornament-sway overflow-visible"
      style={{ transformOrigin: '12px 0px', animationDelay: delay }}
    >
      {/* Braided golden cord */}
      <line x1="12" y1="0" x2="12" y2={top} stroke="#C9A24E" strokeWidth="1.1" />
      <circle cx="12" cy={top * 0.45} r="1.6" fill="#FFFDF5" stroke="#C9A24E" strokeWidth="0.6" />
      {/* Crown (ครอบอุบะลายทอง) */}
      <path
        d={`M6 ${top + 6} Q12 ${top - 2} 18 ${top + 6} L16 ${top + 10} L8 ${top + 10} Z`}
        fill={palette.crown}
        stroke="#F6DC94"
        strokeWidth="0.7"
      />
      {/* 3 cascading jasmine & Dok Rak Uba strands (ขาอุบะ) */}
      {[-5, 0, 5].map((dx, idx) => {
        const len = idx === 1 ? 22 : 16;
        return (
          <g key={dx}>
            <line x1={12 + dx} y1={top + 10} x2={12 + dx} y2={top + 10 + len} stroke="#E4C16B" strokeWidth="0.8" />
            <circle cx={12 + dx} cy={top + 14} r="1.7" fill="#FFFDF5" />
            <circle cx={12 + dx} cy={top + 19} r="1.6" fill={palette.petal} />
            {idx === 1 && <circle cx={12 + dx} cy={top + 24} r="1.5" fill="#FFFDF5" />}
            {/* Terminal red-gold rose bud (ดอกจำปา/กุหลาบ) */}
            <path
              d={`M${12 + dx} ${top + 10 + len - 2} L${12 + dx + 2.4} ${top + 10 + len + 2} L${12 + dx} ${top + 10 + len + 5} L${12 + dx - 2.4} ${top + 10 + len + 2} Z`}
              fill={palette.tip}
            />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Subtle Thai Lai Kanok starlight geometric accents flanking the live Canvas 2D fireworks.
 */
export function NewYearFireworksLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg viewBox="0 0 48 48" width="48" height="48" fill="none" className="hidden lg:block absolute top-18 left-[7%] opacity-40 dark:opacity-55">
        <SparkStar cx={24} cy={24} r={12} fill="#F4D890" delay="0.3s" />
      </svg>
      <svg viewBox="0 0 40 40" width="40" height="40" fill="none" className="hidden lg:block absolute top-28 right-[8%] opacity-40 dark:opacity-55">
        <SparkStar cx={20} cy={20} r={10} fill="#E69FB2" delay="1.4s" />
      </svg>
    </div>
  );
}

/**
 * Iconic Chao Phraya Riverfront New Year Countdown Skyline Horizon:
 * - พระปรางค์วัดอรุณราชวราราม (Wat Arun Central Prang + 4 Flanking Prangs) bathed in golden uplight
 * - มณฑป/ปราสาทไทย (Multi-tiered Thai royal gable roofs with ช่อฟ้า Chofah spires)
 * - สะพานพระราม ๘ (Rama VIII Golden Suspension Bridge)
 * - ชิงช้าสวรรค์ริมเจ้าพระยา (Asiatique Ferris Wheel turning slowly)
 * - โคมลอยยี่เป็ง (Glowing Yi Peng Thai Sky Lanterns rising into the night)
 * - กระทงประทีปและเงาสะท้อนน้ำสีทอง (Floating golden Krathong glow on Chao Phraya River)
 * - Monumental Thai-numeral crest: "สวัสดีปีใหม่ ๒๕๗๐"
 */
export function NewYearHorizon({
  targetYear = 2027,
  className = '',
}: {
  targetYear?: number;
  className?: string;
}) {
  const buddhistYearThai = toThaiNumerals(targetYear + 543);
  const zodiac = getThaiZodiac(targetYear);

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden select-none pointer-events-none ${className}`}
    >
      <svg
        viewBox="0 0 1440 270"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        className="w-full h-[168px] sm:h-[222px] lg:h-[268px] block"
      >
        <defs>
          <linearGradient id="nyThaiSkyLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCF9F2" stopOpacity="0" />
            <stop offset="46%" stopColor="#F2DFBF" stopOpacity="0.48" />
            <stop offset="82%" stopColor="#DCBD88" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#261B2A" stopOpacity="0.94" />
          </linearGradient>
          <linearGradient id="nyThaiSkyDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#070B16" stopOpacity="0" />
            <stop offset="42%" stopColor="#141830" stopOpacity="0.76" />
            <stop offset="80%" stopColor="#241B2D" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#080B18" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="nyWatArunGlow" x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#FCE18E" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#E9B84A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#E9B84A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="nySearchGold" x1="0.5" y1="1" x2="0.5" y2="0">
            <stop offset="0%" stopColor="#FCE49C" stopOpacity="0.38" />
            <stop offset="55%" stopColor="#F4D47A" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#F4D47A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="nyThaiGoldRail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9E2436" stopOpacity="0" />
            <stop offset="22%" stopColor="#E6C268" stopOpacity="0.82" />
            <stop offset="50%" stopColor="#FFF6DE" stopOpacity="0.98" />
            <stop offset="78%" stopColor="#D4748A" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#1E5B52" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Atmospheric sky gradient */}
        <rect width="1440" height="270" className="fill-[url(#nyThaiSkyLight)] dark:fill-[url(#nyThaiSkyDark)]" />

        {/* Sweeping celebratory countdown searchlight beams */}
        <g style={{ transformOrigin: '240px 230px' }} className="pfd-ny-searchlight-l">
          <polygon points="228,230 252,230 160,-20 60,-20" fill="url(#nySearchGold)" />
        </g>
        <g style={{ transformOrigin: '720px 230px' }} className="pfd-ny-searchlight-r">
          <polygon points="706,230 734,230 850,-20 740,-20" fill="url(#nySearchGold)" />
        </g>
        <g style={{ transformOrigin: '1200px 230px' }} className="pfd-ny-searchlight-l">
          <polygon points="1188,230 1212,230 1340,-20 1240,-20" fill="url(#nySearchGold)" />
        </g>

        {/* Warm sacred halo behind Wat Arun central prang */}
        <ellipse cx="720" cy="182" rx="185" ry="118" fill="url(#nyWatArunGlow)" />

        {/* Ornamental golden countdown arch framing the skyline */}
        <path d="M70 228 Q720 -28 1370 228" stroke="url(#nyThaiGoldRail)" strokeWidth="1.4" strokeDasharray="5 6" />
        <path d="M180 230 Q720 14 1260 230" stroke="#E9C66E" strokeOpacity="0.34" strokeWidth="0.9" />

        {/* Glowing Yi Peng Sky Lanterns (โคมลอยยี่เป็ง) drifting across the sky */}
        {[
          { x: 112, y: 128, s: 1.05, d: '0s' },
          { x: 268, y: 84, s: 0.82, d: '-2.2s' },
          { x: 454, y: 108, s: 0.92, d: '-4.1s' },
          { x: 584, y: 74, s: 0.72, d: '-1.5s' },
          { x: 856, y: 78, s: 0.76, d: '-3.4s' },
          { x: 988, y: 114, s: 0.9, d: '-0.8s' },
          { x: 1168, y: 88, s: 0.84, d: '-4.9s' },
          { x: 1326, y: 124, s: 1.0, d: '-2.8s' },
        ].map((l, i) => (
          <g
            key={i}
            className="pfd-ny-lantern-rise"
            style={{ animationDelay: l.d }}
            transform={`translate(${l.x} ${l.y}) scale(${l.s})`}
          >
            <circle cx="0" cy="0" r="12" fill="#F9D97B" fillOpacity="0.18" />
            <path d="M-5 -6 Q0 -9 5 -6 L4 5 Q0 7 -4 5 Z" fill="#FBE091" fillOpacity="0.92" stroke="#C88E26" strokeWidth="0.45" />
            <ellipse cx="0" cy="4.8" rx="3" ry="1.1" fill="#FFF9E6" />
          </g>
        ))}

        {/* Twinkling sacred stars */}
        {[
          [82, 42, 4.8, '0s'],
          [214, 30, 4.2, '1.1s'],
          [388, 48, 4.6, '0.5s'],
          [532, 22, 5.2, '1.8s'],
          [720, 14, 7.6, '0.1s'],
          [908, 22, 5.2, '1.5s'],
          [1052, 48, 4.6, '0.9s'],
          [1226, 30, 4.2, '1.9s'],
          [1358, 42, 4.8, '1.2s'],
        ].map(([cx, cy, r, d], i) => (
          <SparkStar
            key={i}
            cx={cx as number}
            cy={cy as number}
            r={r as number}
            fill={i % 3 === 1 ? '#EC94A8' : '#F6DC94'}
            delay={d as string}
          />
        ))}

        {/* Monumental Thai Buddhist Era New Year Crest with Royal Thai Typography */}
        <text
          x="720"
          y="74"
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="700"
          letterSpacing="3.5"
          className="font-thai-royal fill-[#9E2436]/86 dark:fill-[#F6DC94]/95"
        >
          สวัสดีปีใหม่ · {zodiac.th}
        </text>
        <text
          x="720"
          y="122"
          textAnchor="middle"
          fontSize="44"
          fontWeight="700"
          letterSpacing="10"
          className="font-thai-royal fill-[#9A6F1B]/78 dark:fill-[#FBE49E]/92"
        >
          พ.ศ. {buddhistYearThai}
        </text>
        <text
          x="720"
          y="141"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="4.5"
          className="fill-[#7A5B1F]/80 dark:fill-[#EED493]/82 uppercase"
        >
          มหัศจรรย์เจ้าพระยา · ประเทศไทย · {targetYear}
        </text>

        {/* Distant gently rotating Asiatique Riverside Ferris Wheel */}
        <g transform="translate(1078 190)">
          <g className="pfd-ny-wheel-spin" style={{ transformOrigin: '0px 0px' }}>
            <circle cx="0" cy="0" r="30" stroke="#F0D07A" strokeOpacity="0.68" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="22" stroke="#FCE7AE" strokeOpacity="0.35" strokeWidth="0.85" />
            {Array.from({ length: 12 }, (_, i) => {
              const rad = (i * 30 * Math.PI) / 180;
              return (
                <g key={i}>
                  <line x1="0" y1="0" x2={Math.cos(rad) * 30} y2={Math.sin(rad) * 30} stroke="#E8C87A" strokeOpacity="0.46" strokeWidth="0.85" />
                  <circle cx={Math.cos(rad) * 30} cy={Math.sin(rad) * 30} r="2.2" fill={i % 2 === 0 ? '#FFF2CC' : '#EC8FA5'} />
                </g>
              );
            })}
          </g>
          <path d="M-18 42 L0 0 L18 42" stroke="#2D2338" strokeWidth="2.8" className="dark:stroke-[#1B2038]" />
        </g>

        {/* Rama VIII Asymmetric Golden Suspension Bridge (สะพานพระราม ๘) */}
        <g stroke="#F0CE74" strokeOpacity="0.58" strokeWidth="0.95">
          <line x1="318" y1="138" x2="175" y2="226" />
          <line x1="318" y1="138" x2="210" y2="226" />
          <line x1="318" y1="138" x2="245" y2="226" />
          <line x1="318" y1="138" x2="280" y2="226" />
          <line x1="318" y1="138" x2="352" y2="226" />
          <line x1="318" y1="138" x2="388" y2="226" />
          <line x1="318" y1="138" x2="424" y2="226" />
          <line x1="318" y1="138" x2="462" y2="226" />
        </g>
        {/* Golden bridge pylon */}
        <path d="M312 228 L318 134 L324 228 Z" className="fill-[#251E32] dark:fill-[#0C1226]" stroke="#E6C268" strokeOpacity="0.55" strokeWidth="0.7" />

        {/* Distant Bangkok riverside skyline behind Wat Arun */}
        <path
          d="M0 270V208H48V182H86V208H132V168H166V208H212V186H258V208H442V178H488V208H538V172H568V208H872V172H906V208H958V180H1002V208H1134V164H1176V208H1226V174H1276V208H1328V166H1366V188H1400V208H1440V270Z"
          className="fill-[#B99E7D]/48 dark:fill-[#161A31]/78"
        />

        {/* Traditional Golden Bell-shaped Thai Chedi (เจดีย์ทรงระฆัง) */}
        <g transform="translate(468 232)">
          <rect x="-22" y="-10" width="44" height="10" rx="1" className="fill-[#22172B] dark:fill-[#0A0F20]" stroke="#E8C268" strokeOpacity="0.6" strokeWidth="0.7" />
          <path
            d="M-16 -10 C-16 -24 -10 -32 -7 -40 L-4 -52 L-2 -68 L0 -80 L2 -68 L4 -52 L7 -40 C10 -32 16 -24 16 -10 Z"
            className="fill-[#291C30] dark:fill-[#0D1326]"
            stroke="#F5D57C"
            strokeOpacity="0.78"
            strokeWidth="0.9"
          />
          <line x1="-12" y1="-22" x2="12" y2="-22" stroke="#FCE49C" strokeOpacity="0.55" strokeWidth="0.75" />
          <line x1="-6" y1="-44" x2="6" y2="-44" stroke="#FCE49C" strokeOpacity="0.65" strokeWidth="0.75" />
          <circle cx="0" cy="-80" r="1.8" fill="#FFF4D0" />
        </g>

        {/* Iconic Left Thai Palace Multi-tiered Roof with Chofah (ช่อฟ้า) */}
        <g transform="translate(544 188)">
          <path d="M0 44 L8 30 L18 30 L28 18 L38 18 L48 8 L58 18 L68 18 L78 30 L88 30 L96 44 Z" className="fill-[#23192D] dark:fill-[#0A0F20]" stroke="#E5BF66" strokeOpacity="0.62" strokeWidth="0.9" />
          {/* Chofah spires */}
          <path d="M48 8 L46 0 L50 4 L52 0 L48 8 Z" fill="#F6DC94" />
          <path d="M28 18 L24 12 L29 15 Z" fill="#E6C268" />
          <path d="M68 18 L72 12 L67 15 Z" fill="#E6C268" />
        </g>

        {/* Iconic Right Thai Palace Multi-tiered Roof with Chofah (ช่อฟ้า) */}
        <g transform="translate(800 188)">
          <path d="M0 44 L8 30 L18 30 L28 18 L38 18 L48 8 L58 18 L68 18 L78 30 L88 30 L96 44 Z" className="fill-[#23192D] dark:fill-[#0A0F20]" stroke="#E5BF66" strokeOpacity="0.62" strokeWidth="0.9" />
          <path d="M48 8 L46 0 L50 4 L52 0 L48 8 Z" fill="#F6DC94" />
          <path d="M28 18 L24 12 L29 15 Z" fill="#E6C268" />
          <path d="M68 18 L72 12 L67 15 Z" fill="#E6C268" />
        </g>

        {/* ===== HERO SILHOUETTE: พระปรางค์วัดอรุณราชวราราม (Wat Arun Temple of Dawn) ===== */}
        <g transform="translate(720 232)">
          {/* Wide terraced plinth base */}
          <rect x="-112" y="-12" width="224" height="12" rx="1" className="fill-[#201627] dark:fill-[#090E1D]" stroke="#E8C268" strokeOpacity="0.58" strokeWidth="0.8" />
          <rect x="-88" y="-22" width="176" height="10" rx="1" className="fill-[#24192C] dark:fill-[#0B1122]" stroke="#E8C268" strokeOpacity="0.55" strokeWidth="0.7" />
          {/* Left & Right flanking minor prangs (ปรางค์ทิศ) */}
          {[-72, 72].map((px) => (
            <g key={px} transform={`translate(${px} -22)`}>
              <path
                d="M-16 0 L-14 -14 L-11 -16 L-10 -28 L-7 -34 L-4 -42 L-1 -54 L0 -62 L1 -54 L4 -42 L7 -34 L10 -28 L11 -16 L14 -14 L16 0 Z"
                className="fill-[#261B2E] dark:fill-[#0C1226]"
                stroke="#F2CF78"
                strokeOpacity="0.68"
                strokeWidth="0.75"
              />
              <circle cx="0" cy="-62" r="1.8" fill="#FFF2CC" />
            </g>
          ))}
          {/* Central Majestic Wat Arun Prang (พระปรางค์ประธาน) */}
          <path
            d="M-40 -22 L-36 -36 L-30 -40 L-27 -56 L-22 -60 L-19 -76 L-14 -82 L-11 -96 L-6 -108 L-2 -124 L0 -138 L2 -124 L6 -108 L11 -96 L14 -82 L19 -76 L22 -60 L27 -56 L30 -40 L36 -36 L40 -22 Z"
            className="fill-[#1E1426] dark:fill-[#080D1C]"
            stroke="#F7DA88"
            strokeOpacity="0.88"
            strokeWidth="1.05"
          />
          {/* Illuminated golden cornice bands on Wat Arun */}
          <g stroke="#FCE49C" strokeOpacity="0.62" strokeWidth="0.9">
            <line x1="-36" y1="-36" x2="36" y2="-36" />
            <line x1="-27" y1="-56" x2="27" y2="-56" />
            <line x1="-19" y1="-76" x2="19" y2="-76" />
            <line x1="-12" y1="-94" x2="12" y2="-94" />
          </g>
          {/* Radiant Noppachul spire crown atop Wat Arun (ยอดนภศูล) */}
          <path d="M0 -138 L-1.5 -148 L0 -156 L1.5 -148 Z" fill="#FFF4D0" />
          <SparkStar cx={0} cy={-156} r={5.5} fill="#FFF5D4" delay="0.4s" />
          {/* Warm glowing sanctuary arched niches */}
          <circle cx="0" cy="-46" r="2.8" fill="#FCE292" fillOpacity="0.9" />
          <circle cx="0" cy="-68" r="2.2" fill="#FCE292" fillOpacity="0.82" />
          <circle cx="-22" cy="-29" r="1.8" fill="#F4C960" fillOpacity="0.8" />
          <circle cx="22" cy="-29" r="1.8" fill="#F4C960" fillOpacity="0.8" />
        </g>

        {/* Left & Right Riverside Skyline Blocks */}
        <path
          d="M0 232V204H36V180H68V204H106V170H142V204H190V182H240V232Z"
          className="fill-[#1D1728] dark:fill-[#090E1E]"
        />
        <path
          d="M1190 232V190H1226V162H1262V200H1300V176H1342V200H1384V174H1418V200H1440V232Z"
          className="fill-[#1D1728] dark:fill-[#090E1E]"
        />

        {/* Chao Phraya River surface with glowing golden Krathong lights & animated reflections */}
        <rect x="0" y="232" width="1440" height="38" className="fill-[#131022] dark:fill-[#050814]" />
        <line x1="0" y1="232" x2="1440" y2="232" stroke="url(#nyThaiGoldRail)" strokeWidth="1.8" />

        {/* Shimmering golden Wat Arun reflection & river ripples */}
        <g className="pfd-ny-water-ripple" fillOpacity="0.48">
          <rect x="650" y="238" width="140" height="2.4" rx="1.2" fill="#F9DE8E" />
          <rect x="678" y="246" width="84" height="2.2" rx="1.1" fill="#FCE9B2" />
          <rect x="698" y="254" width="44" height="2" rx="1" fill="#E6C268" />
          <rect x="86" y="242" width="58" height="2" rx="1" fill="#E99FB2" />
          <rect x="292" y="244" width="72" height="2.2" rx="1" fill="#F6DC94" />
          <rect x="524" y="248" width="60" height="1.8" rx="0.9" fill="#E6C268" />
          <rect x="874" y="246" width="66" height="2" rx="1" fill="#F6DC94" />
          <rect x="1044" y="244" width="74" height="2" rx="1" fill="#E99FB2" />
          <rect x="1254" y="242" width="62" height="2" rx="1" fill="#F6DC94" />
        </g>

        {/* Iconic Suphannahong Royal Barge Procession silhouette (เรือพระที่นั่งสุพรรณหงส์) */}
        <g transform="translate(888 232)" className="pfd-ny-barge-glide">
          {/* Gilded hull sweeping up to Swan Prow (โขนเรือหงส์) and curling Stern */}
          <path
            d="M-64 -2 C-58 -12 -52 -24 -44 -28 C-48 -18 -46 -12 -40 -6 L38 -6 C48 -12 52 -22 58 -24 C56 -16 58 -10 62 -2 C40 4 -40 4 -64 -2 Z"
            fill="#1D1322"
            stroke="#F5D378"
            strokeOpacity="0.88"
            strokeWidth="1.05"
          />
          {/* Prow swan crest & tassel (พู่ห้อยโขนเรือ) */}
          <path d="M-44 -28 C-46 -32 -40 -34 -37 -30 C-40 -29 -42 -28 -44 -28 Z" fill="#FCE49C" />
          <line x1="-47" y1="-22" x2="-49" y2="-13" stroke="#E8C268" strokeWidth="0.9" />
          <circle cx="-49" cy="-12" r="1.4" fill="#E66F88" />
          {/* Royal Busabok Pavilion (บุษบก) at center */}
          <path
            d="M-12 -6 L-10 -18 L-6 -20 L-3 -27 L0 -34 L3 -27 L6 -20 L10 -18 L12 -6 Z"
            fill="#9E2436"
            stroke="#F7DA88"
            strokeWidth="0.85"
          />
          {/* Seven-tiered Royal Umbrella (ฉัตรทอง) flankers */}
          {[-24, 24].map((ux) => (
            <g key={ux} stroke="#F6DC94" strokeWidth="0.7">
              <line x1={ux} y1="-6" x2={ux} y2="-19" />
              <line x1={ux - 3} y1="-13" x2={ux + 3} y2="-13" />
              <line x1={ux - 2} y1="-16" x2={ux + 2} y2="-16" />
            </g>
          ))}
          {/* Row of golden ceremonial oars dipping toward the river */}
          {[-34, -22, -10, 2, 14, 26, 38].map((ox) => (
            <line
              key={ox}
              x1={ox}
              y1="0"
              x2={ox - 5}
              y2="9"
              stroke="#F5D378"
              strokeOpacity="0.65"
              strokeWidth="0.85"
            />
          ))}
        </g>

        {/* Traditional Northern/Thai Festive Tung Banners (ตุงมงคล) on both riverbanks */}
        {[
          { x: 112, c1: '#9E2436', c2: '#E6C268' },
          { x: 146, c1: '#1E5B52', c2: '#F6DC94' },
          { x: 1294, c1: '#1E5B52', c2: '#F6DC94' },
          { x: 1328, c1: '#9E2436', c2: '#E6C268' },
        ].map((t) => (
          <g key={t.x} transform={`translate(${t.x} 232)`}>
            <line x1="0" y1="0" x2="0" y2="-66" stroke="#D9B052" strokeWidth="1.2" />
            <g style={{ transformOrigin: '0px -64px' }} className="pfd-ny-tung-sway">
              <path d="M0 -64 L10 -60 L10 -44 L0 -46 Z" fill={t.c1} stroke={t.c2} strokeWidth="0.55" />
              <path d="M2 -44 L11 -39 L11 -26 L2 -29 Z" fill={t.c2} stroke={t.c1} strokeWidth="0.45" />
              <path d="M4 -26 L10 -22 L6 -14 L2 -22 Z" fill={t.c1} />
            </g>
          </g>
        ))}

        {/* Tiny floating glowing Krathongs (กระทงประทีป) on the river */}
        {[168, 412, 594, 742, 1068, 1296].map((kx, i) => (
          <g key={kx} transform={`translate(${kx} ${i % 2 === 0 ? 248 : 256})`}>
            <ellipse cx="0" cy="2" rx="6.5" ry="2" fill="#2A7260" fillOpacity="0.7" />
            <circle cx="0" cy="-1" r="2.2" fill="#FFE69A" />
            <circle cx="0" cy="-1" r="5" fill="#F7D06B" fillOpacity="0.24" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Grand Thai Royal Heritage New Year Gala Showcase Card:
 * Gold-leaf Lai Kanok frame, Benjarong crimson/emerald/indigo accents,
 * Golden Lotus & Buddhist Era (พ.ศ. ๒๕๗๐) Medallion, Thai blessing wishes,
 * gilded countdown tiles, and Phan Thong Phuang Malai + Yi Peng lantern art.
 */
export function NewYearGreetingStrip({ isEn = false }: { isEn?: boolean }) {
  const { targetYear, buddhistYear, buddhistYearThai, thaiZodiac, enZodiac, mode, days, hours, mins, secs } =
    useNewYearCountdown();
  const isCelebrating = mode === 'celebrating';

  const triggerFireworkBurst = (e: MouseEvent<HTMLDivElement>) => {
    window.dispatchEvent(
      new CustomEvent('pfd-ny-launch-burst', {
        detail: { x: e.clientX, y: Math.max(80, e.clientY - 70) },
      })
    );
  };

  return (
    <div
      aria-label={isEn ? `Happy New Year ${targetYear}` : `สวัสดีปีใหม่ พ.ศ. ${buddhistYearThai}`}
      className="relative w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-3 pb-1 sm:pt-7 sm:pb-3"
    >
      <div
        onClick={triggerFireworkBurst}
        className="pfd-xmas-card pfd-ny-card group relative overflow-hidden rounded-[24px] sm:rounded-[30px] border border-[#C9A044]/75 dark:border-[#E8C87A]/48 bg-[linear-gradient(135deg,rgba(255,252,243,0.96)_0%,rgba(249,238,210,0.92)_48%,rgba(246,227,231,0.94)_100%)] dark:bg-[linear-gradient(135deg,rgba(12,15,31,0.97)_0%,rgba(20,23,46,0.95)_48%,rgba(44,16,28,0.95)_100%)] px-4 py-4 sm:px-9 sm:py-7 shadow-[0_24px_60px_-22px_rgba(32,20,30,0.3),inset_0_1px_0_rgba(255,248,228,0.92)] dark:shadow-[0_28px_72px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(248,226,166,0.26)] cursor-pointer"
      >
        {/* Top & Bottom Benjarong Thai gold-crimson-emerald animated hairline ribbons */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-[4px] pfd-ny-ribbon-rule" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 inset-x-8 h-[2px] pfd-ny-ribbon-rule opacity-75" />

        {/* Gold-leaf double inner frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] sm:inset-[10px] rounded-[18px] sm:rounded-[22px] border border-[#C9A044]/45 dark:border-[#E8C87A]/30"
        />

        {/* Repeating Thai Krachang / Kruay Choeng crest strip along top inner border */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 10"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-[7px] sm:top-[10px] inset-x-7 sm:inset-x-9 h-[7px] opacity-55 dark:opacity-50"
        >
          {Array.from({ length: 20 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 20} 1 L${i * 20 + 10} 9 L${(i + 1) * 20} 1 Z`}
              fill={i % 2 === 0 ? '#D4A843' : '#9E2436'}
            />
          ))}
        </svg>

        {/* Authentic 4-corner Prachamyam diamond rosettes */}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-2 left-2 w-5 h-5 opacity-90">
          <PrachamyamRosette cx={12} cy={12} size={10} jewelFill="#9E2436" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-2 right-2 w-5 h-5 opacity-90">
          <PrachamyamRosette cx={12} cy={12} size={10} jewelFill="#1E5B52" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute bottom-2 left-2 w-5 h-5 opacity-90">
          <PrachamyamRosette cx={12} cy={12} size={10} jewelFill="#1E5B52" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute bottom-2 right-2 w-5 h-5 opacity-90">
          <PrachamyamRosette cx={12} cy={12} size={10} jewelFill="#9E2436" />
        </svg>

        {/* Subtle rotating golden Thai Lotus / Sunburst watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 240"
          className="pointer-events-none absolute -left-16 top-1/2 -translate-y-1/2 w-72 h-72 opacity-[0.15] dark:opacity-[0.22] pfd-ny-sunburst-spin"
        >
          {Array.from({ length: 16 }, (_, i) => {
            const deg = i * 22.5;
            return (
              <path
                key={i}
                transform={`rotate(${deg} 120 120)`}
                d="M120 10 C134 46 130 82 120 112 C110 82 106 46 120 10 Z"
                fill="#D4AE50"
                fillOpacity={i % 2 === 0 ? 0.55 : 0.25}
              />
            );
          })}
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-7">
          {/* Left: Golden Lotus & Benjarong Buddhist-Era Medallion (พ.ศ. ๒๕๗๐) */}
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <div className="relative shrink-0 transition-transform duration-500 group-hover:scale-[1.05]">
              <svg viewBox="0 0 100 100" fill="none" className="w-[74px] h-[74px] sm:w-[96px] sm:h-[96px]" aria-hidden="true">
                <defs>
                  <linearGradient id="nyThaiMedalGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF0C4" />
                    <stop offset="48%" stopColor="#D4A843" />
                    <stop offset="100%" stopColor="#855E17" />
                  </linearGradient>
                  <radialGradient id="nyThaiMedalCore" cx="50%" cy="38%" r="62%">
                    <stop offset="0%" stopColor="#263159" />
                    <stop offset="65%" stopColor="#141830" />
                    <stop offset="100%" stopColor="#2D0F1D" />
                  </radialGradient>
                </defs>
                {/* Rotating 12-petal Thai Krachang halo (ลายกระจัง) */}
                <g className="pfd-ny-sunburst-spin" style={{ transformOrigin: '50px 50px' }}>
                  {Array.from({ length: 12 }, (_, i) => (
                    <path
                      key={i}
                      transform={`rotate(${i * 30} 50 50)`}
                      d="M50 2 C56 10 55 16 50 20 C45 16 44 10 50 2 Z"
                      fill={i % 2 === 0 ? 'url(#nyThaiMedalGold)' : '#C84B62'}
                      stroke="#855E17"
                      strokeWidth="0.45"
                    />
                  ))}
                </g>
                {/* Outer gilded bezel */}
                <circle cx="50" cy="50" r="35" fill="url(#nyThaiMedalCore)" stroke="url(#nyThaiMedalGold)" strokeWidth="2.8" />
                <circle cx="50" cy="50" r="30.5" stroke="#F0D07A" strokeOpacity="0.55" strokeWidth="0.9" strokeDasharray="2 2.5" />
                {/* Sacred golden lotus bloom under the year */}
                <path
                  d="M50 32 C54 36 53 41 50 44 C47 41 46 36 50 32 Z"
                  fill="#F7D982"
                />
                <path
                  d="M42 36 C46 37 47 41 48 44 C44 43 41 40 42 36 Z"
                  fill="#EC8FA5"
                />
                <path
                  d="M58 36 C54 37 53 41 52 44 C56 43 59 40 58 36 Z"
                  fill="#EC8FA5"
                />
                {/* Buddhist Era & Thai Zodiac label */}
                <text x="50" y="54" textAnchor="middle" fontSize="8.5" fontWeight="600" letterSpacing="1.6" fill="#F6DC94">
                  พ.ศ.
                </text>
                <text
                  x="50"
                  y="70"
                  textAnchor="middle"
                  fontSize="15.5"
                  fontWeight="700"
                  letterSpacing="0.8"
                  fill="#FFF2CA"
                  className="font-thai-royal tabular-nums"
                >
                  {buddhistYearThai}
                </text>
                <SparkStar cx={50} cy={12} r={5} fill="#FFF4D0" delay="0.2s" />
              </svg>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="font-thai-royal text-[10.5px] sm:text-xs font-bold tracking-[0.14em] pfd-ny-foil-text">
                {isCelebrating
                  ? `สวัสดีปีใหม่ พ.ศ. ${buddhistYearThai} · ${thaiZodiac}`
                  : `เคาท์ดาวน์เจ้าพระยา · ${thaiZodiac} พ.ศ. ${buddhistYearThai}`}
              </p>
              <h2 className="font-thai-royal text-sm sm:text-lg lg:text-[22px] font-bold text-[#221828] dark:text-[#FCF6E8] leading-snug text-balance">
                {isCelebrating
                  ? isEn
                    ? `Happy Thai New Year ${targetYear} · ${enZodiac}`
                    : `สุขสันต์วันปีใหม่ พ.ศ. ${buddhistYearThai} แด่พี่ไพรซ์และน้องไดซ์`
                  : isEn
                    ? `Counting Down to ${targetYear} (B.E. ${buddhistYear}) · ${enZodiac}`
                    : `ส่งท้ายปีเก่า ต้อนรับปีใหม่ พ.ศ. ${buddhistYearThai}`}
              </h2>
              <p className="text-[11.5px] sm:text-[13px] text-[#5B4844] dark:text-[#D1C8BA] leading-relaxed">
                {isCelebrating
                  ? isEn
                    ? 'May the New Year bring auspicious blessings, radiant joy, and bright stages with DICE.'
                    : 'ขออำนาจคุณพระศรีรัตนตรัยคุ้มครอง สุขภาพแข็งแรง มั่งมีศรีสุข เจริญรุ่งเรืองตลอดปี · แตะการ์ดเพื่อจุดพลุฉลอง'
                  : isEn
                    ? 'Tap this card to fire a royal Thai tricolor firework salvo over the Chao Phraya River.'
                    : `สวัสดีปีใหม่${thaiZodiac} ขอให้งดงามเจิดจรัสเคียงข้าง DICE · แตะการ์ดนี้เพื่อจุดพลุชุดพิเศษ`}
              </p>
            </div>
          </div>

          {/* Right: Benjarong Gilded Countdown Tiles (Thai numerals in TH mode) + Golden Phan Thong Malai & Yi Peng Lantern */}
          <div className="flex items-center justify-between lg:justify-end gap-3.5 sm:gap-5 pt-2.5 border-t border-[#C9A044]/40 dark:border-[#E8C87A]/24 lg:pt-0 lg:border-t-0 shrink-0">
            {isCelebrating ? (
              <div className="flex flex-col items-start lg:items-end gap-1">
                <div className="font-thai-royal text-2xl sm:text-3xl font-bold tracking-[0.08em] pfd-ny-foil-text tabular-nums leading-none">
                  {buddhistYearThai}
                </div>
                <span className="text-[10.5px] sm:text-[11px] font-semibold tracking-[0.12em] text-[#6B4E24] dark:text-[#EED79C]">
                  {isEn ? `Happy New Year · ${targetYear}` : `${thaiZodiac} · สุขสันต์ปีใหม่`}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-start lg:items-end gap-1.5">
                <span className="text-[9.5px] sm:text-[10.5px] font-semibold tracking-[0.12em] text-[#8E2236] dark:text-[#F4D584]">
                  {isEn ? `Midnight ${targetYear} (B.E. ${buddhistYear})` : `นับถอยหลังสู่ปีใหม่ ${buddhistYearThai} (${thaiZodiac})`}
                </span>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {[
                    { val: days, label: isEn ? 'D' : 'วัน' },
                    { val: hours, label: isEn ? 'H' : 'ชม.' },
                    { val: mins, label: isEn ? 'M' : 'น.' },
                    { val: secs, label: isEn ? 'S' : 'วิ' },
                  ].map((unit) => {
                    const display = String(unit.val).padStart(2, '0');
                    return (
                      <div
                        key={unit.label}
                        className="relative min-w-[46px] sm:min-w-[56px] px-2 py-1.5 sm:py-2 rounded-xl bg-white/94 dark:bg-[#11152A]/95 border border-[#C9A044]/70 dark:border-[#E8C87A]/48 text-center shadow-[0_8px_18px_-8px_rgba(32,20,30,0.28),inset_0_2px_0_rgba(230,194,104,0.45)] overflow-hidden"
                      >
                        <span aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#9E2436] via-[#E6C268] to-[#1E5B52]" />
                        <div className="relative font-thai-royal text-sm sm:text-lg font-bold text-[#1F1729] dark:text-[#FBE29D] tabular-nums leading-none mt-0.5">
                          {isEn ? display : toThaiNumerals(display)}
                        </div>
                        <div className="relative text-[9px] sm:text-[9.5px] font-medium text-[#6C5440] dark:text-[#D2C9B6] mt-1 leading-none">
                          {unit.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bespoke Thai Golden Phan Thong (พานทอง) with Phuang Malai & Floating Yi Peng Lantern */}
            <svg
              viewBox="0 0 76 84"
              fill="none"
              className="w-[54px] h-[60px] sm:w-[66px] sm:h-[76px] shrink-0 pfd-xmas-gift-bob"
              aria-hidden="true"
            >
              {/* Floating glowing Yi Peng sky lantern hovering above */}
              <g className="pfd-ny-lantern-rise">
                <circle cx="38" cy="18" r="14" fill="#F9D87C" fillOpacity="0.22" />
                <path
                  d="M28 10 Q38 4 48 10 L46 28 Q38 32 30 28 Z"
                  fill="#FCE190"
                  stroke="#B88622"
                  strokeWidth="1.1"
                />
                <path d="M33 9 V29 M43 9 V29" stroke="#D9A33A" strokeWidth="0.6" strokeOpacity="0.6" />
                <ellipse cx="38" cy="27.5" rx="5.5" ry="1.8" fill="#FFF9E6" />
                <circle cx="38" cy="22" r="2.2" fill="#FFF7D6" />
              </g>

              {/* Sparkles rising beside lantern */}
              <SparkStar cx={18} cy={22} r={4.5} fill="#EC8FA5" delay="0.6s" />
              <SparkStar cx={58} cy={18} r={4.8} fill="#F8DE94" delay="1.2s" />

              {/* Golden Thai Pedestal Tray (พานทองรองพวงมาลัย) */}
              <path
                d="M12 46 Q38 52 64 46 L56 56 Q38 60 20 56 Z"
                fill="#E3B84E"
                stroke="#8E6518"
                strokeWidth="1"
              />
              <path
                d="M30 58 L46 58 L50 74 Q38 78 26 74 Z"
                fill="#C99934"
                stroke="#8E6518"
                strokeWidth="0.9"
              />
              <ellipse cx="38" cy="74.5" rx="18" ry="3.2" fill="#E3B84E" stroke="#8E6518" strokeWidth="0.8" />

              {/* Phuang Malai (พวงมาลัยดอกมะลิ) resting on the golden tray */}
              <ellipse cx="38" cy="46" rx="18" ry="7" fill="#FFFDF5" stroke="#D4AE50" strokeWidth="1" />
              <ellipse cx="38" cy="46" rx="9" ry="3.2" fill="#9E2436" fillOpacity="0.85" />
              {/* Marigold & jasmine dots around garland */}
              {[-14, -8, 0, 8, 14].map((dx, idx) => (
                <circle
                  key={dx}
                  cx={38 + dx}
                  cy={46 + (idx === 2 ? 4.5 : idx === 1 || idx === 3 ? 3.5 : 1)}
                  r="2.4"
                  fill={idx % 2 === 0 ? '#F3C146' : '#E26F88'}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
