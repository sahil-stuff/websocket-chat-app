/**
 * Settings Modal Component
 * Comprehensive settings modal with tabbed interface
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import AudioSettings from './AudioSettings';
import VideoSettings from './VideoSettings';
import GeneralSettings from './GeneralSettings';
import NotificationSettings from './NotificationSettings';
import HostSettings from './HostSettings';
import toast from 'react-hot-toast';

const SettingsModal = ({ isOpen, onClose, isHost }) => {
  const [activeTab, setActiveTab] = useState('audio');
  const [settings, setSettings] = useState(() => {
    // Load from localStorage
    const saved = localStorage.getItem('meetingSettings');
    return saved ? JSON.parse(saved) : getDefaultSettings();
  });
  const [hasChanges, setHasChanges] = useState(false);

  // Save settings to localStorage when they change
  useEffect(() => {
    if (hasChanges) {
      localStorage.setItem('meetingSettings', JSON.stringify(settings));
    }
  }, [settings, hasChanges]);

  const tabs = [
    { id: 'audio', label: 'Audio', icon: 'mic' },
    { id: 'video', label: 'Video', icon: 'videocam' },
    { id: 'general', label: 'General', icon: 'tune' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    ...(isHost ? [{ id: 'host', label: 'Host Controls', icon: 'admin_panel_settings' }] : [])
  ];

  const handleSettingChange = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
    setHasChanges(true);
  };

  const handleSave = () => {
    localStorage.setItem('meetingSettings', JSON.stringify(settings));
    toast.success('Settings saved successfully!');
    setHasChanges(false);
    onClose();
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings to defaults?')) {
      const defaults = getDefaultSettings();
      setSettings(defaults);
      localStorage.setItem('meetingSettings', JSON.stringify(defaults));
      toast.success('Settings reset to defaults');
      setHasChanges(false);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Meeting Settings"
      size="xl"
    >
      <div className="flex h-[600px]">
        {/* Sidebar Tabs */}
        <div className="w-48 border-r border-slate-700/50 pr-4">
          <div className="space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left ${
                  activeTab === tab.id
                    ? 'bg-primary/20 text-primary border border-primary/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <span className="material-symbols-outlined text-lg">
                  {tab.icon}
                </span>
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 pl-6 overflow-y-auto">
          {activeTab === 'audio' && (
            <AudioSettings
              settings={settings.audio}
              onChange={(key, value) => handleSettingChange('audio', key, value)}
            />
          )}
          {activeTab === 'video' && (
            <VideoSettings
              settings={settings.video}
              onChange={(key, value) => handleSettingChange('video', key, value)}
            />
          )}
          {activeTab === 'general' && (
            <GeneralSettings
              settings={settings.general}
              onChange={(key, value) => handleSettingChange('general', key, value)}
            />
          )}
          {activeTab === 'notifications' && (
            <NotificationSettings
              settings={settings.notifications}
              onChange={(key, value) => handleSettingChange('notifications', key, value)}
            />
          )}
          {activeTab === 'host' && isHost && (
            <HostSettings
              settings={settings.host}
              onChange={(key, value) => handleSettingChange('host', key, value)}
            />
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-700/50">
        <button
          onClick={handleReset}
          className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          Reset to Defaults
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </GlassModal>
  );
};

SettingsModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  isHost: PropTypes.bool.isRequired
};

// Default settings structure
function getDefaultSettings() {
  return {
    audio: {
      microphone: 'default',
      speaker: 'default',
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      micVolume: 80
    },
    video: {
      camera: 'default',
      resolution: '720p',
      frameRate: 30,
      backgroundBlur: false
    },
    general: {
      displayName: '',
      language: 'en',
      theme: 'dark',
      fontSize: 'medium',
      autoJoinAudio: true,
      autoStartVideo: false,
      alwaysShowCaptions: false
    },
    notifications: {
      joinLeaveSound: true,
      chatSound: true,
      raiseHandSound: true,
      soundVolume: 50,
      desktopNotifications: true,
      showJoinLeave: true,
      showChatNotifications: true
    },
    host: {
      waitingRoom: false,
      lockMeeting: false,
      requirePassword: false,
      allowScreenShare: true,
      allowChat: true,
      allowReactions: true,
      allowUnmuteSelf: true,
      allowRename: false
    }
  };
}

export default SettingsModal;
