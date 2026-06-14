import React, { useMemo, useState } from 'react';
import { Habit } from '../types';
import { toLocalDateString } from '../utils/habitUtils';

interface HeatmapProps {
  habits: Habit[];
  selectedHabitId: string | null; // For filtering
}

export default function Heatmap({ habits, selectedHabitId }: HeatmapProps) {
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number; habitsList: string[] } | null>(null);

  // We will display the last 21 weeks (147 days) to fit nicely on screen
  const WEEKS_COUNT = 21;
  const DAYS_COUNT = WEEKS_COUNT * 7;

  // Build the matrix of days: 7 rows (Sunday to Saturday) and WEEKS_COUNT columns
  const heatmapData = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 is Sunday, 6 is Saturday
    
    // Find the Sunday of the week that started WEEKS_COUNT - 1 weeks ago
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (WEEKS_COUNT - 1) * 7 - dayOfWeek);
    
    const matrix: Date[][] = Array.from({ length: 7 }, () => []);
    
    for (let col = 0; col < WEEKS_COUNT; col++) {
      for (let row = 0; row < 7; row++) {
        const offset = col * 7 + row;
        const cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + offset);
        matrix[row].push(cellDate);
      }
    }
    
    return { matrix, startDate };
  }, [WEEKS_COUNT]);

  // Get active habits list
  const activeHabits = useMemo(() => {
    return habits.filter(h => h.isActive);
  }, [habits]);

  // Map YYYY-MM-DD to completed info
  const dateCompletesMap = useMemo(() => {
    const map: Record<string, { count: number; completedHabits: { name: string; color: string }[] }> = {};
    
    // Fill with empty details first
    const today = new Date();
    for (let i = 0; i < DAYS_COUNT + 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const str = toLocalDateString(d);
      map[str] = { count: 0, completedHabits: [] };
    }

    activeHabits.forEach(habit => {
      // If we are filtering for a specific habit, skip others
      if (selectedHabitId && habit.id !== selectedHabitId) return;

      habit.history.forEach(dateStr => {
        if (!map[dateStr]) {
          map[dateStr] = { count: 0, completedHabits: [] };
        }
        map[dateStr].count += 1;
        map[dateStr].completedHabits.push({ name: habit.name, color: habit.color });
      });
    });

    return map;
  }, [activeHabits, selectedHabitId]);

  // Get month labels at the top of the columns
  const monthLabels = useMemo(() => {
    const labels: { text: string; colIndex: number }[] = [];
    let lastMonth = -1;

    for (let col = 0; col < WEEKS_COUNT; col++) {
      // Look at the Wednesday (row=3) of each column to align label
      const d = heatmapData.matrix[3][col];
      const m = d.getMonth();
      if (m !== lastMonth) {
        lastMonth = m;
        const text = d.toLocaleDateString('en-US', { month: 'short' });
        labels.push({ text, colIndex: col });
      }
    }
    return labels;
  }, [heatmapData, WEEKS_COUNT]);

  // Determine background color intensity
  const getCellClassName = (dateStr: string, isFuture: boolean) => {
    if (isFuture) return 'bg-[#1e293b]/10 border border-dashed border-[#1e293b]/50 cursor-not-allowed';

    const info = dateCompletesMap[dateStr] || { count: 0, completedHabits: [] };
    const count = info.count;

    if (count === 0) return 'bg-[#1e293b] hover:bg-[#312e81]/30 border border-[#1e293b]/30';

    // If a single habit is selected, use that habit's color
    if (selectedHabitId) {
      const selectedHabit = activeHabits.find(h => h.id === selectedHabitId);
      const color = selectedHabit?.color || 'emerald';

      switch (color) {
        case 'blue':
          return 'bg-blue-500 hover:bg-blue-400 border border-slate-900/40 text-white shadow-xs';
        case 'violet':
          return 'bg-violet-500 hover:bg-violet-400 border border-slate-900/40 text-white shadow-xs';
        case 'emerald':
          return 'bg-emerald-500 hover:bg-emerald-400 border border-slate-900/40 text-white shadow-xs';
        case 'amber':
          return 'bg-amber-500 hover:bg-amber-400 border border-slate-900/40 text-white shadow-xs';
        case 'rose':
          return 'bg-rose-500 hover:bg-rose-450 border border-slate-900/40 text-white shadow-xs';
        default:
          return 'bg-indigo-500 hover:bg-indigo-400 border border-slate-900/40 text-white shadow-xs';
      }
    }

    // Default multi-habit density colors (Indigo/Navy/Slate scale)
    if (count === 1) return 'bg-[#312e81] hover:bg-[#312e81]/80 text-indigo-100 border border-[#020617]/50';
    if (count === 2) return 'bg-[#4338ca] hover:bg-[#4338ca]/80 text-indigo-100 border border-[#020617]/50';
    if (count === 3) return 'bg-[#4f46e5] hover:bg-[#4f46e5]/80 text-white border border-[#020617]/50';
    return 'bg-[#818cf8] hover:bg-[#818cf8]/80 text-[#020617] border border-[#020617]/50 shadow-xs';
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="relative bg-[#0f172a]/60 border border-[#1e293b] p-5 rounded-3xl shadow-xs" id="heatmap-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <div>
          <h3 className="font-semibold text-slate-100 tracking-tight" id="heatmap-title">
            {selectedHabitId ? 'Habit Check-in History' : 'Overall Performance Heatmap'}
          </h3>
          <p className="text-xs text-slate-400" id="heatmap-subtitle">
            {selectedHabitId ? 'Tracking target consistency over the last 5 months' : 'Visualizing combined completions over the last 5 months'}
          </p>
        </div>
        
        {/* Colors Legend */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 justify-end" id="heatmap-legend">
          <span>Less</span>
          <div className="w-3 h-3 rounded-xs bg-[#1e293b] border border-[#1e293b]/50"></div>
          <div className="w-3 h-3 rounded-xs bg-[#312e81]"></div>
          <div className="w-3 h-3 rounded-xs bg-[#4338ca]"></div>
          <div className="w-3 h-3 rounded-xs bg-[#4f46e5]"></div>
          <div className="w-3 h-3 rounded-xs bg-[#818cf8]"></div>
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2 -mx-5 px-5 scrollbar-thin select-none" id="heatmap-scrollable">
        <div className="min-w-[580px] flex flex-col pt-1">
          {/* Header Row: Month Labels */}
          <div className="flex mb-1 h-5 text-[10px] text-slate-400 font-medium font-mono" id="heatmap-header-months">
            <div className="w-8 mr-1 flex-shrink-0"></div> {/* Match margin row prefix */}
            <div className="relative flex-1 flex" style={{ width: `${WEEKS_COUNT * 15}px` }}>
              {monthLabels.map((lbl, idx) => (
                <div
                  key={idx}
                  className="absolute"
                  style={{ left: `${(lbl.colIndex / WEEKS_COUNT) * 100}%` }}
                >
                  {lbl.text}
                </div>
              ))}
            </div>
          </div>

          {/* Grid rows */}
          <div className="flex flex-col gap-[3px]" id="heatmap-grid-rows">
            {heatmapData.matrix.map((rowCells, rowIndex) => (
              <div key={rowIndex} className="flex items-center gap-[3px]" id={`heatmap-row-${rowIndex}`}>
                {/* Fixed day prefix */}
                <div className="w-8 text-[10px] text-slate-400 font-medium font-mono mr-1 select-none flex-shrink-0 text-left">
                  {rowIndex % 2 === 1 ? dayLabels[rowIndex] : ''}
                </div>

                {/* Calendar columns */}
                {rowCells.map((cellDate, colIndex) => {
                  const dateStr = toLocalDateString(cellDate);
                  const isFuture = cellDate > new Date();
                  const info = dateCompletesMap[dateStr] || { count: 0, completedHabits: [] };
                  
                  return (
                    <div
                      key={colIndex}
                      id={`cell-${dateStr}`}
                      className={`w-[14px] h-[14px] rounded-xs transition-all duration-150 relative cursor-pointer flex-shrink-0 ${getCellClassName(dateStr, isFuture)}`}
                      onMouseEnter={(e) => {
                        if (isFuture) return;
                        setHoveredDay({
                          date: cellDate.toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          }),
                          count: info.count,
                          habitsList: info.completedHabits.map(h => h.name),
                        });
                      }}
                      onMouseLeave={() => setHoveredDay(null)}
                    ></div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {hoveredDay && (
        <div
          className="absolute z-20 bg-slate-900 text-white text-xs p-3 rounded-lg shadow-lg max-w-xs transition-opacity duration-150 animate-fade-in border border-slate-800"
          style={{
            bottom: '70px',
            left: '20px',
          }}
          id="heatmap-tooltip"
        >
          <p className="font-semibold text-slate-300 font-mono text-[10px] uppercase tracking-wider mb-1">{hoveredDay.date}</p>
          <p className="font-medium text-[11px] mb-1.5 text-emerald-400">
            {hoveredDay.count} completion{hoveredDay.count !== 1 ? 's' : ''}
          </p>
          {hoveredDay.habitsList.length > 0 && (
            <div className="flex flex-col gap-1 border-t border-slate-800 pt-1.5 mt-1">
              {hoveredDay.habitsList.map((hName, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-[10px] text-slate-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0"></div>
                  <span className="truncate">{hName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
