import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * HeatmapLayer - Render density heatmap on 3D map
 */
function HeatmapLayer({ mapEngine, data, intensity = 1.0, radius = 5 }) {
  const heatmapRef = useRef(null);

  useEffect(() => {
    if (!mapEngine || !data || data.length === 0) return;

    // Create heatmap texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillRect(0, 0, 512, 512);

    // Draw heat points
    data.forEach(point => {
      const x = ((point.lng + 180) / 360) * 512;
      const y = ((90 - point.lat) / 180) * 512;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(255, 0, 0, ${intensity})`);
      gradient.addColorStop(0.5, `rgba(255, 255, 0, ${intensity * 0.5})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    });

    // Create texture
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // Create plane mesh
    const geometry = new THREE.PlaneGeometry(100, 100);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    });

    const heatmap = new THREE.Mesh(geometry, material);
    heatmap.rotation.x = -Math.PI / 2;
    heatmap.position.y = 0.1;
    heatmap.name = 'heatmap';

    mapEngine.scene.add(heatmap);
    heatmapRef.current = heatmap;

    return () => {
      if (heatmapRef.current) {
        mapEngine.scene.remove(heatmapRef.current);
        heatmapRef.current.geometry.dispose();
        heatmapRef.current.material.dispose();
        texture.dispose();
      }
    };
  }, [mapEngine, data, intensity, radius]);

  return null;
}

export default HeatmapLayer;
