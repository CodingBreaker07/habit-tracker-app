import { Habit, CheckIn, User } from '../../database/models';
import {
  computeStreaks,
  getLocalToday,
  getUtcInstantLocalDate,
  getUtcInstantLocalTime,
  formatTime12h,
  formatLocalDateTime,
  createUtcFromLocalDateAndTime,
  getTimeVarianceMinutes,
  isBeforeHabitCreation,
  isFutureLocalDate,
  isReminderDue,
  formatReminderTime,
  StreakComputationResult,
} from './timezone';
import { DateTime } from 'luxon';

export interface EnrichedCheckInLog {
  id: string;
  habitId: string;
  localDate: string; // YYYY-MM-DD
  localTime: string; // HH:mm
  localTimeFormatted: string; // e.g. "6:30 AM" or "8:00 PM"
  localDateTimeFormatted: string; // e.g. "Aug 27, 2026 at 6:30 AM"
  checkedInAtUtc: string; // ISO UTC
  isBackfill: boolean;
  note?: string;
  timeVarianceMinutes?: number | null; // difference from habit's scheduled time
}

export interface EnrichedHabit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  scheduledTime?: string | null; // HH:mm (e.g. "06:30" or "20:00")
  scheduledTimeFormatted?: string | null; // e.g. "6:30 AM" or "8:00 PM"
  reminderTime?: string | null; // Synced with scheduledTime
  reminderTimeFormatted?: string | null;
  isDueForReminder: boolean;
  createdAt: Date;
  updatedAt: Date;
  creationLocalDate: string;
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  completedYesterday: boolean;
  lastCheckInDate: string | null;
  lastCheckInTime: string | null; // HH:mm
  lastCheckInTimeFormatted: string | null; // "6:30 AM"
  lastCheckInLocalDateTime: string | null; // "Aug 27, 2026 at 6:30 AM"
  todayCheckInTime: string | null; // HH:mm if completed today
  todayCheckInTimeFormatted: string | null; // "6:30 AM"
  todayCheckInTimestamp: string | null; // ISO UTC string
  totalCheckIns: number;
  checkInDates: string[]; // List of YYYY-MM-DD
  checkInLogs: EnrichedCheckInLog[]; // Detailed timestamp logs
}

function enrichHabitEntity(
  habit: Habit,
  checkIns: CheckIn[],
  userTimezone: string,
  referenceUtc?: Date | string
): EnrichedHabit {
  const checkInDates = checkIns.map((c) => c.localDate);
  const streakResult = computeStreaks(checkInDates, userTimezone, referenceUtc);
  const creationLocalDate = getUtcInstantLocalDate(habit.createdAt, userTimezone);
  const targetTime = habit.scheduledTime || habit.reminderTime || null;
  const isDue = !!targetTime && !streakResult.completedToday && isReminderDue(targetTime, userTimezone, referenceUtc);

  // Map check-ins to enriched logs sorted by localDate descending
  const sortedCheckIns = [...checkIns].sort(
    (a, b) => new Date(b.checkedInAtUtc).getTime() - new Date(a.checkedInAtUtc).getTime()
  );

  const enrichedLogs: EnrichedCheckInLog[] = sortedCheckIns.map((c) => {
    const localTime = c.localTime || getUtcInstantLocalTime(c.checkedInAtUtc, userTimezone);
    const localTimeFormatted = formatTime12h(localTime) || localTime;
    const localDateTimeFormatted = formatLocalDateTime(c.checkedInAtUtc, userTimezone);
    const variance = targetTime ? getTimeVarianceMinutes(targetTime, localTime) : null;

    return {
      id: c.id,
      habitId: c.habitId,
      localDate: c.localDate,
      localTime,
      localTimeFormatted,
      localDateTimeFormatted,
      checkedInAtUtc: c.checkedInAtUtc instanceof Date ? c.checkedInAtUtc.toISOString() : new Date(c.checkedInAtUtc).toISOString(),
      isBackfill: c.isBackfill,
      note: c.note,
      timeVarianceMinutes: variance,
    };
  });

  const todayLocal = getLocalToday(userTimezone, referenceUtc);
  const todayLog = enrichedLogs.find((l) => l.localDate === todayLocal);
  const latestLog = enrichedLogs[0] || null;

  return {
    id: habit.id,
    userId: habit.userId,
    name: habit.name,
    description: habit.description,
    category: habit.category,
    color: habit.color,
    icon: habit.icon,
    scheduledTime: targetTime,
    scheduledTimeFormatted: formatTime12h(targetTime),
    reminderTime: targetTime,
    reminderTimeFormatted: formatReminderTime(targetTime),
    isDueForReminder: isDue,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
    creationLocalDate,
    currentStreak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
    completedToday: streakResult.completedToday,
    completedYesterday: streakResult.completedYesterday,
    lastCheckInDate: streakResult.lastCheckInDate,
    lastCheckInTime: latestLog ? latestLog.localTime : null,
    lastCheckInTimeFormatted: latestLog ? latestLog.localTimeFormatted : null,
    lastCheckInLocalDateTime: latestLog ? latestLog.localDateTimeFormatted : null,
    todayCheckInTime: todayLog ? todayLog.localTime : null,
    todayCheckInTimeFormatted: todayLog ? todayLog.localTimeFormatted : null,
    todayCheckInTimestamp: todayLog ? todayLog.checkedInAtUtc : null,
    totalCheckIns: streakResult.totalCheckIns,
    checkInDates,
    checkInLogs: enrichedLogs,
  };
}

