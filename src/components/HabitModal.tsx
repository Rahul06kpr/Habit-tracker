import React, { useState, useEffect } from 'react';
import { Habit, Category, Frequency } from '../types';
import { X, Check, Bell, Info } from 'lucide-react';

interface HabitModalProps {
  isOpen: boolean;
  habitToEdit: Habit | null;
  onClose: () => void;
  onSave: (habitData: {
    id?: string;
    name: string;
    description?: string;
    frequency: Frequency;
    category: Category;
    color: string;
    reminderTime?: string;
  }) => void;
}

const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: 'fitness', label: 'Fitness', emoji: '⚡' },
  { value: 'health', label: 'Health', emoji: '❤️' },
  { value: 'mind', label: 'Mental Care', emoji: '🧠' },
  { value: 'work', label: 'Work & Tasks', emoji: '💼' },
  { value: 'creative', label: 'Creative', emoji: '🎨' },
  { value: 'routine', label: 'Routine', emoji: '✨' },
];

const COLORS = [
  { name: 'emerald', class: 'bg-emerald-500 ring-emerald-100 hover:ring-emerald-300' },
  { name: 'blue', class: 'bg-blue-500 ring-blue-100 hover:ring-blue-300' },
  { name: 'violet', class: 'bg-violet-500 ring-violet-100 hover:ring-violet-300' },
  { name: 'amber', class: 'bg-amber-500 ring-amber-100 hover:ring-amber-300' },
  { name: 'rose', class: 'bg-rose-500 ring-rose-100 hover:ring-rose-300' },
];

export default function HabitModal({ isOpen, habitToEdit, onClose, onSave }: HabitModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [category, setCategory] = useState<Category>('health');
  const [color, setColor] = useState('emerald');
  const [reminderTime, setReminderTime] = useState('');
  const [enableReminder, setEnableReminder] = useState(false);
  
  const [error, setError] = useState<string | null>(null);

  // Initialize form options
  useEffect(() => {
    if (habitToEdit) {
      setName(habitToEdit.name);
      setDescription(habitToEdit.description || '');
      setFrequency(habitToEdit.frequency);
      setCategory(habitToEdit.category);
      setColor(habitToEdit.color);
      
      if (habitToEdit.reminderTime) {
        setReminderTime(habitToEdit.reminderTime);
        setEnableReminder(true);
      } else {
        setReminderTime('');
        setEnableReminder(false);
      }
    } else {
      setName('');
      setDescription('');
      setFrequency('daily');
      setCategory('health');
      setColor('emerald');
      setReminderTime('08:00');
      setEnableReminder(false);
    }
    setError(null);
  }, [habitToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please provide a habit name.');
      return;
    }

    onSave({
      id: habitToEdit?.id,
      name: name.trim(),
      description: description.trim() || undefined,
      frequency,
      category,
      color,
      reminderTime: enableReminder && reminderTime ? reminderTime : undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f172a] rounded-3xl max-w-lg w-full border border-[#1e293b] p-6 shadow-2xl relative animate-scale-up" id="habit-modal-card">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 bg-slate-900 hover:bg-slate-800 rounded-full text-slate-400 hover:text-slate-205 border border-slate-850 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <h2 className="text-md font-bold text-white tracking-tight" id="modal-title">
            {habitToEdit ? 'Configure Habit Requirements' : 'Initiate New Habit'}
          </h2>
          <p className="text-xs text-slate-400">Specify requirements to begin measuring streaks and milestones</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" id="habit-config-form">
          {/* Name */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Habit Title*</label>
            <input
              type="text"
              placeholder="e.g., Read Physics, Afternoon Jogging, Deep Work"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              className="w-full px-4 py-2.5 text-xs border border-[#1e293b] rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-[#020617] text-slate-100 placeholder-slate-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Short Guideline / Goal (Optional)</label>
            <textarea
              placeholder="e.g., Carry out at least 20 minutes before afternoon tea daily."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={120}
              rows={2}
              className="w-full px-4 py-2.5 text-xs border border-[#1e293b] rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-[#020617] text-slate-100 placeholder-slate-500 resize-none"
            />
          </div>

          {/* Frequency & Categories side-by-side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Frequency Segmented Picker */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Target Cadence</label>
              <div className="flex bg-[#020617] p-1 rounded-xl border border-[#1e293b]">
                <button
                  type="button"
                  onClick={() => setFrequency('daily')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${frequency === 'daily' ? 'bg-[#1e293b] text-white shadow-xs' : 'text-slate-500 hover:text-slate-350'}`}
                >
                  Daily Target
                </button>
                <button
                  type="button"
                  onClick={() => setFrequency('weekly')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${frequency === 'weekly' ? 'bg-[#1e293b] text-white shadow-xs' : 'text-slate-500 hover:text-slate-355'}`}
                >
                  Weekly Target
                </button>
              </div>
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Life Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full px-3 py-2.5 text-xs border border-[#1e293b] rounded-xl outline-none bg-[#020617] text-slate-200 font-medium cursor-pointer"
              >
                {CATEGORIES.map((cat, idx) => (
                  <option key={idx} value={cat.value} className="bg-[#0f172a] text-slate-200">
                    {cat.emoji} {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Color theme selectors */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Visual Identity Accents</label>
            <div className="flex items-center gap-3" id="color-selectors">
              {COLORS.map((c, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setColor(c.name)}
                  className={`w-7 h-7 rounded-lg ${c.class} cursor-pointer transition-all active:scale-90 flex items-center justify-center ring-4 border-2 border-[#020617] ${color === c.name ? 'ring-[#1e293b]' : 'ring-transparent'}`}
                  title={c.name}
                >
                  {color === c.name && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              ))}
            </div>
          </div>

          {/* Alerts / Reminders toggle & hour picker */}
          <div className="p-3.5 bg-[#020617] border border-[#1e293b] rounded-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-400" />
                <div>
                  <span className="block text-[11px] font-bold text-slate-200">In-App Scheduled Reminders</span>
                  <span className="block text-[9px] text-slate-500">Trigger standard toast alerts at specific hours</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableReminder}
                onChange={(e) => setEnableReminder(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded bg-[#020617] outline-none cursor-pointer"
              />
            </div>

            {enableReminder && (
              <div className="mt-3.5 flex items-center gap-2 border-t border-[#1e293b]/70 pt-3 animate-fade-in">
                <span className="text-[10px] text-slate-400 font-medium">Hourly reminder alert:</span>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-2 py-1 text-xs border border-[#1e293b] rounded-lg outline-none focus:border-indigo-500 bg-[#0f172a] text-slate-200 font-mono"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="text-[10px] text-rose-450 font-bold bg-rose-500/10 p-2.5 rounded-lg border border-rose-550/20 flex items-center gap-1.5 animate-fade-in">
              <Info className="w-3.5 h-3.5" />
              {error}
            </div>
          )}

          {/* Action buttons footer */}
          <div className="flex items-center gap-2 border-t border-[#1e293b] pt-4 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-200 bg-[#020617] hover:bg-[#1e293b]/50 border border-[#1e293b] rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-750 border border-indigo-500/20 rounded-xl transition-all cursor-pointer shadow-sm text-center"
            >
              {habitToEdit ? 'Save Changes' : 'Initialize Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
