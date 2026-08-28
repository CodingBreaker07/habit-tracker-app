export interface User {
  id: string;
  email: string;
  name?: string;
  timezone: string;
  createdAt?: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  scheduledTime?: string | null; // e.g. "06:30" or "20:00" (24-hour format)
  scheduledTimeFormatted?: string | null; // e.g. "6:30 AM" or "8:00 PM"
  reminderTime?: string | null; // Synced with scheduledTime
  reminderTimeFormatted?: string | null; // e.g. "6:30 AM"
  isDueForReminder?: boolean; // True if current local time >= scheduledTime and not completed today
  createdAt: string;
  updatedAt: string;
  creationLocalDate: string;
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  completedYesterday: boolean;
  lastCheckInDate: string | null;
  lastCheckInTime?: string | null;
  lastCheckInTimeFormatted?: string | null;
  lastCheckInLocalDateTime?: string | null;
  todayCheckInTime?: string | null;
  todayCheckInTimeFormatted?: string | null;
  todayCheckInTimestamp?: string | null;
  totalCheckIns: number;
  checkInDates: string[];
  checkInLogs?: CheckInLog[];
}

export interface CheckInLog {
  id: string;
  habitId: string;
  userId: string;
  checkedInAtUtc: string;
  localDate: string; // YYYY-MM-DD
  localTime?: string; // HH:mm
  localTimeFormatted?: string; // e.g. "6:30 AM"
  localDateTimeFormatted?: string; // e.g. "Aug 27, 2026 at 6:30 AM"
  timeVarianceMinutes?: number | null;
  note?: string;
  isBackfill: boolean;
  createdAt: string;
}

export interface AnalyticsSummary {
  todayLocal: string;
  userTimezone: string;
  totalHabits: number;
  todayCompletedCount: number;
  todayCompletionRate: number;
  chartData: Array<{
    date: string;
    count: number;
    total: number;
    percentage: number;
  }>;
  totalLifetimeCheckIns: number;
}

export interface SimulationResultStep {
  stepNumber: number;
  name: string;
  utcInstant: string;
  userTimezone: string;
  computedLocalDate: string;
  computedLocalTime: string;
  expectedLocalDate: string;
  expectedLocalTime: string;
  hoursSincePrevious?: number;
  isDuplicate: boolean;
  outcome: 'accepted' | 'duplicate_rejected';
  message: string;
  streaks: {
    currentStreak: number;
    longestStreak: number;
  };
  description: string;
  recordedDatesSoFar: string[];
}

export interface WorkedExampleResponse {
  timezone: string;
  timezoneOffset: string;
  title: string;
  results: SimulationResultStep[];
}