export async function getUserHabitsWithStreaks(
  userId: string,
  userTimezone: string,
  referenceUtc?: Date | string
): Promise<EnrichedHabit[]> {
  const habits = await Habit.findAll({
    where: { userId },
    include: [
      {
        model: CheckIn,
        as: 'checkIns',
      },
    ],
    order: [['createdAt', 'ASC']],
  });

  return habits.map((habit) => {
    const checkIns = (habit.get('checkIns') as CheckIn[]) || [];
    return enrichHabitEntity(habit, checkIns, userTimezone, referenceUtc);
  });
}

export async function getHabitById(
  habitId: string,
  userId: string,
  userTimezone: string,
  referenceUtc?: Date | string
): Promise<EnrichedHabit | null> {
  const habit = await Habit.findOne({
    where: { id: habitId, userId },
    include: [
      {
        model: CheckIn,
        as: 'checkIns',
      },
    ],
  });

  if (!habit) return null;

  const checkIns = (habit.get('checkIns') as CheckIn[]) || [];
  return enrichHabitEntity(habit, checkIns, userTimezone, referenceUtc);
}

export interface CheckInOptions {
  habitId: string;
  userId: string;
  userTimezone: string;
  clientUtcTimestamp?: Date | string; // Defaults to now
  explicitLocalDate?: string; // Used for backfilling specific past local date
  explicitLocalTime?: string; // e.g. "06:30" or "20:00"
  note?: string;
}

export interface CheckInResult {
  checkIn: CheckIn;
  habit: EnrichedHabit;
  localDate: string;
  localTime: string;
  localTimeFormatted: string;
  localDateTimeFormatted: string;
  isDuplicate: boolean;
}

/**
 * Records a check-in following strict timezone, calendar and time-tracking rules:
 * 1. Convert or construct the check-in UTC instant & local time for the user's IANA timezone.
 * 2. Reject duplicate check-ins for the same local calendar day (idempotent/error return).
 * 3. Enforce valid local dates (no future dates, no dates prior to habit creation).
 * 4. Persist UTC instant, calculated local date, and local time (HH:mm).
 * 5. Return freshly recomputed streaks and full timestamp metadata.
 */
