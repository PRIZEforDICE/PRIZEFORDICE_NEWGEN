import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type Language = 'th' | 'en' | 'zh' | 'ja' | 'ko' | 'id' | 'vi' | 'ms';

export interface LanguageOption {
  code: Language;
  label: string;
  nativeLabel: string;
  shortLabel: string;
  locale: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'th', label: 'ภาษาไทย', nativeLabel: 'ภาษาไทย', shortLabel: 'TH', locale: 'th-TH' },
  { code: 'en', label: 'English', nativeLabel: 'English', shortLabel: 'EN', locale: 'en-US' },
  { code: 'zh', label: '中文', nativeLabel: '简体中文', shortLabel: 'ZH', locale: 'zh-CN' },
  { code: 'ja', label: '日本語', nativeLabel: '日本語', shortLabel: 'JA', locale: 'ja-JP' },
  { code: 'ko', label: '한국어', nativeLabel: '한국어', shortLabel: 'KO', locale: 'ko-KR' },
  { code: 'id', label: 'Bahasa Indonesia', nativeLabel: 'Bahasa Indonesia', shortLabel: 'ID', locale: 'id-ID' },
  { code: 'vi', label: 'Tiếng Việt', nativeLabel: 'Tiếng Việt', shortLabel: 'VI', locale: 'vi-VN' },
  { code: 'ms', label: 'Bahasa Melayu', nativeLabel: 'Bahasa Melayu', shortLabel: 'MS', locale: 'ms-MY' },
];

const VALID_LANGS = new Set<Language>(LANGUAGE_OPTIONS.map((item) => item.code));

export function isSupportedLanguage(value: unknown): value is Language {
  return typeof value === 'string' && VALID_LANGS.has(value as Language);
}

export function getLanguageOption(lang: Language): LanguageOption {
  return LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];
}

// Shared lightweight pre-warm cache so hovering/opening the language menu warms the server cache once
const prewarmedLangs = new Set<Language>();
const prewarmedMaps = new Map<Language, Record<string, string>>();

export function getPrewarmedServerCache(lang: Language): Record<string, string> | null {
  return prewarmedMaps.get(lang) ?? null;
}

export function markServerCacheHydrated(lang: Language, map?: Record<string, string>): void {
  prewarmedLangs.add(lang);
  if (map) {
    prewarmedMaps.set(lang, map);
  }
}

export function isServerCacheHydrated(lang: Language): boolean {
  return prewarmedLangs.has(lang);
}

