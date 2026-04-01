import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * PathLayer - Render animated paths between locations
 */
function PathLayer({ mapEngine, paths, color = 0x00ff00, animated = true }) {
  const pathsRef = useRef([]);

  useEffect(() => {
    if (!mapEngine || !paths || paths.length === 0) return;

    // Clear previous paths
    pathsRef.current.forEach(path => {
      mapEngine.scene.remove(path);
      path.geometry.dispose();
      path.material.dispose();
    });
    pathsRef.current = [];

    // Create paths
    paths.forEach(path => {
      const points = path.points.map(p => new THREE.Vector3(p.x, p.y + 0.5, p.z));
      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeometry = new THREE.TubeGeometry(curve, 64, 0.2, 8, false);
      
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.7
      });

      const tube = new THREE.Mesh(tubeGeometry, material);
      tube.userData = { type: 'path', id: path.id };

      mapEngine.scene.add(tube);
      pathsRef.current.push(tube);

      // Animated flow effect
      if (animated) {
        const flowGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        const flowMaterial = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          emissive: 0xffffff,
          emissiveIntensity: 1
        });
        const flowMarker = new THREE.Mesh(flowGeometry, flowMaterial);
        
        let progress = 0;
        const animate = () => {
          progress += 0.01;
          if (progress > 1) progress = 0;
          
          const point = curve.getPoint(progress);
          flowMarker.position.copy(point);
          
          requestAnimationFrame(animate);
        };
        
        mapEngine.scene.add(flowMarker);
        pathsRef.current.push(flowMarker);
        animate();
      }
    });

    return () => {
      pathsRef.current.forEach(path => {
        mapEngine.scene.remove(path);
        path.geometry.dispose();
        path.material.dispose();
      });
    };
  }, [mapEngine, paths, color, animated]);

  return null;
}

export default PathLayer;
