/**
 * Admin Control Panel Component
 * 
 * Enterprise admin controls for voice channel management
 * Lock/unlock, mute all, settings, audit logs
 */

import { useState } from 'react';
import {
  LockClosedIcon,
  LockOpenIcon,
  SpeakerXMarkIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  XMarkIcon,
  UserGroupIcon,
  ClockIcon
} from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';

const AdminControlPanel = ({
  channel,
  onLock,
  onUnlock,
  onMuteAll,
  onUpdateSettings,
  onViewAuditLogs,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState('controls'); // 'controls' | 'settings' | 'logs'
  const [settings, setSettings] = useState({
    joinMode: channel?.joinMode || 'open',
    maxParticipants: channel?.participantSettings?.maxParticipants || 100,
    allowScreenShare: channel?.participantSettings?.allowScreenShare !== false,
    allowChat: channel?.participantSettings?.allowChat !== false,
    allowReactions: channel?.participantSettings?.allowReactions !== false,
    muteOnJoin: channel?.participantSettings?.muteOnJoin || false,
    allowHandRaise: channel?.participantSettings?.allowHandRaise !== false
  });

  const handleSaveSettings = async () => {
    try {
      await onUpdateSettings(settings);
      toast.success('Settings updated');
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Admin Controls</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <XMarkIcon className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10">
          <button
            onClick={() => setActiveTab('controls')}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              activeTab === 'controls'
                ? 'text-violet-400 border-b-2 border-violet-400'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Controls
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              activeTab === 'settings'
                ? 'text-violet-400 border-b-2 border-violet-400'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`flex-1 px-6 py-3 font-medium transition-colors ${
              activeTab === 'logs'
                ? 'text-violet-400 border-b-2 border-violet-400'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Audit Logs
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(80vh-140px)]">
          {/* Controls Tab */}
          {activeTab === 'controls' && (
            <div className="space-y-4">
              {/* Channel Status */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-white font-medium mb-3">Channel Status</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-white/60">Participants</p>
                    <p className="text-white font-medium">{channel?.memberCount || 0}/{channel?.maxParticipants || 100}</p>
                  </div>
                  <div>
                    <p className="text-white/60">Status</p>
                    <p className="text-white font-medium flex items-center space-x-2">
                      {channel?.isLocked ? (
                        <>
                          <LockClosedIcon className="w-4 h-4 text-red-400" />
                          <span>Locked</span>
                        </>
                      ) : (
                        <>
                          <LockOpenIcon className="w-4 h-4 text-green-400" />
                          <span>Open</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-3">
                <h3 className="text-white font-medium">Quick Actions</h3>

                {/* Lock/Unlock */}
                <button
                  onClick={channel?.isLocked ? onUnlock : onLock}
                  className={`w-full px-4 py-3 rounded-xl font-medium transition-all flex items-center justify-between ${
                    channel?.isLocked
                      ? 'bg-green-500 hover:bg-green-600 text-white'
                      : 'bg-red-500 hover:bg-red-600 text-white'
                  }`}
                >
                  <span className="flex items-center space-x-2">
                    {channel?.isLocked ? (
                      <>
                        <LockOpenIcon className="w-5 h-5" />
                        <span>Unlock Channel</span>
                      </>
                    ) : (
                      <>
                        <LockClosedIcon className="w-5 h-5" />
                        <span>Lock Channel</span>
                      </>
                    )}
                  </span>
                  <span className="text-sm opacity-75">
                    {channel?.isLocked ? 'Allow new joins' : 'Prevent new joins'}
                  </span>
                </button>

                {/* Mute All */}
                <button
                  onClick={onMuteAll}
                  className="w-full px-4 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium transition-all flex items-center justify-between"
                >
                  <span className="flex items-center space-x-2">
                    <SpeakerXMarkIcon className="w-5 h-5" />
                    <span>Mute All Participants</span>
                  </span>
                  <span className="text-sm opacity-75">Except you</span>
                </button>
              </div>

              {/* Channel Info */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-white font-medium mb-3">Channel Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/60">Join Mode:</span>
                    <span className="text-white capitalize">{channel?.joinMode || 'open'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">Category:</span>
                    <span className="text-white">{channel?.category || 'General'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/60">Created:</span>
                    <span className="text-white">
                      {channel?.createdAt ? new Date(channel.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              {/* Join Settings */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-white font-medium mb-3">Join Settings</h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="block text-white/70 text-sm mb-2">Join Mode</label>
                    <select
                      value={settings.joinMode}
                      onChange={(e) => setSettings({ ...settings, joinMode: e.target.value })}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="open">Open - Anyone can join</option>
                      <option value="approval">Approval Required</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white/70 text-sm mb-2">Max Participants</label>
                    <input
                      type="number"
                      min="2"
                      max="500"
                      value={settings.maxParticipants}
                      onChange={(e) => setSettings({ ...settings, maxParticipants: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>
              </div>

              {/* Participant Permissions */}
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-white font-medium mb-3">Participant Permissions</h3>
                
                <div className="space-y-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-white">Allow Screen Share</span>
                    <input
                      type="checkbox"
                      checked={settings.allowScreenShare}
                      onChange={(e) => setSettings({ ...settings, allowScreenShare: e.target.checked })}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-violet-500 focus:ring-violet-500"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-white">Allow Chat</span>
                    <input
                      type="checkbox"
                      checked={settings.allowChat}
                      onChange={(e) => setSettings({ ...settings, allowChat: e.target.checked })}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-violet-500 focus:ring-violet-500"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-white">Allow Reactions</span>
                    <input
                      type="checkbox"
                      checked={settings.allowReactions}
                      onChange={(e) => setSettings({ ...settings, allowReactions: e.target.checked })}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-violet-500 focus:ring-violet-500"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-white">Allow Hand Raise</span>
                    <input
                      type="checkbox"
                      checked={settings.allowHandRaise}
                      onChange={(e) => setSettings({ ...settings, allowHandRaise: e.target.checked })}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-violet-500 focus:ring-violet-500"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-white">Mute on Join</span>
                    <input
                      type="checkbox"
                      checked={settings.muteOnJoin}
                      onChange={(e) => setSettings({ ...settings, muteOnJoin: e.target.checked })}
                      className="w-5 h-5 rounded bg-white/10 border-white/20 text-violet-500 focus:ring-violet-500"
                    />
                  </label>
                </div>
              </div>

              {/* Save Button */}
              <button
                onClick={handleSaveSettings}
                className="w-full px-4 py-3 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-xl font-medium transition-all"
              >
                Save Settings
              </button>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="bg-white/5 rounded-xl p-4">
                <h3 className="text-white font-medium mb-3 flex items-center space-x-2">
                  <DocumentTextIcon className="w-5 h-5" />
                  <span>Recent Activity</span>
                </h3>
                <p className="text-white/60 text-sm mb-4">
                  View complete audit trail of all admin actions
                </p>
                <button
                  onClick={onViewAuditLogs}
                  className="w-full px-4 py-3 bg-violet-500 hover:bg-violet-600 text-white rounded-xl font-medium transition-all"
                >
                  View Full Audit Logs
                </button>
              </div>

              <div className="text-white/60 text-sm space-y-2">
                <p>Audit logs include:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>All participant joins and leaves</li>
                  <li>Kick, mute, and ban actions</li>
                  <li>Role changes (promote/demote)</li>
                  <li>Settings modifications</li>
                  <li>Lock/unlock events</li>
                  <li>Waiting room decisions</li>
                </ul>
                <p className="mt-4">Logs are retained for 90 days</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminControlPanel;