export async function recordCheckIn(options: CheckInOptions): Promise<CheckInResult> {
  const { habitId, userId, userTimezone, clientUtcTimestamp, explicitLocalDate, explicitLocalTime, note } = options;

  const habit = await Habit.findOne({ where: { id: habitId, userId } });
  if (!habit) {
    throw new Error('Habit not found or access denied.');
  }

  let checkInUtc: Date;
  let effectiveLocalDate: string;
  let effectiveLocalTime: string;
  let isBackfill = false;

  if (explicitLocalDate) {
    // Explicit date provided (Backfill or custom date workflow)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(explicitLocalDate)) {
      throw new Error('Invalid local date format. Must be YYYY-MM-DD.');
    }

    effectiveLocalDate = explicitLocalDate;
    isBackfill = true;

    // Use explicit local time if provided, or default to habit's scheduled time, or 12:00 noon
    effectiveLocalTime = explicitLocalTime && /^\d{1,2}:\d{2}$/.test(explicitLocalTime)
      ? explicitLocalTime
      : (habit.scheduledTime || habit.reminderTime || '12:00');

    checkInUtc = createUtcFromLocalDateAndTime(effectiveLocalDate, effectiveLocalTime, userTimezone);

    // Reject future local dates
    if (isFutureLocalDate(explicitLocalDate, userTimezone, checkInUtc)) {
      throw new Error(`Cannot record check-in for future date ${explicitLocalDate} in timezone ${userTimezone}.`);
    }

    // Reject dates prior to habit creation local date
    if (isBeforeHabitCreation(explicitLocalDate, habit.createdAt, userTimezone)) {
      const creationDateStr = getUtcInstantLocalDate(habit.createdAt, userTimezone);
      throw new Error(
        `Cannot record check-in for ${explicitLocalDate} because it is before the habit was created on ${creationDateStr}.`
      );
    }
  } else {
    // Normal real-time check-in
    if (explicitLocalTime && /^\d{1,2}:\d{2}$/.test(explicitLocalTime)) {
      const todayStr = getLocalToday(userTimezone);
      effectiveLocalDate = todayStr;
      effectiveLocalTime = explicitLocalTime;
      checkInUtc = createUtcFromLocalDateAndTime(effectiveLocalDate, effectiveLocalTime, userTimezone);
    } else {
      checkInUtc = clientUtcTimestamp
        ? (typeof clientUtcTimestamp === 'string' ? new Date(clientUtcTimestamp) : clientUtcTimestamp)
        : new Date();
      effectiveLocalDate = getUtcInstantLocalDate(checkInUtc, userTimezone);
      effectiveLocalTime = getUtcInstantLocalTime(checkInUtc, userTimezone);
    }

    // Guard against edge cases where timestamp might be in the future
    if (isFutureLocalDate(effectiveLocalDate, userTimezone)) {
      throw new Error(`Cannot record check-in for future date ${effectiveLocalDate}.`);
    }

    if (isBeforeHabitCreation(effectiveLocalDate, habit.createdAt, userTimezone)) {
      const creationDateStr = getUtcInstantLocalDate(habit.createdAt, userTimezone);
      throw new Error(
        `Cannot check in for ${effectiveLocalDate} prior to habit creation date ${creationDateStr}.`
      );
    }
  }

  // Check for existing check-in on this local calendar date
  const existingCheckIn = await CheckIn.findOne({
    where: {
      habitId,
      userId,
      localDate: effectiveLocalDate,
    },
  });

  if (existingCheckIn) {
    const enriched = await getHabitById(habitId, userId, userTimezone, checkInUtc);
    const localTime = existingCheckIn.localTime || getUtcInstantLocalTime(existingCheckIn.checkedInAtUtc, userTimezone);
    return {
      checkIn: existingCheckIn,
      habit: enriched!,
      localDate: effectiveLocalDate,
      localTime,
      localTimeFormatted: formatTime12h(localTime) || localTime,
      localDateTimeFormatted: formatLocalDateTime(existingCheckIn.checkedInAtUtc, userTimezone),
      isDuplicate: true,
    };
  }

  // Create new check-in record
  const checkIn = await CheckIn.create({
    habitId,
    userId,
    checkedInAtUtc: checkInUtc,
    localDate: effectiveLocalDate,
    localTime: effectiveLocalTime,
    note: note || undefined,
    isBackfill,
  });

  const enriched = await getHabitById(habitId, userId, userTimezone, checkInUtc);

  return {
    checkIn,
    habit: enriched!,
    localDate: effectiveLocalDate,
    localTime: effectiveLocalTime,
    localTimeFormatted: formatTime12h(effectiveLocalTime) || effectiveLocalTime,
    localDateTimeFormatted: formatLocalDateTime(checkInUtc, userTimezone),
    isDuplicate: false,
  };
}

/**
 * Remove check-in for a specific local date
 */
export async function removeCheckIn(
  habitId: string,
  userId: string,
  localDate: string,
  userTimezone: string
): Promise<EnrichedHabit> {
  const checkIn = await CheckIn.findOne({
    where: { habitId, userId, localDate },
  });

  if (!checkIn) {
    throw new Error(`No check-in found for habit on date ${localDate}.`);
  }

  await checkIn.destroy();
  const enriched = await getHabitById(habitId, userId, userTimezone);
  return enriched!;
}
