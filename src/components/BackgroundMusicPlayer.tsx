import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveAppAssetUrl } from '../utils/assetUrl';

const SITE_BGM_SRC = '/assets/aistudio/download_79d6381c.mp3';
const STORAGE_MUTED_KEY = 'pfd_site_bgm_muted';
const STORAGE_VOLUME_KEY = 'pfd_site_bgm_volume_v3';
const DEFAULT_VOLUME = 0.04;
const MIN_SOFT_VOLUME = 0.01;
const MAX_SOFT_VOLUME = 0.15;
// Auto-remove background music on 26 December 2026 at 00:00 (Thailand time, UTC+7)
const BGM_END_TIMESTAMP_MS = new Date('2026-12-26T00:00:00+07:00').getTime();

function isBgmExpired(): boolean {
  return Date.now() >= BGM_END_TIMESTAMP_MS;
}

function readStoredMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function readStoredVolume(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_VOLUME_KEY);
    if (!raw) return DEFAULT_VOLUME;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_VOLUME;
    return Math.min(MAX_SOFT_VOLUME, Math.max(MIN_SOFT_VOLUME, parsed));
  } catch {
    return DEFAULT_VOLUME;
  }
}

interface BackgroundMusicPlayerProps {
  suppressed?: boolean;
  isStandalone?: boolean;
}

