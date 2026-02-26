/**
 * HandRaiseButton Component
 * 
 * Button to raise/lower hand in room
 */

import PropTypes from 'prop-types';
import { HandRaisedIcon } from '@heroicons/react/24/solid';

const HandRaiseButton = ({ isHandRaised, onToggle }) => {
  return (
    <button
      onClick={onToggle}
      className={`p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border ${
        isHandRaised
          ? 'bg-yellow-500/90 hover:bg-yellow-600 border-yellow-400/50 shadow-lg shadow-yellow-500/30'
          : 'bg-white/10 hover:bg-white/20 border-white/20'
      }`}
      title={isHandRaised ? 'Lower Hand' : 'Raise Hand'}
    >
      <HandRaisedIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
    </button>
  );
};

HandRaiseButton.propTypes = {
  isHandRaised: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default HandRaiseButton;
