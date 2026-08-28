import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Globe,
  Plus,
  Sparkles,
  LogOut,
  Flame,
  BarChart3,
  BookOpen,
  User,
  Clock,
  Bell,
  BellRing,
} from 'lucide-react';

interface NavbarProps {
  onOpenCreateHabit: () => void;
  onOpenTimezoneModal: () => void;
  onOpenSimulator: () => void;
  onOpenApiDocs: () => void;
  onOpenAlarmSettings?: () => void;
  scheduledAlarmsCount?: number;
  activeTab: 'habits' | 'analytics' | 'simulator';
  setActiveTab: (tab: 'habits' | 'analytics' | 'simulator') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCreateHabit,
  onOpenTimezoneModal,
  onOpenSimulator,
  onOpenApiDocs,
  onOpenAlarmSettings,
  scheduledAlarmsCount = 0,
  activeTab,
  setActiveTab,
}) => {
  const { user, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                  Habit Tracker
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Local-Day Engine
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Timezone-bounded streak analytics & reminders
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs (Desktop / Tablet) */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('habits')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'habits'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              My Habits
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'analytics'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics Log
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'simulator'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Worked Example
            </button>
          </nav>

          {/* Right: Actions, Timezone Badge & Profile */}
          <div className="flex items-center gap-2">
            {/* Alarm & Notifications Bell Button */}
            {onOpenAlarmSettings && (
              <button
                onClick={onOpenAlarmSettings}
                id="alarm-settings-btn"
                title="Alarm & Ring Notifications"
                className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-50 hover:bg-amber-100/80 text-amber-800 transition-colors border border-amber-200 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                <span className="font-bold hidden sm:inline">Alarms</span>
                {scheduledAlarmsCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center">
                    {scheduledAlarmsCount}
                  </span>
                )}
              </button>
            )}

            {/* Timezone pill button */}
            <button
              onClick={onOpenTimezoneModal}
              id="navbar-tz-btn"
              title="Change your IANA timezone"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200/80"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="font-semibold max-w-[110px] sm:max-w-[140px] truncate">
                {user?.timezone || 'UTC'}
              </span>
            </button>

            {/* Create Habit Button */}
            <button
              onClick={onOpenCreateHabit}
              id="new-habit-btn"
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Habit</span>
            </button>

            {/* API Docs Button */}
            <button
              onClick={onOpenApiDocs}
              title="API Specs"
              className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Docs</span>
            </button>

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors"
                aria-label="User profile menu"
              >
                <User className="w-4 h-4" />
              </button>

              {showProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setShowProfileMenu(false)}
                  />
                  <div className="absolute right-0 top-11 z-30 w-56 bg-white rounded-xl shadow-lg border border-slate-100 py-2 text-xs text-slate-700 animate-in fade-in zoom-in-95">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="font-bold text-slate-900 truncate">{user?.name || 'Habit Enthusiast'}</p>
                      <p className="text-slate-400 text-[11px] truncate">{user?.email}</p>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-blue-600 font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{user?.timezone}</span>
                      </div>
                    </div>

                    {onOpenAlarmSettings && (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          onOpenAlarmSettings();
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                      >
                        <Bell className="w-3.5 h-3.5 text-amber-500" />
                        Alarm & Notifications
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenTimezoneModal();
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Globe className="w-3.5 h-3.5 text-slate-400" />
                      Configure Timezone
                    </button>

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenApiDocs();
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center gap-2"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      API & Model Specs
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-red-50 text-red-600 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