export function BackgroundMusicPlayer({
  suppressed = false,
  isStandalone = false,
}: BackgroundMusicPlayerProps) {
  const [muted, setMuted] = useState<boolean>(() =>
    typeof window !== 'undefined' ? readStoredMuted() : false
  );
  const [volume, setVolume] = useState<number>(() =>
    typeof window !== 'undefined' ? readStoredVolume() : DEFAULT_VOLUME
  );
  const [expired, setExpired] = useState<boolean>(() => isBgmExpired());
  const [isPlaying, setIsPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [externalMediaActive, setExternalMediaActive] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);
  const suppressedRef = useRef(suppressed);
  const expiredRef = useRef(expired);
  const externalActiveRef = useRef(externalMediaActive);
  const containerRef = useRef<HTMLDivElement | null>(null);

  mutedRef.current = muted;
  volumeRef.current = volume;
  suppressedRef.current = suppressed;
  expiredRef.current = expired;
  externalActiveRef.current = externalMediaActive;

  const clearFade = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const ensureAudio = useCallback((): HTMLAudioElement | null => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!audioRef.current) {
      const el = new Audio(resolveAppAssetUrl(SITE_BGM_SRC));
      el.loop = true;
      el.preload = 'metadata';
      el.volume = 0;
      el.setAttribute('data-pfd-site-bgm', '1');
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const fadeToVolume = useCallback(
    (target: number, durationMs: number, pauseAtEnd = false) => {
      const audio = audioRef.current;
      if (!audio) return;
      clearFade();
      const start = audio.volume;
      const steps = Math.max(1, Math.round(durationMs / 45));
      let step = 0;
      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        const t = Math.min(1, step / steps);
        const eased = 1 - Math.pow(1 - t, 2);
        const next = start + (target - start) * eased;
        audio.volume = Math.min(MAX_SOFT_VOLUME, Math.max(0, next));
        if (step >= steps) {
          clearFade();
          if (pauseAtEnd) {
            audio.pause();
            setIsPlaying(false);
          }
        }
      }, 45);
    },
    [clearFade]
  );

  const tryPlay = useCallback(async (): Promise<boolean> => {
    if (
      expiredRef.current ||
      isBgmExpired() ||
      mutedRef.current ||
      suppressedRef.current ||
      externalActiveRef.current
    ) {
      if (isBgmExpired() && !expiredRef.current) {
        setExpired(true);
      }
      return false;
    }
    const audio = ensureAudio();
    if (!audio) return false;
    try {
      await audio.play();
      setIsPlaying(true);
      fadeToVolume(volumeRef.current, 2400, false);
      return true;
    } catch {
      setIsPlaying(false);
      return false;
    }
  }, [ensureAudio, fadeToVolume]);

  // Automatically remove music on 2026-12-26 00:00 (Asia/Bangkok, UTC+7)
  useEffect(() => {
    if (expired) {
      clearFade();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
        audioRef.current = null;
      }
      setIsPlaying(false);
      return;
    }

    let expireTimer: number | null = null;
    const triggerExpiry = () => {
      if (!isBgmExpired()) return;
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        fadeToVolume(0, 1200, true);
        window.setTimeout(() => {
          setExpired(true);
        }, 1250);
      } else {
        setExpired(true);
      }
    };

    const scheduleCheck = () => {
      if (expireTimer !== null) {
        window.clearTimeout(expireTimer);
        expireTimer = null;
      }
      const remaining = BGM_END_TIMESTAMP_MS - Date.now();
      if (remaining <= 0) {
        triggerExpiry();
        return;
      }
      // Cap setTimeout to 1 hour chunks to avoid 32-bit timer overflow
      const delay = Math.min(remaining + 250, 60 * 60 * 1000);
      expireTimer = window.setTimeout(scheduleCheck, delay);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        scheduleCheck();
      }
    };

    scheduleCheck();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (expireTimer !== null) window.clearTimeout(expireTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [expired, clearFade, fadeToVolume]);

  // Attempt soft autoplay and fall back gracefully to the first user interaction
  useEffect(() => {
    let cancelled = false;
    const onFirstGesture = (e: Event) => {
      if (cancelled || mutedRef.current || suppressedRef.current || externalActiveRef.current) {
        return;
      }
      const target = e.target as Node | null;
      if (target && containerRef.current?.contains(target)) {
        return;
      }
      void tryPlay().then((started) => {
        if (started) {
          cleanupGestures();
        }
      });
    };

    const cleanupGestures = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };

    if (!expired && !muted && !suppressed && !externalMediaActive) {
      void tryPlay().then((started) => {
        if (!started && !cancelled) {
          window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
          window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
          window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
        }
      });
    }

    return () => {
      cancelled = true;
      cleanupGestures();
    };
  }, [expired, muted, suppressed, externalMediaActive, tryPlay]);

  // Pause/resume when entering or leaving audio-heavy sections (/admin, /dicetube, /little-galaxy, /game)
  useEffect(() => {
    const audio = audioRef.current;
    if (suppressed || muted || externalMediaActive) {
      if (audio && !audio.paused) {
        fadeToVolume(0, 350, true);
      }
      return;
    }
    if (audio && audio.paused) {
      void tryPlay();
    }
  }, [suppressed, muted, externalMediaActive, fadeToVolume, tryPlay]);

  // Automatically duck/pause if an unmuted video/audio starts playing on the page
  useEffect(() => {
    const isExternalUnmutedMedia = (el: EventTarget | null): el is HTMLMediaElement => {
      if (!(el instanceof HTMLMediaElement)) return false;
      if (el.hasAttribute('data-pfd-site-bgm')) return false;
      return !el.muted && el.volume > 0;
    };

    const checkAnyActive = () => {
      const medias = Array.from(document.querySelectorAll('audio, video')) as HTMLMediaElement[];
      const anyPlaying = medias.some(
        (m) => !m.hasAttribute('data-pfd-site-bgm') && !m.paused && !m.ended && !m.muted && m.volume > 0
      );
      setExternalMediaActive(anyPlaying);
    };

    const onPlay = (e: Event) => {
      if (isExternalUnmutedMedia(e.target)) {
        setExternalMediaActive(true);
      }
    };
    const onStop = (e: Event) => {
      if (e.target instanceof HTMLMediaElement && !e.target.hasAttribute('data-pfd-site-bgm')) {
        window.setTimeout(checkAnyActive, 120);
      }
    };

    document.addEventListener('play', onPlay, true);
    document.addEventListener('pause', onStop, true);
    document.addEventListener('ended', onStop, true);
    document.addEventListener('volumechange', onStop, true);
    return () => {
      document.removeEventListener('play', onPlay, true);
      document.removeEventListener('pause', onStop, true);
      document.removeEventListener('ended', onStop, true);
      document.removeEventListener('volumechange', onStop, true);
    };
  }, []);

  // Close expanded volume strip on outside tap
  useEffect(() => {
    if (!expanded) return;
    const onDocDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('pointerdown', onDocDown);
    return () => document.removeEventListener('pointerdown', onDocDown);
  }, [expanded]);

  // Clean up audio element on unmount
  useEffect(() => {
    return () => {
      clearFade();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
        audioRef.current = null;
      }
    };
  }, [clearFade]);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, nextMuted ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    if (nextMuted) {
      if (audioRef.current && !audioRef.current.paused) {
        fadeToVolume(0, 320, true);
      } else {
        setIsPlaying(false);
      }
    } else {
      const audio = ensureAudio();
      if (audio) {
        audio.volume = 0;
        void audio
          .play()
          .then(() => {
            setIsPlaying(true);
            fadeToVolume(volumeRef.current, 900, false);
          })
          .catch(() => setIsPlaying(false));
      }
    }
  };

  const handleVolumeChange = (nextVal: number) => {
    const clamped = Math.min(MAX_SOFT_VOLUME, Math.max(MIN_SOFT_VOLUME, nextVal));
    setVolume(clamped);
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    if (muted) {
      setMuted(false);
      try {
        window.localStorage.setItem(STORAGE_MUTED_KEY, '0');
      } catch {
        // Ignore
      }
    }
    const audio = ensureAudio();
    if (!audio) return;
    clearFade();
    audio.volume = clamped;
    if (audio.paused && !suppressedRef.current && !externalActiveRef.current) {
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  if (expired || suppressed) return null;

  const volumePercent = Math.round(volume * 100);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className={`fixed left-3 sm:left-4 z-40 flex items-center gap-1.5 select-none ${
        isStandalone
          ? 'bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-4'
          : 'bottom-3 sm:bottom-4'
      }`}
    >
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={isPlaying && !muted ? 'ปิดเพลงคลอเบาๆ' : 'เปิดเพลงคลอเบาๆ'}
        title={isPlaying && !muted ? 'ปิดเสียงเพลงคลอ' : 'เปิดเสียงเพลงคลอ'}
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border backdrop-blur-xl transition-all duration-200 cursor-pointer shadow-[0_8px_24px_-12px_rgba(24,52,42,0.28)] ${
          isPlaying && !muted
            ? 'bg-white/75 dark:bg-[#15241E]/80 border-[#A52B35]/30 dark:border-[#DEC084]/35 text-[#A52B35] dark:text-[#DEC084]'
            : 'bg-white/60 dark:bg-[#12201A]/70 border-white/70 dark:border-white/15 text-[#62544A] dark:text-[#C8BDAE] hover:bg-white/80 dark:hover:bg-[#1A2D25]/85'
        }`}
      >
        {isPlaying && !muted ? (
          <span className="flex items-end gap-[2px] h-3.5" aria-hidden="true">
            <motion.span
              className="w-[2.5px] rounded-full bg-current"
              animate={{ height: ['35%', '95%', '50%', '85%', '35%'] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
              className="w-[2.5px] rounded-full bg-current"
              animate={{ height: ['90%', '40%', '100%', '45%', '90%'] }}
              transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
              className="w-[2.5px] rounded-full bg-current"
              animate={{ height: ['50%', '85%', '35%', '95%', '50%'] }}
              transition={{ duration: 1.65, repeat: Infinity, ease: 'easeInOut' }}
            />
          </span>
        ) : (
          <VolumeX className="h-4 w-4" strokeWidth={2} />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, x: -6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="hidden sm:flex items-center gap-2 rounded-full border border-white/75 dark:border-white/15 bg-white/80 dark:bg-[#15241E]/85 backdrop-blur-xl px-3 h-9 shadow-[0_10px_28px_-14px_rgba(24,52,42,0.3)]"
          >
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#62544A] dark:text-[#C8BDAE]" />
            <input
              type="range"
              min={MIN_SOFT_VOLUME}
              max={MAX_SOFT_VOLUME}
              step={0.005}
              value={muted ? MIN_SOFT_VOLUME : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label="ระดับเสียงเพลงคลอ"
              className="w-16 h-1 accent-[#A52B35] dark:accent-[#DEC084] cursor-pointer"
            />
            <span className="text-[10px] font-medium tabular-nums text-[#62544A] dark:text-[#C8BDAE] min-w-[26px] text-right">
              {muted ? '0%' : `${volumePercent}%`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
