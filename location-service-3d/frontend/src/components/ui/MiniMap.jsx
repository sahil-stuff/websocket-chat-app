import { useEffect, useRef } from 'react';

/**
 * MiniMap - 2D overview map in corner
 */
function MiniMap({ cameraPosition, markers, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * width;
      const y = (i / 10) * height;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw markers
    if (markers && markers.length > 0) {
      markers.forEach(marker => {
        const x = ((marker.x + 100) / 200) * width;
        const y = ((marker.z + 100) / 200) * height;
        
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Draw camera position
    if (cameraPosition) {
      const x = ((cameraPosition.x + 100) / 200) * width;
      const y = ((cameraPosition.z + 100) / 200) * height;
      
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [cameraPosition, markers]);

  return (
    <div className={`${className}`}>
      <canvas
        ref={canvasRef}
        width={200}
        height={200}
        className="rounded-lg border border-white/10"
      />
    </div>
  );
}

export default MiniMap;
