import type { DayOfWeek, TimetableDayOverride, TimetableSlot } from '../types';

const WEEKDAY_BY_UTC_DAY: readonly (DayOfWeek | null)[] = [
  null,
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  null,
];

export function getTimetableDayKeyForDate(
  date: string,
  override?: TimetableDayOverride | null
): DayOfWeek | null {
  const dateOverride = override?.date === date ? override : null;
  if (dateOverride?.isClosed || (dateOverride && !dateOverride.substituteForWeekday)) return null;

  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return dateOverride?.substituteForWeekday || WEEKDAY_BY_UTC_DAY[parsedDate.getUTCDay()] || null;
}

export function getTimetableSlotsForDate(
  slots: readonly TimetableSlot[],
  date: string,
  override?: TimetableDayOverride | null
): TimetableSlot[] {
  const effectiveDay = getTimetableDayKeyForDate(date, override);
  if (!effectiveDay) return [];

  const dateOverride = override?.date === date && !override.isClosed ? override : null;
  return slots.filter((slot) =>
    slot.dayOfWeek === effectiveDay &&
    (
      !dateOverride ||
      dateOverride.effectiveSlotIds.length === 0 ||
      dateOverride.effectiveSlotIds.includes(slot.id)
    )
  );
}
