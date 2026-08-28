import { useEffect, useRef, useState, useCallback } from 'react';
import { Habit } from '../types';
import { NotificationService } from '../services/notificationService';
import { alarmSound } from '../services/alarmSound';

interface UseHabitAlarmProps {
  habits: Habit[];
  userTimezone: string;
}

export function useHabitAlarm({ habits, userTimezone }: UseHabitAlarmProps) {
  const [activeAlarmHabit, setActiveAlarmHabit] = useState<Habit | null>(null);
  const [snoozedHabits, setSnoozedHabits] = useState<{ [habitId: string]: number }>({});
  
  // Track which habits have alarmed today to avoid repeating in the exact same minute
  const triggeredAlarmsRef = useRef<{ [key: string]: boolean }>({});

  const getCurrentLocalTime = useCallback((): string => {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: userTimezone || 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(now);

      const hour = parts.find((p) => p.type === 'hour')?.value || '00';
      const minute = parts.find((p) => p.type === 'minute')?.value || '00';
      return `${hour}:${minute}`;
    } catch {
      const now = new Date();
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }
  }, [userTimezone]);

  const checkAlarms = useCallback(() => {
    if (!habits || habits.length === 0) return;
    const currentLocalTime = getCurrentLocalTime();
    const nowTimestamp = Date.now();

    for (const habit of habits) {
      // If already completed today, do not ring alarm
      if (habit.completedToday) continue;

      const scheduledTime = habit.scheduledTime || habit.reminderTime;
      if (!scheduledTime) continue;

      const triggerKey = `${habit.id}-${currentLocalTime}`;

      // Check if snoozed
      const snoozeUntil = snoozedHabits[habit.id];
      const isSnoozeExpired = snoozeUntil && nowTimestamp >= snoozeUntil;

      // Alarm triggers if:
      // 1. Exact local minute matches scheduled time AND not yet triggered in this minute
      // 2. OR snooze timer expired
      const isExactTimeMatch = scheduledTime === currentLocalTime && !triggeredAlarmsRef.current[triggerKey];

      if (isExactTimeMatch || isSnoozeExpired) {
        triggeredAlarmsRef.current[triggerKey] = true;

        if (isSnoozeExpired) {
          // Clear snooze
          setSnoozedHabits((prev) => {
            const next = { ...prev };
            delete next[habit.id];
            return next;
          });
        }

        // Set active ringing modal
        setActiveAlarmHabit(habit);

        // Send browser notification
        const timeLabel = habit.scheduledTimeFormatted || habit.reminderTimeFormatted || scheduledTime;
        NotificationService.sendHabitNotification(
          habit.name,
          timeLabel,
          habit.currentStreak,
          () => {
            setActiveAlarmHabit(habit);
          }
        );
        break;
      }
    }
  }, [habits, getCurrentLocalTime, snoozedHabits]);

  // Run checker every 3 seconds
  useEffect(() => {
    const interval = setInterval(checkAlarms, 3000);
    return () => clearInterval(interval);
  }, [checkAlarms]);

  const snoozeHabit = (habitId: string, minutes: number = 5) => {
    setSnoozedHabits((prev) => ({
      ...prev,
      [habitId]: Date.now() + minutes * 60 * 1000,
    }));
  };

  const triggerTestAlarm = (habit: Habit) => {
    setActiveAlarmHabit(habit);
    NotificationService.sendHabitNotification(
      habit.name,
      habit.scheduledTimeFormatted || habit.reminderTimeFormatted || 'Scheduled Time',
      habit.currentStreak,
      () => {
        setActiveAlarmHabit(habit);
      }
    );
  };

  const dismissAlarm = () => {
    alarmSound.stopAlarm();
    setActiveAlarmHabit(null);
  };

  return {
    activeAlarmHabit,
    dismissAlarm,
    snoozeHabit,
    triggerTestAlarm,
    currentLocalTime: getCurrentLocalTime(),
  };
}
