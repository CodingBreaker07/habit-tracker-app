import React, { useState } from 'react';
import { Calendar, X, AlertCircle } from 'lucide-react';
import { Habit } from '../types';
import { api } from '../services/api';

interface BackfillModalProps {
  habit: Habit | null;
  userTimezone: string;
  localToday: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const BackfillModal: React.FC<BackfillModalProps> = ({
  habit,
  userTimezone,
  localToday,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>(habit?.scheduledTime || habit?.reminderTime || '08:00');
  const [note, setNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !habit) return null;

  const minDate = habit.creationLocalDate;
  const maxDate = localToday;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) {
      setError('Please select a local date to backfill.');
      return;
    }

    if (selectedDate > maxDate) {
      setError(`Cannot backfill future local date (${selectedDate}). Your local today is ${maxDate}.`);
      return;
    }

    if (selectedDate < minDate) {
      setError(`Cannot backfill date prior to habit creation date (${minDate}).`);
      return;
    }

    if (habit.checkInDates.includes(selectedDate)) {
      setError(`A check-in for local day ${selectedDate} already exists for this habit.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await api.backfillCheckIn(
        habit.id,
        selectedDate,
        note.trim() || undefined,
        selectedTime.trim() || undefined
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to backfill check-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="backfill-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="backfill-modal" className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Backfill Past Check-in</h2>
              <p className="text-xs text-slate-500 font-mono truncate max-w-xs">{habit.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 leading-relaxed">
            <span className="font-semibold">Timezone-Aware Server Evaluation:</span> Logging a past local day in <strong>{userTimezone}</strong> will automatically re-evaluate and merge contiguous day streaks.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Local Date (YYYY-MM-DD) <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              min={minDate}
              max={maxDate}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>Min: {minDate} (creation)</span>
              <span>Max: {maxDate} (today)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Check-in Time of Day (Local Time)
            </label>
            <input
              type="time"
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-mono font-semibold"
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {[
                { label: '6:30 AM', val: '06:30' },
                { label: '8:00 AM', val: '08:00' },
                { label: '12:30 PM', val: '12:30' },
                { label: '6:30 PM', val: '18:30' },
                { label: '8:00 PM', val: '20:00' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.val}
                  onClick={() => setSelectedTime(t.val)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
                    selectedTime === t.val
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Note
            </label>
            <input
              type="text"
              placeholder="e.g. Completed during travel, forgot to log"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedDate}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-all shadow-xs flex items-center gap-1.5"
            >
              {isSubmitting ? 'Backfilling...' : 'Record Backfill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
