import { useState } from 'react';
import { EyeIcon, EyeSlashIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import ConfirmModal from '../../common/ConfirmModal';

/**
 * Privacy Toggle
 * Controls location visibility (All Users, Friends Only, Ghost Mode)
 */
function PrivacyToggle({ mode, onChange }) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingMode, setPendingMode] = useState(null);

  const modes = [
    { id: 'visible', label: 'Visible to All', icon: EyeIcon, color: 'text-green-500' },
    { id: 'friends-only', label: 'Friends Only', icon: UserGroupIcon, color: 'text-blue-500' },
    { id: 'ghost', label: 'Ghost Mode', icon: EyeSlashIcon, color: 'text-gray-500' }
  ];

  const currentMode = modes.find(m => m.id === mode) || modes[0];
  const CurrentIcon = currentMode.icon;

  const handleModeChange = (newMode) => {
    // Show confirmation for first-time ghost mode
    if (newMode === 'ghost' && mode !== 'ghost') {
      setPendingMode(newMode);
      setShowConfirmModal(true);
    } else {
      onChange(newMode);
    }
  };

  const handleConfirm = () => {
    onChange(pendingMode);
    setShowConfirmModal(false);
    setPendingMode(null);
  };

  return (
    <>
      <div className="bg-white/10 backdrop-blur-md rounded-lg p-3 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-white">Location Privacy</span>
          <CurrentIcon className={`h-5 w-5 ${currentMode.color}`} />
        </div>
        
        <div className="space-y-2">
          {modes.map((modeOption) => {
            const Icon = modeOption.icon;
            const isActive = mode === modeOption.id;
            
            return (
              <button
                key={modeOption.id}
                onClick={() => handleModeChange(modeOption.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? modeOption.color : ''}`} />
                <span className="text-sm">{modeOption.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 text-xs text-white/60">
          {mode === 'visible' && 'Your location is visible to all users'}
          {mode === 'friends-only' && 'Only your friends can see your location'}
          {mode === 'ghost' && 'Your location is hidden from everyone'}
        </div>
      </div>

      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setPendingMode(null);
        }}
        onConfirm={handleConfirm}
        title="Enable Ghost Mode?"
        message="In Ghost Mode, your location will be hidden from all users. You can still view the map and see others. You can change this anytime."
        confirmText="Enable Ghost Mode"
        cancelText="Cancel"
        confirmButtonClass="bg-gray-600 hover:bg-gray-700"
      />
    </>
  );
}

export default PrivacyToggle;
