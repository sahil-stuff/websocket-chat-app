/**
 * EndMeetingModal Component
 * 
 * Modal to confirm ending meeting (host only)
 * Shows two options for host: Leave or End for All
 * Shows single option for non-host: Leave
 */

import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import ConfirmModal from '../common/ConfirmModal';

const EndMeetingModal = ({ isOpen, onClose, onLeaveMeeting, onEndMeeting, isHost }) => {
  // Non-host users just see leave confirmation
  if (!isHost) {
    return (
      <ConfirmModal
        isOpen={isOpen}
        onClose={onClose}
        onConfirm={onLeaveMeeting}
        title="Leave Meeting"
        message="Are you sure you want to leave this meeting?"
        confirmText="Leave"
        cancelText="Stay"
        confirmButtonClass="bg-red-500 hover:bg-red-600"
      />
    );
  }

  // Host sees both options
  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Leave or End Meeting"
      size="md"
    >
      <div className="space-y-6">
        <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined text-yellow-500 text-xl">info</span>
          <div>
            <p className="text-white font-semibold mb-1">You are the host</p>
            <p className="text-sm text-slate-300">
              You can either leave the meeting (and transfer host to another participant) or end the meeting for everyone.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Leave Meeting */}
          <button
            onClick={() => {
              onClose();
              onLeaveMeeting();
            }}
            className="w-full p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-left transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-500/10 rounded-lg">
                <span className="material-symbols-outlined text-yellow-500 text-2xl">logout</span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white mb-1">Leave Meeting</p>
                <p className="text-sm text-slate-400">You will leave, but the meeting continues with a new host</p>
              </div>
              <span className="material-symbols-outlined text-slate-400 group-hover:text-white transition-colors">
                arrow_forward
              </span>
            </div>
          </button>

          {/* End Meeting for All */}
          <button
            onClick={() => {
              onClose();
              onEndMeeting();
            }}
            className="w-full p-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-lg text-left transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-500/20 rounded-lg">
                <span className="material-symbols-outlined text-red-500 text-2xl">cancel</span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white mb-1">End Meeting for All</p>
                <p className="text-sm text-slate-400">Everyone will be removed and the meeting will end</p>
              </div>
              <span className="material-symbols-outlined text-slate-400 group-hover:text-white transition-colors">
                arrow_forward
              </span>
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg text-slate-300 hover:text-white font-semibold transition-all"
        >
          Cancel
        </button>
      </div>
    </GlassModal>
  );
};

EndMeetingModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onLeaveMeeting: PropTypes.func.isRequired,
  onEndMeeting: PropTypes.func.isRequired,
  isHost: PropTypes.bool.isRequired
};

export default EndMeetingModal;
