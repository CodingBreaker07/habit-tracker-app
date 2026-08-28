import React, { useState, useEffect } from 'react';
import { Play, CheckCircle2, XCircle, ArrowRight, Clock, Calendar, RefreshCw, Sparkles, ShieldAlert, Check } from 'lucide-react';
import { api } from '../services/api';
import { WorkedExampleResponse, SimulationResultStep } from '../types';

interface WorkedExampleSimulatorProps {
  onClose?: () => void;
}

export const WorkedExampleSimulator: React.FC<WorkedExampleSimulatorProps> = ({ onClose }) => {
  const [data, setData] = useState<WorkedExampleResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  const fetchSimulation = async () => {
    setLoading(true);
    try {
      const res = await api.runWorkedExample('Asia/Kolkata');
      setData(res);
    } catch (err) {
      console.error('Failed to load worked example:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSimulation();
  }, []);

  useEffect(() => {
    let timer: any;
    if (isAutoPlaying && data && activeStep < data.results.length - 1) {
      timer = setTimeout(() => {
        setActiveStep((prev) => prev + 1);
      }, 3200);
    } else if (isAutoPlaying && data && activeStep >= data.results.length - 1) {
      setIsAutoPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isAutoPlaying, activeStep, data]);

  if (loading || !data) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-xs">
        <RefreshCw className="w-6 h-6 text-blue-600 animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-500 font-medium">Computing Asia/Kolkata Worked Example...</p>
      </div>
    );
  }

  const currentResult: SimulationResultStep | undefined = data.results[activeStep];

  return (
    <div id="worked-example-simulator" className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-500/20 text-blue-300 text-xs font-semibold uppercase tracking-wider mb-2 border border-blue-400/20">
              <Sparkles className="w-3.5 h-3.5" />
              Worked Example Walkthrough
            </div>
            <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
              Asia/Kolkata (UTC+05:30) Local-Day Streak Rule
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl mt-1 leading-relaxed">
              Demonstrating why streak integrity depends on the user&apos;s local calendar day rather than raw hours elapsed.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setActiveStep(0);
                setIsAutoPlaying(true);
              }}
              id="simulate-play-btn"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Play className="w-3.5 h-3.5" />
              {isAutoPlaying ? 'Replaying...' : 'Auto-Play Simulation'}
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-all"
              >
                Close
              </button>
            )}
          </div>
        </div>

        {/* Step Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
          {data.results.map((step, idx) => {
            const isActive = activeStep === idx;
            const isDup = step.isDuplicate;
            return (
              <button
                key={step.name}
                id={`step-pill-${idx}`}
                onClick={() => {
                  setIsAutoPlaying(false);
                  setActiveStep(idx);
                }}
                className={`p-2.5 rounded-xl text-left border transition-all ${
                  isActive
                    ? isDup
                      ? 'bg-red-500/20 border-red-400 text-white ring-2 ring-red-400/50'
                      : 'bg-blue-500/20 border-blue-400 text-white ring-2 ring-blue-400/50'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>{step.name}</span>
                  {isDup ? (
                    <span className="text-[10px] px-1.5 py-0.2 bg-red-500/30 text-red-300 rounded font-semibold">
                      DUPLICATE
                    </span>
                  ) : (
                    <span className="text-[10px] px-1.5 py-0.2 bg-emerald-500/30 text-emerald-300 rounded font-semibold">
                      +1 STREAK
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-300 font-mono">
                  {step.computedLocalDate} {step.computedLocalTime}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Deep Dive Card */}
      {currentResult && (
        <div className="p-5 md:p-6 bg-slate-50 border-b border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* Left: Input & Time conversion */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Check-in Event
                </span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  Step {currentResult.stepNumber} of 4
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Instant in UTC:</span>
                <p className="font-mono text-xs font-semibold text-slate-800 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-0.5">
                  {currentResult.utcInstant}
                </p>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 uppercase font-semibold">
                  Local Time in Asia/Kolkata (+05:30):
                </span>
                <div className="flex items-center gap-2 mt-0.5 bg-blue-50/70 text-blue-900 p-2 rounded-lg border border-blue-100">
                  <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="font-mono text-xs font-bold">
                    {currentResult.computedLocalDate} at {currentResult.computedLocalTime}
                  </span>
                </div>
              </div>

              {currentResult.hoursSincePrevious && (
                <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800">
                    ⏱️ {currentResult.hoursSincePrevious} hours
                  </span>{' '}
                  elapsed since previous check-in
                </div>
              )}
            </div>

            {/* Middle: Decision & Enforcement */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Validation Decision
                </span>
                {currentResult.isDuplicate ? (
                  <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> REJECTED
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> ACCEPTED
                  </span>
                )}
              </div>

              <div
                className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  currentResult.isDuplicate
                    ? 'bg-red-50/80 border-red-200 text-red-900'
                    : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                }`}
              >
                <div className="font-bold mb-1 flex items-center gap-1.5">
                  {currentResult.isDuplicate ? (
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {currentResult.message}
                </div>
                <p className="text-slate-600 mt-1">{currentResult.description}</p>
              </div>

              <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700">Database Constraint:</span> Unique check on habit ID + local calendar date prevents duplicate entries.
              </div>
            </div>

            {/* Right: Live Streak Result */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Computed Streaks
                </span>
                <span className="text-xs font-medium text-slate-400">Server-Side</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100 text-center">
                  <span className="text-[11px] text-blue-600 font-medium">Current Streak</span>
                  <div className="text-2xl font-black text-blue-900 mt-0.5">
                    🔥 {currentResult.streaks.currentStreak}
                  </div>
                  <span className="text-[10px] text-blue-500 font-medium">consecutive days</span>
                </div>

                <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100 text-center">
                  <span className="text-[11px] text-indigo-600 font-medium">Longest Streak</span>
                  <div className="text-2xl font-black text-indigo-900 mt-0.5">
                    🏆 {currentResult.streaks.longestStreak}
                  </div>
                  <span className="text-[10px] text-indigo-500 font-medium">all-time record</span>
                </div>
              </div>

              <div className="pt-1">
                <span className="text-[11px] text-slate-400 font-semibold uppercase">Recorded Days in DB:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {currentResult.recordedDatesSoFar.map((d) => (
                    <span
                      key={d}
                      className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] font-mono text-slate-700 font-medium"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Matrix at Bottom */}
      <div className="p-4 md:p-5 bg-white overflow-x-auto">
        <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
          Full Comparison Table
        </div>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-400 text-[11px]">
              <th className="py-2 px-3">Event</th>
              <th className="py-2 px-3">UTC Instant</th>
              <th className="py-2 px-3">Asia/Kolkata Local</th>
              <th className="py-2 px-3">Hours Apart</th>
              <th className="py-2 px-3">Validation</th>
              <th className="py-2 px-3">Streak Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.results.map((s, i) => (
              <tr
                key={s.name}
                className={activeStep === i ? 'bg-blue-50/50 font-medium' : 'hover:bg-slate-50/80'}
              >
                <td className="py-2 px-3 font-semibold text-slate-900">{s.name}</td>
                <td className="py-2 px-3 font-mono text-slate-600">{s.utcInstant}</td>
                <td className="py-2 px-3 font-mono text-slate-900 font-semibold">
                  {s.computedLocalDate} {s.computedLocalTime}
                </td>
                <td className="py-2 px-3 text-slate-600">
                  {s.hoursSincePrevious ? `${s.hoursSincePrevious} hrs` : 'Initial'}
                </td>
                <td className="py-2 px-3">
                  {s.isDuplicate ? (
                    <span className="px-2 py-0.5 rounded text-[10px] bg-red-100 text-red-700 font-bold">
                      Rejected (Same Day)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-700 font-bold">
                      Accepted
                    </span>
                  )}
                </td>
                <td className="py-2 px-3 font-bold text-slate-800">
                  Streak = {s.streaks.currentStreak}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
