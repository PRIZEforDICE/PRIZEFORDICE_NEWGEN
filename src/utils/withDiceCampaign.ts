/**
 * Official reveal schedule for the #WithDICEWithLove — 10 Little Wishes poster & details:
 * December 28, 2026 at 22:00:00 ICT (+07:00).
 */
export const WITH_DICE_REVEAL_ISO = '2026-12-28T22:00:00+07:00';
export const WITH_DICE_REVEAL_MS = Date.parse(WITH_DICE_REVEAL_ISO);

export interface CampaignCountdown {
  unlocked: boolean;
  totalMs: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getWithDiceCampaignCountdown(nowMs: number = Date.now()): CampaignCountdown {
  const remaining = WITH_DICE_REVEAL_MS - nowMs;
  if (remaining <= 0) {
    return { unlocked: true, totalMs: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.ceil(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { unlocked: false, totalMs: remaining, hours, minutes, seconds };
}

export function isWithDiceCampaignRevealed(nowMs: number = Date.now()): boolean {
  return nowMs >= WITH_DICE_REVEAL_MS;
}

export function formatTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
