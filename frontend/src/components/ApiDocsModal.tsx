import React from 'react';
import { X, Code, Database, Globe, Flame, ShieldCheck, CheckCircle2, Bell } from 'lucide-react';

interface ApiDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiDocsModal: React.FC<ApiDocsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div id="api-docs-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="api-docs-modal" className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Code className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">API & Architecture Specification</h2>
              <p className="text-xs text-slate-500">Local-day modeling, reminder triggers & REST endpoints</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-slate-700 leading-relaxed">
          {/* Section 1: Core Mathematical Model */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Globe className="w-4 h-4 text-blue-600" />
              1. Local-Day Modeling vs. Elapsed Hours
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <p>
                A streak is measured in consecutive <strong>calendar days in the user&apos;s IANA timezone</strong> (e.g., <code>Asia/Kolkata</code>), not raw hours elapsed.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                <li>Check-ins record <code>checkedInAtUtc</code> (the exact UTC instant) and <code>localDate</code> (formatted as <code>YYYY-MM-DD</code>).</li>
                <li>Database-level constraint: Unique index on habit ID + local date enforces only one check-in per habit per local day.</li>
                <li>Current Streak is alive if today is completed OR yesterday is completed (grace period for today&apos;s unlogged habit).</li>
              </ul>
            </div>
          </div>

          {/* Section 2: Optional Reminder Time Model */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="w-4 h-4 text-amber-500" />
              2. Habit Reminder Engine
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <p>
                Habits support an optional <code>reminderTime</code> field stored in 24-hour <code>HH:mm</code> format.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600">
                <li>Server dynamically computes <code>isDueForReminder</code>: True when current local time in the user's timezone has reached or surpassed <code>reminderTime</code> and the habit is not yet completed today.</li>
                <li>Subtle visual notification badges with pulsing indicators alert users precisely when habits are due without disruptive popups.</li>
              </ul>
            </div>
          </div>

          {/* Section 3: REST Endpoints */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Database className="w-4 h-4 text-emerald-600" />
              3. REST API Endpoints
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-blue-600">POST /api/auth/register</span> - Register with email, password, IANA timezone.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-blue-600">POST /api/auth/login</span> - Authenticate and return JWT token.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-blue-600">PATCH /api/auth/timezone</span> - Update IANA timezone & trigger streak recalculations.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-emerald-600">GET /api/habits</span> - List all user habits with streaks & reminder due status.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-emerald-600">POST /api/habits</span> - Create habit (name, description, category, color, reminderTime).
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-emerald-600">PUT /api/habits/:id</span> - Update habit properties and reminder schedule.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-emerald-600">POST /api/habits/:id/checkin</span> - One-click check in for today in user timezone.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-emerald-600">POST /api/habits/:id/backfill</span> - Backfill past local date (YYYY-MM-DD).
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-purple-600">GET /api/analytics/summary</span> - 14-day Chart.js metrics and completion logs.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-amber-600">POST /api/simulator/worked-example</span> - Step-by-step Asia/Kolkata verification.
              </div>
            </div>
          </div>

          {/* Section 4: Validation Rules */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              4. Validation Enforcement Rules
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800">1. No Future Dates:</span> Check-ins with a local date greater than user&apos;s current local date are rejected (400).
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800">2. No Pre-Creation Dates:</span> Check-ins prior to the habit&apos;s creation local day are rejected (400).
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800">3. Strict Duplicate Rejection:</span> Second check-in for the same local day returns HTTP 409 Conflict.
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800">4. Ownership Isolation:</span> Multi-tenant JWT authorization ensures users only access their own records.
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 flex justify-end bg-slate-50/70">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
