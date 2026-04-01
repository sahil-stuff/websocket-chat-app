import { useState } from 'react';

const MarkerPanel = ({ engine }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute top-4 left-4 px-4 py-2 glass-dark rounded-lg text-white hover:bg-white/10 transition-all"
      >
        {isOpen ? '✕ Close' : '📍 Markers'}
      </button>

      {/* Panel */}
      {isOpen && (
        <div className="absolute top-16 left-4 w-80 max-h-[80vh] glass-dark rounded-xl p-4 overflow-y-auto">
          <h3 className="text-white text-xl font-bold mb-4">Locations</h3>

          {/* Search */}
          <input
            type="text"
            placeholder="Search locations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 mb-4 focus:outline-none focus:border-blue-500"
          />

          {/* Marker List */}
          <div className="space-y-2">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className="p-3 bg-white/5 rounded-lg hover:bg-white/10 cursor-pointer transition-all"
              >
                <div className="text-white font-semibold">Location {i + 1}</div>
                <div className="text-gray-400 text-sm">Category • 2.5 km away</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default MarkerPanel;
