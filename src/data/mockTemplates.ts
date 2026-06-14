import { Habit, Friend, InAppNotification } from '../types';
import { toLocalDateString } from '../utils/habitUtils';

// Generates an array of completed YYYY-MM-DD date strings over the past N days based on compliance
export function generateHistoricDays(complianceRate: number, totalDays: number, activeStreakDays: number): string[] {
  const history: string[] = [];
  const today = new Date();
  
  // 1. Force the active streak completions up to today or yesterday
  for (let s = 0; s < activeStreakDays; s++) {
    const d = new Date(today);
    d.setDate(today.getDate() - s);
    history.push(toLocalDateString(d));
  }
  
  // 2. Populate older history with compliance weight
  const startDay = activeStreakDays;
  for (let i = startDay; i < totalDays; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = toLocalDateString(d);
    
    // Add randomness based on compliance
    const seed = Math.sin(i) * 10000;
    const pseudoRandom = seed - Math.floor(seed);
    if (pseudoRandom < complianceRate) {
      history.push(dateStr);
    }
  }
  
  return history;
}

export function getDefaultHabits(): Habit[] {
  const today = toLocalDateString(new Date());
  const twoMonthsAgo = new Date();
  twoMonthsAgo.setDate(twoMonthsAgo.getDate() - 60);
  const startISO = toLocalDateString(twoMonthsAgo);

  return [
    {
      id: 'h1',
      name: 'Drink 3L Water',
      description: 'Stay hydrated through the day to boost energy and mental clarity.',
      frequency: 'daily',
      category: 'health',
      color: 'blue',
      createdAt: startISO,
      reminderTime: '09:00',
      history: generateHistoricDays(0.88, 60, 15), // 15-day streak
      streak: 15,
      maxStreak: 22,
      isActive: true,
    },
    {
      id: 'h2',
      name: 'Morning Meditation',
      description: '10 minutes of mindfulness breathing using Headspace/Calm.',
      frequency: 'daily',
      category: 'mind',
      color: 'violet',
      createdAt: startISO,
      reminderTime: '07:30',
      history: generateHistoricDays(0.75, 60, 6), // 6-day streak
      streak: 6,
      maxStreak: 12,
      isActive: true,
    },
    {
      id: 'h3',
      name: 'Gym Workout',
      description: 'Strengthening and cardio training (Push-Pull-Legs routine).',
      frequency: 'weekly',
      category: 'fitness',
      color: 'emerald',
      createdAt: startISO,
      reminderTime: '18:00',
      // Check off past sundays to show structured weekly streak
      history: (() => {
        const hist: string[] = [];
        const today = new Date();
        // Today's week workout
        hist.push(toLocalDateString(today));
        // Previous 7 weeks (once per week on Wed/Fri)
        for (let w = 1; w < 8; w++) {
          const workoutDay = new Date(today);
          workoutDay.setDate(today.getDate() - (w * 7) - 2); // go back w weeks, offset 2 days
          hist.push(toLocalDateString(workoutDay));
        }
        return hist;
      })(),
      streak: 8,
      maxStreak: 8,
      isActive: true,
    },
    {
      id: 'h4',
      name: 'Read 15 Pages',
      description: 'Read a book on physical/digital medium for personal development.',
      frequency: 'daily',
      category: 'creative',
      color: 'amber',
      createdAt: startISO,
      reminderTime: '21:30',
      history: generateHistoricDays(0.68, 60, 0), // Broken streak (last completed 3 days ago)
      streak: 0,
      maxStreak: 11,
      isActive: true,
    },
    {
      id: 'h5',
      name: 'Review Code & Work Tasks',
      description: 'Clear drafts, review commits, compile goals for the next day.',
      frequency: 'daily',
      category: 'work',
      color: 'rose',
      createdAt: startISO,
      reminderTime: '17:15',
      history: generateHistoricDays(0.81, 60, 4), // 4-day streak
      streak: 4,
      maxStreak: 15,
      isActive: true,
    }
  ];
}

export function getDefaultFriends(): Friend[] {
  return [
    {
      id: 'f1',
      name: 'Sarah Connor',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      consistencyScore: 94,
      lastActive: '3 mins ago',
      activeStreaks: [
        { name: 'Morning Cardio', streak: 18 },
        { name: 'Meal Prep', streak: 12 }
      ],
      history: {
        'Morning Cardio': generateHistoricDays(0.95, 60, 18),
        'Meal Prep': generateHistoricDays(0.85, 60, 12)
      }
    },
    {
      id: 'f2',
      name: 'Alex Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      consistencyScore: 88,
      lastActive: '45 mins ago',
      activeStreaks: [
        { name: 'LeetCode Challenge', streak: 23 },
        { name: 'Hydrate 2L', streak: 8 }
      ],
      history: {
        'LeetCode Challenge': generateHistoricDays(0.90, 60, 23),
        'Hydrate 2L': generateHistoricDays(0.82, 60, 8)
      }
    },
    {
      id: 'f3',
      name: 'Emma Watson',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      consistencyScore: 76,
      lastActive: '2 hours ago',
      activeStreaks: [
        { name: 'Mindful Yoga', streak: 5 },
        { name: 'Journaling', streak: 0 }
      ],
      history: {
        'Mindful Yoga': generateHistoricDays(0.72, 60, 5),
        'Journaling': generateHistoricDays(0.60, 60, 0)
      }
    }
  ];
}

export function getDefaultNotifications(): InAppNotification[] {
  return [
    {
      id: 'n1',
      title: 'Streak Milestone! 🏅',
      message: 'Your habit "Drink 3L Water" reached 15 days in a row! You are in the top 5% of hydrated trackers.',
      timestamp: '15m ago',
      type: 'achievement',
      read: false,
    },
    {
      id: 'n2',
      title: 'Sarah applauded you! 👏',
      message: 'Sarah Connor cheered your Meditation streak. Keep going!',
      timestamp: '1h ago',
      type: 'social',
      read: false,
    },
    {
      id: 'n3',
      title: 'Don\'t break your streak! ⏳',
      message: 'Morning Meditation (07:30) is due soon. Open your mind for 10 minutes.',
      timestamp: '3h ago',
      type: 'reminder',
      read: true,
    }
  ];
}
