export type Frequency = 'daily' | 'weekly';

export type Category = 'fitness' | 'health' | 'mind' | 'work' | 'creative' | 'routine';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  frequency: Frequency;
  category: Category;
  color: string; // Tailwind tint e.g., 'emerald', 'blue', 'orange', 'violet'
  createdAt: string; // ISO date string YYYY-MM-DD
  reminderTime?: string; // HH:MM
  history: string[]; // List of YYYY-MM-DD dates completed
  streak: number; // Current streak in days
  maxStreak: number; // Highest historical streak
  isActive: boolean;
}

export interface Friend {
  id: string;
  name: string;
  avatarUrl: string;
  consistencyScore: number;
  lastActive: string; // 'Just now' or relative time
  activeStreaks: { name: string; streak: number }[];
  history: Record<string, string[]>; // habitName -> list of YYYY-MM-DD
}

export interface InAppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string; // '10m ago', etc.
  type: 'reminder' | 'social' | 'achievement';
  read: boolean;
}
