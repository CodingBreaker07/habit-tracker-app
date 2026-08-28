import { DateTime, IANAZone } from 'luxon';

/**
 * Validates if an IANA timezone string is valid
 */
export function isValidIanaTimezone(tz: string): boolean {
  if (!tz || typeof tz !== 'string') return false;
  return IANAZone.isValidZone(tz);
}

/**
 * Gets the local date string (YYYY-MM-DD) for a given instant in UTC and a specific timezone.
 */
export function getUtcInstantLocalDate(utcInstant: Date | string, timezone: string): string {
  const dt = typeof utcInstant === 'string'
    ? DateTime.fromISO(utcInstant, { zone: 'utc' })
    : DateTime.fromJSDate(utcInstant, { zone: 'utc' });

  if (!dt.isValid) {
    throw new Error(`Invalid UTC timestamp provided: ${utcInstant}`);
  }

  const localDt = dt.setZone(timezone);
  if (!localDt.isValid) {
    throw new Error(`Invalid timezone provided: ${timezone}`);
  }

  return localDt.toFormat('yyyy-MM-dd');
}

/**
 * Gets the current local date (YYYY-MM-DD) in the specified timezone.
 * Optional referenceUtc parameter allows deterministic testing.
 */
export function getLocalToday(timezone: string, referenceUtc?: Date | string): string {
  const dt = referenceUtc
    ? (typeof referenceUtc === 'string'
        ? DateTime.fromISO(referenceUtc, { zone: 'utc' })
        : DateTime.fromJSDate(referenceUtc, { zone: 'utc' }))
    : DateTime.utc();

  return dt.setZone(timezone).toFormat('yyyy-MM-dd');
}

/**
 * Gets the local yesterday date string (YYYY-MM-DD) in the specified timezone.
 */
export function getLocalYesterday(timezone: string, referenceUtc?: Date | string): string {
  const todayStr = getLocalToday(timezone, referenceUtc);
  return DateTime.fromISO(todayStr, { zone: 'utc' }).minus({ days: 1 }).toFormat('yyyy-MM-dd');
}

/**
 * Gets current local time in "HH:mm" 24-hour format.
 */
export function getLocalCurrentTime(timezone: string, referenceUtc?: Date | string): string {
  const dt = referenceUtc
    ? (typeof referenceUtc === 'string'
        ? DateTime.fromISO(referenceUtc, { zone: 'utc' })
        : DateTime.fromJSDate(referenceUtc, { zone: 'utc' }))
    : DateTime.utc();

  return dt.setZone(timezone).toFormat('HH:mm');
}

/**
 * Formats a 24-hour "HH:mm" time into human-friendly 12-hour string (e.g. "08:30" -> "8:30 AM", "20:00" -> "8:00 PM")
 */
export function formatReminderTime(reminderTime?: string | null): string | null {
  return formatTime12h(reminderTime);
}

/**
 * Formats a 24-hour "HH:mm" time into human-friendly 12-hour string (e.g. "06:30" -> "6:30 AM", "20:00" -> "8:00 PM")
 */
