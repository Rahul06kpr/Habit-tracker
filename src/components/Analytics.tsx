import React, { useMemo } from 'react';
import { Habit } from '../types';
import { calculateHabitStats, calculateOverallConsistency } from '../utils/habitUtils';
import { Award, CheckCircle, BarChart3, TrendingUp, Calendar, Zap } from 'lucide-react';

interface AnalyticsProps {
  habits: Habit[];
}

export default function Analytics({ habits }: AnalyticsProps) {
  const activeHabits = useMemo(() => habits.filter(h => h.isActive), [habits]);

  // General metrics
  const totalChekinCount = useMemo(() => {
    return activeHabits.reduce((acc, curr) => acc + curr.history.length, 0);
  }, [activeHabits]);

  const consistencyScore = useMemo(() => {
    return calculateOverallConsistency(habits);
  }, [habits, activeHabits]);

  // Completions today
  const completionsTodayCount = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return activeHabits.filter(h => h.history.includes(todayStr)).length;
  }, [activeHabits]);

  const completionsTodayPercent = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    return Math.round((completionsTodayCount / activeHabits.length) * 100);
  }, [activeHabits, completionsTodayCount]);

  // Best active streak
  const bestStreak = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    return Math.max(...activeHabits.map(h => {
      const stats = calculateHabitStats(h);
      return stats.currentStreak;
    }));
  }, [activeHabits]);

  // Calculate completions over previous 6 calendar weeks for the SVG chart
  const weeklyChartData = useMemo(() => {
    const data = [];
    const today = new Date();
    
    // Loop back 6 weeks
    for (let w = 5; w >= 0; w--) {
      const targetDate = new Date();
      targetDate.setDate(today.getDate() - w * 7);
      
      // Sunday start of week
      const Sunday = new Date(targetDate);
      Sunday.setDate(targetDate.getDate() - targetDate.getDay());
      Sunday.setHours(0, 0, 0, 0);
      
      const Saturday = new Date(Sunday);
      Saturday.setDate(Sunday.getDate() + 6);
      Saturday.setHours(23, 59, 59, 999);
      
      let checkinsInWeek = 0;
      activeHabits.forEach(h => {
        h.history.forEach(dStr => {
          const compDate = new Date(dStr + 'T00:00:00');
          if (compDate >= Sunday && compDate <= Saturday) {
            checkinsInWeek++;
          }
        });
      });
      
      const label = Sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      data.push({ label, count: checkinsInWeek });
    }
    return data;
  }, [activeHabits]);

  // Success stats by category
  const categoryStats = useMemo(() => {
    const categories: { name: string; label: string; icon: string; color: string; val: number; total: number; pct: number }[] = [
      { name: 'fitness', label: 'Fitness', icon: '⚡', color: 'emerald', val: 0, total: 0, pct: 0 },
      { name: 'health', label: 'Health', icon: '❤️', color: 'blue', val: 0, total: 0, pct: 0 },
      { name: 'mind', label: 'Mind', icon: '🧠', color: 'violet', val: 0, total: 0, pct: 0 },
      { name: 'work', label: 'Work', icon: '💼', color: 'rose', val: 0, total: 0, pct: 0 },
      { name: 'creative', label: 'Creative', icon: '🎨', color: 'amber', val: 0, total: 0, pct: 0 },
      { name: 'routine', label: 'Routine', icon: '✨', color: 'slate', val: 0, total: 0, pct: 0 },
    ];

    activeHabits.forEach(h => {
      const { completionsLast30Days, expectedCompletions } = calculateHabitStats(h);
      const catObj = categories.find(c => c.name === h.category);
      if (catObj) {
        catObj.val += completionsLast30Days;
        catObj.total += expectedCompletions;
      }
    });

    categories.forEach(cat => {
      if (cat.total > 0) {
        cat.pct = Math.min(100, Math.round((cat.val / cat.total) * 100));
      } else {
        cat.pct = 0; // default if no habits in this category
      }
    });

    return categories;
  }, [activeHabits]);

  // Max value in weeklyChartData for dynamic scaling
  const maxWeeklyCheckins = useMemo(() => {
    const max = Math.max(...weeklyChartData.map(d => d.count));
    return max === 0 ? 10 : Math.ceil(max * 1.15);
  }, [weeklyChartData]);

  // Custom Category Colors
  const getProgressColor = (color: string) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-500';
      case 'blue': return 'bg-blue-500';
      case 'violet': return 'bg-violet-500';
      case 'rose': return 'bg-rose-500';
      case 'amber': return 'bg-amber-500';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="analytics-grid">
      {/* 30-Day Consistency Score widget */}
      <div className="bg-[#0f172a]/60 border border-[#1e293b] p-6 rounded-3xl shadow-xs flex flex-col justify-between" id="consistency-card">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-100 tracking-tight">Consistency Score</h3>
            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#1e293b] text-slate-400 uppercase tracking-wider">30-day index</span>
          </div>
          
          <div className="flex flex-col items-center justify-center my-6" id="consistency-gauge">
            {/* Visual concentric ring */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background track */}
                <circle
                  cx="72"
                  cy="72"
                  r="62"
                  className="stroke-[#1e293b]/50"
                  strokeWidth="10"
                  fill="transparent"
                />
                {/* Score border */}
                <circle
                  cx="72"
                  cy="72"
                  r="62"
                  className="stroke-indigo-500 transition-all duration-1000 ease-out"
                  strokeWidth="10"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 62}
                  strokeDashoffset={2 * Math.PI * 62 * (1 - consistencyScore / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <span className="text-4xl font-extrabold text-white tracking-tight">{consistencyScore}%</span>
                <span className="block text-[10px] text-slate-400 font-medium uppercase mt-0.5">Rating</span>
              </div>
            </div>

            <p className="text-center text-xs text-slate-400 mt-4 max-w-[210px]" id="consistency-verdict">
              {consistencyScore >= 90 ? (
                <span className="text-emerald-400 font-medium">🔥 Incredible work! You've got high-discipline momentum right now.</span>
              ) : consistencyScore >= 75 ? (
                <span className="text-indigo-400 font-medium">⚡ Balanced & steady. Keep checking items off to hit that 90%+ gold standard.</span>
              ) : consistencyScore >= 50 ? (
                <span className="text-amber-400 font-medium font-sans">⚠️ Recovering rhythm. Small daily check-ins build long-term wins.</span>
              ) : (
                <span className="text-rose-400 font-medium">⏳ Low inertia. Pick just ONE daily habit and commit to checking it tomorrow!</span>
              )}
            </p>
          </div>
        </div>

        {/* Small stats array */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#1e293b] pt-4 mt-2" id="consistency-mini-stats">
          <div className="text-center">
            <span className="block text-[10px] text-slate-500 font-medium uppercase">Best Streak</span>
            <div className="flex items-center justify-center gap-1 mt-1 text-slate-200 font-bold text-lg">
              <Zap className="w-4 h-4 text-amber-400 fill-amber-500/20" />
              <span>{bestStreak} days</span>
            </div>
          </div>
          <div className="text-center border-l border-[#1e293b]">
            <span className="block text-[10px] text-slate-500 font-medium uppercase">Total Check-ins</span>
            <div className="flex items-center justify-center gap-1 mt-1 text-slate-200 font-bold text-lg">
              <CheckCircle className="w-4 h-4 text-indigo-400" />
              <span>{totalChekinCount} total</span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Main Bar Chart (Pure Custom SVG) */}
      <div className="bg-[#0f172a]/60 border border-[#1e293b] p-6 rounded-3xl shadow-xs lg:col-span-2 flex flex-col justify-between animate-fade-in" id="analytics-chart-card">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-100 tracking-tight" id="chart-title">Completed Check-ins Over Time</h3>
              <p className="text-xs text-slate-400" id="chart-subtitle">Weekly activity aggregate across all habits</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-[#1e293b]">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Last 6 Weeks</span>
            </div>
          </div>

          <div className="relative w-full h-[200px] mt-6" id="svg-chart-wrapper">
            {/* SVG custom rendering */}
            <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible select-none">
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                const y = 170 - ratio * 140;
                const valueLine = Math.round(maxWeeklyCheckins * ratio);
                return (
                  <g key={index} className="opacity-20">
                    <line x1="35" y1={y} x2="485" y2={y} stroke="#1e293b" strokeWidth="1" />
                    <text x="5" y={y + 4} fill="#64748b" className="text-[10px] font-mono font-medium">{valueLine}</text>
                  </g>
                );
              })}

              {/* Bar render */}
              {weeklyChartData.map((d, index) => {
                const barWidth = 36;
                const gap = (450 - barWidth * 6) / 5;
                const x = 45 + index * (barWidth + gap);
                const height = maxWeeklyCheckins > 0 ? (d.count / maxWeeklyCheckins) * 140 : 0;
                const y = 170 - height;

                return (
                  <g key={index} className="group cursor-pointer">
                    {/* Tooltip on hover */}
                    <title>{`${d.count} actions in week ${d.label}`}</title>
                    {/* Background hover guide pill */}
                    <rect
                      x={x - 6}
                      y="15"
                      width={barWidth + 12}
                      height="160"
                      fill="transparent"
                      className="group-hover:fill-slate-800/20 rounded-xl transition-all duration-150"
                    />
                    {/* Dynamic colored bar */}
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(4, height)}
                      rx="6"
                      className="fill-indigo-500 group-hover:fill-indigo-400 transition-colors duration-200"
                    >
                      {/* Smooth height transition support */}
                      <animate attributeName="height" from="0" to={Math.max(4, height)} dur="0.8s" fill="freeze" />
                      <animate attributeName="y" from="170" to={y} dur="0.8s" fill="freeze" />
                    </rect>
                    {/* Completion count badge floating on top of bar */}
                    {d.count > 0 && (
                      <text
                        x={x + barWidth / 2}
                        y={y - 8}
                        textAnchor="middle"
                        fill="#cbd5e1"
                        className="text-[10px] font-bold font-mono"
                      >
                        {d.count}
                      </text>
                    )}
                    {/* Bottom label */}
                    <text
                      x={x + barWidth / 2}
                      y="190"
                      textAnchor="middle"
                      fill="#475569"
                      className="text-[10px] font-mono font-medium"
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4 text-xs text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-[#1e293b]" id="streak-status-bar">
          <TrendingUp className="w-4 h-4 text-indigo-400" />
          <span>
            Today, you completed <strong className="text-slate-250">{completionsTodayCount}</strong> of your <strong className="text-slate-250">{activeHabits.length}</strong> active habits ({completionsTodayPercent}% completed).
          </span>
        </div>
      </div>

      {/* Category Breakdowns Dashboard Grid */}
      <div className="bg-[#0f172a]/60 border border-[#1e293b] p-6 rounded-3xl shadow-xs lg:col-span-3" id="categories-breakdown-card">
        <div className="mb-4">
          <h3 className="font-semibold text-slate-100 tracking-tight" id="category-panel-title">Life Balance Metres</h3>
          <p className="text-xs text-slate-400" id="category-panel-subtitle">Success rates categorized over the last 30 active days</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4" id="categories-grid">
          {categoryStats.map((cat, idx) => {
            const hasHabits = activeHabits.some(h => h.category === cat.name);
            return (
              <div
                key={idx}
                className={`border p-4 rounded-xl flex flex-col justify-between relative transition-all duration-200 hover:shadow-xs group bg-[#020617]/40 border-[#1e293b] hover:border-slate-800 ${hasHabits ? 'text-slate-200' : 'opacity-40'}`}
                id={`cat-card-${cat.name}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xl select-none">{cat.icon}</span>
                    <span className="text-[10px] font-mono text-slate-500 group-hover:text-slate-400 transition-colors">
                      {hasHabits ? `${cat.val} chk` : 'no habits'}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-300">{cat.label}</h4>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="text-md font-extrabold text-[#f1f5f9]">{cat.pct}%</span>
                    <span className="text-[9px] text-slate-500 uppercase font-medium">score</span>
                  </div>
                  {/* Small progress meter */}
                  <div className="w-full h-1.5 bg-[#1e293b] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getProgressColor(cat.color)} transition-all duration-500`}
                      style={{ width: `${cat.pct}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
