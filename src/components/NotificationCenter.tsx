import React, { useState } from 'react';
import { InAppNotification } from '../types';
import { Bell, BellOff, CheckCircle2, Trash2, Milestone, Sparkles, User, Info, X } from 'lucide-react';

interface NotificationCenterProps {
  notifications: InAppNotification[];
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
  onSendFeedback: (title: string, message: string, type: 'reminder' | 'social' | 'achievement') => void;
}

export default function NotificationCenter({ notifications, onMarkRead, onClearAll, onSendFeedback }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' ? Notification.permission || 'default' : 'default'
  );

  const unreadCount = notifications.filter(n => !n.read).length;

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onSendFeedback('Not Supported ⚠️', 'Desktop push notifications are not supported in this browser version.', 'reminder');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setBrowserPermission(permission);
      
      if (permission === 'granted') {
        onSendFeedback('Notifications Active! 🔔', 'Native desktop alerts have been successfully authorized.', 'achievement');
        new Notification('Habit Tracker Streaks Active!', {
          body: 'We will send scheduled reminders directly to your taskbar!',
          icon: '/favicon.ico'
        });
      } else {
        onSendFeedback('Permissions Blocked ⚠️', 'Authorized notifications were blocked. Check site configuration overlay to unlock.', 'reminder');
      }
    } catch (e) {
      console.error("Error asking for notifications permission", e);
    }
  };

  const handleTestDesktopNotification = () => {
    if (browserPermission === 'granted') {
      new Notification('⚡ Habit Reminder!', {
        body: 'Morning Meditation is due at 07:30. Spend 10 minutes to clear your focus!',
        requireInteraction: false
      });
    } else {
      requestBrowserPermission();
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'achievement':
        return <Milestone className="w-4 h-4 text-amber-500" />;
      case 'social':
        return <Sparkles className="w-4 h-4 text-indigo-500" />;
      default:
        return <Bell className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="relative" id="notification-center-menu">
      {/* Launch Badge */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-xl border border-[#1e293b] hover:border-slate-800 bg-[#020617]/50 hover:bg-[#020617] transition-all cursor-pointer"
        title="View reminders and alerts"
        id="notification-trigger"
      >
        <Bell className="w-5 h-5 text-slate-300" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-500 text-white font-extrabold text-[10px] rounded-full border-2 border-[#020617] flex items-center justify-center animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          {/* Transparent Backdrop to dismiss panel */}
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)}></div>

          {/* Floating Dropdown Content */}
          <div className="absolute right-0 mt-2 w-80 bg-[#0f172a] border border-[#1e293b] rounded-2xl shadow-xl z-40 p-4 animate-scale-up" id="notification-panel">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-3.5 mb-3">
              <div>
                <h3 className="font-bold text-xs text-white">Inbox & Reminders</h3>
                <p className="text-[10px] text-slate-500">Total {notifications.length} alerts present</p>
              </div>

              {notifications.length > 0 && (
                <button
                  onClick={onClearAll}
                  className="p-1 px-2 hover:bg-rose-500/10 text-[10px] text-rose-450 rounded-lg flex items-center gap-1 transition-all cursor-pointer font-bold border border-transparent hover:border-rose-500/20"
                >
                  <Trash2 className="w-3	h-3" />
                  Clear All
                </button>
              )}
            </div>

            {/* Notification items */}
            <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-0.5" id="notification-list-container">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => onMarkRead(n.id)}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    n.read
                      ? 'bg-[#020617]/40 border-[#1e293b]/50 opacity-60'
                      : 'bg-indigo-950/20 border-indigo-500/30'
                  }`}
                >
                  <div className="mt-0.5 p-1.5 bg-[#020617] border border-[#1e293b] rounded-lg flex-shrink-0">
                    {getIcon(n.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h5 className={`text-[11px] leading-tight text-slate-200 ${n.read ? 'font-medium' : 'font-extrabold'}`}>
                      {n.title}
                    </h5>
                    <p className="text-[10px] text-slate-400 mt-0.5 leading-snug line-clamp-2">{n.message}</p>
                    <span className="block text-[8px] text-slate-500 mt-1 font-mono">{n.timestamp}</span>
                  </div>
                </div>
              ))}

              {notifications.length === 0 && (
                <div className="py-6 text-center text-slate-500" id="notification-empty-state">
                  <BellOff className="w-8 h-8 text-slate-600 mx-auto mb-1.5" />
                  <p className="text-[11px]">No alerts or reminders in inbox</p>
                </div>
              )}
            </div>

            {/* Browser permission integration tool */}
            <div className="border-t border-[#1e293b] mt-3.5 pt-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">Desktop Alerts Status:</span>
                {browserPermission === 'granted' ? (
                  <span className="text-[9px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md font-bold uppercase tracking-wider">Authorized</span>
                ) : browserPermission === 'denied' ? (
                  <span className="text-[9px] px-2 py-0.5 bg-rose-500/10 text-rose-450 border border-rose-500/20 rounded-md font-bold uppercase tracking-wider">Blocked</span>
                ) : (
                  <span className="text-[9px] px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md font-bold uppercase tracking-wider">Disabled</span>
                )}
              </div>

              {browserPermission === 'granted' ? (
                <button
                  onClick={handleTestDesktopNotification}
                  className="w-full py-1.5 bg-indigo-650 hover:bg-indigo-605 text-white rounded-lg text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border border-indigo-500/20"
                >
                  🚨 Test Browser Alert!
                </button>
              ) : (
                <button
                  onClick={requestBrowserPermission}
                  className="w-full py-1.5 bg-indigo-650 hover:bg-indigo-605 text-white rounded-lg text-[10px] font-bold transition-all active:scale-95 cursor-pointer text-center border border-indigo-500/20"
                >
                  🔔 Authorize Browser Alerts
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
