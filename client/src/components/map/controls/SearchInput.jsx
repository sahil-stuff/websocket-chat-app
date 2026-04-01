import { useState, useEffect, useRef } from 'react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';

/**
 * Search Input
 * Filters markers by name/title with debouncing
 */
function SearchInput({ value, onChange, onClear, placeholder = 'Search locations...', resultCount = 0 }) {
  const [localValue, setLocalValue] = useState(value);
  const debounceTimerRef = useRef(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);

    // Debounce by 300ms
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onChange(newValue);
    }, 300);
  };

  const handleClear = () => {
    setLocalValue('');
    onChange('');
    onClear();
  };

  return (
    <div className="bg-white/10 backdrop-blur-md rounded-lg shadow-lg">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-5 w-5 text-white/60" />
        </div>
        <input
          type="text"
          value={localValue}
          onChange={handleChange}
          placeholder={placeholder}
          className="block w-full pl-10 pr-10 py-2 bg-transparent border-0 text-white placeholder-white/60 focus:ring-2 focus:ring-blue-500 rounded-lg"
        />
        {localValue && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-white text-white/60"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>
      {localValue && (
        <div className="px-3 pb-2 text-xs text-white/80">
          {resultCount} {resultCount === 1 ? 'result' : 'results'} found
        </div>
      )}
    </div>
  );
}

export default SearchInput;