export function prefetchLanguageResources(targetLang: Language): void {
  if (targetLang === 'th') return;
  if (typeof window === 'undefined') return;
  if (prewarmedLangs.has(targetLang)) return;
  prewarmedLangs.add(targetLang);

  // Warm lazy chunks & server translation cache in background (never blocks UI)
  void import('../data/enTranslations').catch(() => null);
  void import('../components/AutoTranslateEngine').catch(() => null);
  void fetch(`/backend/translate/cache?lang=${encodeURIComponent(targetLang)}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((payload: { translations?: Record<string, string> } | null) => {
      if (payload?.translations && typeof payload.translations === 'object') {
        prewarmedMaps.set(targetLang, payload.translations);
      }
    })
    .catch(() => {
      prewarmedLangs.delete(targetLang);
    });
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language, options?: { reload?: boolean }) => void;
  toggleLang: () => void;
  isEn: boolean;
  isTranslating: boolean;
  setTranslating: (value: boolean) => void;
  isSwitchingLanguage: boolean;
  pendingLang: Language | null;
  translationProgress: number;
  setTranslationProgress: (progress: number) => void;
  finishLanguageSwitch: (completedLang?: Language) => void;
  preloadLanguage: (targetLang: Language) => void;
}

const STORAGE_KEY = 'pfd_lang';
const MAX_SWITCH_DURATION_MS = 11_000;
const MIN_SWITCH_VISUAL_MS = 220;

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (isSupportedLanguage(paramLang)) {
      return paramLang;
    }
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage/URL access errors
  }
  return 'th';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);
  const [isTranslating, setTranslating] = useState(false);
  const [isSwitchingLanguage, setIsSwitchingLanguage] = useState(false);
  const [pendingLang, setPendingLang] = useState<Language | null>(null);
  const [translationProgress, setTranslationProgressState] = useState(0);

  const switchStartedAtRef = useRef<number>(0);
  const switchSafetyTimerRef = useRef<number | null>(null);
  const switchFinishTimerRef = useRef<number | null>(null);
  const activeSwitchLangRef = useRef<Language | null>(null);

  const clearSwitchTimers = useCallback(() => {
    if (switchSafetyTimerRef.current !== null) {
      window.clearTimeout(switchSafetyTimerRef.current);
      switchSafetyTimerRef.current = null;
    }
    if (switchFinishTimerRef.current !== null) {
      window.clearTimeout(switchFinishTimerRef.current);
      switchFinishTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearSwitchTimers(), [clearSwitchTimers]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang]);

  const setTranslationProgress = useCallback((progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    setTranslationProgressState((prev) => (clamped > prev || clamped === 0 ? clamped : prev));
  }, []);

  const finishLanguageSwitch = useCallback(
    (completedLang?: Language) => {
      if (completedLang && activeSwitchLangRef.current && completedLang !== activeSwitchLangRef.current) {
        return;
      }
      if (!activeSwitchLangRef.current && !isSwitchingLanguage) {
        return;
      }
      if (switchSafetyTimerRef.current !== null) {
        window.clearTimeout(switchSafetyTimerRef.current);
        switchSafetyTimerRef.current = null;
      }
      setTranslationProgressState(100);

      const elapsed = Date.now() - switchStartedAtRef.current;
      const waitMs = Math.max(80, MIN_SWITCH_VISUAL_MS - elapsed);

      if (switchFinishTimerRef.current !== null) {
        window.clearTimeout(switchFinishTimerRef.current);
      }
      switchFinishTimerRef.current = window.setTimeout(() => {
        activeSwitchLangRef.current = null;
        setIsSwitchingLanguage(false);
        setPendingLang(null);
        setTranslationProgressState(0);
        switchFinishTimerRef.current = null;
      }, waitMs);
    },
    [isSwitchingLanguage]
  );

  const setLang = useCallback(
    (nextLang: Language, options?: { reload?: boolean }) => {
      const resolvedLang: Language = isSupportedLanguage(nextLang) ? nextLang : 'th';
      if (resolvedLang === lang && !isSwitchingLanguage) return;

      document.documentElement.lang = resolvedLang;
      try {
        window.localStorage.setItem(STORAGE_KEY, resolvedLang);
      } catch {
        // Ignore storage write errors
      }

      if (typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          if (url.searchParams.has('lang')) {
            url.searchParams.set('lang', resolvedLang);
            window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
          }
        } catch {
          // Ignore URL sync errors
        }

        if (options?.reload === true) {
          window.location.reload();
          return;
        }
      }

      clearSwitchTimers();
      switchStartedAtRef.current = Date.now();
      activeSwitchLangRef.current = resolvedLang;
      setPendingLang(resolvedLang);
      setTranslationProgressState(resolvedLang === 'th' ? 65 : 18);
      setIsSwitchingLanguage(true);

      // Guaranteed safety net so overlay can never get permanently stuck
      switchSafetyTimerRef.current = window.setTimeout(() => {
        activeSwitchLangRef.current = null;
        setIsSwitchingLanguage(false);
        setPendingLang(null);
        setTranslating(false);
        setTranslationProgressState(0);
        switchSafetyTimerRef.current = null;
      }, MAX_SWITCH_DURATION_MS);

      setLangState(resolvedLang);

      if (resolvedLang === 'th') {
        // Restoring original Thai nodes is synchronous inside AutoTranslateEngine
        requestAnimationFrame(() => {
          finishLanguageSwitch('th');
        });
      }
    },
    [lang, isSwitchingLanguage, clearSwitchTimers, finishLanguageSwitch]
  );

  const toggleLang = useCallback(() => {
    const nextLang: Language = lang === 'th' ? 'en' : 'th';
    setLang(nextLang);
  }, [lang, setLang]);

  const preloadLanguage = useCallback((targetLang: Language) => {
    prefetchLanguageResources(targetLang);
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      isEn: lang !== 'th',
      isTranslating,
      setTranslating,
      isSwitchingLanguage,
      pendingLang,
      translationProgress,
      setTranslationProgress,
      finishLanguageSwitch,
      preloadLanguage,
    }),
    [
      lang,
      setLang,
      toggleLang,
      isTranslating,
      isSwitchingLanguage,
      pendingLang,
      translationProgress,
      setTranslationProgress,
      finishLanguageSwitch,
      preloadLanguage,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
