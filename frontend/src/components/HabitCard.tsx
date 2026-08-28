import React, { useState } from 'react';
import { Habit } from '../types';
import {
  Flame,
  Trophy,
  CheckCircle2,
  Circle,
  CalendarPlus,
  History,
  MoreVertical,
  Trash2,
  Edit2,
  Bell,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';

interface HabitCardProps {
  habit: Habit;
  userTimezone: string;
  localToday: string;
  onUpdated: () => void;
  onOpenBackfill: (habit: Habit) => void;
  onOpenHistory: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onTestAlarm?: (habit: Habit) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  userTimezone,
  localToday,
  onUpdated,
  onOpenBackfill,
  onOpenHistory,
  onEdit,
  onTestAlarm,
}) => {
  const [isCheckingIn, setIsCheckingIn] = useState<boolean>(false);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isCompletedToday = habit.completedToday;
  const hasReminder = Boolean(habit.reminderTime);
  const isDueNow = Boolean(habit.isDueForReminder && !isCompletedToday);

  const handleCheckInToday = async () => {
    if (isCompletedToday || isCheckingIn) return;
    setIsCheckingIn(true);
    setError(null);
    try {
      await api.checkInToday(habit.id);
      onUpdated();
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (
        msg.includes('already logged') ||
        msg.includes('already checked in') ||
        msg.includes('at most 1 check-in')
      ) {
        onUpdated();
      } else {
        setError(err.message || 'Check-in failed');
        setTimeout(() => setError(null), 4000);
      }
    } finally {
      setIsCheckingIn(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete "${habit.name}"?`)) {
      try {
        await api.deleteHabit(habit.id);
        onUpdated();
      } catch (err: any) {
        alert(err.message || 'Failed to delete habit.');
      }
    }
  };

  return (
    <div
      id={`habit-card-${habit.id}`}
      className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between relative group ${
        isDueNow
          ? 'border-amber-300 ring-1 ring-amber-300/60 shadow-sm'
          : 'border-slate-200 shadow-2xs hover:shadow-md'
      }`}
    >
      {/* Top Accent Stripe based on habit color */}
      <div
        className="h-1.5 w-full transition-all"
        style={{ backgroundColor: habit.color || '#3b82f6' }}
      />

      <div className="p-4 md:p-5 flex-1 space-y-3.5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-1.5 mb-1.5">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100">
                {habit.category || 'General'}
              </span>

              {/* Scheduled Time Badge (e.g. at 6:30 AM or at 8:00 PM) */}
              {(habit.scheduledTimeFormatted || habit.reminderTimeFormatted) && (
                <div
                  id={`scheduled-time-${habit.id}`}
                  title={
                    isDueNow
                      ? `Due now! Scheduled for ${habit.scheduledTimeFormatted || habit.reminderTimeFormatted} (${userTimezone})`
                      : isCompletedToday
                      ? `Completed for today's ${habit.scheduledTimeFormatted || habit.reminderTimeFormatted} schedule`
                      : `Scheduled daily at ${habit.scheduledTimeFormatted || habit.reminderTimeFormatted} (${userTimezone})`
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold transition-all ${
                    isDueNow
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : isCompletedToday
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  }`}
                >
                  <Clock className={`w-3 h-3 shrink-0 ${isDueNow ? 'text-amber-700 animate-pulse' : 'text-indigo-600'}`} />
                  <span>at {habit.scheduledTimeFormatted || habit.reminderTimeFormatted}</span>
                  {isDueNow && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping inline-block ml-0.5" />
                  )}
                </div>
              )}

              <span className="text-[11px] text-slate-400 font-mono truncate">
                Since {habit.creationLocalDate}
              </span>
            </div>

            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                {habit.name}
              </h3>
              {(habit.scheduledTimeFormatted || habit.reminderTimeFormatted) && (
                <span className="text-xs font-semibold text-slate-500">
                  at {habit.scheduledTimeFormatted || habit.reminderTimeFormatted}
                </span>
              )}
            </div>

            {habit.description && (
              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                {habit.description}
              </p>
            )}

            {/* Exact Completion Status Timestamp Banner */}
            {isCompletedToday && (
              <div className="mt-2 px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Completed today{habit.todayCheckInTimeFormatted ? ` at ${habit.todayCheckInTimeFormatted}` : (habit.lastCheckInTimeFormatted ? ` at ${habit.lastCheckInTimeFormatted}` : '')}
                  </span>
                </span>
                <span className="text-[10px] text-emerald-600/90 font-mono">
                  {userTimezone}
                </span>
              </div>
            )}
          </div>

          {/* Menu dropdown */}
          <div className="relative shrink-0">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Habit options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-9 z-30 w-44 bg-white rounded-xl shadow-lg border border-slate-100 py-1.5 text-xs text-slate-700 animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onOpenHistory(habit);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                  >
                    <History className="w-3.5 h-3.5 text-slate-400" />
                    Detailed History
                  </button>
                  {onTestAlarm && (habit.scheduledTime || habit.reminderTime) && (
                    <button
                      onClick={() => {
                        setShowMenu(false);
                        onTestAlarm(habit);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-amber-800 flex items-center gap-2 font-medium"
                    >
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      Test Alarm Ring
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onOpenBackfill(habit);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-blue-600"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Backfill Past Day
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onEdit(habit);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                    Edit Habit & Reminder
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      handleDelete();
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Habit
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Error notification if check-in fails */}
        {error && (
          <div className="p-2.5 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
        )}

        {/* Streak & Status Indicators */}
        <div className="grid grid-cols-2 gap-2 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                habit.currentStreak > 0
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-slate-200/70 text-slate-400'
              }`}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Current</div>
              <div className="text-sm font-black text-slate-900">
                {habit.currentStreak} <span className="text-[11px] font-normal text-slate-400">days</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Longest</div>
              <div className="text-sm font-black text-slate-900">
                {habit.longestStreak} <span className="text-[11px] font-normal text-slate-400">days</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent 7-day mini heatmap dots */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Recent Activity</span>
            <span>Total: {habit.totalCheckIns} logs</span>
          </div>
          <div className="flex items-center justify-between gap-1">
            {[-6, -5, -4, -3, -2, -1, 0].map((offset) => {
              const d = new Date();
              d.setDate(d.getDate() + offset);
              const dateStr = d.toISOString().split('T')[0];
              const isLogged = habit.checkInDates.includes(dateStr);
              const isToday = offset === 0;

              return (
                <div
                  key={offset}
                  title={`${dateStr}: ${isLogged ? 'Completed' : 'Missed'}`}
                  className={`flex-1 h-6 rounded-md flex items-center justify-center text-[10px] font-semibold transition-all ${
                    isLogged
                      ? 'bg-emerald-500 text-white'
                      : isToday
                      ? 'bg-slate-100 border border-slate-300 text-slate-400'
                      : 'bg-slate-100 text-slate-300'
                  }`}
                >
                  {isToday ? 'Today' : isLogged ? '✓' : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Action Footer: Big 1-click Touch Target for Mobile + Desktop */}
      <div className="p-3 md:p-4 bg-slate-50/70 border-t border-slate-100 flex items-center gap-2">
        <button
          id={`checkin-btn-${habit.id}`}
          onClick={handleCheckInToday}
          disabled={isCompletedToday || isCheckingIn}
          className={`flex-1 h-12 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer select-none ${
            isCompletedToday
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
              : isDueNow
              ? 'bg-amber-500 hover:bg-amber-600 active:scale-98 text-white shadow-xs'
              : 'bg-blue-600 hover:bg-blue-700 active:scale-98 text-white shadow-xs'
          }`}
        >
          {isCompletedToday ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Completed Today {habit.todayCheckInTimeFormatted ? `at ${habit.todayCheckInTimeFormatted}` : (habit.lastCheckInTimeFormatted ? `at ${habit.lastCheckInTimeFormatted}` : '')}
              </span>
            </>
          ) : isCheckingIn ? (
            <span>Logging Check-in...</span>
          ) : (
            <>
              <Circle className="w-4 h-4 shrink-0" />
              <span>
                {isDueNow
                  ? `Check In (Due: ${habit.scheduledTimeFormatted || habit.reminderTimeFormatted})`
                  : habit.scheduledTimeFormatted
                  ? `Check In (${habit.scheduledTimeFormatted})`
                  : 'Check In for Today'}
              </span>
            </>
          )}
        </button>

        <button
          onClick={() => onOpenBackfill(habit)}
          title="Backfill a past local date"
          className="h-12 w-12 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors shrink-0"
          aria-label="Backfill past date"
        >
          <CalendarPlus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
