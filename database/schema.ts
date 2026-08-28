/**
 * Database Schema Definitions
 * 
 * Defines the persistent data structures for the Habit Tracker:
 * - Users: authentication, timezone settings, and metadata
 * - Habits: customizable daily habits with optional reminder times and categorization
 * - CheckIns: UTC timestamped logs with derived user-local calendar dates (YYYY-MM-DD)
 */

export interface DbUser {
  id: string;
  email: string;
  passwordHash: string;
  timezone: string;
  name?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbHabit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category?: string;
  color?: string;
  icon?: string;
  scheduledTime?: string | null; // HH:mm 24-hour format in user's local timezone (e.g. "06:30" or "20:00")
  reminderTime?: string | null; // Synced with scheduledTime
  createdAt: string;
  updatedAt: string;
}

export interface DbCheckIn {
  id: string;
  habitId: string;
  userId: string;
  checkedInAtUtc: string;
  localDate: string; // YYYY-MM-DD in user's local timezone at the instant of check-in
  localTime?: string; // HH:mm in user's local timezone (e.g. "06:30" or "20:00")
  note?: string;
  isBackfill: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: DbUser[];
  habits: DbHabit[];
  checkIns: DbCheckIn[];
}
