import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { AuthView } from './components/AuthView';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HabitCard } from './components/HabitCard';
import { HabitFormModal } from './components/HabitFormModal';
import { BackfillModal } from './components/BackfillModal';
import { HabitHistoryModal } from './components/HabitHistoryModal';
import { TimezoneModal } from './components/TimezoneModal';
import { ApiDocsModal } from './components/ApiDocsModal';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { AlarmSettingsModal } from './components/AlarmSettingsModal';
import { WorkedExampleSimulator } from './components/WorkedExampleSimulator';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { useHabitAlarm } from './hooks/useHabitAlarm';
import { Habit } from './types';
import { api } from './services/api';
import {
  Flame,
  Plus,
  Sparkles,
  Search,
  RefreshCw,
  BellRing,
  Clock,
} from 'lucide-react';

export default function App() {
  const { user, isLoading } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loadingHabits, setLoadingHabits] = useState<boolean>(true);
  const [localToday, setLocalToday] = useState<string>('');
  const [userTimezone, setUserTimezone] = useState<string>('UTC');
  const [activeTab, setActiveTab] = useState<'habits' | 'analytics' | 'simulator'>('habits');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'completed'>('all');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isTimezoneModalOpen, setIsTimezoneModalOpen] = useState<boolean>(false);
  const [isApiDocsOpen, setIsApiDocsOpen] = useState<boolean>(false);
  const [isAlarmSettingsOpen, setIsAlarmSettingsOpen] = useState<boolean>(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [backfillHabit, setBackfillHabit] = useState<Habit | null>(null);
  const [historyHabit, setHistoryHabit] = useState<Habit | null>(null);

  // Real-time alarm monitoring hook
  const {
    activeAlarmHabit,
    dismissAlarm,
    snoozeHabit,
    triggerTestAlarm,
    currentLocalTime,
  } = useHabitAlarm({ habits, userTimezone });

  const fetchHabits = useCallback(async () => {
    if (!user) return;
    setLoadingHabits(true);
    try {
      const res = await api.getHabits();
      setHabits(res.habits || []);
      setLocalToday(res.meta?.localToday || '');
      setUserTimezone(res.meta?.userTimezone || user.timezone || 'UTC');
    } catch (err) {
      console.error('Failed to load habits:', err);
    } finally {
      setLoadingHabits(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchHabits();
    }
  }, [user, fetchHabits]);

  // Seed sample starter habits if empty
  const handleSeedStarterHabits = async () => {
    try {
      await api.createHabit({
        name: 'Drink 2.5L Water',
        description: 'Stay hydrated with fresh water throughout the day.',
        category: 'Health & Fitness',
        color: '#06b6d4',
        reminderTime: '09:00',
      });
      await api.createHabit({
        name: 'Read 20 Pages',
        description: 'Read non-fiction, fiction, or technical research.',
        category: 'Learning',
        color: '#8b5cf6',
        reminderTime: '21:30',
      });
      await api.createHabit({
        name: 'Morning Run (5km)',
        description: 'Maintain cardiovascular health and stamina.',
        category: 'Health & Fitness',
        color: '#10b981',
        reminderTime: '06:30',
      });
      await fetchHabits();
    } catch (err: any) {
      alert(err.message || 'Failed to seed starter habits');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white mx-auto shadow-md animate-pulse">
            <Flame className="w-7 h-7" />
          </div>
          <p className="text-xs font-semibold text-slate-500">Initializing Habit Tracker...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const filteredHabits = habits.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.description && h.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (h.category && h.category.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterMode === 'pending') return !h.completedToday;
    if (filterMode === 'completed') return h.completedToday;
    return true;
  });

  const totalCompletedToday = habits.filter((h) => h.completedToday).length;
  const longestOverallStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak), 0);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCreateHabit={() => {
          setEditingHabit(null);
          setIsCreateModalOpen(true);
        }}
        onOpenTimezoneModal={() => setIsTimezoneModalOpen(true)}
        onOpenSimulator={() => setActiveTab('simulator')}
        onOpenApiDocs={() => setIsApiDocsOpen(true)}
        onOpenAlarmSettings={() => setIsAlarmSettingsOpen(true)}
        scheduledAlarmsCount={habits.filter((h) => h.scheduledTime || h.reminderTime).length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-6">
        {/* Banner with local date, time, and timezone info */}
        <div className="bg-white rounded-3xl p-5 md:p-6 border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Welcome back,
              </span>
              <span className="text-xs font-bold text-blue-600">{user.name || user.email}</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              Your Daily Habit Log
            </h2>
            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span>Local date:</span>
              <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                {localToday || 'Calculating...'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                <Clock className="w-3 h-3 text-blue-600" />
                {currentLocalTime}
              </span>
              <span>•</span>
              <span className="text-blue-600 font-medium">{userTimezone}</span>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex items-center gap-3">
            <div className="bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-200 text-center flex-1 sm:flex-initial">
              <span className="text-[10px] font-semibold text-slate-400 uppercase">Today&apos;s Done</span>
              <div className="text-lg font-black text-slate-900">
                {totalCompletedToday} <span className="text-xs font-normal text-slate-400">/ {habits.length}</span>
              </div>
            </div>

            <div className="bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-200 text-center flex-1 sm:flex-initial">
              <span className="text-[10px] font-semibold text-slate-400 uppercase">Top Streak</span>
              <div className="text-lg font-black text-blue-600">
                🔥 {longestOverallStreak} <span className="text-xs font-normal text-slate-400">days</span>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingHabit(null);
                setIsCreateModalOpen(true);
              }}
              className="h-11 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Habit</span>
            </button>
          </div>
        </div>

        {/* Tab Content Views */}
        {activeTab === 'simulator' && (
          <WorkedExampleSimulator onClose={() => setActiveTab('habits')} />
        )}

        {activeTab === 'analytics' && <AnalyticsDashboard />}

        {activeTab === 'habits' && (
          <div className="space-y-4">
            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 md:p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search your habits by name or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    filterMode === 'all'
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({habits.length})
                </button>
                <button
                  onClick={() => setFilterMode('pending')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    filterMode === 'pending'
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending ({habits.filter((h) => !h.completedToday).length})
                </button>
                <button
                  onClick={() => setFilterMode('completed')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    filterMode === 'completed'
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Done Today ({totalCompletedToday})
                </button>
              </div>
            </div>

            {/* Scheduled Alarms Status Banner */}
            {habits.some((h) => (h.scheduledTime || h.reminderTime) && !h.completedToday) && (
              <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between gap-3 text-xs text-amber-900">
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
                  <span className="truncate">
                    <strong>Scheduled Alarms Active:</strong> Audio chime & notifications will automatically ring when the clock hits your habit time in <strong>{userTimezone}</strong>.
                  </span>
                </div>
                <button
                  onClick={() => setIsAlarmSettingsOpen(true)}
                  className="px-3 py-1 bg-amber-200 hover:bg-amber-300 font-bold rounded-lg text-[11px] shrink-0 transition-colors cursor-pointer"
                >
                  Manage & Test Sound
                </button>
              </div>
            )}

            {/* Habits Grid */}
            {loadingHabits ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-500">Loading your habits...</p>
              </div>
            ) : habits.length === 0 ? (
              /* Empty state */
              <div className="bg-white rounded-3xl p-8 md:p-12 text-center border border-dashed border-slate-300 space-y-4 max-w-xl mx-auto shadow-2xs">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <Flame className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base md:text-lg font-bold text-slate-900">
                    No habits created yet
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Start tracking your daily routines in <strong>{userTimezone}</strong>. Set optional reminder times and keep your streak unbroken.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setEditingHabit(null);
                      setIsCreateModalOpen(true);
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create Custom Habit
                  </button>
                  <button
                    onClick={handleSeedStarterHabits}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Load 3 Starter Habits
                  </button>
                </div>
              </div>
            ) : filteredHabits.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
                <p className="text-xs font-semibold text-slate-600">No habits match your filters</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterMode('all');
                  }}
                  className="mt-2 text-xs text-blue-600 font-semibold hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    userTimezone={userTimezone}
                    localToday={localToday}
                    onUpdated={fetchHabits}
                    onOpenBackfill={(h) => setBackfillHabit(h)}
                    onOpenHistory={(h) => setHistoryHabit(h)}
                    onEdit={(h) => {
                      setEditingHabit(h);
                      setIsCreateModalOpen(true);
                    }}
                    onTestAlarm={(h) => triggerTestAlarm(h)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Thumb Navigation */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCreateHabit={() => {
          setEditingHabit(null);
          setIsCreateModalOpen(true);
        }}
      />

      {/* Modals */}
      <HabitFormModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingHabit(null);
        }}
        onSaved={fetchHabits}
        initialHabit={editingHabit}
      />

      <BackfillModal
        isOpen={!!backfillHabit}
        habit={backfillHabit}
        userTimezone={userTimezone}
        localToday={localToday}
        onClose={() => setBackfillHabit(null)}
        onSuccess={fetchHabits}
      />

      <HabitHistoryModal
        isOpen={!!historyHabit}
        habit={historyHabit}
        onClose={() => setHistoryHabit(null)}
        onUpdated={fetchHabits}
      />

      <TimezoneModal
        isOpen={isTimezoneModalOpen}
        onClose={() => setIsTimezoneModalOpen(false)}
        onTimezoneChanged={fetchHabits}
      />

      <ApiDocsModal
        isOpen={isApiDocsOpen}
        onClose={() => setIsApiDocsOpen(false)}
      />

      {/* Alarm Settings Modal */}
      <AlarmSettingsModal
        isOpen={isAlarmSettingsOpen}
        onClose={() => setIsAlarmSettingsOpen(false)}
        habits={habits}
        userTimezone={userTimezone}
        currentLocalTime={currentLocalTime}
        onTestAlarm={(habit) => triggerTestAlarm(habit)}
      />

      {/* Active Alarm Ringing Modal */}
      {activeAlarmHabit && (
        <AlarmRingingModal
          habit={activeAlarmHabit}
          userTimezone={userTimezone}
          onClose={dismissAlarm}
          onCheckInSuccess={fetchHabits}
          onSnooze={(habitId) => snoozeHabit(habitId, 5)}
        />
      )}
    </div>
  );
}
