import React, { useState, useEffect } from 'react';
import { Habit } from '../types';
import { alarmSound } from '../services/alarmSound';
import { api } from '../services/api';
import {
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  Volume2,
  VolumeX,
  X,
  Sparkles,
} from 'lucide-react';

interface AlarmRingingModalProps {
  habit: Habit | null;
  userTimezone: string;
  onClose: () => void;
  onCheckInSuccess: () => void;
  onSnooze: (habitId: string) => void;
}

export const AlarmRingingModal: React.FC<AlarmRingingModalProps> = ({
  habit,
  userTimezone,
  onClose,
  onCheckInSuccess,
  onSnooze,
}) => {
  const [isCheckingIn, setIsCheckingIn] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (habit) {
      setIsSuccess(false);
      setIsCheckingIn(false);
      setIsMuted(false);
      // Start the alarm sound loop
      alarmSound.startAlarm(habit.id);
    }
    return () => {
      alarmSound.stopAlarm();
    };
  }, [habit]);

  if (!habit) return null;

  const toggleMute = () => {
    if (isMuted) {
      alarmSound.startAlarm(habit.id);
      setIsMuted(false);
    } else {
      alarmSound.stopAlarm();
      setIsMuted(true);
    }
  };

  const handleCheckInNow = async () => {
    alarmSound.stopAlarm();
    if (habit.completedToday) {
      setIsSuccess(true);
      setTimeout(() => {
        onCheckInSuccess();
        onClose();
      }, 1000);
      return;
    }

    setIsCheckingIn(true);
    try {
      await api.checkInToday(habit.id);
      setIsSuccess(true);
      setTimeout(() => {
        onCheckInSuccess();
        onClose();
      }, 1200);
    } catch (err: any) {
      const msg = String(err?.message || '');
      // If already logged for today, gracefully accept as completed
      if (
        msg.includes('already logged') ||
        msg.includes('already checked in') ||
        msg.includes('Duplicate') ||
        msg.includes('at most 1 check-in')
      ) {
        setIsSuccess(true);
        setTimeout(() => {
          onCheckInSuccess();
          onClose();
        }, 1200);
        return;
      }
      console.error('Checkin error during alarm:', err);
      alert(err.message || 'Check-in failed');
      setIsCheckingIn(false);
    }
  };

  const handleSnooze = () => {
    alarmSound.stopAlarm();
    onSnooze(habit.id);
    onClose();
  };

  const handleDismiss = () => {
    alarmSound.stopAlarm();
    onClose();
  };

  const timeLabel = habit.scheduledTimeFormatted || habit.reminderTimeFormatted || habit.scheduledTime || habit.reminderTime || 'Scheduled Time';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-amber-400 overflow-hidden text-center p-6 sm:p-8 space-y-6 animate-in zoom-in-95 duration-200">
        {/* Top Sound and Close Controls */}
        <div className="flex items-center justify-between">
          <button
            onClick={toggleMute}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                <span>Ringing</span>
              </>
            )}
          </button>

          <span className="text-[11px] font-mono text-slate-400">
            {userTimezone}
          </span>

          <button
            onClick={handleDismiss}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Animated Bell and Sound Waves */}
        <div className="relative flex items-center justify-center pt-2">
          {/* Ringing ripples */}
          <div className="absolute w-24 h-24 rounded-full bg-amber-200/50 animate-ping" />
          <div className="absolute w-32 h-32 rounded-full bg-amber-100/40 animate-pulse" />

          <div className="relative w-20 h-20 rounded-3xl bg-linear-to-tr from-amber-500 to-orange-400 flex items-center justify-center text-white shadow-xl shadow-amber-500/25">
            <BellRing className="w-10 h-10 animate-bounce" />
          </div>
        </div>

        {/* Habit & Time Details */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            <span>ALARM: Scheduled at {timeLabel}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {habit.name}
          </h2>

          {habit.description && (
            <p className="text-xs text-slate-500 max-w-xs mx-auto line-clamp-2">
              {habit.description}
            </p>
          )}

          {/* Current streak motivator / completion status */}
          <div className="flex flex-col items-center justify-center gap-1.5 pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200">
              <Flame className="w-3.5 h-3.5 fill-orange-500" />
              {habit.currentStreak > 0
                ? `${habit.currentStreak}-Day Streak Active`
                : 'Start your streak today'}
            </span>

            {habit.completedToday && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Already Completed Today{habit.todayCheckInTimeFormatted ? ` at ${habit.todayCheckInTimeFormatted}` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Success confirmation view */}
        {isSuccess ? (
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-center gap-2 text-emerald-800 font-bold text-sm animate-in zoom-in-95">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <span>Check-in Logged! Streak Saved!</span>
          </div>
        ) : (
          /* Action Buttons */
          <div className="space-y-3 pt-2">
            <button
              onClick={handleCheckInNow}
              disabled={isCheckingIn}
              className={`w-full py-4 px-6 rounded-2xl text-white font-extrabold text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                habit.completedToday
                  ? 'bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/25'
                  : 'bg-linear-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 active:scale-98 shadow-emerald-500/25'
              }`}
            >
              {isCheckingIn ? (
                <span>Logging Check-in...</span>
              ) : habit.completedToday ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Already Done for Today (OK)</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Check In Now (Log Time)</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleSnooze}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Snooze (5 Mins)</span>
              </button>

              <button
                onClick={handleDismiss}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                Dismiss Alarm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
