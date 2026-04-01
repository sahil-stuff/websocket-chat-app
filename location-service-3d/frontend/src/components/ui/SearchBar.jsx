import { useState } from 'react';

const SearchBar = ({ onSearch, onLocationSelect }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleSearch = async (value) => {
    setQuery(value);
    
    if (value.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    // Mock suggestions - replace with actual API call
    const mockSuggestions = [
      { id: 1, name: 'Central Park', category: 'Park', coordinates: [-73.9654, 40.7829] },
      { id: 2, name: 'Times Square', category: 'Attraction', coordinates: [-73.9855, 40.7580] },
      { id: 3, name: 'Empire State Building', category: 'Landmark', coordinates: [-73.9857, 40.7484] }
    ].filter(s => s.name.toLowerCase().includes(value.toLowerCase()));

    setSuggestions(mockSuggestions);
    setIsOpen(mockSuggestions.length > 0);
  };

  const handleSelect = (suggestion) => {
    setQuery(suggestion.name);
    setIsOpen(false);
    onLocationSelect?.(suggestion);
  };

  return (
    <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-full max-w-md px-4">
      <div className="relative">
        {/* Search Input */}
        <div className="glass-dark rounded-lg overflow-hidden">
          <div className="flex items-center px-4 py-3">
            <span className="text-gray-400 mr-3">🔍</span>
            <input
              type="text"
              placeholder="Search locations..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => suggestions.length > 0 && setIsOpen(true)}
              className="flex-1 bg-transparent text-white placeholder-gray-400 outline-none"
            />
            {query && (
              <button
                onClick={() => {
                  setQuery('');
                  setSuggestions([]);
                  setIsOpen(false);
                }}
                className="text-gray-400 hover:text-white ml-2"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Suggestions Dropdown */}
        {isOpen && suggestions.length > 0 && (
          <div className="absolute top-full mt-2 w-full glass-dark rounded-lg overflow-hidden shadow-xl">
            {suggestions.map(suggestion => (
              <button
                key={suggestion.id}
                onClick={() => handleSelect(suggestion)}
                className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors border-b border-white/5 last:border-0"
              >
                <div className="text-white font-medium">{suggestion.name}</div>
                <div className="text-gray-400 text-sm">{suggestion.category}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchBar;
