/**
 * Marker clustering utilities
 */

/**
 * Simple grid-based clustering
 * @param {Array} markers - Array of markers with position
 * @param {number} gridSize - Grid cell size
 * @returns {Array} Clustered markers
 */
export const clusterMarkers = (markers, gridSize = 10) => {
  const clusters = new Map();

  markers.forEach(marker => {
    const gridX = Math.floor(marker.position.x / gridSize);
    const gridZ = Math.floor(marker.position.z / gridSize);
    const key = `${gridX},${gridZ}`;

    if (!clusters.has(key)) {
      clusters.set(key, {
        id: key,
        markers: [],
        position: {
          x: gridX * gridSize + gridSize / 2,
          y: 0,
          z: gridZ * gridSize + gridSize / 2
        },
        count: 0
      });
    }

    const cluster = clusters.get(key);
    cluster.markers.push(marker);
    cluster.count++;
  });

  return Array.from(clusters.values());
};

/**
 * Distance-based clustering (DBSCAN-like)
 * @param {Array} markers
 * @param {number} epsilon - Max distance for clustering
 * @param {number} minPoints - Min points to form cluster
 * @returns {Array} Clusters
 */
export const dbscanCluster = (markers, epsilon = 5, minPoints = 2) => {
  const clusters = [];
  const visited = new Set();
  const clustered = new Set();

  const getNeighbors = (marker) => {
    return markers.filter(m => {
      if (m.id === marker.id) return false;
      const dist = distance(marker.position, m.position);
      return dist <= epsilon;
    });
  };

  markers.forEach(marker => {
    if (visited.has(marker.id)) return;
    visited.add(marker.id);

    const neighbors = getNeighbors(marker);

    if (neighbors.length < minPoints) {
      // Noise point, add as single marker
      clusters.push({
        id: marker.id,
        markers: [marker],
        position: marker.position,
        count: 1
      });
    } else {
      // Start new cluster
      const cluster = {
        id: `cluster-${clusters.length}`,
        markers: [marker],
        position: { ...marker.position },
        count: 1
      };

      clustered.add(marker.id);

      // Expand cluster
      const queue = [...neighbors];
      while (queue.length > 0) {
        const point = queue.shift();
        
        if (!visited.has(point.id)) {
          visited.add(point.id);
          const pointNeighbors = getNeighbors(point);
          
          if (pointNeighbors.length >= minPoints) {
            queue.push(...pointNeighbors);
          }
        }

        if (!clustered.has(point.id)) {
          cluster.markers.push(point);
          cluster.count++;
          clustered.add(point.id);
        }
      }

      // Calculate cluster center
      const sumX = cluster.markers.reduce((sum, m) => sum + m.position.x, 0);
      const sumZ = cluster.markers.reduce((sum, m) => sum + m.position.z, 0);
      cluster.position = {
        x: sumX / cluster.count,
        y: 0,
        z: sumZ / cluster.count
      };

      clusters.push(cluster);
    }
  });

  return clusters;
};

/**
 * Calculate Euclidean distance between two 3D points
 */
const distance = (p1, p2) => {
  const dx = p2.x - p1.x;
  const dz = p2.z - p1.z;
  return Math.sqrt(dx * dx + dz * dz);
};

/**
 * Quadtree for spatial partitioning
 */
export class Quadtree {
  constructor(bounds, capacity = 4) {
    this.bounds = bounds; // {x, z, width, height}
    this.capacity = capacity;
    this.points = [];
    this.divided = false;
    this.northeast = null;
    this.northwest = null;
    this.southeast = null;
    this.southwest = null;
  }

  insert(point) {
    if (!this.contains(point)) {
      return false;
    }

    if (this.points.length < this.capacity) {
      this.points.push(point);
      return true;
    }

    if (!this.divided) {
      this.subdivide();
    }

    return (
      this.northeast.insert(point) ||
      this.northwest.insert(point) ||
      this.southeast.insert(point) ||
      this.southwest.insert(point)
    );
  }

  subdivide() {
    const { x, z, width, height } = this.bounds;
    const w = width / 2;
    const h = height / 2;

    this.northeast = new Quadtree({ x: x + w, z: z, width: w, height: h }, this.capacity);
    this.northwest = new Quadtree({ x: x, z: z, width: w, height: h }, this.capacity);
    this.southeast = new Quadtree({ x: x + w, z: z + h, width: w, height: h }, this.capacity);
    this.southwest = new Quadtree({ x: x, z: z + h, width: w, height: h }, this.capacity);

    this.divided = true;
  }

  contains(point) {
    const { x, z, width, height } = this.bounds;
    return (
      point.position.x >= x &&
      point.position.x < x + width &&
      point.position.z >= z &&
      point.position.z < z + height
    );
  }

  query(range, found = []) {
    if (!this.intersects(range)) {
      return found;
    }

    this.points.forEach(point => {
      if (this.pointInRange(point, range)) {
        found.push(point);
      }
    });

    if (this.divided) {
      this.northeast.query(range, found);
      this.northwest.query(range, found);
      this.southeast.query(range, found);
      this.southwest.query(range, found);
    }

    return found;
  }

  intersects(range) {
    const { x, z, width, height } = this.bounds;
    return !(
      range.x > x + width ||
      range.x + range.width < x ||
      range.z > z + height ||
      range.z + range.height < z
    );
  }

  pointInRange(point, range) {
    return (
      point.position.x >= range.x &&
      point.position.x <= range.x + range.width &&
      point.position.z >= range.z &&
      point.position.z <= range.z + range.height
    );
  }
}
