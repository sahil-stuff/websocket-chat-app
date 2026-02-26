export default function HistoryTimeline({ history, onDeleteEntry }) {
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const groupByDate = (entries) => {
    const grouped = {};
    entries.forEach(entry => {
      const date = formatDate(entry.timestamp);
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(entry);
    });
    return grouped;
  };

  const groupedHistory = groupByDate(history);

  return (
    <div className="space-y-6">
      {Object.entries(groupedHistory).map(([date, entries]) => (
        <div key={date} className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl border border-slate-200/50 dark:border-white/10 p-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            {date}
          </h3>
          <div className="space-y-3">
            {entries.map((entry) => (
              <div
                key={entry._id}
                className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex-shrink-0 w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">location_on</span>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {entry.placeName || 'Unknown Location'}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {entry.address || `${entry.latitude.toFixed(6)}, ${entry.longitude.toFixed(6)}`}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 dark:text-slate-500">
                        <div className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">schedule</span>
                          {formatTime(entry.timestamp)}
                        </div>
                        {entry.accuracy && (
                          <span>Accuracy: {Math.round(entry.accuracy)}m</span>
                        )}
                        {entry.placeType && (
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                            {entry.placeType}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <button
                      onClick={() => onDeleteEntry(entry._id)}
                      className="flex-shrink-0 p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete entry"
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
