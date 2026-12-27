import { ArrowUpRight } from 'lucide-react';
import { ArtistMember } from '../types/cms';
import { resolveOptimizedImageUrl } from '../utils/assetUrl';
import {
  BirthdayUnitKey,
  extractBirthdayMonogram,
  formatBirthdayHeadline,
  formatHappyMemberDay,
  getBirthdayUnitTone,
} from '../utils/birthdayDisplay';

export interface BirthdayDisplayEntry {
  member: ArtistMember;
  shortName: string;
  unit: BirthdayUnitKey;
  monthIndex: number;
  day: number;
  birthYear: number | null;
}

const UNIFIED_LOGO_MARKER = 'PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';

function hasCustomMemberPhoto(photo?: string): boolean {
  const raw = (photo || '').trim();
  return Boolean(raw) && !raw.includes(UNIFIED_LOGO_MARKER);
}

/**
 * Editorial portrait plate: renders the artist's real photo when uploaded,
 * or a crafted photozine monogram plate (number + serif initial) when using the default logo.
 */
function BirthdayPortraitPlate({
  entry,
  shortMonthLabel,
  size = 'hero',
}: {
  entry: BirthdayDisplayEntry;
  shortMonthLabel: string;
  size?: 'hero' | 'compact';
}) {
  const tone = getBirthdayUnitTone(entry.unit);
  const showPhoto = hasCustomMemberPhoto(entry.member.photo);
  const monogram = extractBirthdayMonogram(entry.shortName);
  const sigNum =
    typeof entry.member.signatureNumber === 'number'
      ? String(entry.member.signatureNumber).padStart(2, '0')
      : null;

  if (size === 'compact') {
    return (
      <div
        className={`relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border ${tone.plateBgClass}`}
      >
        {showPhoto ? (
          <img
            src={resolveOptimizedImageUrl(entry.member.photo, 160)}
            alt={entry.member.stageName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center leading-none gap-0.5 px-1">
            <span className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-xl font-bold tracking-tight tabular-nums">
              {String(entry.day).padStart(2, '0')}
            </span>
            <span
              className={`text-[9px] font-medium tracking-[0.14em] uppercase ${tone.plateAccentClass}`}
            >
              {shortMonthLabel}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-40 sm:w-44 aspect-[4/5] rounded-lg overflow-hidden shrink-0 border ${tone.plateBgClass} mx-auto sm:mx-0`}
    >
      {showPhoto ? (
        <>
          <img
            src={resolveOptimizedImageUrl(entry.member.photo, 420)}
            alt={entry.member.stageName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
          />
          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-baseline justify-between gap-2 text-[#FBF7F0]">
            <span className="text-[10px] font-medium tracking-[0.16em] tabular-nums">
              {String(entry.day).padStart(2, '0')} {shortMonthLabel}
            </span>
            {sigNum && (
              <span className="text-[10px] font-medium tracking-[0.12em] opacity-85 tabular-nums">
                No. {sigNum}
              </span>
            )}
          </div>
        </>
      ) : (
        <div className="w-full h-full p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
            <span className="text-[10px] font-medium tracking-[0.16em] uppercase opacity-80">
              {entry.unit}
            </span>
            {sigNum && (
              <span className={`text-[10px] font-medium tabular-nums ${tone.plateAccentClass}`}>
                No. {sigNum}
              </span>
            )}
          </div>

          <div className="flex flex-col items-center justify-center text-center my-auto">
            <span className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-7xl font-semibold leading-none tracking-tight">
              {monogram}
            </span>
            <span className="mt-2 text-[11px] font-medium tracking-[0.22em] opacity-90">
              {entry.shortName}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2 text-[10px] tracking-[0.14em] uppercase tabular-nums opacity-85">
            <span>{String(entry.day).padStart(2, '0')}</span>
            <span className={tone.plateAccentClass}>{shortMonthLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Hero keepsake card shown when the selected calendar day is an artist's birthday.
 */
export function BirthdayHeroCard({
  entry,
  displayYear,
  shortMonthLabel,
  isEn,
}: {
  entry: BirthdayDisplayEntry;
  displayYear: number;
  shortMonthLabel: string;
  isEn: boolean;
}) {
  const tone = getBirthdayUnitTone(entry.unit);
  const headline = formatHappyMemberDay(entry.shortName);
  const ageTurning = entry.birthYear ? displayYear - entry.birthYear : null;
  const socialLinks = (entry.member.officialLinks || []).slice(0, 3);

  return (
    <article className="relative bg-[#FFFDF9] dark:bg-[#111B17] text-[#241C18] dark:text-[#F6F0E6] p-6 sm:p-8 border-b border-[#E3D7C7] dark:border-[#D4B77A]/20">
      <div className="flex flex-col sm:flex-row sm:items-stretch gap-6 sm:gap-8">
        <BirthdayPortraitPlate entry={entry} shortMonthLabel={shortMonthLabel} size="hero" />

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-5 text-center sm:text-left">
          <div className="space-y-3">
            {/* Unboxed typographic metadata line */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-xs text-[#6B5E53] dark:text-[#BEB3A2] tabular-nums">
              <span className={`font-semibold tracking-[0.12em] uppercase ${tone.textAccentClass}`}>
                {entry.unit}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {entry.member.birthday}
                {entry.birthYear ? ` ${entry.birthYear}` : ''}
              </span>
              {ageTurning !== null && ageTurning > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn
                      ? `Turning ${ageTurning}`
                      : `อายุครบ ${ageTurning} ปี`}
                  </span>
                </>
              )}
            </div>

            {/* Dominant editorial display headline: HAPPY <NAME> DAY */}
            <div className="space-y-1.5">
              <h3 className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-3xl sm:text-4xl font-semibold tracking-[-0.015em] dark:tracking-[0.005em] leading-[1.08] text-[#1D1613] dark:text-[#FAF4EA] [text-wrap:balance]">
                {headline}
              </h3>
              <p className="text-sm font-medium text-[#5D5045] dark:text-[#CEC3B3]">
                {entry.member.thaiName}
                <span aria-hidden="true" className="mx-1.5 opacity-50">
                  /
                </span>
                <span>{entry.member.fullName}</span>
              </p>
            </div>

            <div className={`mx-auto sm:mx-0 h-px w-12 ${tone.ruleClass}`} aria-hidden="true" />

            <p className="text-sm leading-relaxed text-[#4F433A] dark:text-[#D9CFC1] max-w-lg mx-auto sm:mx-0">
              {isEn
                ? `Wishing ${entry.shortName} good health, bright stages, and every happiness with PRIZE this year.`
                : `ขอให้${entry.member.stageName.includes('(') ? entry.member.stageName.split('(')[1].replace(')', '').trim() : entry.shortName}มีสุขภาพแข็งแรง มีความสุขในทุกเวที และเปล่งประกายเคียงข้างไพรซ์ไปนาน ๆ`}
            </p>
          </div>

          <div className="pt-4 border-t border-[#E6DAC8] dark:border-[#D4B77A]/18 flex flex-wrap items-center justify-center sm:justify-between gap-3">
            {entry.member.hashtag ? (
              <span className="text-xs font-medium text-[#6B5E53] dark:text-[#BEB3A2] tracking-wide whitespace-nowrap">
                {entry.member.hashtag}
              </span>
            ) : (
              <span />
            )}

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-2">
                {socialLinks.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 text-xs font-semibold border-b border-current/30 hover:border-current pb-0.5 transition-colors whitespace-nowrap shrink-0 ${tone.textAccentClass}`}
                  >
                    <span>{lnk.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * Clean editorial banner displayed on the homepage strictly on an artist's birthday.
 */
export function BirthdayHomepageBanner({
  entries,
  shortMonthLabel,
  isEn,
  onOpenCalendar,
}: {
  entries: BirthdayDisplayEntry[];
  shortMonthLabel: string;
  isEn: boolean;
  onOpenCalendar?: () => void;
}) {
  if (entries.length === 0) return null;
  const primary = entries[0];
  const tone = getBirthdayUnitTone(primary.unit);
  const headline = formatBirthdayHeadline(entries.map((e) => e.shortName));
  const subtitle = entries
    .map((e) => `${e.member.thaiName} · ${e.member.birthday}`)
    .join(' / ');

  return (
    <div className="rounded-xl border border-[#DFD2C0] dark:border-[#D4B77A]/25 bg-[#FFFDF9] dark:bg-[#111B17] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <BirthdayPortraitPlate entry={primary} shortMonthLabel={shortMonthLabel} size="compact" />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-[#6B5E53] dark:text-[#BEB3A2]">
            <span className={`font-semibold tracking-[0.12em] uppercase ${tone.textAccentClass}`}>
              {primary.unit}
            </span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? 'Birthday' : 'วันเกิดศิลปิน'}</span>
          </div>
          <p className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-xl sm:text-2xl font-semibold tracking-[-0.015em] leading-tight text-[#1D1613] dark:text-[#FAF4EA] truncate">
            {headline}
          </p>
          <p className="text-xs text-[#5D5045] dark:text-[#CEC3B3] truncate">{subtitle}</p>
        </div>
      </div>

      {onOpenCalendar && (
        <button
          type="button"
          onClick={onOpenCalendar}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center px-4 py-2 rounded-lg border border-[#241C18]/20 dark:border-[#D4B77A]/35 text-[#241C18] dark:text-[#F6F0E6] hover:bg-[#241C18] hover:text-[#FBF7F0] dark:hover:bg-[#D4B77A] dark:hover:text-[#111B17] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isEn ? 'View Card' : 'ดูการ์ดวันเกิด'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/**
 * Compact editorial row used in the month summary sidebar and full agenda/list view.
 */
export function BirthdayAgendaRow({
  entry,
  displayYear,
  shortMonthLabel,
  isEn,
  variant = 'list',
  isSelected = false,
  onClick,
}: {
  entry: BirthdayDisplayEntry;
  displayYear: number;
  shortMonthLabel: string;
  isEn: boolean;
  variant?: 'sidebar' | 'list';
  isSelected?: boolean;
  onClick: () => void;
}) {
  const tone = getBirthdayUnitTone(entry.unit);
  const headline = formatHappyMemberDay(entry.shortName);
  const ageTurning = entry.birthYear ? displayYear - entry.birthYear : null;

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left px-3 py-2.5 rounded-lg border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
          isSelected
            ? 'bg-[#241C18] dark:bg-[#D8BC82] border-[#241C18] dark:border-[#D8BC82] text-[#FBF7F0] dark:text-[#111B17]'
            : 'bg-[#FFFDF9] dark:bg-[#111B17] border-[#E3D7C7] dark:border-[#D4B77A]/25 text-[#241C18] dark:text-[#F6F0E6] hover:border-[#8C7244] dark:hover:border-[#D4B77A]/55'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-md flex flex-col items-center justify-center shrink-0 border tabular-nums leading-none ${
              isSelected
                ? 'border-white/25 dark:border-[#111B17]/20 text-[#FBF7F0] dark:text-[#111B17]'
                : 'border-[#E3D7C7] dark:border-white/12 text-[#241C18] dark:text-[#F6F0E6]'
            }`}
          >
            <span className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-sm font-bold">
              {String(entry.day).padStart(2, '0')}
            </span>
            <span
              className={`text-[8px] font-medium tracking-[0.12em] uppercase mt-0.5 ${
                isSelected ? 'opacity-80' : 'text-[#6B5E53] dark:text-[#BEB3A2]'
              }`}
            >
              {shortMonthLabel}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-[13.5px] font-semibold tracking-tight leading-snug truncate">
              {headline}
            </p>
            <p
              className={`text-[11px] truncate ${
                isSelected ? 'opacity-80' : 'text-[#6B5E53] dark:text-[#BEB3A2]'
              }`}
            >
              {entry.member.thaiName} · {entry.unit}
            </p>
          </div>
        </div>
        <ArrowUpRight
          className={`w-3.5 h-3.5 shrink-0 ${
            isSelected ? 'opacity-90' : 'text-[#8C7244] dark:text-[#D4B77A]'
          }`}
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left bg-[#FCF7EF] dark:bg-[#15221C] hover:bg-[#F6EDE0] dark:hover:bg-[#1B2B24] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-4 min-w-0">
        <BirthdayPortraitPlate entry={entry} shortMonthLabel={shortMonthLabel} size="compact" />
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6B5E53] dark:text-[#BEB3A2] tabular-nums">
            <span className={`font-semibold tracking-[0.12em] uppercase ${tone.textAccentClass}`}>
              {entry.unit}
            </span>
            <span aria-hidden="true">·</span>
            <span>{entry.member.birthday}</span>
            {ageTurning !== null && ageTurning > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{isEn ? `Turning ${ageTurning}` : `ครบ ${ageTurning} ปี`}</span>
              </>
            )}
          </div>
          <h3 className="font-['Playfair_Display','Cormorant_Garamond',Georgia,serif] text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[#1D1613] dark:text-[#FAF4EA] leading-tight">
            {headline}
          </h3>
          <p className="text-xs text-[#5D5045] dark:text-[#CEC3B3] truncate">
            {entry.member.thaiName}
            <span aria-hidden="true" className="mx-1.5 opacity-50">
              /
            </span>
            <span>{entry.member.fullName}</span>
          </p>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#241C18] dark:text-[#DEC596] whitespace-nowrap shrink-0 pl-16 sm:pl-0">
        <span>{isEn ? 'View Card' : 'ดูการ์ด'}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}
