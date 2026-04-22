/**
 * DarkMapTiles - Custom dark-themed map tiles matching mockup
 * Creates a stylized dark map background with grid, roads, parks, and water
 */

const DarkMapTiles = ({ isDark = true }) => {
  const bgColor = isDark ? '#1a1a2e' : '#f0eeea';
  const gridColor = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
  const roadColor = isDark ? '#2d2d44' : '#ddd';
  const majorRoadColor = isDark ? '#3a3a55' : '#c8c8c8';
  const parkColor = isDark ? 'rgba(34,80,50,0.4)' : 'rgba(144,200,130,0.4)';
  const waterColor = isDark ? 'rgba(22,55,90,0.5)' : 'rgba(100,160,220,0.4)';

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: bgColor,
        zIndex: 0, // Changed back to 0 to be in the map pane layer
        pointerEvents: 'none'
      }}
      className="dark-map-tiles"
    >
      {/* Grid pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(${gridColor} 1px, transparent 1px),
            linear-gradient(90deg, ${gridColor} 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
          pointerEvents: 'none'
        }}
      />

      {/* Horizontal roads */}
      <div style={{ position: 'absolute', height: '6px', left: 0, right: 0, top: '30%', background: majorRoadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', height: '6px', left: 0, right: 0, top: '55%', background: majorRoadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', height: '3px', left: 0, right: 0, top: '42%', background: roadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', height: '3px', left: 0, right: 0, top: '68%', background: roadColor, borderRadius: '3px' }} />

      {/* Vertical roads */}
      <div style={{ position: 'absolute', width: '6px', top: 0, bottom: 0, left: '35%', background: majorRoadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', width: '6px', top: 0, bottom: 0, left: '65%', background: majorRoadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', width: '3px', top: 0, bottom: 0, left: '22%', background: roadColor, borderRadius: '3px' }} />
      <div style={{ position: 'absolute', width: '3px', top: 0, bottom: 0, left: '80%', background: roadColor, borderRadius: '3px' }} />

      {/* Park */}
      <div style={{
        position: 'absolute',
        left: '40%',
        top: '20%',
        width: '120px',
        height: '80px',
        background: parkColor,
        borderRadius: '12px'
      }} />

      {/* Water */}
      <div style={{
        position: 'absolute',
        left: '55%',
        top: '60%',
        width: '80px',
        height: '50px',
        background: waterColor,
        borderRadius: '50%'
      }} />
    </div>
  );
};

export default DarkMapTiles;