export function formatTime12h(timeStr?: string | null): string | null {
  if (!timeStr) return null;
  const match = timeStr.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return timeStr;
  const hours = parseInt(match[1], 10);
  const minutes = match[2];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${h12}:${minutes} ${ampm}`;
}

/**
 * Gets the local time string (HH:mm) for a given instant in UTC and a specific timezone.
 */
export function getUtcInstantLocalTime(utcInstant: Date | string, timezone: string): string {
  const dt = typeof utcInstant === 'string'
    ? DateTime.fromISO(utcInstant, { zone: 'utc' })
    : DateTime.fromJSDate(utcInstant, { zone: 'utc' });

  if (!dt.isValid) {
    return '00:00';
  }

  const localDt = dt.setZone(timezone);
  if (!localDt.isValid) {
    return '00:00';
  }

  return localDt.toFormat('HH:mm');
}

/**
 * Formats a UTC instant into a friendly localized date and time string.
 * Example: "Aug 27, 2026 at 6:30 AM"
 */
export function formatLocalDateTime(utcInstant: Date | string, timezone: string): string {
  const dt = typeof utcInstant === 'string'
    ? DateTime.fromISO(utcInstant, { zone: 'utc' })
    : DateTime.fromJSDate(utcInstant, { zone: 'utc' });

  if (!dt.isValid) return '';
  const localDt = dt.setZone(timezone);
  if (!localDt.isValid) return '';

  return localDt.toFormat('MMM d, yyyy \'at\' h:mm a');
}

/**
 * Constructs a UTC Date object from a local date string (YYYY-MM-DD), local time string (HH:mm), and IANA timezone.
 */
export function createUtcFromLocalDateAndTime(
  localDate: string,
  localTime: string,
  timezone: string
): Date {
  const time = /^\d{1,2}:\d{2}$/.test(localTime) ? localTime : '12:00';
  const [hours, minutes] = time.split(':').map((n) => parseInt(n, 10));

  const localDt = DateTime.fromISO(localDate, { zone: timezone }).set({
    hour: hours,
    minute: minutes,
    second: 0,
    millisecond: 0,
  });

  if (!localDt.isValid) {
    throw new Error(`Invalid date/time combination: ${localDate} ${localTime} in ${timezone}`);
  }

  return localDt.toUTC().toJSDate();
}

/**
 * Calculates the difference in minutes between scheduled time (HH:mm) and completed time (HH:mm)
 */
export function getTimeVarianceMinutes(scheduledTime?: string | null, completedTime?: string | null): number | null {
  if (!scheduledTime || !completedTime) return null;
  const match1 = scheduledTime.match(/^(\d{1,2}):(\d{2})$/);
  const match2 = completedTime.match(/^(\d{1,2}):(\d{2})$/);
  if (!match1 || !match2) return null;

  const m1 = parseInt(match1[1], 10) * 60 + parseInt(match1[2], 10);
  const m2 = parseInt(match2[1], 10) * 60 + parseInt(match2[2], 10);
  return m2 - m1;
}

/**
 * Checks if a habit with a reminder time is due right now in the user's timezone.
 * A habit is due if:
 * 1. reminderTime is configured
 * 2. The current local time is at or past the reminder time today
 */
export function isReminderDue(
  reminderTime?: string | null,
  timezone: string = 'UTC',
  referenceUtc?: Date | string
): boolean {
  if (!reminderTime) return false;
  const currentLocalTime = getLocalCurrentTime(timezone, referenceUtc);
  return currentLocalTime >= reminderTime;
}

/**
 * Checks if a given local date string (YYYY-MM-DD) is in the user's local future.
 */
export function isFutureLocalDate(targetLocalDate: string, timezone: string, referenceUtc?: Date | string): boolean {
  const todayLocal = getLocalToday(timezone, referenceUtc);
  return targetLocalDate > todayLocal;
}

/**
 * Checks if a given local date string (YYYY-MM-DD) is before the habit creation local date.
 */
export function isBeforeHabitCreation(
  targetLocalDate: string,
  habitCreatedAtUtc: Date | string,
  timezone: string
): boolean {
  const habitCreationLocalDate = getUtcInstantLocalDate(habitCreatedAtUtc, timezone);
  return targetLocalDate < habitCreationLocalDate;
}

export interface StreakComputationResult {
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  completedYesterday: boolean;
  lastCheckInDate: string | null;
  totalCheckIns: number;
}

/**
 * Pure algorithm for computing current and longest streaks.
 * 
 * Rules:
 * 1. Streaks are strictly measured in consecutive local days (YYYY-MM-DD).
 * 2. Only distinct calendar days count.
 * 3. currentStreak is alive if today is logged (ends today) OR if yesterday is logged (ends yesterday).
 * 4. If neither today nor yesterday is logged, currentStreak is 0.
 * 5. longestStreak is the maximum contiguous block of calendar days ever achieved.
 * 6. Backfilling dates automatically re-evaluates both streaks accurately.
 */
export function computeStreaks(
  checkInLocalDates: string[],
  userTimezone: string,
  referenceUtc?: Date | string
): StreakComputationResult {
  if (!checkInLocalDates || checkInLocalDates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      completedToday: false,
      completedYesterday: false,
      lastCheckInDate: null,
      totalCheckIns: 0,
    };
  }

  // Deduplicate and sort local dates chronologically ascending
  const uniqueDates = Array.from(new Set(checkInLocalDates)).sort();
  const dateSet = new Set(uniqueDates);
  const totalCheckIns = uniqueDates.length;
  const lastCheckInDate = uniqueDates[uniqueDates.length - 1];

  // 1. Calculate Longest Streak
  let longestStreak = 0;
  let runningStreak = 0;
  let previousDt: DateTime | null = null;

  for (const dateStr of uniqueDates) {
    const currentDt = DateTime.fromISO(dateStr, { zone: 'utc' });

    if (!previousDt) {
      runningStreak = 1;
    } else {
      const nextExpected = previousDt.plus({ days: 1 }).toFormat('yyyy-MM-dd');
      if (nextExpected === dateStr) {
        runningStreak += 1;
      } else {
        runningStreak = 1;
      }
    }

    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }

    previousDt = currentDt;
  }

  // 2. Calculate Current Streak
  const todayLocal = getLocalToday(userTimezone, referenceUtc);
  const yesterdayLocal = getLocalYesterday(userTimezone, referenceUtc);

  const completedToday = dateSet.has(todayLocal);
  const completedYesterday = dateSet.has(yesterdayLocal);

  let currentStreak = 0;

  if (completedToday) {
    currentStreak = 1;
    let checkDate = DateTime.fromISO(todayLocal, { zone: 'utc' });
    while (true) {
      const prevDate = checkDate.minus({ days: 1 }).toFormat('yyyy-MM-dd');
      if (dateSet.has(prevDate)) {
        currentStreak += 1;
        checkDate = checkDate.minus({ days: 1 });
      } else {
        break;
      }
    }
  } else if (completedYesterday) {
    currentStreak = 1;
    let checkDate = DateTime.fromISO(yesterdayLocal, { zone: 'utc' });
    while (true) {
      const prevDate = checkDate.minus({ days: 1 }).toFormat('yyyy-MM-dd');
      if (dateSet.has(prevDate)) {
        currentStreak += 1;
        checkDate = checkDate.minus({ days: 1 });
      } else {
        break;
      }
    }
  } else {
    currentStreak = 0;
  }

  return {
    currentStreak,
    longestStreak,
    completedToday,
    completedYesterday,
    lastCheckInDate,
    totalCheckIns,
  };
}
