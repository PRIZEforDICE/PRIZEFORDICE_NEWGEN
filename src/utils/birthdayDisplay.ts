export type BirthdayUnitKey = 'DICE' | 'DICERED' | 'DICEBLUE';

/**
 * Formats an artist's short stage name into "HAPPY <NAME> DAY" (e.g. "HAPPY FRAME DAY").
 */
export function formatHappyMemberDay(rawName?: string): string {
  const clean = (rawName || '').trim();
  const parenIdx = clean.indexOf('(');
  const base = (parenIdx > 0 ? clean.slice(0, parenIdx) : clean)
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  if (!base) return 'HAPPY DICE DAY';
  return `HAPPY ${base} DAY`;
}

/**
 * Returns the headline for one or more artists sharing the same birthday.
 */
export function formatBirthdayHeadline(shortNames: string[]): string {
  const cleaned = shortNames.map((n) => n.trim().toUpperCase()).filter(Boolean);
  if (cleaned.length === 0) return 'HAPPY DICE DAY';
  if (cleaned.length === 1) return formatHappyMemberDay(cleaned[0]);
  if (cleaned.length === 2) return `HAPPY ${cleaned[0]} & ${cleaned[1]} DAY`;
  return `HAPPY ${cleaned.slice(0, -1).join(', ')} & ${cleaned[cleaned.length - 1]} DAY`;
}

/**
 * Formats a concise monogram initial (1-2 chars) for editorial portrait plates
 * when no custom artist portrait photo has been uploaded yet.
 */
export function extractBirthdayMonogram(shortName?: string): string {
  const clean = (shortName || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.slice(0, 1) || 'D';
}

export interface BirthdayUnitTone {
  label: string;
  inkLight: string;
  inkDark: string;
  ruleClass: string;
  plateBgClass: string;
  plateAccentClass: string;
  textAccentClass: string;
  dotClass: string;
}

export function getBirthdayUnitTone(unit: BirthdayUnitKey): BirthdayUnitTone {
  if (unit === 'DICERED') {
    return {
      label: 'DICERED',
      inkLight: '#BE123C',
      inkDark: '#FDA4AF',
      ruleClass: 'bg-rose-500 dark:bg-rose-400',
      plateBgClass:
        'bg-rose-50 dark:bg-rose-950/45 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200',
      plateAccentClass: 'text-rose-600 dark:text-rose-300',
      textAccentClass: 'text-rose-600 dark:text-rose-300',
      dotClass: 'bg-rose-500 dark:bg-rose-400',
    };
  }
  if (unit === 'DICEBLUE') {
    return {
      label: 'DICEBLUE',
      inkLight: '#0369A1',
      inkDark: '#7DD3FC',
      ruleClass: 'bg-sky-500 dark:bg-sky-400',
      plateBgClass:
        'bg-sky-50 dark:bg-sky-950/45 border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-200',
      plateAccentClass: 'text-sky-600 dark:text-sky-300',
      textAccentClass: 'text-sky-600 dark:text-sky-300',
      dotClass: 'bg-sky-500 dark:bg-sky-400',
    };
  }
  return {
    label: 'DICE',
    inkLight: '#5734E6',
    inkDark: '#C5B6FF',
    ruleClass: 'bg-[#6D4AFF] dark:bg-[#B9A7FF]',
    plateBgClass:
      'bg-[#F1ECFF] dark:bg-[#241E3B] border-[#DFD5FF] dark:border-[#6D4AFF]/35 text-[#4930A8] dark:text-[#E6E0F6]',
    plateAccentClass: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
    textAccentClass: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
    dotClass: 'bg-[#6D4AFF] dark:bg-[#B9A7FF]',
  };
}
