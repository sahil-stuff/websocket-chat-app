import { useMemo } from 'react';

export default function ActivityChart({ data }) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Find max value for scaling
    const maxValue = Math.max(...data.map(d => d.value));
    
    return data.map(item => ({
      ...item,
      percentage: (item.value / maxValue) * 100
    }));
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-600 dark:text-slate-400">
        No activity data available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Chart */}
      <div className="h-64 flex items-end gap-2">
        {chartData.map((item, index) => (
          <div
            key={index}
            className="flex-1 flex flex-col items-center gap-2"
          >
            <div className="w-full flex items-end justify-center" style={{ height: '200px' }}>
              <div
                className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-lg transition-all duration-300 hover:from-blue-700 hover:to-blue-500 cursor-pointer relative group"
                style={{ height: `${item.percentage}%` }}
              >
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  {item.value} activities
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 text-center">
              {item.label}
            </p>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 pt-4 border-t border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-600 rounded"></div>
          <span className="text-sm text-slate-600 dark:text-slate-400">Activity Count</span>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 pt-4">
        <div className="text-center">
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {data.reduce((sum, item) => sum + item.value, 0)}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">Total Activities</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {Math.round(data.reduce((sum, item) => sum + item.value, 0) / data.length)}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">Average per Period</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {Math.max(...data.map(d => d.value))}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">Peak Activity</p>
        </div>
      </div>
    </div>
  );
}
