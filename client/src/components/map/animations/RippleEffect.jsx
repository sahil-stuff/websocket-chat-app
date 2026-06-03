import { useEffect, useState } from 'react';

/**
 * RippleEffect - Beautiful ripple animation on marker click
 * Expands from marker position and fades out
 * 
 * Requirements: Requirement 5 (Marker Click Interactions)
 * - Animates from scale 1 to scale 3.5 over 550ms
 * - Fades out during animation
 * - Positioned at marker location
 */
function RippleEffect({ position, color = '#7c3aed', onComplete }) {
  const [ripples, setRipples] = useState([]);

  useEffect(() => {
    if (!position) return;

    // Create new ripple
    const rippleId = Date.now();
    setRipples(prev => [...prev, { id: rippleId, position }]);

    // Remove ripple after animation completes
    const timer = setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== rippleId));
      if (onComplete) onComplete();
    }, 550);

    return () => clearTimeout(timer);
  }, [position, onComplete]);

  if (ripples.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[1500]">
      {ripples.map(ripple => (
        <div
          key={ripple.id}
          className="absolute"
          style={{
            left: ripple.position.x,
            top: ripple.position.y,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div
            className="ripple-animation"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: `3px solid ${color}`,
              animation: 'rippleExpand 550ms ease-out forwards'
            }}
          />
        </div>
      ))}

      <style jsx>{`
        @keyframes rippleExpand {
          0% {
            transform: scale(1);
            opacity: 0.7;
          }
          100% {
            transform: scale(3.5);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

export default RippleEffect;
