import React from 'react';
import { Flame, BarChart3, Sparkles, Plus } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: 'habits' | 'analytics' | 'simulator';
  setActiveTab: (tab: 'habits' | 'analytics' | 'simulator') => void;
  onOpenCreateHabit: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreateHabit,
}) => {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 flex items-center justify-around shadow-lg pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
      <button
        onClick={() => setActiveTab('habits')}
        className={`flex flex-col items-center justify-center min-w-[60px] py-1 text-xs font-semibold transition-colors ${
          activeTab === 'habits' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
        }`}
      >
        <Flame className="w-5 h-5 mb-0.5" />
        <span>Habits</span>
      </button>

      {/* Floating Center Action Button */}
      <button
        onClick={onOpenCreateHabit}
        className="w-12 h-12 -mt-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition-all"
        aria-label="Add new habit"
      >
        <Plus className="w-6 h-6" />
      </button>

      <button
        onClick={() => setActiveTab('analytics')}
        className={`flex flex-col items-center justify-center min-w-[60px] py-1 text-xs font-semibold transition-colors ${
          activeTab === 'analytics' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
        }`}
      >
        <BarChart3 className="w-5 h-5 mb-0.5" />
        <span>Analytics</span>
      </button>

      <button
        onClick={() => setActiveTab('simulator')}
        className={`flex flex-col items-center justify-center min-w-[60px] py-1 text-xs font-semibold transition-colors ${
          activeTab === 'simulator' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
        }`}
      >
        <Sparkles className="w-5 h-5 mb-0.5 text-amber-500" />
        <span>Example</span>
      </button>
    </div>
  );
};
