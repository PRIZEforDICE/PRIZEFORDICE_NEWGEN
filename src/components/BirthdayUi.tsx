import { ArrowUpRight, Cake } from 'lucide-react';
import { ArtistMember } from '../types/cms';
import { resolveOptimizedImageUrl } from '../utils/assetUrl';
import {
  BirthdayUnitKey,
  extractBirthdayMonogram,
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

function getThaiNickname(member: ArtistMember, fallback: string): string {
  const match = (member.stageName || '').match(/\(([^)]+)\)/);
  return match?.[1]?.trim() || fallback;
}

function BirthdayAvatar({
  entry,
  size = 'md',
}: {
  entry: BirthdayDisplayEntry;
  size?: 'lg' | 'md' | 'sm';
}) {
  const tone = getBirthdayUnitTone(entry.unit);
  const showPhoto = hasCustomMemberPhoto(entry.member.photo);
  const initial = extractBirthdayMonogram(entry.shortName);
  const sizeClass =
    size === 'lg'
      ? 'w-20 h-20 sm:w-24 sm:h-24 text-2xl font-bold'
      : size === 'sm'
        ? 'w-10 h-10 text-sm font-bold'
        : 'w-12 h-12 text-base font-bold';

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 border flex items-center justify-center ${sizeClass} ${tone.plateBgClass}`}
    >
      {showPhoto ? (
        <img
          src={resolveOptimizedImageUrl(entry.member.photo, size === 'lg' ? 240 : 120)}
          alt={entry.member.stageName}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

/**
 * Simple, everyday birthday card shown when the selected calendar day is an artist's birthday.
 */
export function BirthdayHeroCard({
  entry,
  displayYear,
  isEn,
}: {
  entry: BirthdayDisplayEntry;
  displayYear: number;
  shortMonthLabel?: string;
  isEn: boolean;
}) {
  const tone = getBirthdayUnitTone(entry.unit);
  const nicknameTh = getThaiNickname(entry.member, entry.shortName);
  const ageTurning = entry.birthYear ? displayYear - entry.birthYear : null;
  const socialLinks = (entry.member.officialLinks || []).slice(0, 3);

  return (
    <article className="bg-white dark:bg-[#15131E] text-[#22212A] dark:text-[#F4F3F8] p-5 sm:p-6 border-b border-[#E6E3EF] dark:border-[#282438]">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
        <div className="flex sm:block justify-center">
          <BirthdayAvatar entry={entry} size="lg" />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-xs text-[#5C586C] dark:text-[#A19DB2]">
            <Cake className={`w-3.5 h-3.5 shrink-0 ${tone.textAccentClass}`} />
            <span className={`font-semibold ${tone.textAccentClass}`}>
              {isEn ? 'Birthday' : 'วันเกิดศิลปิน'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{entry.unit}</span>
          </div>

          <div className="space-y-0.5">
            <h3 className="text-xl sm:text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
              {isEn
                ? `Happy Birthday, ${entry.shortName}`
                : `สุขสันต์วันเกิด ${nicknameTh} (${entry.shortName})`}
            </h3>
            <p className="text-sm text-[#5C586C] dark:text-[#A19DB2]">
              {entry.member.thaiName} ({entry.member.fullName})
            </p>
          </div>

          <p className="text-xs sm:text-sm text-[#5C586C] dark:text-[#A19DB2] tabular-nums">
            {isEn ? 'Date: ' : 'เกิดวันที่ '}
            {entry.member.birthday}
            {entry.birthYear ? ` ${entry.birthYear}` : ''}
            {ageTurning !== null && ageTurning > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span>{isEn ? `Turning ${ageTurning}` : `อายุ ${ageTurning} ปี`}</span>
              </>
            )}
          </p>

          <p className="text-sm text-[#3F3B4D] dark:text-[#D5D1E4] leading-relaxed">
            {isEn
              ? `Wishing ${entry.shortName} good health and happiness.`
              : `สุขสันต์วันเกิด${nicknameTh} ขอให้มีสุขภาพแข็งแรงและมีความสุขในทุกวัน`}
          </p>

          {(entry.member.hashtag || socialLinks.length > 0) && (
            <div className="pt-3 mt-1 border-t border-[#E6E3EF] dark:border-[#282438] flex flex-wrap items-center justify-center sm:justify-between gap-3">
              {entry.member.hashtag ? (
                <span className="text-xs text-[#5C586C] dark:text-[#A19DB2]">
                  {entry.member.hashtag}
                </span>
              ) : (
                <span />
              )}

              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-1.5">
                  {socialLinks.map((lnk) => (
                    <a
                      key={lnk.url}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 text-xs font-medium hover:underline whitespace-nowrap shrink-0 ${tone.textAccentClass}`}
                    >
                      <span>{lnk.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Simple birthday notice shown on the homepage on an artist's birthday.
 */
export function BirthdayHomepageBanner({
  entries,
  isEn,
  onOpenCalendar,
}: {
  entries: BirthdayDisplayEntry[];
  shortMonthLabel?: string;
  isEn: boolean;
  onOpenCalendar?: () => void;
}) {
  if (entries.length === 0) return null;
  const primary = entries[0];
  const tone = getBirthdayUnitTone(primary.unit);
  const title =
    entries.length === 1
      ? isEn
        ? `Happy Birthday, ${primary.shortName}`
        : `สุขสันต์วันเกิด ${getThaiNickname(primary.member, primary.shortName)} (${primary.shortName})`
      : isEn
        ? `Happy Birthday: ${entries.map((e) => e.shortName).join(', ')}`
        : `สุขสันต์วันเกิด ${entries.map((e) => getThaiNickname(e.member, e.shortName)).join(', ')}`;
  const subtitle = entries
    .map((e) => `${e.member.thaiName} · ${e.member.birthday}`)
    .join(' / ');

  return (
    <div className="rounded-xl border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3.5 min-w-0">
        <BirthdayAvatar entry={primary} size="md" />
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs text-[#5C586C] dark:text-[#A19DB2]">
            <Cake className={`w-3.5 h-3.5 shrink-0 ${tone.textAccentClass}`} />
            <span>{isEn ? 'Artist Birthday' : 'วันเกิดศิลปิน'}</span>
            <span aria-hidden="true">·</span>
            <span>{primary.unit}</span>
          </div>
          <p className="text-base sm:text-lg font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug truncate">
            {title}
          </p>
          <p className="text-xs text-[#5C586C] dark:text-[#A19DB2] truncate">{subtitle}</p>
        </div>
      </div>

      {onOpenCalendar && (
        <button
          type="button"
          onClick={onOpenCalendar}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center px-3.5 py-2 rounded-lg border border-[#E6E3EF] dark:border-[#282438] text-[#22212A] dark:text-[#F4F3F8] hover:border-[#6D4AFF] hover:text-[#6D4AFF] dark:hover:border-[#B9A7FF] dark:hover:text-[#B9A7FF] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{isEn ? 'View Details' : 'ดูรายละเอียด'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/**
 * Simple birthday row used in the month summary sidebar and list view.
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
  const nicknameTh = getThaiNickname(entry.member, entry.shortName);
  const ageTurning = entry.birthYear ? displayYear - entry.birthYear : null;

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left px-3 py-2.5 rounded-lg border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
          isSelected
            ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
            : 'bg-white dark:bg-[#15131E] border-[#E6E3EF] dark:border-[#282438] text-[#22212A] dark:text-[#F4F3F8] hover:border-[#6D4AFF]/55 dark:hover:border-[#B9A7FF]/55'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-md flex flex-col items-center justify-center shrink-0 tabular-nums leading-none text-xs font-bold ${
              isSelected
                ? 'bg-white/20 text-white'
                : 'bg-[#F1ECFF] dark:bg-[#241E3B] text-[#4930A8] dark:text-[#E6E0F6]'
            }`}
          >
            <span>{entry.day}</span>
            <span className="text-[8px] font-medium opacity-80 mt-0.5">{shortMonthLabel}</span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-snug truncate">
              {isEn ? `${entry.shortName}'s birthday` : `วันเกิด ${nicknameTh}`}
            </p>
            <p
              className={`text-[11px] truncate ${
                isSelected ? 'text-white/85' : 'text-[#5C586C] dark:text-[#A19DB2]'
              }`}
            >
              {entry.member.thaiName} · {entry.unit}
            </p>
          </div>
        </div>
        <Cake
          className={`w-3.5 h-3.5 shrink-0 ${
            isSelected ? 'text-white/90' : tone.textAccentClass
          }`}
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left bg-white dark:bg-[#15131E] hover:bg-[#FAF9FC] dark:hover:bg-[#1A1726] transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <BirthdayAvatar entry={entry} size="sm" />
        <div className="min-w-0 space-y-0.5 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C586C] dark:text-[#A19DB2] tabular-nums">
            <Cake className={`w-3.5 h-3.5 shrink-0 ${tone.textAccentClass}`} />
            <span className={`font-medium ${tone.textAccentClass}`}>{entry.unit}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.member.birthday}</span>
            {ageTurning !== null && ageTurning > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{isEn ? `Age ${ageTurning}` : `อายุ ${ageTurning} ปี`}</span>
              </>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8] leading-snug">
            {isEn
              ? `Happy Birthday, ${entry.shortName}`
              : `สุขสันต์วันเกิด ${nicknameTh} (${entry.shortName})`}
          </h3>
          <p className="text-xs text-[#5C586C] dark:text-[#A19DB2] truncate">
            {entry.member.thaiName} ({entry.member.fullName})
          </p>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6D4AFF] dark:text-[#B9A7FF] whitespace-nowrap shrink-0 pl-13 sm:pl-0">
        <span>{isEn ? 'View' : 'ดูข้อมูล'}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}
