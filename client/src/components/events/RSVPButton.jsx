import { useState } from 'react';

export default function RSVPButton({ currentStatus, onStatusChange, isHost }) {
  const [showOptions, setShowOptions] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);

  if (isHost) {
    return (
      <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
        <span className="material-symbols-outlined text-blue-500 text-3xl mb-2">star</span>
        <p className="font-semibold text-blue-900 dark:text-blue-300">
          You're the host
        </p>
      </div>
    );
  }

  const handleStatusClick = (status) => {
    onStatusChange(status === currentStatus ? null : status, isAnonymous);
    setShowOptions(false);
  };

  return (
    <div className="space-y-3">
      {/* Main RSVP Button */}
      {!currentStatus ? (
        <button
          onClick={() => setShowOptions(!showOptions)}
          className="w-full px-6 py-4 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-bold text-lg transition-colors flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-2xl">event_available</span>
          RSVP to Event
        </button>
      ) : (
        <div className="space-y-2">
          <div className={`w-full px-6 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 ${
            currentStatus === 'attending' ? 'bg-green-500 text-white' :
            currentStatus === 'interested' ? 'bg-blue-500 text-white' :
            'bg-slate-500 text-white'
          }`}>
            <span className="material-symbols-outlined text-2xl">
              {currentStatus === 'attending' ? 'check_circle' :
               currentStatus === 'interested' ? 'star' :
               'cancel'}
            </span>
            {currentStatus === 'attending' ? 'You\'re Going!' :
             currentStatus === 'interested' ? 'You\'re Interested' :
             'Not Going'}
          </div>
          <button
            onClick={() => setShowOptions(!showOptions)}
            className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-sm"
          >
            Change Response
          </button>
        </div>
      )}

      {/* RSVP Options */}
      {showOptions && (
        <div className="space-y-2 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <button
            onClick={() => handleStatusClick('attending')}
            className={`w-full px-4 py-3 rounded-lg font-semibold transition-colors flex items-center justify-between ${
              currentStatus === 'attending'
                ? 'bg-green-500 text-white'
                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-900/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined">check_circle</span>
              <span>Going</span>
            </div>
            {currentStatus === 'attending' && (
              <span className="material-symbols-outlined">done</span>
            )}
          </button>

          <button
            onClick={() => handleStatusClick('interested')}
            className={`w-full px-4 py-3 rounded-lg font-semibold transition-colors flex items-center justify-between ${
              currentStatus === 'interested'
                ? 'bg-blue-500 text-white'
                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined">star</span>
              <span>Interested</span>
            </div>
            {currentStatus === 'interested' && (
              <span className="material-symbols-outlined">done</span>
            )}
          </button>

          <button
            onClick={() => handleStatusClick('not_going')}
            className={`w-full px-4 py-3 rounded-lg font-semibold transition-colors flex items-center justify-between ${
              currentStatus === 'not_going'
                ? 'bg-slate-500 text-white'
                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-600/20'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined">cancel</span>
              <span>Can't Go</span>
            </div>
            {currentStatus === 'not_going' && (
              <span className="material-symbols-outlined">done</span>
            )}
          </button>

          <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-700">
            <label className="flex items-center gap-2 cursor-pointer p-2 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-lg transition-colors">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 text-blue-500 rounded border-slate-300 dark:border-slate-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                RSVP Anonymously
              </span>
            </label>
            <p className="text-xs text-slate-500 ml-8">
              Your name and profile will be hidden from the attendees list.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
