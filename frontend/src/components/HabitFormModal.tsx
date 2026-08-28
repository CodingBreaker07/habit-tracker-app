import React, { useState } from 'react';
import { X, Sparkles, AlertCircle, Bell, Clock } from 'lucide-react';
import { api } from '../services/api';
import { Habit } from '../types';

interface HabitFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialHabit?: Habit | null;
}

const CATEGORIES = ['Health & Fitness', 'Mindfulness', 'Learning', 'Productivity', 'Nutrition', 'General'];
const COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#8b5cf6', // Purple
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#64748b', // Slate
];

const PRESETS = [
  { name: 'Meditation & Mindfulness', category: 'Mindfulness', color: '#f59e0b', desc: 'Diaphragmatic breathing and morning stillness.', reminder: '06:30' },
  { name: 'Coding & Practice', category: 'Learning', color: '#3b82f6', desc: 'Solve algorithms, build apps, and review code.', reminder: '20:00' },
  { name: 'Morning Run (5km)', category: 'Health & Fitness', color: '#10b981', desc: 'Maintain cardiovascular health and stamina.', reminder: '07:00' },
  { name: 'Read 20 Pages', category: 'Learning', color: '#8b5cf6', desc: 'Read non-fiction or technical research.', reminder: '21:00' },
  { name: 'Drink 2.5L Water', category: 'Health & Fitness', color: '#06b6d4', desc: 'Stay hydrated with fresh water throughout the day.', reminder: '09:00' },
];

function formatTimePreview(timeStr: string): string {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return '';
  const period = h >= 12 ? 'PM' : 'AM';
  const hours12 = h % 12 === 0 ? 12 : h % 12;
  const mins = m < 10 ? `0${m}` : `${m}`;
  return `${hours12}:${mins} ${period}`;
}

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  initialHabit,
}) => {
  const [name, setName] = useState<string>(initialHabit?.name || '');
  const [description, setDescription] = useState<string>(initialHabit?.description || '');
  const [category, setCategory] = useState<string>(initialHabit?.category || 'Health & Fitness');
  const [color, setColor] = useState<string>(initialHabit?.color || '#3b82f6');
  const [reminderTime, setReminderTime] = useState<string>(initialHabit?.reminderTime || '');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isEditing = !!initialHabit;

  const handleApplyPreset = (preset: typeof PRESETS[0]) => {
    setName(preset.name);
    setCategory(preset.category);
    setColor(preset.color);
    setDescription(preset.desc);
    if (preset.reminder) {
      setReminderTime(preset.reminder);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a habit name.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const cleanReminder = reminderTime.trim() ? reminderTime.trim() : null;

    try {
      if (isEditing && initialHabit) {
        await api.updateHabit(initialHabit.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          category,
          color,
          reminderTime: cleanReminder,
        });
      } else {
        await api.createHabit({
          name: name.trim(),
          description: description.trim() || undefined,
          category,
          color,
          reminderTime: cleanReminder,
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save habit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="habit-form-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="habit-form-modal" className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isEditing ? 'Edit Habit & Reminder' : 'Create New Habit'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing ? 'Update habit parameters and reminder schedule' : 'Define a daily habit with optional reminder times'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Presets on Create */}
          {!isEditing && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Quick Presets
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p.name}
                    onClick={() => handleApplyPreset(p)}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-left text-xs font-medium text-slate-700 transition-all flex items-center gap-2"
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Habit Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Drink 2.5L Water, Read, Run 5k"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Description / Goal
            </label>
            <textarea
              rows={2}
              placeholder="Why are you building this habit? Details, target goals, etc."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none"
            />
          </div>

          {/* Scheduled Time & Reminder (Optional Field) */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>Scheduled Habit Time (Optional)</span>
              </label>
              {reminderTime && (
                <button
                  type="button"
                  onClick={() => setReminderTime('')}
                  className="text-[11px] text-slate-500 hover:text-red-600 font-medium"
                >
                  Clear time
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono font-semibold text-slate-800"
                />
              </div>
              {reminderTime && (
                <div className="px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700">
                  at {formatTimePreview(reminderTime)}
                </div>
              )}
            </div>

            {/* Quick time suggestion chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                { label: '6:30 AM (Meditation)', val: '06:30' },
                { label: '8:00 AM (Morning)', val: '08:00' },
                { label: '12:30 PM (Noon)', val: '12:30' },
                { label: '6:30 PM (Evening)', val: '18:30' },
                { label: '8:00 PM (Coding)', val: '20:00' },
                { label: '9:00 PM (Night)', val: '21:00' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.val}
                  onClick={() => setReminderTime(t.val)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                    reminderTime === t.val
                      ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">
              Your habit will display this target time (e.g. <em>"{name || 'Meditation'} at {formatTimePreview(reminderTime) || '6:30 AM'}"</em>) alongside exact completion timestamps.
            </p>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Accent */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Color Tag
            </label>
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    color === c ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-all shadow-xs"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Habit' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
