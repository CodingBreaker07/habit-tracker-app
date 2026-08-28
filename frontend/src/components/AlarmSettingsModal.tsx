import React, { useState, useEffect } from 'react';
import { Habit } from '../types';
import { alarmSound } from '../services/alarmSound';
import { NotificationService } from '../services/notificationService';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Volume2,
  X,
  ShieldCheck,
  AlertTriangle,
  Play,
} from 'lucide-react';

interface AlarmSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  habits: Habit[];
  userTimezone: string;
  currentLocalTime: string;
  onTestAlarm: (habit: Habit) => void;
}

export const AlarmSettingsModal: React.FC<AlarmSettingsModalProps> = ({
  isOpen,
  onClose,
  habits,
  userTimezone,
  currentLocalTime,
  onTestAlarm,
}) => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isPlayingTestSound, setIsPlayingTestSound] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setPermission(NotificationService.getPermission());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRequestPermission = async () => {
    const perm = await NotificationService.requestPermission();
    setPermission(perm);
  };

  const handlePlayTestSound = () => {
    setIsPlayingTestSound(true);
    alarmSound.previewSound();
    setTimeout(() => {
      setIsPlayingTestSound(false);
    }, 2500);
  };

  const scheduledHabits = habits.filter((h) => h.scheduledTime || h.reminderTime);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-tight">
                Habit Alarm & Notifications
              </h3>
              <p className="text-xs text-slate-400">
                Audio ringing & push notifications for scheduled times
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Current Local Clock Display */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Current Time ({userTimezone})
              </span>
              <div className="text-2xl font-mono font-black text-slate-900">
                {currentLocalTime}
              </div>
            </div>
            <button
              onClick={handlePlayTestSound}
              disabled={isPlayingTestSound}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isPlayingTestSound
                  ? 'bg-amber-100 text-amber-800 animate-pulse'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>{isPlayingTestSound ? 'Ringing...' : 'Test Alarm Chime'}</span>
            </button>
          </div>

          {/* Browser Notification Permission Banner */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    Desktop & Mobile Push Alerts
                  </span>
                  {permission === 'granted' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" /> Enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <AlertTriangle className="w-3 h-3" /> Needs Permission
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Allows notifications when it's time for your scheduled habits even if the tab is in the background.
                </p>
              </div>

              {permission !== 'granted' && (
                <button
                  onClick={handleRequestPermission}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                >
                  Enable Alerts
                </button>
              )}
            </div>
          </div>

          {/* List of Scheduled Habits */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
              <span>Your Scheduled Alarms ({scheduledHabits.length})</span>
            </h4>

            {scheduledHabits.length === 0 ? (
              <div className="p-4 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                No habits have a scheduled time set. Edit or create a habit to set a target time (e.g. 6:30 AM or 8:00 PM).
              </div>
            ) : (
              <div className="space-y-2">
                {scheduledHabits.map((habit) => {
                  const timeStr = habit.scheduledTimeFormatted || habit.reminderTimeFormatted || habit.scheduledTime || habit.reminderTime;
                  return (
                    <div
                      key={habit.id}
                      className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: habit.color || '#3b82f6' }}
                        >
                          <Clock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {habit.name}
                          </p>
                          <p className="text-[11px] font-semibold text-blue-600 flex items-center gap-1">
                            <Bell className="w-3 h-3" />
                            <span>at {timeStr}</span>
                            {habit.completedToday && (
                              <span className="text-emerald-600 ml-1 font-normal flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3" /> Done today
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onClose();
                          onTestAlarm(habit);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white hover:bg-amber-50 hover:text-amber-700 text-slate-700 border border-slate-200 shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Simulate instant alarm ring for this habit"
                      >
                        <Play className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span>Ring Alarm</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
