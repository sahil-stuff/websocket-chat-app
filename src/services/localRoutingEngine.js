function toRad(degrees) {
    return (degrees * Math.PI) / 180;
}

function toDeg(radians) {
    return (radians * 180) / Math.PI;
}

class LocalRoutingEngine {
    constructor() {
        this.R = 6371000; // Earth radius in meters
    }

    haversineDistance(a, b) {
        const dLat = toRad(b.lat - a.lat);
        const dLng = toRad(b.lng - a.lng);
        const aVal =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(a.lat)) *
                Math.cos(toRad(b.lat)) *
                Math.sin(dLng / 2) ** 2;
        const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));
        return this.R * c;
    }

    calculateBearing(a, b) {
        const dLng = toRad(b.lng - a.lng);
        const lat1 = toRad(a.lat);
        const lat2 = toRad(b.lat);

        const y = Math.sin(dLng) * Math.cos(lat2);
        const x =
            Math.cos(lat1) * Math.sin(lat2) -
            Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
        let bearing = toDeg(Math.atan2(y, x));
        return (bearing + 360) % 360;
    }

    getCompassDirection(bearing) {
        const val = Math.floor(bearing / 45 + 0.5);
        const arr = [
            'north',
            'northeast',
            'east',
            'southeast',
            'south',
            'southwest',
            'west',
            'northwest',
        ];
        return arr[val % 8];
    }

    getSpeed(profile) {
        switch (profile) {
            case 'driving':
                return 13.9;
            case 'cycling':
                return 4.2;
            case 'walking':
                return 1.4;
            default:
                return 13.9;
        }
    }

    getTurnModifier(prevBearing, segmentBearing) {
        let diff = prevBearing - segmentBearing;
        diff = ((diff % 360) + 360) % 360;
        if (diff > 180) {
            diff -= 360;
        }

        const absDiff = Math.abs(diff);
        const dir = diff < 0 ? 'right' : 'left';

        if (absDiff < 15) return 'straight';
        if (absDiff <= 45) return 'slight ' + dir;
        if (absDiff <= 135) return dir;
        if (absDiff <= 165) return 'sharp ' + dir;
        return 'u-turn';
    }

    getTurnInstruction(modifier) {
        if (modifier === 'straight') return 'Continue straight';
        if (modifier === 'u-turn') return 'Make a u-turn';
        return `Turn ${modifier}`;
    }

    generatePath(start, end) {
        const distance = this.haversineDistance(start, end);
        if (distance < 500) {
            return [start, end];
        }

        const numWaypoints = Math.ceil(distance / 1000);
        const points = [start];

        const bearing = this.calculateBearing(start, end);
        const perpBearing = (bearing + 90) % 360;

        const latStep = (end.lat - start.lat) / numWaypoints;
        const lngStep = (end.lng - start.lng) / numWaypoints;

        for (let i = 1; i < numWaypoints; i++) {
            let offset = Math.random() * 0.006 - 0.003;

            const offsetLat = Math.cos(toRad(perpBearing)) * offset;
            const offsetLng = Math.sin(toRad(perpBearing)) * offset;

            points.push({
                lat: start.lat + latStep * i + offsetLat,
                lng: start.lng + lngStep * i + offsetLng,
            });
        }
        points.push(end);
        return points;
    }

    generateRoute(start, end, profile = 'driving') {
        const speed = this.getSpeed(profile);
        const points = this.generatePath(start, end);

        let totalDistance = 0;
        let coordinates = [];
        let steps = [];

        coordinates.push([points[0].lng, points[0].lat]);

        let currentStep = null;

        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];

            const segmentDist = this.haversineDistance(p1, p2);
            const segmentBearing = this.calculateBearing(p1, p2);

            totalDistance += segmentDist;
            coordinates.push([p2.lng, p2.lat]);

            if (i === 0) {
                currentStep = {
                    instruction: `Head ${this.getCompassDirection(segmentBearing)} on route`,
                    modifier: 'straight',
                    name: '',
                    distance: segmentDist,
                    duration: segmentDist / speed,
                    bearing: segmentBearing,
                    maneuver_type: 'depart',
                };
                steps.push(currentStep);
            } else {
                const prevBearing = steps[steps.length - 1].bearing;
                const diff = prevBearing - segmentBearing;
                let normalizedDiff = ((diff % 360) + 360) % 360;
                if (normalizedDiff > 180) normalizedDiff -= 360;

                if (Math.abs(normalizedDiff) >= 15) {
                    const modifier = this.getTurnModifier(prevBearing, segmentBearing);
                    const instruction = this.getTurnInstruction(modifier);

                    currentStep = {
                        instruction,
                        modifier,
                        name: '',
                        distance: segmentDist,
                        duration: segmentDist / speed,
                        bearing: segmentBearing,
                        maneuver_type: 'turn',
                    };
                    steps.push(currentStep);
                } else {
                    currentStep.distance += segmentDist;
                    currentStep.duration += segmentDist / speed;
                }
            }
        }

        steps.push({
            instruction: 'You have arrived at your destination',
            modifier: 'straight',
            name: '',
            distance: 0,
            duration: 0,
            bearing: steps[steps.length - 1] ? steps[steps.length - 1].bearing : 0,
            maneuver_type: 'arrive',
        });

        const totalDuration = totalDistance / speed;

        return {
            distance: totalDistance,
            duration: totalDuration,
            geometry: {
                type: 'LineString',
                coordinates,
            },
            steps,
            provider: 'local',
            profile,
        };
    }
}

function getLocalRoute(start, end, profile = 'driving') {
    const engine = new LocalRoutingEngine();
    return engine.generateRoute(start, end, profile);
}

function formatDistance(meters) {
    if (meters < 1000) {
        return Math.round(meters) + ' m';
    }
    return (meters / 1000).toFixed(1) + ' km';
}

function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return mins + ' min';
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs} h ${remMins} min`;
}

module.exports = { LocalRoutingEngine, getLocalRoute, formatDistance, formatDuration };
