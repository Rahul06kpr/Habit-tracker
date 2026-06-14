import { Habit } from '../types';

// Timezone-safe local date YYYY-MM-DD
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Get Sunday start date representing the calendar week of a date string
export function getWeekStartOfDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00'); // append time to prevent offset jump
  const day = date.getDay(); // 0 is Sunday, 6 is Saturday
  const sunday = new Date(date);
  sunday.setDate(date.getDate() - day);
  return toLocalDateString(sunday);
}

// Calculate streak for daily habit
export function calculateDailyStreak(history: string[]): number {
  if (!history || history.length === 0) return 0;
  
  const sorted = [...new Set(history)].sort((a, b) => b.localeCompare(a));
  const todayStr = toLocalDateString(new Date());
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toLocalDateString(yesterday);
  
  // If the latest completion is before yesterday, streak is broken
  const latestDate = sorted[0];
  if (latestDate !== todayStr && latestDate !== yesterdayStr) {
    return 0;
  }
  
  let currentStreak = 0;
  const currRefDate = latestDate === todayStr ? new Date() : yesterday;
  
  while (true) {
    const checkStr = toLocalDateString(currRefDate);
    if (sorted.includes(checkStr)) {
      currentStreak++;
      currRefDate.setDate(currRefDate.getDate() - 1);
    } else {
      break;
    }
  }
  
  return currentStreak;
}

// Calculate streak for weekly habit (on calendar-week basis)
export function calculateWeeklyStreak(history: string[]): number {
  if (!history || history.length === 0) return 0;
  
  // Convert history items to week-start identifier (Sunday)
  const weekStarts = [...new Set(history.map(d => getWeekStartOfDate(d)))];
  // Sort descending
  weekStarts.sort((a, b) => b.localeCompare(a));
  
  const currentWeekStart = getWeekStartOfDate(toLocalDateString(new Date()));
  
  const lastWeekDate = new Date(currentWeekStart + 'T00:00:00');
  lastWeekDate.setDate(lastWeekDate.getDate() - 7);
  const lastWeekStart = toLocalDateString(lastWeekDate);
  
  const latestWeek = weekStarts[0];
  if (latestWeek !== currentWeekStart && latestWeek !== lastWeekStart) {
    return 0;
  }
  
  let currentStreak = 0;
  const currRefDate = latestWeek === currentWeekStart 
    ? new Date(currentWeekStart + 'T00:00:00') 
    : lastWeekDate;
    
  while (true) {
    const checkStr = toLocalDateString(currRefDate);
    if (weekStarts.includes(checkStr)) {
      currentStreak++;
      currRefDate.setDate(currRefDate.getDate() - 7);
    } else {
      break;
    }
  }
  
  return currentStreak;
}

// Calculate overall habit metrics
export function calculateHabitStats(habit: Habit) {
  const currentStreak = habit.frequency === 'daily' 
    ? calculateDailyStreak(habit.history) 
    : calculateWeeklyStreak(habit.history);
    
  const maxStreak = Math.max(habit.maxStreak || 0, currentStreak);
  
  // Rolling 30 Days completions logic
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(now.getDate() - 30);
  const thirtyDaysAgoStr = toLocalDateString(thirtyDaysAgo);
  
  const completionsLast30Days = habit.history.filter(dateStr => dateStr >= thirtyDaysAgoStr).length;
  
  // Calculate expected completions in 30 days
  const createdDate = new Date(habit.createdAt + 'T00:00:00');
  const daysActive = Math.ceil((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)) || 1;
  const boundDays = Math.min(daysActive, 30);
  
  let expectedCompletions = boundDays;
  if (habit.frequency === 'weekly') {
    // Expected weekly is 1 per active 7-day period (minimum 1)
    expectedCompletions = Math.max(1, Math.ceil(boundDays / 7));
  }
  
  // consistency score for this habit
  const consistencyScore = expectedCompletions > 0 
    ? Math.min(100, Math.round((completionsLast30Days / expectedCompletions) * 100))
    : 100;
    
  return {
    currentStreak,
    maxStreak,
    completionsLast30Days,
    expectedCompletions,
    consistencyScore
  };
}

// Calculate the global system consistency score
export function calculateOverallConsistency(habits: Habit[]): number {
  const activeHabits = habits.filter(h => h.isActive);
  if (activeHabits.length === 0) return 100;
  
  let totalExpected = 0;
  let totalActual = 0;
  
  activeHabits.forEach(habit => {
    const { expectedCompletions, completionsLast30Days } = calculateHabitStats(habit);
    totalExpected += expectedCompletions;
    totalActual += completionsLast30Days;
  });
  
  if (totalExpected === 0) return 100;
  return Math.min(100, Math.round((totalActual / totalExpected) * 100));
}

// Get the last N dates for heatmaps
export function getLastNDays(n: number): string[] {
  const dates: string[] = [];
  const ref = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(ref);
    d.setDate(ref.getDate() - i);
    dates.push(toLocalDateString(d));
  }
  return dates;
}

// Group active habit completions by day
export function getDailyCompletionDensity(habits: Habit[], daysLimit: number = 365) {
  const dates = getLastNDays(daysLimit);
  const densityMap: Record<string, { count: number; total: number; percentage: number }> = {};
  
  const activeHabits = habits.filter(h => h.isActive);
  
  dates.forEach(dateStr => {
    let completedCount = 0;
    
    // For weekly, we consider it "due" on Sunday or active but we can focus daily checking
    // A clean grid density: How many active/due habits were completed on this date
    // Let's filter how many habits have this date in history
    activeHabits.forEach(habit => {
      if (habit.history.includes(dateStr)) {
        completedCount++;
      }
    });
    
    const activeCount = activeHabits.length || 1;
    densityMap[dateStr] = {
      count: completedCount,
      total: activeCount,
      percentage: activeCount > 0 ? (completedCount / activeCount) * 100 : 0
    };
  });
  
  return densityMap;
}
