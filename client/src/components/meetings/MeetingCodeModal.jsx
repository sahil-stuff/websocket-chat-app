/**
 * MeetingCodeModal Component
 * 
 * Modal to enter meeting code for private meetings
 * Validates 8-character alphanumeric code before joining
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import toast from 'react-hot-toast';

const MeetingCodeModal = ({ isOpen, onClose, onSubmit, meetingName }) => {
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!code.trim()) {
      toast.error('Please enter the meeting code');
      return;
    }

    if (code.length !== 8) {
      toast.error('Meeting code must be 8 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(code.toUpperCase());
      setCode(''); // Clear on success
    } catch (error) {
      toast.error(error.message || 'Invalid meeting code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setCode('');
    onClose();
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Enter Meeting Code"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-4 p-4 bg-primary/10 border border-primary/30 rounded-lg">
            <span className="material-symbols-outlined text-primary text-2xl">lock</span>
            <div>
              <p className="text-white font-semibold">Private Meeting</p>
              <p className="text-sm text-slate-300">This meeting requires a code to join</p>
            </div>
          </div>

          <p className="text-sm text-slate-400 mb-4">
            Meeting: <span className="font-semibold text-white">{meetingName}</span>
          </p>
          
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            8-Character Code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABCD1234"
            maxLength={8}
            className="w-full px-4 py-3 bg-white/10 border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all font-mono text-lg tracking-wider text-center uppercase"
            autoFocus
          />
          <p className="text-xs text-slate-400 mt-2">
            Enter the 8-character code shared by the meeting host
          </p>
        </div>

        <div className="flex gap-4">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 py-3 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg text-slate-300 hover:text-white font-semibold transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || code.length !== 8}
            className="flex-1 py-3 bg-gradient-to-r from-primary to-[#5a92ff] hover:opacity-90 rounded-lg text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined animate-spin">progress_activity</span>
                Verifying...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">login</span>
                Join Meeting
              </>
            )}
          </button>
        </div>
      </form>
    </GlassModal>
  );
};

MeetingCodeModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  meetingName: PropTypes.string.isRequired
};

export default MeetingCodeModal;
