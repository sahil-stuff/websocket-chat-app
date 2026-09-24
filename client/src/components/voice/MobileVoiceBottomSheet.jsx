import React, { useState } from 'react';
import {
  XMarkIcon,
  EllipsisVerticalIcon,
  SpeakerXMarkIcon as MuteIcon,
  UserMinusIcon,
  NoSymbolIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  SparklesIcon
} from '@heroicons/react/24/solid';
import { getAvatarUrl } from '../../utils/avatarUtils';
import ActivityLog from './ActivityLog';
import ConnectionQualityIndicator from './ConnectionQualityIndicator';

/**
 * MobileVoiceBottomSheet Component
 * 
 * Touch-optimized sliding bottom sheet for mobile voice channel participant management,
 * RBAC controls, moderation, and activity log.
 */
export default function MobileVoiceBottomSheet({
  isOpen,
  onClose,
  channelId,
  allParticipants,
  stageParticipants,
  audienceParticipants,
  currentUserId,
  isAdmin,
  channelInfo,
  raisedHands,
  onMuteUser,
  onKickUser,
  onBanUser,
  onPromoteUser,
  onDemoteUser
}) {
  const [activeTab, setActiveTab] = useState('participants'); // 'participants' | 'listeners' | 'activity'
  const [selectedUserForMod, setSelectedUserForMod] = useState(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-md transition-opacity animate-fade-in">
      {/* Tap backdrop to close */}
      <div className="flex-1 w-full" onClick={onClose} />

      {/* Bottom Sheet Modal Container */}
      <div className="w-full bg-slate-950 border-t border-violet-500/30 rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-slide-up">
        {/* Swipe Pill / Handle */}
        <div className="pt-3 pb-1 flex justify-center cursor-pointer" onClick={onClose}>
          <div className="w-12 h-1.5 bg-slate-700 rounded-full" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-white font-extrabold text-lg flex items-center gap-2">
            <span>🎙️</span>
            <span>Room Management</span>
          </h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="flex items-center px-4 py-2 bg-slate-900/80 border-b border-white/10 gap-2">
          <button
            onClick={() => { setActiveTab('participants'); setSelectedUserForMod(null); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 min-h-[44px] ${
              activeTab === 'participants'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <span>👑 Stage</span>
            <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {stageParticipants.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('listeners'); setSelectedUserForMod(null); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 min-h-[44px] ${
              activeTab === 'listeners'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <span>👥 Listeners</span>
            <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {audienceParticipants.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('activity'); setSelectedUserForMod(null); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 min-h-[44px] ${
              activeTab === 'activity'
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                : 'bg-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <span>📋 Log</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {activeTab === 'activity' ? (
            <ActivityLog channelId={channelId} limit={20} refreshInterval={30000} />
          ) : (
            <>
              {(activeTab === 'participants' ? stageParticipants : audienceParticipants).map((p) => {
                const creatorId = channelInfo?.creator?._id || channelInfo?.creator;
                const isOwner = creatorId === p.id;
                const hasHandRaised = raisedHands?.has(p.id);
                const isSelected = selectedUserForMod === p.id;

                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-3.5 transition-all bg-slate-900/90 ${
                      p.isMe
                        ? 'border-emerald-500/50 bg-emerald-950/20'
                        : hasHandRaised
                        ? 'border-amber-500/50 bg-amber-950/20'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        {/* Avatar */}
                        <div className="relative">
                          {p.avatar ? (
                            <img
                              src={getAvatarUrl(p.avatar)}
                              alt={p.name}
                              className="w-11 h-11 rounded-full object-cover border border-slate-700"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-violet-600 to-indigo-700 text-white font-extrabold flex items-center justify-center text-sm border border-violet-400/30">
                              {(p.name || 'U').substring(0, 2).toUpperCase()}
                            </div>
                          )}

                          {hasHandRaised && (
                            <span className="absolute -top-1.5 -right-1.5 text-lg animate-bounce">
                              ✋
                            </span>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <span className="font-bold text-white text-sm truncate">
                              {p.isMe ? 'You' : p.name}
                            </span>
                            {isOwner && (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] px-1.5 py-0.2 rounded font-bold">
                                HOST 👑
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                            <span className={p.isMuted ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                              {p.isMuted ? 'Muted' : 'Speaking Active'}
                            </span>
                            <ConnectionQualityIndicator quality="good" />
                          </div>
                        </div>
                      </div>

                      {/* Admin RBAC Mod Action Button */}
                      {isAdmin && !p.isMe && !isOwner && (
                        <button
                          onClick={() => setSelectedUserForMod(isSelected ? null : p.id)}
                          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center ml-2"
                        >
                          <EllipsisVerticalIcon className="w-6 h-6" />
                        </button>
                      )}
                    </div>

                    {/* Expandable Mobile Moderation Panel */}
                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 animate-fade-in">
                        <button
                          onClick={() => { onMuteUser(p.id, p.name); setSelectedUserForMod(null); }}
                          className="py-2.5 px-3 bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 min-h-[44px]"
                        >
                          <MuteIcon className="w-4 h-4" />
                          <span>Mute User</span>
                        </button>

                        <button
                          onClick={() => { onKickUser(p.id, p.name); setSelectedUserForMod(null); }}
                          className="py-2.5 px-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 min-h-[44px]"
                        >
                          <UserMinusIcon className="w-4 h-4" />
                          <span>Kick User</span>
                        </button>

                        <button
                          onClick={() => { onBanUser(p.id, p.name); setSelectedUserForMod(null); }}
                          className="py-2.5 px-3 bg-red-950/80 hover:bg-red-900 border border-red-600/50 text-red-300 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 min-h-[44px] col-span-2"
                        >
                          <NoSymbolIcon className="w-4 h-4" />
                          <span>Ban User Permanently</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
