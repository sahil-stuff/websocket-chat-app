/**
 * Map Service
 * 
 * Handles map utilities, clustering, and geocoding
 * 
 * @module services/mapService
 */

const logger = require('../utils/logger');

class MapService {
    clusterMarkers(markers, zoom) {
        try {
            const gridSize = this.calculateGridSize(zoom);
            const clusters = {};

            markers.forEach(marker => {
                const gridKey = `${Math.floor(marker.lat / gridSize)}_${Math.floor(marker.lng / gridSize)}`;

                if (!clusters[gridKey]) {
                    clusters[gridKey] = {
                        lat: marker.lat,
                        lng: marker.lng,
                        count: 0,
                        markers: []
                    };
                }

                clusters[gridKey].count++;
                clusters[gridKey].markers.push(marker);

                // Update cluster center (average position)
                const cluster = clusters[gridKey];
                cluster.lat = (cluster.lat * (cluster.count - 1) + marker.lat) / cluster.count;
                cluster.lng = (cluster.lng * (cluster.count - 1) + marker.lng) / cluster.count;
            });

            return Object.values(clusters);
        } catch (error) {
            logger.error('Error clustering markers', { error: error.message });
            throw error;
        }
    }

    calculateGridSize(zoom) {
        // Grid size decreases as zoom increases
        return 0.1 / Math.pow(2, zoom);
    }

    generateHeatMap(points, options = {}) {
        try {
            const { radius = 50, maxIntensity = 1 } = options;

            // Simple heat map generation
            // In production, use a library like heatmap.js
            return points.map(point => ({
                ...point,
                intensity: point.weight || 1
            }));
        } catch (error) {
            logger.error('Error generating heat map', { error: error.message });
            throw error;
        }
    }

    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000; // Earth's radius in meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c;
    }
}

module.exports = new MapService();
