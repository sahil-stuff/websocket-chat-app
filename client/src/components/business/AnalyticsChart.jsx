import { useState } from 'react';

export default function AnalyticsChart({ data }) {
  const [timeRange, setTimeRange] = useState('week'); // week, month, year

  // Mock data for visualization (in production, use real data from props)
  const getChartData = () => {
    if (!data) {
      return {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        views: [45, 52, 38, 65, 72, 88, 95],
        checkIns: [12, 15, 10, 18, 22, 28, 32],
        reviews: [2, 3, 1, 4, 5, 6, 7]
      };
    }

    // Process real data based on timeRange
    return data[timeRange] || data;
  };

  const chartData = getChartData();
  const maxValue = Math.max(...chartData.views, ...chartData.checkIns);

  const getBarHeight = (value) => {
    return `${(value / maxValue) * 100}%`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Performance Analytics
        </h3>
        
        {/* Time Range Selector */}
        <div className="flex gap-2 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setTimeRange('week')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              timeRange === 'week'
                ? 'bg-white dark:bg-slate-700 text-[#0d59f2] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Week
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              timeRange === 'month'
                ? 'bg-white dark:bg-slate-700 text-[#0d59f2] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setTimeRange('year')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              timeRange === 'year'
                ? 'bg-white dark:bg-slate-700 text-[#0d59f2] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Year
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6">
        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Views</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Check-ins</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-purple-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">Reviews</span>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="flex items-end justify-between gap-2 h-64">
          {chartData.labels.map((label, index) => (
            <div key={index} className="flex-1 flex flex-col items-center gap-2">
              {/* Bars Container */}
              <div className="w-full flex items-end justify-center gap-1 h-full">
                {/* Views Bar */}
                <div className="relative flex-1 flex flex-col justify-end group">
                  <div
                    className="w-full bg-blue-500 rounded-t-lg transition-all hover:bg-blue-600 cursor-pointer"
                    style={{ height: getBarHeight(chartData.views[index]) }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {chartData.views[index]} views
                    </div>
                  </div>
                </div>

                {/* Check-ins Bar */}
                <div className="relative flex-1 flex flex-col justify-end group">
                  <div
                    className="w-full bg-green-500 rounded-t-lg transition-all hover:bg-green-600 cursor-pointer"
                    style={{ height: getBarHeight(chartData.checkIns[index]) }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {chartData.checkIns[index]} check-ins
                    </div>
                  </div>
                </div>

                {/* Reviews Bar */}
                <div className="relative flex-1 flex flex-col justify-end group">
                  <div
                    className="w-full bg-purple-500 rounded-t-lg transition-all hover:bg-purple-600 cursor-pointer"
                    style={{ height: getBarHeight(chartData.reviews[index]) }}
                  >
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {chartData.reviews[index]} reviews
                    </div>
                  </div>
                </div>
              </div>

              {/* Label */}
              <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-blue-500">trending_up</span>
            <span className="text-sm font-semibold text-blue-900 dark:text-blue-300">
              Total Views
            </span>
          </div>
          <p className="text-2xl font-bold text-blue-900 dark:text-blue-300">
            {chartData.views.reduce((a, b) => a + b, 0)}
          </p>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-green-500">location_on</span>
            <span className="text-sm font-semibold text-green-900 dark:text-green-300">
              Total Check-ins
            </span>
          </div>
          <p className="text-2xl font-bold text-green-900 dark:text-green-300">
            {chartData.checkIns.reduce((a, b) => a + b, 0)}
          </p>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-purple-500">rate_review</span>
            <span className="text-sm font-semibold text-purple-900 dark:text-purple-300">
              Total Reviews
            </span>
          </div>
          <p className="text-2xl font-bold text-purple-900 dark:text-purple-300">
            {chartData.reviews.reduce((a, b) => a + b, 0)}
          </p>
        </div>
      </div>
    </div>
  );
}
