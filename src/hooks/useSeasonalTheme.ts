import { useEffect, useState } from 'react';
import { getNewYearThemeState, type NewYearThemeState } from '../utils/seasonalTheme';

function readSearch(): string {
  if (typeof window === 'undefined') return '';
  return window.location.search;
}

function syncDocumentSeason(season: NewYearThemeState['season']) {
  if (typeof document === 'undefined') return;
  if (document.documentElement.dataset.season !== season) {
    document.documentElement.dataset.season = season;
  }
}

/**
 * Shared non-ticking seasonal state store.
 * Avoids mounting 8+ independent timers and prevents App / HeroBanner / Footer
 * from re-rendering every second during the countdown window.
 */
type Listener = (state: NewYearThemeState) => void;
const seasonListeners = new Set<Listener>();
let seasonPollTimer: number | null = null;
let sharedState: NewYearThemeState | null = null;

function statesEqualCore(a: NewYearThemeState, b: NewYearThemeState): boolean {
  return (
    a.season === b.season &&
    a.isPreviewOverride === b.isPreviewOverride &&
    a.targetYear === b.targetYear &&
    a.buddhistYear === b.buddhistYear &&
    a.thaiZodiac === b.thaiZodiac &&
    a.mode === b.mode
  );
}

function getSharedSeasonState(): NewYearThemeState {
  if (!sharedState) {
    sharedState = getNewYearThemeState(new Date(), readSearch());
  }
  return sharedState;
}

function refreshSharedSeason() {
  const next = getNewYearThemeState(new Date(), readSearch());
  syncDocumentSeason(next.season);
  if (sharedState && statesEqualCore(sharedState, next)) {
    return;
  }
  sharedState = next;
  seasonListeners.forEach((listener) => listener(next));
}

function ensureSharedListeners() {
  if (typeof window === 'undefined' || seasonPollTimer !== null) return;
  refreshSharedSeason();
  seasonPollTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible') refreshSharedSeason();
  }, 30000);
  window.addEventListener('popstate', refreshSharedSeason);
  window.addEventListener('hashchange', refreshSharedSeason);
  document.addEventListener('visibilitychange', refreshSharedSeason);
}

function teardownSharedListenersIfIdle() {
  if (seasonListeners.size > 0 || typeof window === 'undefined') return;
  if (seasonPollTimer !== null) {
    window.clearInterval(seasonPollTimer);
    seasonPollTimer = null;
  }
  window.removeEventListener('popstate', refreshSharedSeason);
  window.removeEventListener('hashchange', refreshSharedSeason);
  document.removeEventListener('visibilitychange', refreshSharedSeason);
}

/**
 * Tracks the active seasonal theme in real time (Thailand UTC+7).
 * Flips automatically at Dec 30 00:00:00 ICT and Jan 3 00:00:00 ICT without page reload.
 * Supports `?season=newyear` / `?theme=newyear` / `?season=winter` preview overrides.
 *
 * NOTE: Does NOT re-render per second — only when season/mode/year actually changes.
 * Use `useNewYearCountdown()` exclusively inside the countdown display card.
 */
export function useSeasonalTheme(): NewYearThemeState {
  const [state, setState] = useState<NewYearThemeState>(() => getSharedSeasonState());

  useEffect(() => {
    const onChange: Listener = (next) => {
      setState((prev) => (statesEqualCore(prev, next) ? prev : next));
    };
    seasonListeners.add(onChange);
    ensureSharedListeners();
    const current = getSharedSeasonState();
    setState((prev) => (statesEqualCore(prev, current) ? prev : current));

    return () => {
      seasonListeners.delete(onChange);
      teardownSharedListenersIfIdle();
    };
  }, []);

  return state;
}

/**
 * Per-second live countdown hook — mount ONLY inside the countdown card component
 * so ticking seconds never trigger re-renders across the rest of the application.
 */
export function useNewYearCountdown(): NewYearThemeState {
  const [state, setState] = useState<NewYearThemeState>(() =>
    getNewYearThemeState(new Date(), readSearch())
  );

  useEffect(() => {
    let timerId: number | null = null;

    const update = () => {
      const next = getNewYearThemeState(new Date(), readSearch());
      syncDocumentSeason(next.season);
      setState((prev) => {
        if (
          statesEqualCore(prev, next) &&
          prev.days === next.days &&
          prev.hours === next.hours &&
          prev.mins === next.mins &&
          prev.secs === next.secs
        ) {
          return prev;
        }
        return next;
      });
    };

    const startTimer = () => {
      if (timerId !== null || document.visibilityState === 'hidden') return;
      const intervalMs = state.isNewYear && state.mode === 'countdown' ? 1000 : 15000;
      timerId = window.setInterval(update, intervalMs);
    };

    const stopTimer = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        update();
        startTimer();
      } else {
        stopTimer();
      }
    };

    update();
    startTimer();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('popstate', update);
    window.addEventListener('hashchange', update);

    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('popstate', update);
      window.removeEventListener('hashchange', update);
    };
  }, [state.isNewYear, state.mode]);

  return state;
}
