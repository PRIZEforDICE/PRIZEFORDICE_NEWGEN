export interface GiveAwaySyncEvent {
  action?: string;
  slug?: string;
  updatedAt?: number;
}

const CHANNEL_NAME = 'pfd_giveaway_sync';
const STORAGE_KEY = 'pfd_giveaway_sync_ts';

export function notifyGiveAwayChanged(detail?: GiveAwaySyncEvent): void {
  if (typeof window === 'undefined') return;
  const payload: GiveAwaySyncEvent = {
    action: detail?.action || 'updated',
    slug: detail?.slug,
    updatedAt: detail?.updatedAt ?? Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

export function subscribeGiveAwaySync(onChange: (event?: GiveAwaySyncEvent) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  let disposed = false;
  let debounceTimer: number | null = null;
  let es: EventSource | null = null;
  let ch: BroadcastChannel | null = null;

  const schedule = (event?: GiveAwaySyncEvent) => {
    if (disposed) return;
    if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      if (!disposed) onChange(event);
    }, 220);
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      schedule(JSON.parse(e.newValue) as GiveAwaySyncEvent);
    } catch {
      schedule();
    }
  };

  const onFocus = () => {
    schedule({ action: 'focus' });
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      schedule({ action: 'visible' });
    }
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onVisibility);

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.addEventListener('message', (msg) => {
        schedule((msg.data || undefined) as GiveAwaySyncEvent | undefined);
      });
    }
  } catch {
    // Ignore BroadcastChannel setup errors
  }

  try {
    if (typeof EventSource !== 'undefined') {
      es = new EventSource('/backend/cms/stream');
      es.addEventListener('giveaway_updated', (ev) => {
        try {
          const parsed = JSON.parse(String((ev as MessageEvent).data || '{}')) as GiveAwaySyncEvent;
          schedule(parsed);
        } catch {
          schedule();
        }
      });
      es.onerror = () => {
        // Keep BroadcastChannel/focus sync active even if SSE is interrupted
      };
    }
  } catch {
    // Ignore SSE setup errors
  }

  return () => {
    disposed = true;
    if (debounceTimer !== null) window.clearTimeout(debounceTimer);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisibility);
    if (ch) {
      try {
        ch.close();
      } catch {
        // ignore
      }
    }
    if (es) {
      try {
        es.close();
      } catch {
        // ignore
      }
    }
  };
}
