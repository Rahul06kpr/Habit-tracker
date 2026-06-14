import React, { useMemo } from 'react';
import { Habit } from '../types';
import { calculateHabitStats, toLocalDateString } from '../utils/habitUtils';
import { Flame, Bell, CheckCircle, Circle, Trash2, Edit3, Calendar, Activity, Sparkles } from 'lucide-react';

interface HabitCardProps {
  key?: string;
  habit: Habit;
  onToggleComplete: (id: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (id: string) => void;
}

export default function HabitCard({ habit, onToggleComplete, onEdit, onDelete }: HabitCardProps) {
  const stats = useMemo(() => calculateHabitStats(habit), [habit]);
  const todayStr = useMemo(() => toLocalDateString(new Date()), []);
  
  const isCheckedToday = useMemo(() => {
    return habit.history.includes(todayStr);
  }, [habit.history, todayStr]);

  // For weekly habits, check if there's any completion within the last 7 days
  const isCheckedThisWeek = useMemo(() => {
    if (habit.frequency === 'daily') return isCheckedToday;
    
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    const sevenDaysAgoStr = toLocalDateString(sevenDaysAgo);
    
    return habit.history.some(dateStr => dateStr >= sevenDaysAgoStr);
  }, [habit.frequency, habit.history, isCheckedToday]);

  // Color schemes mapper
  const colors = useMemo(() => {
    const mapper: Record<string, {
      border: string;
      bg: string;
      text: string;
      badge: string;
      btn: string;
      btnHover: string;
      fill: string;
      lightBg: string;
    }> = {
      blue: {
        border: 'border-[#1e293b] hover:border-blue-500/40',
        bg: 'bg-blue-600',
        text: 'text-blue-405',
        badge: 'bg-blue-500/10 border border-blue-500/20 text-blue-400',
        btn: 'bg-blue-500/10 border border-blue-500/20 text-blue-400 hover:bg-blue-600 hover:text-white',
        btnHover: 'bg-blue-500 hover:bg-blue-400 text-white',
        fill: 'fill-blue-500 text-blue-400',
        lightBg: 'bg-[#020617]',
      },
      violet: {
        border: 'border-[#1e293b] hover:border-violet-500/40',
        bg: 'bg-violet-600',
        text: 'text-violet-405',
        badge: 'bg-violet-500/10 border border-violet-500/20 text-violet-400',
        btn: 'bg-violet-500/10 border border-violet-500/20 text-violet-400 hover:bg-violet-600 hover:text-white',
        btnHover: 'bg-violet-500 hover:bg-[#818cf8] text-white',
        fill: 'fill-violet-500 text-violet-450',
        lightBg: 'bg-[#020617]',
      },
      emerald: {
        border: 'border-[#1e293b] hover:border-emerald-500/40',
        bg: 'bg-indigo-600',
        text: 'text-[#818cf8]',
        badge: 'bg-indigo-500/10 border border-indigo-500/20 text-[#818cf8]',
        btn: 'bg-indigo-500/10 border border-indigo-500/20 text-[#818cf8] hover:bg-indigo-600 hover:text-white',
        btnHover: 'bg-indigo-500 hover:bg-[#818cf8] text-white',
        fill: 'fill-indigo-500 text-[#818cf8]',
        lightBg: 'bg-[#020617]',
      },
      amber: {
        border: 'border-[#1e293b] hover:border-amber-500/40',
        bg: 'bg-amber-600',
        text: 'text-amber-405',
        badge: 'bg-amber-500/10 border border-amber-500/20 text-amber-400',
        btn: 'bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-600 hover:text-[#020617]',
        btnHover: 'bg-amber-505 hover:bg-amber-450 text-slate-900',
        fill: 'fill-amber-500 text-amber-400',
        lightBg: 'bg-[#020617]',
      },
      rose: {
        border: 'border-[#1e293b] hover:border-rose-500/40',
        bg: 'bg-rose-650',
        text: 'text-rose-405',
        badge: 'bg-rose-500/10 border border-rose-500/20 text-rose-400',
        btn: 'bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-600 hover:text-white',
        btnHover: 'bg-rose-550 hover:bg-rose-450 text-white',
        fill: 'fill-rose-500 text-rose-400',
        lightBg: 'bg-[#020617]',
      },
    };
    return mapper[habit.color] || mapper.emerald;
  }, [habit.color]);

  const categoryEmoji = useMemo(() => {
    switch (habit.category) {
      case 'fitness': return '⚡';
      case 'health': return '❤️';
      case 'mind': return '🧠';
      case 'work': return '💼';
      case 'creative': return '🎨';
      default: return '✨';
    }
  }, [habit.category]);

  const categoryLabel = useMemo(() => {
    return habit.category.charAt(0).toUpperCase() + habit.category.slice(1);
  }, [habit.category]);

  return (
    <div
      className={`bg-[#0f172a]/40 border rounded-2xl p-5 hover:border-slate-800 hover:bg-[#0f172a]/60 font-sans transition-all duration-300 relative group flex flex-col justify-between border-[#1e293b] ${isCheckedToday ? 'bg-[#0f172a]/80 border-slate-800' : ''}`}
      id={`habit-card-${habit.id}`}
    >
      {/* Upper row: Title & Checkbox */}
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            {/* Category */}
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${colors.badge}`}>
              {categoryEmoji} {categoryLabel}
            </span>
            {/* Frequency */}
            <span className="text-[10px] bg-[#020617] border border-[#1e293b] text-slate-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
              {habit.frequency}
            </span>
          </div>
          
          <h3 className="font-bold text-sm text-slate-200 leading-snug truncate group-hover:text-indigo-400 transition-colors" title={habit.name}>
            {habit.name}
          </h3>
          {habit.description && (
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed" title={habit.description}>
              {habit.description}
            </p>
          )}
        </div>

        {/* Big Checkbox */}
        <button
          onClick={() => onToggleComplete(habit.id)}
          className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all duration-300 active:scale-90 flex-shrink-0 cursor-pointer ${
            isCheckedToday
              ? `${colors.bg} border-transparent text-white shadow-xs`
              : 'bg-[#020617] border-[#1e293b] hover:border-indigo-500/40 text-slate-500 hover:bg-[#0f172a]/80'
          }`}
          title={isCheckedToday ? 'Uncheck today completion' : 'Mark as completed today!'}
          id={`checkbox-${habit.id}`}
        >
          {isCheckedToday ? (
            <CheckCircle className="w-6 h-6 animate-pulse text-white" />
          ) : (
            <Circle className="w-6 h-6 hover:scale-105" />
          )}
        </button>
      </div>

      {/* Middle row: Streaks & statistics metrics */}
      <div className="my-3 flex items-center justify-between border-y border-[#1e293b]/60 py-3 gap-2" id={`stats-row-${habit.id}`}>
        {/* Streak counter */}
        <div className="flex items-center gap-1.5">
          <div className={`p-1.5 rounded-lg ${stats.currentStreak > 0 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-[#020617] text-slate-500 border border-[#1e293b]'}`}>
            <Flame className={`w-4 h-4 ${stats.currentStreak > 0 ? 'fill-amber-500/20 text-amber-450' : ''}`} />
          </div>
          <div>
            <span className="block text-[8px] uppercase tracking-wider font-bold text-slate-500 leading-none">Streak</span>
            <strong className={`text-xs font-black leading-tight ${stats.currentStreak > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
              {stats.currentStreak} day{stats.currentStreak !== 1 ? 's' : ''}
            </strong>
          </div>
        </div>

        {/* Max Streak counter */}
        <div className="flex items-center gap-1.5 pl-2">
          <div className="p-1.5 rounded-lg bg-[#020617] text-slate-500 border border-[#1e293b]">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <span className="block text-[8px] uppercase tracking-wider font-bold text-slate-500 leading-none">Max Stk</span>
            <strong className="text-xs font-black text-slate-300 leading-tight">
              {stats.maxStreak} day{stats.maxStreak !== 1 ? 's' : ''}
            </strong>
          </div>
        </div>

        {/* Consistency rate */}
        <div className="flex items-center gap-1.5 border-l border-[#1e293b] pl-3">
          <div className="text-right">
            <span className="block text-[8px] uppercase tracking-wider font-bold text-slate-550 leading-none">Consistency</span>
            <strong className={`text-xs font-black leading-tight ${stats.consistencyScore >= 80 ? 'text-emerald-400' : stats.consistencyScore >= 50 ? 'text-amber-400' : 'text-rose-450'}`}>
              {stats.consistencyScore}%
            </strong>
          </div>
        </div>
      </div>

      {/* Bottom row: Reminders & settings actions */}
      <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500" id={`footer-row-${habit.id}`}>
        <div className="flex items-center gap-1">
          {habit.reminderTime ? (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#020617] text-slate-400 border border-[#1e293b] font-mono">
              <Bell className="w-3 h-3 text-slate-500" />
              {habit.reminderTime}
            </span>
          ) : (
            <span className="text-[10px] text-slate-500 italic">No reminder set</span>
          )}
        </div>

        {/* Quick action controls */}
        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={() => onEdit(habit)}
            title="Edit target requirements"
            className="p-1 text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 border border-transparent hover:border-[#1e293b] rounded-lg transition-all cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(habit.id)}
            title="Remove habit archive"
            className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-[#1e293b] rounded-lg transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
