import React, { useState } from 'react';
import { Globe, X, Check, Search, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const COMMON_TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)', region: 'Asia' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT, UTC-05/04)', region: 'Americas' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT, UTC-08/07)', region: 'Americas' },
  { value: 'America/Chicago', label: 'America/Chicago (CST/CDT, UTC-06/05)', region: 'Americas' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST, UTC+00/01)', region: 'Europe' },
  { value: 'Europe/Paris', label: 'Europe/Paris (CET/CEST, UTC+01/02)', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST, UTC+01/02)', region: 'Europe' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+04:00)', region: 'Middle East' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+08:00)', region: 'Asia' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST, UTC+09:00)', region: 'Asia' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT, UTC+10/11)', region: 'Australia' },
  { value: 'Pacific/Auckland', label: 'Pacific/Auckland (NZST/NZDT, UTC+12/13)', region: 'Pacific' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', region: 'Global' },
];

interface TimezoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTimezoneChanged?: () => void;
}

export const TimezoneModal: React.FC<TimezoneModalProps> = ({ isOpen, onClose, onTimezoneChanged }) => {
  const { user, updateTimezone } = useAuth();
  const [selectedTz, setSelectedTz] = useState<string>(user?.timezone || 'UTC');
  const [search, setSearch] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAutoDetect = () => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) {
        setSelectedTz(detected);
      }
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      await updateTimezone(selectedTz);
      onTimezoneChanged?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update timezone.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = COMMON_TIMEZONES.filter(
    (tz) =>
      tz.label.toLowerCase().includes(search.toLowerCase()) ||
      tz.value.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div id="timezone-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="timezone-modal-container" className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your Local Timezone</h2>
              <p className="text-xs text-slate-500">Determines your calendar boundaries & streaks</p>
            </div>
          </div>
          <button
            id="close-tz-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 leading-relaxed">
            <span className="font-semibold">Local-Day Streak Rule:</span> When you change your timezone, your check-ins and streaks will be evaluated against the calendar day boundaries of the selected IANA timezone.
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search timezone (e.g. Kolkata, London, New York)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </div>
            <button
              type="button"
              id="autodetect-tz-btn"
              onClick={handleAutoDetect}
              className="px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-xl transition-colors shrink-0"
            >
              Auto-Detect
            </button>
          </div>

          {/* List of Timezones */}
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {filtered.map((tz) => {
              const isSelected = selectedTz === tz.value;
              return (
                <button
                  type="button"
                  key={tz.value}
                  onClick={() => setSelectedTz(tz.value)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between transition-all ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold">{tz.label}</span>
                    <span className={isSelected ? 'text-blue-100 text-[11px]' : 'text-slate-400 text-[11px]'}>
                      IANA: {tz.value}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 shrink-0 text-white" />}
                </button>
              );
            })}
          </div>

          {/* Custom IANA Input */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Or specify exact IANA string:
            </label>
            <input
              type="text"
              value={selectedTz}
              onChange={(e) => setSelectedTz(e.target.value)}
              placeholder="e.g. Asia/Kolkata"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="save-tz-btn"
              disabled={isSubmitting || !selectedTz}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-medium transition-all shadow-xs"
            >
              {isSubmitting ? 'Updating...' : 'Save Timezone'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
