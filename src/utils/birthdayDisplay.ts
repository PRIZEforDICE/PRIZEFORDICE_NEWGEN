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
      inkLight: '#7E242D',
      inkDark: '#E6A0A7',
      ruleClass: 'bg-[#8E2A33] dark:bg-[#D88B92]',
      plateBgClass:
        'bg-[#261618] dark:bg-[#1D1012] border-[#8E2A33]/35 dark:border-[#D88B92]/30 text-[#F7ECE6]',
      plateAccentClass: 'text-[#E6C596]',
      textAccentClass: 'text-[#8E2A33] dark:text-[#E8A4AB]',
      dotClass: 'bg-[#8E2A33] dark:bg-[#E09299]',
    };
  }
  if (unit === 'DICEBLUE') {
    return {
      label: 'DICEBLUE',
      inkLight: '#234C6B',
      inkDark: '#99C2DE',
      ruleClass: 'bg-[#2B5B80] dark:bg-[#82B2D4]',
      plateBgClass:
        'bg-[#13202A] dark:bg-[#0D161E] border-[#2B5B80]/35 dark:border-[#82B2D4]/30 text-[#EAF2F8]',
      plateAccentClass: 'text-[#C9D8E4]',
      textAccentClass: 'text-[#2B5B80] dark:text-[#98C2DF]',
      dotClass: 'bg-[#2B5B80] dark:bg-[#82B2D4]',
    };
  }
  return {
    label: 'DICE',
    inkLight: '#6F5832',
    inkDark: '#DCC391',
    ruleClass: 'bg-[#8C7244] dark:bg-[#D4B77A]',
    plateBgClass:
      'bg-[#1F2520] dark:bg-[#161B17] border-[#8C7244]/40 dark:border-[#D4B77A]/35 text-[#F6F0E4]',
    plateAccentClass: 'text-[#DEC596]',
    textAccentClass: 'text-[#7A6136] dark:text-[#DEC596]',
    dotClass: 'bg-[#8C7244] dark:bg-[#D4B77A]',
  };
}
