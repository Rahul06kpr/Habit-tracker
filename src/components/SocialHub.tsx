import React, { useState, useMemo } from 'react';
import { Habit, Friend } from '../types';
import { Share2, Clipboard, Users, Zap, Heart, Check, ArrowRight, CornerDownLeft, Sparkles, UserCheck, ShieldAlert, Eye, X } from 'lucide-react';
import { calculateOverallConsistency } from '../utils/habitUtils';

interface SocialHubProps {
  habits: Habit[];
  friends: Friend[];
  onAddFriend: (friend: Friend) => void;
  onSendFeedback: (title: string, message: string, type: 'reminder' | 'social' | 'achievement') => void;
}

export default function SocialHub({ habits, friends, onAddFriend, onSendFeedback }: SocialHubProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [friendError, setFriendError] = useState<string | null>(null);
  const [successImport, setSuccessImport] = useState(false);
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'share'>('leaderboard');
  
  // Friend Inspection modal state
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [actionSuccess, setActionSuccess] = useState<{ id: string; type: 'cheer' | 'nudge' } | null>(null);

  const overallConsistency = useMemo(() => {
    return calculateOverallConsistency(habits);
  }, [habits]);

  const activeHabits = useMemo(() => {
    return habits.filter(h => h.isActive);
  }, [habits]);

  // Generate shareable textual report
  const shareText = useMemo(() => {
    const formattedDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const bestStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak)) : 0;
    
    let text = `🔥 MY HABIT REPORT (${formattedDate}) 🔥\n`;
    text += `📈 Overall Consistency Score: ${overallConsistency}%\n`;
    text += `⚡ Current Best Streak: ${bestStreak} days\n\n`;
    text += `Active habits I'm crushing:\n`;
    
    activeHabits.slice(0, 3).forEach(h => {
      text += `• ${h.name} (${h.streak}-day streak)\n`;
    });
    
    text += `\nTrack consistency with me on the accountability board!`;
    return text;
  }, [habits, overallConsistency, activeHabits]);

  // Generate base64 share code
  const shareCode = useMemo(() => {
    const payload = {
      n: 'My Habit Board',
      c: overallConsistency,
      h: habits.map(h => ({
        n: h.name,
        f: h.frequency === 'daily' ? 'd' : 'w',
        c: h.category,
        s: h.streak,
        m: h.maxStreak,
        hi: h.history.slice(-15) // past 15 completions for state compression
      }))
    };
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    } catch (e) {
      return '';
    }
  }, [habits, overallConsistency]);

  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImportFriend = (e: React.FormEvent) => {
    e.preventDefault();
    setFriendError(null);
    setSuccessImport(false);

    if (!friendCodeInput.trim()) {
      setFriendError('Please paste a secret friend code first.');
      return;
    }

    try {
      const decodedPayload = decodeURIComponent(escape(atob(friendCodeInput.trim())));
      const parsed = JSON.parse(decodedPayload);
      
      if (!parsed.n || typeof parsed.c !== 'number' || !Array.isArray(parsed.h)) {
        throw new Error('Invalid code structure');
      }

      // Build out Friend object
      const newFriend: Friend = {
        id: `imported_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: parsed.n === 'My Habit Board' ? `Ally #${friends.length + 1}` : parsed.n,
        consistencyScore: parsed.c,
        avatarUrl: `https://images.unsplash.com/photo-${1534528741775 + friends.length * 5321}?w=150&auto=format&fit=crop&q=80`,
        lastActive: 'Just Imported',
        activeStreaks: parsed.h.map((item: any) => ({
          name: item.n,
          streak: item.s
        })),
        history: parsed.h.reduce((acc: any, item: any) => {
          acc[item.n] = item.hi || [];
          return acc;
        }, {})
      };

      onAddFriend(newFriend);
      setFriendCodeInput('');
      setSuccessImport(true);
      onSendFeedback('New Partner Joined! 🤝', `Your imported accountability friend "${newFriend.name}" was loaded successfully!`, 'social');
      setTimeout(() => setSuccessImport(false), 3000);
    } catch (err) {
      setFriendError('Invalid accountability code. Double check the text you copied.');
    }
  };

  const handleCheer = (friend: Friend, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionSuccess({ id: friend.id, type: 'cheer' });
    onSendFeedback('Sent Kudos! 🎉', `You cheered ${friend.name}'s performance streaks!`, 'social');
    setTimeout(() => setActionSuccess(null), 2000);
  };

  const handleNudge = (friend: Friend, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionSuccess({ id: friend.id, type: 'nudge' });
    onSendFeedback('Nudge Sent! ⚡', `You sent an accountability nudge to ${friend.name} directly.`, 'social');
    setTimeout(() => setActionSuccess(null), 2000);
  };

  return (
    <div className="bg-[#0f172a]/60 border border-[#1e293b] rounded-3xl p-6 shadow-xs" id="social-hub">
      <div className="flex items-center justify-between border-b border-[#1e293b] pb-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            Social Accountability
          </h2>
          <p className="text-xs text-slate-400">Share progress and inspire consistency with your friends circle</p>
        </div>

        {/* Tab buttons */}
        <div className="flex bg-[#020617] border border-[#1e293b] p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'leaderboard' ? 'bg-[#1e293b] text-white shadow-xs' : 'text-slate-500 hover:text-slate-300'}`}
          >
            Partners Board
          </button>
          <button
            onClick={() => setActiveTab('share')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'share' ? 'bg-[#1e293b] text-white shadow-xs' : 'text-slate-500 hover:text-slate-300'}`}
          >
            Share My Board
          </button>
        </div>
      </div>

      {activeTab === 'leaderboard' ? (
        <div className="space-y-6" id="leaderboard-tab">
          {/* Main Friends List */}
          <div className="space-y-3">
            {friends.map((friend) => {
              const latestStreak = friend.activeStreaks[0];
              const isActionFinished = actionSuccess?.id === friend.id;
              
              return (
                <div
                  key={friend.id}
                  onClick={() => setSelectedFriend(friend)}
                  className="group flex items-center justify-between p-4 rounded-xl border border-[#1e293b] hover:border-slate-700 bg-[#020617]/30 hover:bg-[#020617]/50 transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative">
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border-2 border-[#020617] ring-2 ring-[#1e293b]/50"
                      />
                      <div className="absolute -bottom-1 -right-1 w-4.5 h-4.5 bg-emerald-500 rounded-full border-2 border-[#020617] flex items-center justify-center">
                        <span className="text-[8px] text-white font-extrabold select-none">✓</span>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-100 group-hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                        {friend.name}
                        {friend.id.startsWith('imported_') && (
                          <span className="text-[8px] px-1.5 py-0.5 font-bold uppercase rounded bg-indigo-500/10 text-indigo-400 font-mono">Partner</span>
                        )}
                      </h4>
                      
                      <p className="text-[10px] text-slate-400 font-medium">
                        {latestStreak && latestStreak.streak > 0 ? (
                          <span className="text-amber-500 font-semibold flex items-center gap-0.5 animate-pulse">
                            ⚡ {latestStreak.name} streak: {latestStreak.streak}d
                          </span>
                        ) : (
                          <span>Active {friend.lastActive}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Right side controls */}
                  <div className="flex items-center gap-3">
                    <div className="text-right flex-shrink-0">
                      <span className="block text-[10px] text-slate-500 font-medium uppercase font-mono">Consistency</span>
                      <strong className={`text-sm font-extrabold ${friend.consistencyScore >= 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {friend.consistencyScore}%
                      </strong>
                    </div>

                    {/* Quick Kudos/Nudges */}
                    <div className="flex items-center gap-1.5 border-l border-[#1e293b] pl-3">
                      {isActionFinished ? (
                        <div className="w-16 h-8 flex items-center justify-center text-[10px] text-emerald-400 font-bold bg-emerald-500/10 rounded-lg animate-pulse border border-emerald-500/20">
                          {actionSuccess?.type === 'cheer' ? '🎉 Cheered!' : '⚡ Nudged!'}
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={(e) => handleCheer(friend, e)}
                            title="Cheer their accomplishments!"
                            className="p-1.5 rounded-lg text-rose-400 hover:text-white hover:bg-rose-500/20 bg-rose-500/5 active:scale-95 transition-all border border-[#1e293b] hover:border-rose-400"
                          >
                            <Heart className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            onClick={(e) => handleNudge(friend, e)}
                            title="Nudge them to complete uncompleted habits"
                            className="p-1.5 rounded-lg text-amber-400 hover:text-white hover:bg-amber-500/20 bg-amber-500/5 active:scale-95 transition-all border border-[#1e293b] hover:border-amber-450"
                          >
                            <Zap className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Secret code import block */}
          <form onSubmit={handleImportFriend} className="border-t border-[#1e293b] pt-6" id="social-import-form">
            <h3 className="text-xs font-bold text-slate-200 mb-2 flex items-center gap-1">
              <CornerDownLeft className="w-3.5 h-3.5 text-slate-500" />
              Add Partner via Invite Code
            </h3>
            <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">
              Have a friend using this tracker? Paste their generated <strong>Base64 invite code</strong> below to watch their streak board populate locally.
            </p>
            
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Paste friend invite string..."
                value={friendCodeInput}
                onChange={(e) => setFriendCodeInput(e.target.value)}
                className="flex-1 px-3 py-2 text-xs border border-[#1e293b] rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-[#020617] outline-none placeholder-slate-500 text-slate-100 font-mono truncate"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-1 flex-shrink-0 cursor-pointer"
              >
                Import
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {successImport && (
              <div className="mt-2 text-[10px] text-emerald-400 font-bold bg-[#020617] border border-emerald-500/20 p-2 rounded-lg flex items-center gap-1 animate-fade-in">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                Friend imported successfully! Added to your Leaderboard.
              </div>
            )}

            {friendError && (
              <div className="mt-2 text-[10px] text-rose-400 font-bold bg-[#020617] border border-rose-500/20 p-2 rounded-lg flex items-center gap-1 animate-fade-in">
                <ShieldAlert className="w-3 h-3 text-rose-400" />
                {friendError}
              </div>
            )}
          </form>
        </div>
      ) : (
        <div className="space-y-5 animate-fade-in" id="share-tab">
          {/* Share Report Option */}
          <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20">
            <h3 className="text-xs font-bold text-indigo-200 mb-1 flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-indigo-400" />
              Option A: Copy Text Progress Digest
            </h3>
            <p className="text-[10px] text-slate-405 mb-3">
              Standard markdown digest, formatted with emojis for instant pasting directly into Slack, WhatsApp, or Twitter.
            </p>

            <div className="relative">
              <textarea
                readOnly
                value={shareText}
                rows={4}
                className="w-full text-[10px] text-slate-350 p-2.5 bg-[#020617] border border-[#1e293b] rounded-lg outline-none font-sans leading-relaxed pointer-events-none select-all"
              />
              <button
                onClick={() => copyToClipboard(shareText, setCopiedText)}
                className="absolute right-2.5 bottom-2.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg shadow-sm flex items-center gap-1 cursor-pointer transition-all active:scale-95"
              >
                {copiedText ? (
                  <>
                    <Check className="w-3 h-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Clipboard className="w-3 h-3" />
                    Copy Digest
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Secret Invite code generator */}
          <div className="p-4 rounded-xl bg-emerald-950/10 border border-emerald-500/15">
            <h3 className="text-xs font-bold text-emerald-200 mb-1 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400" />
              Option B: Generate Friend Code
            </h3>
            <p className="text-[10px] text-slate-400 mb-3">
              Share your actual check-in data securely. Friends can paste this code on their dashboard to view your habits and streaks locally.
            </p>

            <div className="relative">
              <input
                type="text"
                readOnly
                value={shareCode}
                className="w-full text-[10px] text-emerald-400 p-2.5 bg-[#020617] border border-[#1e293b] rounded-lg outline-none font-mono truncate cursor-text"
              />
              <button
                onClick={() => copyToClipboard(shareCode, setCopiedCode)}
                className="absolute right-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg shadow-sm top-1/2 -translate-y-1/2 flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3 h-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Clipboard className="w-3 h-3" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Friend Inspection overlay modal/drawer */}
      {selectedFriend && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-[#1e293b] p-6 shadow-2xl relative animate-scale-up" id="friend-detail-modal">
            <button
              onClick={() => setSelectedFriend(null)}
              className="absolute top-4 right-4 p-1.5 bg-slate-900 hover:bg-slate-800 rounded-full text-slate-400 hover:text-slate-200 transition-all border border-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center mt-2 pb-4 border-b border-[#1e293b]">
              <img
                src={selectedFriend.avatarUrl}
                alt={selectedFriend.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border-4 border-slate-800 shadow-sm"
              />
              <h2 className="text-md font-bold text-slate-100 mt-2.5">{selectedFriend.name}</h2>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider font-mono">Accountability Partner</p>
              
              <div className="flex gap-4 mt-4">
                <div className="px-4 py-2 bg-[#020617] border border-[#1e293b] rounded-xl">
                  <span className="block text-[8px] text-slate-500 font-bold uppercase">Consistency</span>
                  <strong className="text-md font-black text-emerald-450">{selectedFriend.consistencyScore}%</strong>
                </div>
                <div className="px-4 py-2 bg-[#020617] border border-[#1e293b] rounded-xl">
                  <span className="block text-[8px] text-slate-500 font-bold uppercase">Active Goals</span>
                  <strong className="text-md font-black text-indigo-400">{selectedFriend.activeStreaks.length}</strong>
                </div>
              </div>
            </div>

            {/* Friend Streaks */}
            <div className="py-4">
              <h3 className="text-xs font-bold text-slate-200 mb-2">Current Goals & Streaks</h3>
              <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                {selectedFriend.activeStreaks.map((stk, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-[#020617] rounded-xl border border-[#1e293b]">
                    <span className="text-xs font-bold text-slate-350 truncate mr-2">{stk.name}</span>
                    <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full text-[10px] font-bold text-amber-400 flex items-center gap-0.5 flex-shrink-0">
                      🔥 {stk.streak}d streak
                    </span>
                  </div>
                ))}
                {selectedFriend.activeStreaks.length === 0 && (
                  <p className="text-center text-xs text-slate-500 py-4">No active habits are configured on this board</p>
                )}
              </div>
            </div>

            {/* Micro Interaction panel */}
            <div className="flex items-center gap-2 border-t border-[#1e293b] pt-4 mt-2">
              <button
                onClick={(e) => {
                  handleCheer(selectedFriend, e);
                  setSelectedFriend(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Heart className="w-4 h-4 fill-current" />
                Cheer Partner!
              </button>
              <button
                onClick={(e) => {
                  handleNudge(selectedFriend, e);
                  setSelectedFriend(null);
                }}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#020617] rounded-xl text-xs font-bold hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Zap className="w-4 h-4" />
                Nudge Partner!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
