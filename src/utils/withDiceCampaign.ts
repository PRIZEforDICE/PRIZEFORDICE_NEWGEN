/**
 * Official reveal schedule for the #WithDICEWithLove — 10 Little Wishes poster & details:
 * December 28, 2026 at 22:00:00 ICT (+07:00).
 */
export const WITH_DICE_REVEAL_ISO = '2026-12-28T22:00:00+07:00';
export const WITH_DICE_REVEAL_MS = Date.parse(WITH_DICE_REVEAL_ISO);

export const WITH_DICE_START_ISO = '2026-12-29T00:00:00+07:00';
export const WITH_DICE_START_MS = Date.parse(WITH_DICE_START_ISO);
export const WITH_DICE_END_ISO = '2027-01-03T23:59:59+07:00';
export const WITH_DICE_END_MS = Date.parse(WITH_DICE_END_ISO);

export type WithDiceCampaignPhase = 'upcoming' | 'open' | 'ended';

export interface WithDiceCampaignStatus {
  phase: WithDiceCampaignPhase;
  statusTh: string;
  statusEn: string;
}

export function getWithDiceCampaignStatus(nowMs: number = Date.now()): WithDiceCampaignStatus {
  if (nowMs < WITH_DICE_START_MS) {
    return {
      phase: 'upcoming',
      statusTh: 'เร็วๆ นี้',
      statusEn: 'Opening Soon',
    };
  }
  if (nowMs <= WITH_DICE_END_MS) {
    return {
      phase: 'open',
      statusTh: 'กำลังเปิดให้ร่วมกิจกรรม',
      statusEn: 'Open Now',
    };
  }
  return {
    phase: 'ended',
    statusTh: 'จบกิจกรรมแล้ว',
    statusEn: 'Ended',
  };
}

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
