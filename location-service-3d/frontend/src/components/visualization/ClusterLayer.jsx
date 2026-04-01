import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clusterLocations } from '../../utils/clusterUtils';

/**
 * ClusterLayer - Render clustered markers for performance
 */
function ClusterLayer({ mapEngine, locations, clusterRadius = 50 }) {
  const clustersRef = useRef([]);

  useEffect(() => {
    if (!mapEngine || !locations || locations.length === 0) return;

    // Clear previous clusters
    clustersRef.current.forEach(cluster => {
      mapEngine.scene.remove(cluster);
      cluster.geometry.dispose();
      cluster.material.dispose();
    });
    clustersRef.current = [];

    // Cluster locations
    const clusters = clusterLocations(locations, clusterRadius);

    // Render clusters
    clusters.forEach(cluster => {
      const size = Math.min(cluster.count / 10, 5);
      const geometry = new THREE.SphereGeometry(size, 16, 16);
      const material = new THREE.MeshStandardMaterial({
        color: cluster.count > 50 ? 0xff0000 : cluster.count > 20 ? 0xffaa00 : 0x00ff00,
        emissive: 0x333333,
        emissiveIntensity: 0.2
      });

      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.set(cluster.center.x, size, cluster.center.z);
      sphere.castShadow = true;
      sphere.userData = { type: 'cluster', count: cluster.count };

      mapEngine.scene.add(sphere);
      clustersRef.current.push(sphere);
    });

    return () => {
      clustersRef.current.forEach(cluster => {
        mapEngine.scene.remove(cluster);
        cluster.geometry.dispose();
        cluster.material.dispose();
      });
    };
  }, [mapEngine, locations, clusterRadius]);

  return null;
}

export default ClusterLayer;
