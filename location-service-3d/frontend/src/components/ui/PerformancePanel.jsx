import { useState, useEffect } from 'react';

/**
 * PerformancePanel - Display real-time performance metrics
 */
function PerformancePanel({ performanceMonitor, className = '' }) {
  const [metrics, setMetrics] = useState({
    fps: 0,
    frameTime: 0,
    drawCalls: 0,
    triangles: 0,
    memory: 0
  });

  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!performanceMonitor) return;

    const unsubscribe = performanceMonitor.subscribe((newMetrics) => {
      setMetrics(newMetrics);
    });

    return unsubscribe;
  }, [performanceMonitor]);

  const getFPSColor = (fps) => {
    if (fps >= 55) return 'text-green-400';
    if (fps >= 30) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className={`fixed top-4 right-4 z-50 ${className}`}>
      <div className="bg-black/80 backdrop-blur-sm rounded-lg border border-white/10 overflow-hidden">
        {/* Compact view */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full px-4 py-2 flex items-center justify-between hover:bg-white/5 transition-colors"
        >
          <span className="text-sm font-mono text-white/70">Performance</span>
          <span className={`text-lg font-bold font-mono ${getFPSColor(metrics.fps)}`}>
            {metrics.fps} FPS
          </span>
        </button>

        {/* Expanded view */}
        {isExpanded && (
          <div className="px-4 py-3 space-y-2 border-t border-white/10">
            <MetricRow label="Frame Time" value={`${metrics.frameTime.toFixed(2)}ms`} />
            <MetricRow label="Draw Calls" value={metrics.drawCalls} />
            <MetricRow label="Triangles" value={metrics.triangles.toLocaleString()} />
            {metrics.memory > 0 && (
              <MetricRow label="Memory" value={`${metrics.memory} objects`} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MetricRow({ label, value }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-white/50 font-mono">{label}</span>
      <span className="text-white/90 font-mono font-semibold">{value}</span>
    </div>
  );
}

export default PerformancePanel;
