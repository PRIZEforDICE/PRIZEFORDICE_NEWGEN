import { Calendar, HelpCircle, Newspaper, PlayCircle, Search, User } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';
import {
  contentRepository,
  getLoadedEnTranslations,
  loadEnTranslationsModule,
} from '../services/contentRepository';
import { NewsItem, ScheduleEvent, WorkItem } from '../types/cms';
import { DiceMark, DicePrismStrip } from './DiceMark';

interface SearchPageProps {
  onSelectNews: (item: NewsItem) => void;
  onSelectSchedule: (item: ScheduleEvent) => void;
  onSelectWork: (item: WorkItem) => void;
  onNavigate: (path: string) => void;
}

type TabKey = 'all' | 'news' | 'schedules' | 'works' | 'artists' | 'faqs';

export function SearchPage({
  onSelectNews,
  onSelectSchedule,
  onSelectWork,
  onNavigate,
}: SearchPageProps) {
  const { lang, isEn } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [enReady, setEnReady] = useState(() => Boolean(getLoadedEnTranslations()));
  const { isArmed, handleBlockAction } = useTouchBlockPreview(`${activeTab}-${query}`);

  useEffect(() => {
    if (enReady) return;
    let active = true;
    void loadEnTranslationsModule().then(() => {
      if (active) setEnReady(true);
    });
    return () => {
      active = false;
    };
  }, [enReady]);

  const results = useMemo(() => {
    void enReady;
    return contentRepository.searchAll(query, lang);
  }, [query, lang, enReady]);

  const total =
    results.news.length +
    results.schedules.length +
    results.works.length +
    results.artists.length +
    results.faqs.length;

  const suggestions = ['#DICE_SONRAY', '#DICERED', '#DICEBLUE', '#MINthanakrit', '#MADDOCdavies', '#DICESCHEDULE'];

  const tabs: { id: TabKey; label: string; count: number }[] = [
    { id: 'all', label: isEn ? 'All' : 'ทั้งหมด', count: total },
    { id: 'news', label: 'BLOG', count: results.news.length },
    { id: 'schedules', label: isEn ? 'Schedule' : 'ตารางงาน', count: results.schedules.length },
    { id: 'works', label: isEn ? 'Works' : 'ผลงาน', count: results.works.length },
    { id: 'artists', label: isEn ? 'DICE Members' : 'สมาชิก DICE', count: results.artists.length },
    { id: 'faqs', label: isEn ? 'FAQ' : 'คำถามที่พบบ่อย', count: results.faqs.length },
  ];

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 space-y-5 sm:space-y-8">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <p className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-fuchsia-600 dark:text-fuchsia-400">
              <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4" pips={4} colorful />
              <span>GLOBAL SEARCH</span>
            </p>
            <DicePrismStrip size="xs" />
          </div>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight">
            {isEn ? "Search Anything DICE with Nong Web-PRIZE" : 'อยากหาอะไรเกี่ยวกับน้องไดซ์ น้องเว็บไพรซ์ช่วยค้นหาให้ค้าบ'}
          </h1>
          <p className="text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
            {isEn
              ? 'Search BLOG articles, #DICESCHEDULE events, songs, albums, shows, and all 10 members in one place.'
              : 'พิมพ์หาบทความ BLOG ตารางงาน #DICESCHEDULE เพลง อัลบั้ม หรือชื่อเมมเบอร์ทั้ง 10 คนได้เลยค้าบ'}
          </p>
        </div>

        {/* Search Box */}
        <div className="rounded-2xl sm:rounded-3xl bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 shadow-[0_18px_44px_-20px_rgba(109,74,255,0.22),inset_0_1px_0_rgba(255,255,255,0.85)]">
          <div className="flex items-center gap-3 px-4 h-12 rounded-full bg-white/65 dark:bg-white/[0.06] border border-white/75 dark:border-white/12 focus-within:border-[#6D4AFF] transition-colors">
            <Search className="w-5 h-5 text-[#6D4AFF] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Type a song title, show, venue, or member name...'
                  : 'พิมพ์คำค้นหา เช่น ชื่อเพลง, ชื่อรายการ, สถานที่, หรือชื่อสมาชิก...'
              }
              className="w-full bg-transparent text-sm sm:text-base focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#5B576C] dark:text-[#B4AFC9]">
              {isEn ? 'Popular:' : 'คำค้นยอดนิยม:'}
            </span>
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="text-xs px-3 py-1.5 rounded-full bg-[#EFEAFF]/75 dark:bg-white/[0.08] hover:bg-[#E2D8FF]/95 dark:hover:bg-white/[0.14] text-[#4930A8] dark:text-[#EFEAFF] border border-white/70 dark:border-white/12 font-medium transition-all cursor-pointer whitespace-nowrap"
              >
                {term}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                  activeTab === tab.id
                    ? 'bg-[#6D4AFF]/90 text-white border-[#6D4AFF] shadow-xs'
                    : 'bg-white/60 dark:bg-white/[0.06] text-[#4930A8] dark:text-[#D5C9FF] border-white/70 dark:border-white/12 hover:bg-[#E2D8FF]/90 dark:hover:bg-white/[0.12]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6">
          {total === 0 ? (
            <div className="rounded-2xl bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 p-12 text-center text-sm text-[#5B576C] dark:text-[#B4AFC9]">
              {isEn ? `No results found for “${query}”` : `ไม่พบข้อมูลที่ตรงกับ “${query}”`}
            </div>
          ) : (
            <>
              {(activeTab === 'all' || activeTab === 'schedules') &&
                results.schedules.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
                      {isEn ? 'Schedule' : 'ตารางงาน'} ({results.schedules.length})
                    </h2>
                    <div className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] divide-y divide-[#E6E3EF]/60 dark:divide-white/10 overflow-hidden">
                      {results.schedules.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          data-pfd-block={`search-sched-${item.id}`}
                          data-touch-armed={isArmed(`search-sched-${item.id}`) ? 'true' : undefined}
                          onClick={(e) =>
                            handleBlockAction(
                              `search-sched-${item.id}`,
                              () => onSelectSchedule(item),
                              e
                            )
                          }
                          className="w-full p-4 flex items-start gap-3 text-left hover:bg-[#F8F5FF] dark:hover:bg-[#1E1933] transition-colors cursor-pointer"
                        >
                          <Calendar className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-semibold leading-[1.45] pb-[1px]">
                              <span className="pfd-card-title">{item.title}</span>
                            </p>
                            <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] mt-0.5 tabular-nums">
                              {item.dayNumber} {item.monthShort} · {item.timeDisplay} · {item.relatedArtist}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {(activeTab === 'all' || activeTab === 'news') && results.news.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
                    {isEn ? 'BLOG Articles' : 'บทความ BLOG'} ({results.news.length})
                  </h2>
                  <div className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] divide-y divide-[#E6E3EF]/60 dark:divide-white/10 overflow-hidden">
                    {results.news.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-pfd-block={`search-news-${item.id}`}
                        data-touch-armed={isArmed(`search-news-${item.id}`) ? 'true' : undefined}
                        onClick={(e) =>
                          handleBlockAction(
                            `search-news-${item.id}`,
                            () => onSelectNews(item),
                            e
                          )
                        }
                        className="w-full p-4 flex items-start gap-3 text-left hover:bg-[#F8F5FF] dark:hover:bg-[#1E1933] transition-colors cursor-pointer"
                      >
                        <Newspaper className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold leading-[1.45] pb-[1px]">
                            <span className="pfd-card-title">{item.title}</span>
                          </p>
                          <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] mt-0.5">
                            {item.category} · {item.displayDate}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(activeTab === 'all' || activeTab === 'works') && results.works.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
                    {isEn ? 'Works' : 'ผลงาน'} ({results.works.length})
                  </h2>
                  <div className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] divide-y divide-[#E6E3EF]/60 dark:divide-white/10 overflow-hidden">
                    {results.works.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-pfd-block={`search-work-${item.id}`}
                        data-touch-armed={isArmed(`search-work-${item.id}`) ? 'true' : undefined}
                        onClick={(e) =>
                          handleBlockAction(
                            `search-work-${item.id}`,
                            () => onSelectWork(item),
                            e
                          )
                        }
                        className="w-full p-4 flex items-start gap-3 text-left hover:bg-[#F8F5FF] dark:hover:bg-[#1E1933] transition-colors cursor-pointer"
                      >
                        <PlayCircle className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold leading-[1.45] pb-[1px]">
                            <span className="pfd-card-title">{item.title}</span>
                          </p>
                          <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] mt-0.5">
                            {item.category} · {item.durationOrFormat}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(activeTab === 'all' || activeTab === 'artists') && results.artists.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
                    {isEn ? 'DICE Members' : 'สมาชิก DICE'} ({results.artists.length})
                  </h2>
                  <div className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] divide-y divide-[#E6E3EF]/60 dark:divide-white/10 overflow-hidden">
                    {results.artists.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        data-pfd-block={`search-member-${member.id}`}
                        data-touch-armed={isArmed(`search-member-${member.id}`) ? 'true' : undefined}
                        onClick={(e) =>
                          handleBlockAction(
                            `search-member-${member.id}`,
                            () => onNavigate('/dice/members'),
                            e
                          )
                        }
                        className="w-full p-4 flex items-start gap-3 text-left hover:bg-[#F8F5FF] dark:hover:bg-[#1E1933] transition-colors cursor-pointer"
                      >
                        <User className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold leading-[1.45] pb-[1px]">
                            <span className="pfd-card-title">
                              {member.stageName} — {member.thaiName}
                            </span>
                          </p>
                          <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] mt-0.5">
                            {member.position} · {isEn ? 'Birthday' : 'วันเกิด'} {member.birthday}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(activeTab === 'all' || activeTab === 'faqs') && results.faqs.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9]">
                    {isEn ? 'Help & FAQ' : 'คำถามที่พบบ่อย (FAQ)'} ({results.faqs.length})
                  </h2>
                  <div className="rounded-2xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] divide-y divide-[#E6E3EF]/60 dark:divide-white/10 overflow-hidden">
                    {results.faqs.map((faq) => (
                      <button
                        key={faq.id}
                        type="button"
                        data-pfd-block={`search-faq-${faq.id}`}
                        data-touch-armed={isArmed(`search-faq-${faq.id}`) ? 'true' : undefined}
                        onClick={(e) =>
                          handleBlockAction(
                            `search-faq-${faq.id}`,
                            () => onNavigate('/help'),
                            e
                          )
                        }
                        className="w-full p-4 flex items-start gap-3 text-left hover:bg-[#F8F5FF] dark:hover:bg-[#1E1933] transition-colors cursor-pointer"
                      >
                        <HelpCircle className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-[1.45] pb-[1px]">
                            <span className="pfd-card-title">
                              {isEn ? faq.questionEn?.trim() || faq.question : faq.question}
                            </span>
                          </p>
                          <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] mt-0.5 line-clamp-2">
                            {isEn ? faq.answerEn?.trim() || faq.answer : faq.answer}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
