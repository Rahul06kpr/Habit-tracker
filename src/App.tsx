import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Habit, Friend, InAppNotification } from './types';
import {
  toLocalDateString,
  calculateOverallConsistency,
  calculateDailyStreak,
  calculateWeeklyStreak
} from './utils/habitUtils';
import {
  getDefaultHabits,
  getDefaultFriends,
  getDefaultNotifications
} from './data/mockTemplates';

// Component imports
import Heatmap from './components/Heatmap';
import Analytics from './components/Analytics';
import SocialHub from './components/SocialHub';
import HabitCard from './components/HabitCard';
import HabitModal from './components/HabitModal';
import NotificationCenter from './components/NotificationCenter';

// Import Icons
import {
  CheckCircle,
  Plus,
  Flame,
  Layout,
  Search,
  SlidersHorizontal,
  FolderOpen,
  CalendarDays,
  Sparkles,
  Award,
  Users,
  Bell,
  X,
  Target
} from 'lucide-react';

interface Toast {
  id: string;
  title: string;
  message: string;
  type: 'reminder' | 'social' | 'achievement';
}

export default function App() {
  // --- Lifecycles & Persistence States ---
  const [habits, setHabits] = useState<Habit[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  
  // App Config States
  const [initialized, setInitialized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCadence, setActiveCadence] = useState<'all' | 'daily' | 'weekly'>('all');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);

  // Dialog / Modal States
  const [isHabitModalOpen, setIsHabitModalOpen] = useState(false);
  const [habitToEdit, setHabitToEdit] = useState<Habit | null>(null);

  // Floating Toast alert state
  const [activeToast, setActiveToast] = useState<Toast | null>(null);

  // --- Load Local Storage State ---
  useEffect(() => {
    try {
      const storedHabits = localStorage.getItem('habitX_habits');
      const storedFriends = localStorage.getItem('habitX_friends');
      const storedNotifications = localStorage.getItem('habitX_notifications');

      if (storedHabits) {
        setHabits(JSON.parse(storedHabits));
      } else {
        const defaults = getDefaultHabits();
        setHabits(defaults);
        localStorage.setItem('habitX_habits', JSON.stringify(defaults));
      }

      if (storedFriends) {
        setFriends(JSON.parse(storedFriends));
      } else {
        const defaults = getDefaultFriends();
        setFriends(defaults);
        localStorage.setItem('habitX_friends', JSON.stringify(defaults));
      }

      if (storedNotifications) {
        setNotifications(JSON.parse(storedNotifications));
      } else {
        const defaults = getDefaultNotifications();
        setNotifications(defaults);
        localStorage.setItem('habitX_notifications', JSON.stringify(defaults));
      }
    } catch (e) {
      console.error('Failed reading localStorage configuration', e);
    } finally {
      setInitialized(true);
    }
  }, []);

  // --- Save helpers ---
  const saveHabits = (updated: Habit[]) => {
    setHabits(updated);
    localStorage.setItem('habitX_habits', JSON.stringify(updated));
  };

  const saveFriends = (updated: Friend[]) => {
    setFriends(updated);
    localStorage.setItem('habitX_friends', JSON.stringify(updated));
  };

  const saveNotifications = (updated: InAppNotification[]) => {
    setNotifications(updated);
    localStorage.setItem('habitX_notifications', JSON.stringify(updated));
  };

  // --- Send local Toast banner and add notification log ---
  const triggerFeedback = (title: string, message: string, type: 'reminder' | 'social' | 'achievement') => {
    // 1. Trigger micro float Toast
    const id = `toast_${Date.now()}`;
    setActiveToast({ id, title, message, type });
    
    // Clear toast automatically
    setTimeout(() => {
      setActiveToast((current) => (current?.id === id ? null : current));
    }, 4500);

    // 2. Add to Notifications Log
    const newLog: InAppNotification = {
      id: `n_log_${Date.now()}`,
      title,
      message,
      timestamp: 'Just now',
      type,
      read: false
    };
    saveNotifications([newLog, ...notifications]);
  };

  // --- Periodic friend activity simulations ---
  // Periodically checks off mock friend actions to make the community board feel responsive and alive!
  useEffect(() => {
    if (!initialized) return;

    const interval = setInterval(() => {
      // 20% chance of random friend action
      if (Math.random() < 0.25 && friends.length > 0) {
        const randomIndex = Math.floor(Math.random() * friends.length);
        const randFriend = friends[randomIndex];
        
        // Pick one of their active streaks to complete
        if (randFriend.activeStreaks.length > 0) {
          const randStreakIdx = Math.floor(Math.random() * randFriend.activeStreaks.length);
          const streakObj = randFriend.activeStreaks[randStreakIdx];
          
          // Increment their streak slightly
          const updatedStreaks = randFriend.activeStreaks.map((s, idx) => 
            idx === randStreakIdx ? { ...s, streak: s.streak + 1 } : s
          );

          // Update friend details on dashboard
          const updatedFriends = friends.map((f, idx) => {
            if (idx === randomIndex) {
              return {
                ...f,
                consistencyScore: Math.min(100, f.consistencyScore + 1),
                lastActive: 'Just now',
                activeStreaks: updatedStreaks
              };
            }
            return f;
          });

          saveFriends(updatedFriends);

          // Trigger social feedback banner for user!
          triggerFeedback(
            `Activity from ${randFriend.name}! 👋`,
            `Your accountability buddy checked off "${streakObj.name}" today. They are now on a ${streakObj.streak + 1}-day streak!`,
            'social'
          );
        }
      }
    }, 45000); // every 45 secs

    return () => clearInterval(interval);
  }, [initialized, friends, notifications]);

  // --- Toggle Complete habit ---
  const handleToggleComplete = (id: string) => {
    const todayStr = toLocalDateString(new Date());
    const updated = habits.map((h) => {
      if (h.id !== id) return h;

      const isCompleted = h.history.includes(todayStr);
      let newHistory = [...h.history];

      if (isCompleted) {
        // Uncheck
        newHistory = newHistory.filter((d) => d !== todayStr);
        
        const currentStreak = h.frequency === 'daily' 
          ? calculateDailyStreak(newHistory) 
          : calculateWeeklyStreak(newHistory);

        triggerFeedback(
          'Target Unchecked ↩️',
          `Removed completion registry for "${h.name}".`,
          'reminder'
        );

        return {
          ...h,
          history: newHistory,
          streak: currentStreak
        };
      } else {
        // Check off
        newHistory.push(todayStr);
        
        const currentStreak = h.frequency === 'daily' 
          ? calculateDailyStreak(newHistory) 
          : calculateWeeklyStreak(newHistory);
          
        const maxStreak = Math.max(h.maxStreak || 0, currentStreak);

        // Fun notification sounds/milestones triggers
        if (currentStreak > 0 && currentStreak % 5 === 0) {
          triggerFeedback(
            'Milestone Achieved! 🏆',
            `Outstanding! Your habit "${h.name}" reached an unbroken streak of ${currentStreak} days!`,
            'achievement'
          );
        } else {
          triggerFeedback(
            'Streak Maintained! 🔥',
            `You completed "${h.name}" today! Keep your streaks alive.`,
            'achievement'
          );
        }

        return {
          ...h,
          history: newHistory,
          streak: currentStreak,
          maxStreak
        };
      }
    });

    saveHabits(updated);
  };

  // --- Add/Edit Habit save trigger ---
  const handleSaveHabit = (habitInput: {
    id?: string;
    name: string;
    description?: string;
    frequency: 'daily' | 'weekly';
    category: any;
    color: string;
    reminderTime?: string;
  }) => {
    if (habitInput.id) {
      // Edit mode
      const updated = habits.map((h) => {
        if (h.id !== habitInput.id) return h;
        
        // Recalculate streak in case frequency swapped
        const currentStreak = habitInput.frequency === 'daily'
          ? calculateDailyStreak(h.history)
          : calculateWeeklyStreak(h.history);

        return {
          ...h,
          name: habitInput.name,
          description: habitInput.description,
          frequency: habitInput.frequency,
          category: habitInput.category,
          color: habitInput.color,
          reminderTime: habitInput.reminderTime,
          streak: currentStreak,
          maxStreak: Math.max(h.maxStreak, currentStreak)
        };
      });

      saveHabits(updated);
      triggerFeedback('Habit Updated! ✏️', `We successfully updated targets for "${habitInput.name}".`, 'reminder');
    } else {
      // Create Mode
      const newHabit: Habit = {
        id: `h_${Date.now()}`,
        name: habitInput.name,
        description: habitInput.description,
        frequency: habitInput.frequency,
        category: habitInput.category,
        color: habitInput.color,
        reminderTime: habitInput.reminderTime,
        createdAt: toLocalDateString(new Date()),
        history: [],
        streak: 0,
        maxStreak: 0,
        isActive: true
      };

      saveHabits([...habits, newHabit]);
      triggerFeedback('Success! Goal Created 🎯', `Your new habit target "${habitInput.name}" is now live.`, 'achievement');
    }

    setIsHabitModalOpen(false);
    setHabitToEdit(null);
  };

  // --- Deletion habit trigger ---
  const handleDeleteHabit = (id: string) => {
    const target = habits.find(h => h.id === id);
    const updated = habits.filter((h) => h.id !== id);
    saveHabits(updated);
    
    // Clear heatmap selection if we deleted the selected one
    if (selectedHabitId === id) {
      setSelectedHabitId(null);
    }

    if (target) {
      triggerFeedback('Habit Archived 🗑️', `Permanently removed "${target.name}" and history arrays.`, 'reminder');
    }
  };

  // --- Notification Interactions ---
  const handleMarkLogRead = (id: string) => {
    const updated = notifications.map(n => n.id === id ? { ...n, read: true } : n);
    saveNotifications(updated);
  };

  const handleClearNotifications = () => {
    saveNotifications([]);
  };

  // --- Social interactions ---
  const handleAddSocialFriend = (f: Friend) => {
    saveFriends([f, ...friends]);
  };

  // --- Filtering calculations ---
  const filteredHabits = useMemo(() => {
    return habits.filter(h => {
      const matchSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (h.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchCadence = activeCadence === 'all' || h.frequency === activeCadence;
      const matchCategory = activeCategory === 'all' || h.category === activeCategory;
      return matchSearch && matchCadence && matchCategory;
    });
  }, [habits, searchQuery, activeCadence, activeCategory]);

  const globalConsistency = useMemo(() => {
    return calculateOverallConsistency(habits);
  }, [habits]);

  const totalStreakSum = useMemo(() => {
    return habits.filter(h => h.isActive).reduce((acc, curr) => acc + curr.streak, 0);
  }, [habits]);

  return (
    <div className="bg-[#020617] min-h-screen text-slate-100 font-sans antialiased pb-12" id="app-viewport">
      {/* --- FLOATING TOAST BANNER --- */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="fixed top-5 right-5 z-50 bg-[#0f172a]/95 text-white rounded-2xl p-4 shadow-2xl max-w-sm w-full border border-slate-800 flex items-start gap-3"
            id="floating-toast"
          >
            <div className="mt-0.5 p-1.5 bg-slate-800 rounded-lg flex-shrink-0 animate-pulse text-center text-xs">
              {activeToast.type === 'achievement' ? '🏆' : activeToast.type === 'social' ? '✨' : '🔔'}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-black tracking-tight text-white">{activeToast.title}</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{activeToast.message}</p>
            </div>
            <button
              onClick={() => setActiveToast(null)}
              className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-all cursor-pointer flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- DASHBOARD HEADER PANEL --- */}
      <header className="sticky top-0 bg-[#020617]/80 backdrop-blur-md border-b border-[#1e293b] z-30" id="global-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/10 flex-shrink-0">
              <Target className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-black text-white tracking-tight" id="app-brand-name">
                Habit Pulse<span className="text-indigo-500">.</span>
              </h1>
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider font-mono">Consistency Engine</span>
            </div>
          </div>

          {/* Right Action Stack */}
          <div className="flex items-center gap-3">
            {/* Global Streak Badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900/60 border border-slate-800 rounded-xl">
              <Flame className="w-4 h-4 text-emerald-400 fill-emerald-500/20 animate-bounce" />
              <div>
                <span className="block text-[8px] text-slate-500 font-bold uppercase leading-none">Global Streak</span>
                <span className="text-xs font-extrabold text-emerald-400 leading-none">{totalStreakSum} days</span>
              </div>
            </div>

            {/* In-App Inbox */}
            <NotificationCenter
              notifications={notifications}
              onMarkRead={handleMarkLogRead}
              onClearAll={handleClearNotifications}
              onSendFeedback={triggerFeedback}
            />

            {/* Profile Avatar & Rating Info */}
            <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"
                alt="Account Holder Avatar"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full border border-slate-700"
              />
              <div className="hidden md:block">
                <span className="block text-[10px] text-emerald-400 font-extrabold leading-none uppercase">Consistency</span>
                <span className="text-xs font-black text-slate-200 leading-none">{globalConsistency}% index</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* --- DASHBOARD WRAPPER --- */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6" id="dashboard-main-area">
        {/* Banner Message */}
        <section className="bg-slate-900/40 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden mb-6 shadow-sm border border-[#1e293b] flex flex-col md:flex-row md:items-center justify-between gap-6" id="banner-section">
          {/* Decorative backdrop shapes */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-radial from-indigo-500/10 to-transparent rounded-full -translate-y-20 translate-x-20 pointer-events-none"></div>

          <div className="relative">
            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2.5 py-1 rounded-md uppercase tracking-wider font-mono">
              ★ Active Tracker Platform
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-2.5">
              Empower Consistency, Solidify Streaks.
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
              Maintain daily disciplines to watch your calendar density expand. Generate invite codes to keep friends accountable or compete on consistency metrics.
            </p>
          </div>

          <div className="flex-shrink-0 relative">
            <button
              onClick={() => {
                setHabitToEdit(null);
                setIsHabitModalOpen(true);
              }}
              className="px-5 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl text-xs font-bold transition-all hover:shadow-lg hover:shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer w-full md:w-auto"
              id="cta-create-habit"
            >
              <Plus className="w-4 h-4" />
              New Habit Goal
            </button>
          </div>
        </section>

        {/* --- DUAL LAYER LAYOUT --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start" id="dashboard-layout-body">
          {/* LEFT CHANNELS (2 cols) */}
          <div className="lg:col-span-2 space-y-6" id="left-column">
            {/* 1. Heatmap Container */}
            <Heatmap
              habits={habits}
              selectedHabitId={selectedHabitId}
            />

            {/* 2. Habits control strips & grid */}
            <div className="bg-[#0f172a]/60 border border-[#1e293b] rounded-3xl p-6 shadow-xs" id="habits-section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between md:gap-4 gap-2 mb-6 border-b border-[#1e293b] pb-4">
                <div>
                  <h2 className="font-bold text-slate-100 tracking-tight text-md">Daily & Weekly Discipline</h2>
                  <p className="text-xs text-slate-400">Filter categories and search active targets</p>
                </div>

                {/* Filter specific heatmap picker */}
                {habits.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Focus Heatmap:</span>
                    <select
                      value={selectedHabitId || ''}
                      onChange={(e) => setSelectedHabitId(e.target.value || null)}
                      className="px-2.5 py-1.5 border border-[#1e293b] rounded-lg text-[10px] font-bold text-slate-200 bg-[#020617] outline-none select-none max-w-[150px] truncate"
                    >
                      <option value="">🍀 View Combined</option>
                      {habits.filter(h => h.isActive).map(h => (
                        <option key={h.id} value={h.id}>🎯 {h.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Filtering layout Row */}
              <div className="flex flex-col md:flex-row gap-3 mb-6" id="filters-strip">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search habits or categories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#020617] border border-[#1e293b] rounded-2xl text-xs outline-none focus:ring-1 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder-slate-500 text-slate-200 transition-all font-medium"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-3.5 flex items-center text-slate-400 hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filters segmented lists */}
                <div className="flex flex-wrap gap-2 items-center" id="filter-buttons-box">
                  {/* Cadence picker */}
                  <div className="flex bg-[#020617] p-1 rounded-xl border border-[#1e293b]">
                    {(['all', 'daily', 'weekly'] as const).map((cad) => (
                      <button
                        key={cad}
                        onClick={() => setActiveCadence(cad)}
                        className={`px-3 py-1 text-xs font-bold capitalize rounded-lg transition-all cursor-pointer ${activeCadence === cad ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/20 shadow-xs' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        {cad}
                      </button>
                    ))}
                  </div>

                  {/* Select Category */}
                  <select
                    value={activeCategory}
                    onChange={(e) => setActiveCategory(e.target.value)}
                    className="px-3 py-2 border border-[#1e293b] rounded-xl text-xs font-bold text-slate-200 bg-[#020617] outline-none select-none max-w-[130px]"
                  >
                    <option value="all">📁 All Categories</option>
                    <option value="fitness">⚡ Fitness</option>
                    <option value="health">❤️ Health</option>
                    <option value="mind">🧠 Mind</option>
                    <option value="work">💼 Work</option>
                    <option value="creative">🎨 Creative</option>
                    <option value="routine font-sans">✨ Routine</option>
                  </select>
                </div>
              </div>

              {/* Dynamic habits grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="habits-cards-grid">
                {filteredHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    onToggleComplete={handleToggleComplete}
                    onEdit={(h) => {
                      setHabitToEdit(h);
                      setIsHabitModalOpen(true);
                    }}
                    onDelete={handleDeleteHabit}
                  />
                ))}

                {filteredHabits.length === 0 && (
                  <div className="col-span-full border border-dashed border-[#1e293b] p-12 text-center rounded-2xl bg-[#020617]/40" id="habits-empty-panel">
                    <FolderOpen className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    <h3 className="font-bold text-slate-300 text-sm">No matching habit targets</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Adjust your queries or categories filters, or tap "New Habit Goal" to compile a fresh discipline.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT CHANNELS (1 col) */}
          <div className="space-y-6" id="right-column">
            {/* 1. Circular gauge & charts */}
            <Analytics habits={habits} />

            {/* 2. Social Accountability Core */}
            <SocialHub
              habits={habits}
              friends={friends}
              onAddFriend={handleAddSocialFriend}
              onSendFeedback={triggerFeedback}
            />
          </div>
        </div>
      </main>

      {/* --- FORM CONFIGURATION MODAL --- */}
      <HabitModal
        isOpen={isHabitModalOpen}
        habitToEdit={habitToEdit}
        onClose={() => {
          setIsHabitModalOpen(false);
          setHabitToEdit(null);
        }}
        onSave={handleSaveHabit}
      />
    </div>
  );
}
