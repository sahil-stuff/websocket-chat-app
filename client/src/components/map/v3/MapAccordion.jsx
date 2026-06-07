import React, { useState, useCallback, memo } from 'react';
import './map-accordion.css';

const SECTIONS = [
  { id: 'hub', label: 'Map Hub', icon: '🗺️' },
  { id: 'places', label: 'Nearby Places', icon: '📍' },
  { id: 'people', label: 'People & Activity', icon: '👥' },
];

function MapAccordion({ children, isMobile, expanded, onExpandChange, defaultExpanded = 'hub' }) {
  const [internal, setInternal] = useState(defaultExpanded);
  const isControlled = expanded !== undefined;
  const currentExpanded = isControlled ? expanded : internal;

  const toggleSection = useCallback((sectionId) => {
    const next = currentExpanded === sectionId ? null : sectionId;
    if (isControlled) {
      onExpandChange?.(next);
    } else {
      setInternal(next);
    }
  }, [currentExpanded, isControlled, onExpandChange]);

  const childArray = React.Children.toArray(children);
  const hubContent = childArray.find((c) => c?.props?.sectionId === 'hub');
  const placesContent = childArray.find((c) => c?.props?.sectionId === 'places');
  const peopleContent = childArray.find((c) => c?.props?.sectionId === 'people');

  const sections = [
    { ...SECTIONS[0], content: hubContent },
    { ...SECTIONS[1], content: placesContent },
    { ...SECTIONS[2], content: peopleContent },
  ];

  return (
    <aside
      className={`v3-accordion${isMobile ? ' v3-accordion-mobile' : ' v3-accordion-desktop'}`}
      aria-label="Map discovery panel"
    >
      {sections.map((section) => {
        const isExpanded = currentExpanded === section.id;
        return (
          <div
            key={section.id}
            className={`v3-accordion-section${isExpanded ? ' expanded' : ''}`}
          >
            <button
              type="button"
              className="v3-accordion-header"
              onClick={() => toggleSection(section.id)}
              aria-expanded={isExpanded}
              aria-controls={`accordion-panel-${section.id}`}
            >
              <span className="v3-accordion-header-icon">{section.icon}</span>
              <span className="v3-accordion-header-label">{section.label}</span>
              <span className={`v3-accordion-chevron${isExpanded ? ' open' : ''}`}>
                &#9662;
              </span>
            </button>
            <div
              id={`accordion-panel-${section.id}`}
              className={`v3-accordion-panel${isExpanded ? ' open' : ''}`}
              role="region"
              aria-labelledby={`accordion-header-${section.id}`}
            >
              <div className="v3-accordion-panel-inner">
                {isExpanded && section.content}
              </div>
            </div>
          </div>
        );
      })}
    </aside>
  );
}

export default memo(MapAccordion);
