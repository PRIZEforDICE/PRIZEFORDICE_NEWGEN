/**
 * Protects PRIZE FOR DICE brand names, fan terms, and DICE member names
 * from machine-translation corruption (e.g. "พี่ไพรซ์" -> "Brother Price", "PRIZE" -> "Price").
 */

const BRAND_TERM_REPLACEMENTS: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /คู่มือพี่ไพรซ์/g, replacement: "P'PRIZE Guide" },
  { pattern: /น้องเว็บไพรซ์/g, replacement: 'Nong Web-PRIZE' },
  { pattern: /พี่ไพรซ์/g, replacement: "P'PRIZE" },
  { pattern: /ชาวไพรซ์|ด้อมไพรซ์/g, replacement: 'PRIZE' },
  { pattern: /น้องไดซ์/g, replacement: 'DICE' },
  { pattern: /ซันเรย์มิวสิค|ซันเรย์ มิวสิค/g, replacement: 'SONRAY MUSIC' },
  { pattern: /ซันเรย์/g, replacement: 'SONRAY' },
];

const EXACT_ASCII_PROTECTED = [
  'PRIZE FOR DICE',
  'PRIZEFORDICE.COM',
  'DOCUMENTARY OF DICE',
  'SONRAY MUSIC',
  'TADA Entertainment',
  'TADA Labels',
  'DICE.SONRAY',
  'DICETUBE',
  'DICERED',
  'DICEBLUE',
  "P'PRIZE Guide",
  "P'PRIZE",
  'Nong Web-PRIZE',
  'PRIZE Guide',
  'PRIZE',
  'DICE',
  'MADDOC',
  'JISANG',
  'CHEESE',
  'FRAME',
  'ALEX',
  'OTTO',
  'MIN',
  'JAY',
  'APO',
  'OBO',
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ASCII_TOKEN_REGEX = new RegExp(
  EXACT_ASCII_PROTECTED.map((term) => `\\b${escapeRegExp(term)}\\b`).join('|'),
  'g'
);

export function maskBrandTermsForTranslation(text: string): {
  masked: string;
  restore: (translated: string) => string;
} {
  const tokens: string[] = [];
  const stash = (value: string) => {
    const idx = tokens.length;
    tokens.push(value);
    return `[[PFD_${idx}]]`;
  };

  let masked = text;
  // First map known Thai brand/fan terms directly to canonical English strings and stash
  for (const rule of BRAND_TERM_REPLACEMENTS) {
    masked = masked.replace(rule.pattern, () => stash(rule.replacement));
  }
  // Then stash canonical uppercase/brand ASCII tokens verbatim
  masked = masked.replace(ASCII_TOKEN_REGEX, (match) => stash(match));

  return {
    masked,
    restore: (translated: string) => {
      let out = translated;
      tokens.forEach((value, idx) => {
        // Tolerate whitespace or slight casing alterations inserted by MT around placeholder
        const re = new RegExp(`\\[\\s*\\[\\s*PFD_\\s*${idx}\\s*\\]\\s*\\]`, 'gi');
        out = out.replace(re, value);
      });
      return out;
    },
  };
}

export function sanitizeTranslatedBrandTerms(
  original: string,
  translated: string,
  targetLang: string
): string {
  if (!translated || targetLang === 'th') return translated;
  let out = translated;

  // Fix common literal mistranslations of "พี่ไพรซ์", "น้องเว็บไพรซ์", and "PRIZE"
  out = out
    .replace(/\b(?:Brother|Bro|Phi|P['’]?)\s*Price\s+Guide\b/gi, "P'PRIZE Guide")
    .replace(/\bPrice\s+Guide\b/gi, 'PRIZE Guide')
    .replace(/\b(?:Nong\s+)?Web[\s-]*Price\b/gi, 'Nong Web-PRIZE')
    .replace(/\b(?:Brother|Bro|Big\s+Brother|Older\s+Brother|Senior|Phi)\s+Price\b/gi, "P'PRIZE")
    .replace(/\bP['’]\s*Price\b/gi, "P'PRIZE")
    .replace(/\bPrice\s+for\s+Dice\b/gi, 'PRIZE FOR DICE')
    .replace(/\bPrice\s*for\s*Dice\b/gi, 'PRIZE FOR DICE')
    .replace(/\bNong\s+Dice\b/gi, 'DICE')
    .replace(/\bBrother\s+PRIZE\b/gi, "P'PRIZE");

  const origMentionsPrize = /ไพรซ์|(?:\bPRIZE\b)/i.test(original);
  const origMentionsMonetaryPrice = /ราคา|ค่าบัตร|ค่าใช้จ่าย|\bprice\b/i.test(original);
  if (origMentionsPrize && !origMentionsMonetaryPrice) {
    out = out
      .replace(/\bprices\b/gi, 'PRIZE')
      .replace(/\bprice\b/gi, 'PRIZE');
  }

  return out;
}
