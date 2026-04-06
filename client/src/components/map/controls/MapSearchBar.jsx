import { useState, useRef } from 'react';

/**
 * MapSearchBar - Floating frosted-glass search bar matching mockup
 */
function MapSearchBar({ value = '', onChange, onClear, resultCount = 0 }) {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);

  return (
    <div
      className="map-search-bar"
      style={{
        background: 'rgba(30,30,50,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: '24px',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
        border: focused
          ? '1px solid rgba(99,102,241,0.4)'
          : '1px solid rgba(255,255,255,0.08)',
        transition: 'border-color 0.2s',
        width: '100%',
        maxWidth: '400px',
      }}
    >
      <span style={{ fontSize: '16px', opacity: 0.6 }}>🔍</span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Search friends, places, events..."
        style={{
          background: 'none',
          border: 'none',
          outline: 'none',
          color: '#fff',
          fontSize: '14px',
          flex: 1,
          fontFamily: 'inherit',
        }}
      />
      {value && (
        <button
          onClick={() => { onClear(); inputRef.current?.focus(); }}
          style={{
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            borderRadius: '50%',
            width: '22px',
            height: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.6)',
            fontSize: '12px',
          }}
        >
          ✕
        </button>
      )}
      {value && resultCount > 0 && (
        <span style={{
          fontSize: '11px',
          color: '#a5b4fc',
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}>
          {resultCount}
        </span>
      )}
      <span style={{ fontSize: '18px', opacity: 0.5 }}>👤</span>
    </div>
  );
}

export default MapSearchBar;
