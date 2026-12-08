import React, { useState, useCallback, useRef, useEffect, memo } from 'react';

const SHEET_STATES = { COLLAPSED: 'collapsed', PEEK: 'peek', HALF: 'half', FULL: 'full' };
const TABS = [
  { id: 'people', label: 'People', icon: '👥' },
  { id: 'activity', label: 'Activity', icon: '📡' },
  { id: 'now', label: 'Now', icon: '⚡' },
  { id: 'explore', label: 'Explore', icon: '🧭' },
];

function DiscoverySheet({ children, isMobile, sheetState, onSheetStateChange, horizonBar = null }) {
  const [activeTab, setActiveTab] = useState('people');
  const sheetRef = useRef(null);
  const dragStartY = useRef(null);
  const dragStartState = useRef(null);

  const handleDragStart = useCallback((e) => {
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    dragStartY.current = y;
    dragStartState.current = sheetState;
  }, [sheetState]);

  const handleDragEnd = useCallback((e) => {
    if (dragStartY.current === null) return;
    const y = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
    const delta = dragStartY.current - y;
    dragStartY.current = null;

    if (Math.abs(delta) < 30) return;

    if (delta > 0) {
      if (dragStartState.current === SHEET_STATES.COLLAPSED) onSheetStateChange(SHEET_STATES.PEEK);
      else if (dragStartState.current === SHEET_STATES.PEEK) onSheetStateChange(SHEET_STATES.HALF);
      else if (dragStartState.current === SHEET_STATES.HALF) onSheetStateChange(SHEET_STATES.FULL);
    } else {
      if (dragStartState.current === SHEET_STATES.FULL) onSheetStateChange(SHEET_STATES.HALF);
      else if (dragStartState.current === SHEET_STATES.HALF) onSheetStateChange(SHEET_STATES.PEEK);
      else if (dragStartState.current === SHEET_STATES.PEEK) onSheetStateChange(SHEET_STATES.COLLAPSED);
    }
  }, [onSheetStateChange]);

  const handleToggle = useCallback(() => {
    if (sheetState === SHEET_STATES.COLLAPSED) onSheetStateChange(SHEET_STATES.PEEK);
    else if (sheetState === SHEET_STATES.PEEK) onSheetStateChange(SHEET_STATES.HALF);
    else onSheetStateChange(SHEET_STATES.COLLAPSED);
  }, [sheetState, onSheetStateChange]);

  useEffect(() => {
    if (sheetState === SHEET_STATES.COLLAPSED) return;
    const handleOutsideClick = (e) => {
      if (sheetRef.current && !sheetRef.current.contains(e.target)) {
        onSheetStateChange(SHEET_STATES.COLLAPSED);
      }
    };
    const timer = setTimeout(() => document.addEventListener('click', handleOutsideClick), 100);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', handleOutsideClick);
    };
  }, [sheetState, onSheetStateChange]);

  const stateClass = `v3-discovery-sheet v3-sheet-${sheetState}${isMobile ? ' v3-sheet-mobile' : ' v3-sheet-desktop'}`;

  const activeChild = React.Children.toArray(children).find(
    (child) => child?.props?.tabId === activeTab
  );

  return (
    <>
      {/* Peek trigger (collapsed state) */}
      {sheetState === SHEET_STATES.COLLAPSED && (
        <button
          type="button"
          className="v3-discovery-trigger"
          onClick={handleToggle}
          aria-label="Open discovery"
        >
          <span className="v3-discovery-trigger-bar" />
        </button>
      )}

      <section
        ref={sheetRef}
        className={stateClass}
        aria-label="Discovery sheet"
        role="region"
        onTouchStart={handleDragStart}
        onTouchEnd={handleDragEnd}
      >
        {/* Handle */}
        <div
          className="v3-sheet-handle-zone"
          onClick={handleToggle}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleToggle();
            } else if (e.key === 'Escape' && sheetState !== SHEET_STATES.COLLAPSED) {
              onSheetStateChange(SHEET_STATES.COLLAPSED);
            }
          }}
          role="button"
          tabIndex={0}
          aria-expanded={sheetState !== SHEET_STATES.COLLAPSED}
          aria-controls="v3-discovery-tabpanel"
          aria-label="Toggle discovery sheet"
        >
          <div className="v3-sheet-handle" />
        </div>

        {/* P4.04 Horizon Intelligence Bar slot */}
        {horizonBar}

        {/* Tabs */}
        {sheetState !== SHEET_STATES.COLLAPSED && (
          <nav className="v3-sheet-tabs" role="tablist" aria-label="Discovery tabs">
            {TABS.map((tab, idx) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls="v3-discovery-tabpanel"
                className={`v3-sheet-tab${activeTab === tab.id ? ' active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    setActiveTab(TABS[(idx + 1) % TABS.length].id);
                  } else if (e.key === 'ArrowLeft') {
                    setActiveTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
                  }
                }}
              >
                <span className="v3-sheet-tab-icon">{tab.icon}</span>
                <span className="v3-sheet-tab-label">{tab.label}</span>
              </button>
            ))}
          </nav>
        )}

        {/* Content */}
        {sheetState !== SHEET_STATES.COLLAPSED && (
          <div id="v3-discovery-tabpanel" role="tabpanel" className="v3-sheet-content">
            {activeChild}
          </div>
        )}
      </section>
    </>
  );
}

export { SHEET_STATES };
export default memo(DiscoverySheet);
