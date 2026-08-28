import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Trash2, AlertCircle, RefreshCw, CheckCircle2, History } from 'lucide-react';
import { Habit, CheckInLog } from '../types';
import { api } from '../services/api';

interface HabitHistoryModalProps {
  habit: Habit | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const HabitHistoryModal: React.FC<HabitHistoryModalProps> = ({
  habit,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const [checkIns, setCheckIns] = useState<CheckInLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [deletingDate, setDeletingDate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    if (!habit) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHabitDetails(habit.id);
      setCheckIns(res.checkIns || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch habit history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && habit) {
      fetchHistory();
    }
  }, [isOpen, habit]);

  if (!isOpen || !habit) return null;

  const handleDeleteCheckIn = async (localDate: string) => {
    if (!window.confirm(`Delete check-in for local day ${localDate}? Streaks will be recalculated.`)) {
      return;
    }
    setDeletingDate(localDate);
    try {
      await api.deleteCheckIn(habit.id, localDate);
      await fetchHistory();
      onUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to delete check-in.');
    } finally {
      setDeletingDate(null);
    }
  };

  return (
    <div id="history-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="history-modal" className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Check-in History Log</h2>
              <p className="text-xs text-slate-500 font-mono">{habit.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Habit Metrics Banner */}
          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
            <div>
              <span className="text-[11px] text-slate-400 font-medium">Current Streak</span>
              <div className="text-base font-bold text-slate-900">🔥 {habit.currentStreak} days</div>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-medium">Longest Streak</span>
              <div className="text-base font-bold text-slate-900">🏆 {habit.longestStreak} days</div>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-medium">Total Check-ins</span>
              <div className="text-base font-bold text-slate-900">✓ {checkIns.length} logs</div>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500">Loading history records...</p>
            </div>
          ) : checkIns.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600">No check-ins recorded yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Check in for today or backfill past dates to build your streak.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                Recorded Local Days ({checkIns.length})
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {checkIns.map((ci) => (
                  <div
                    key={ci.id}
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-mono font-bold text-slate-900">
                            {ci.localDate}
                          </span>
                          {ci.localTimeFormatted && (
                            <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md border border-indigo-100 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-indigo-500" />
                              at {ci.localTimeFormatted}
                            </span>
                          )}
                          {ci.isBackfill ? (
                            <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold">
                              Backfilled
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">
                              Live Log
                            </span>
                          )}
                          {ci.timeVarianceMinutes !== undefined && ci.timeVarianceMinutes !== null && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                                ci.timeVarianceMinutes === 0
                                  ? 'bg-slate-100 text-slate-700'
                                  : ci.timeVarianceMinutes > 0
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {ci.timeVarianceMinutes === 0
                                ? 'Exact Schedule'
                                : ci.timeVarianceMinutes > 0
                                ? `+${ci.timeVarianceMinutes}m vs target`
                                : `${ci.timeVarianceMinutes}m vs target`}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-1 flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Exact UTC Instant: {new Date(ci.checkedInAtUtc).toISOString()}</span>
                        </div>
                        {ci.note && (
                          <div className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md mt-1.5 border border-slate-100 inline-block">
                            Note: {ci.note}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteCheckIn(ci.localDate)}
                      disabled={deletingDate === ci.localDate}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                      title="Delete check-in"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/70">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
