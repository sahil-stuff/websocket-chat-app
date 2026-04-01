import { MapPin, Users, Activity, Zap } from 'lucide-react';

/**
 * StatsPanel - Display map statistics
 */
function StatsPanel({ stats, className = '' }) {
  const { markers = 0, clusters = 0, activeUsers = 0, updates = 0 } = stats;

  return (
    <div className={`fixed bottom-4 left-4 z-40 ${className}`}>
      <div className="bg-black/80 backdrop-blur-sm rounded-lg border border-white/10 p-4">
        <div className="grid grid-cols-2 gap-4">
          <StatItem icon={<MapPin className="w-4 h-4" />} label="Markers" value={markers} />
          <StatItem icon={<Users className="w-4 h-4" />} label="Clusters" value={clusters} />
          <StatItem icon={<Activity className="w-4 h-4" />} label="Users" value={activeUsers} />
          <StatItem icon={<Zap className="w-4 h-4" />} label="Updates" value={updates} />
        </div>
      </div>
    </div>
  );
}

function StatItem({ icon, label, value }) {
  return (
    <div className="flex items-center space-x-2">
      <div className="text-blue-400">{icon}</div>
      <div>
        <div className="text-xs text-white/50">{label}</div>
        <div className="text-lg font-bold text-white font-mono">{value}</div>
      </div>
    </div>
  );
}

export default StatsPanel;
