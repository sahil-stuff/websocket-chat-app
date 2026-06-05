import React, { useMemo, useCallback } from 'react';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import ServiceMarkerV2 from './ServiceMarkerV2';
import { CLUSTER_RADIUS, CLUSTER_DISABLE_ZOOM, Z_INDEX_PRIORITY, SERVICE_TYPES } from './constants';
import { runMarkerPipeline } from './markerPipeline';

function getDominantType(cluster) {
  const childMarkers = cluster.getAllChildMarkers();
  const counts = {};
  for (const m of childMarkers) {
    const type = m.options?.serviceType || 'userLocation';
    counts[type] = (counts[type] || 0) + 1;
  }
  let maxType = 'userLocation';
  let maxCount = 0;
  for (const [type, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxType = type;
      maxCount = count;
    }
  }
  return maxType;
}

function createClusterIcon(cluster) {
  const count = cluster.getChildCount();
  const dominantType = getDominantType(cluster);
  const config = SERVICE_TYPES[dominantType] || SERVICE_TYPES.userLocation;

  return L.divIcon({
    html: `<div class="v2-cluster-icon" style="background: ${config.gradient};">
      <span class="v2-cluster-emoji">${config.emoji}</span>
      <span class="v2-cluster-count">${count}</span>
    </div>`,
    className: 'v2-cluster-wrapper',
    iconSize: L.point(44, 44),
    iconAnchor: L.point(22, 22),
  });
}

function MarkerLayer({ markers, activeLayers, viewportBounds, selectedMarkerId, onMarkerClick, onMarkerHover, onClusterPreview, renderMarker }) {
  const visibleMarkers = useMemo(() => {
    return runMarkerPipeline(markers, { viewportBounds, activeLayers });
  }, [markers, activeLayers, viewportBounds]);

  const handleClusterClick = useCallback((event) => {
    const cluster = event.layer;
    const childMarkers = cluster.getAllChildMarkers();
    const previewData = childMarkers.slice(0, 6).map((m) => ({
      id: m.options?.markerId,
      name: m.options?.markerName || 'Unknown',
      type: m.options?.serviceType || 'userLocation',
    }));
    const total = childMarkers.length;
    const center = cluster.getLatLng();

    if (onClusterPreview) {
      onClusterPreview({ markers: previewData, total, center });
    }
  }, [onClusterPreview]);

  return (
    <MarkerClusterGroup
      chunkedLoading
      maxClusterRadius={CLUSTER_RADIUS}
      disableClusteringAtZoom={CLUSTER_DISABLE_ZOOM}
      spiderfyOnMaxZoom
      showCoverageOnHover={false}
      zoomToBoundsOnClick={!onClusterPreview}
      iconCreateFunction={createClusterIcon}
      onClick={onClusterPreview ? handleClusterClick : undefined}
    >
      {visibleMarkers.map((marker) => {
        const markerType = marker.layer || marker.type || 'userLocation';
        const zIndexOffset = Z_INDEX_PRIORITY[markerType] || 400;
        const isSelected = selectedMarkerId === (marker._id || marker.id);

        if (renderMarker) {
          const custom = renderMarker(marker, markerType, { zIndexOffset, isSelected, onMarkerClick, onMarkerHover });
          if (custom) return custom;
        }

        return (
          <ServiceMarkerV2
            key={marker._id || marker.id}
            serviceType={markerType}
            data={marker}
            isSelected={isSelected}
            onClick={onMarkerClick}
            onHover={onMarkerHover}
            zIndexOffset={zIndexOffset}
          />
        );
      })}
    </MarkerClusterGroup>
  );
}

export default React.memo(MarkerLayer);
