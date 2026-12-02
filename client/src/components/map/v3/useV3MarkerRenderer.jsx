/**
 * P3.04 — Single Authoritative V3 Marker Renderer
 *
 * Binds markers and spiderfy cluster expansion to registered entity identity
 * (never arrival order) and shares the 8-pulse animation budget.
 */

import React, { useCallback } from 'react';
import AvatarMarker from './AvatarMarker';
import TieredMarker from './TieredMarker';
import { useAnimationBudget } from './useAnimationBudget';
import { computeSpiderfyLayout } from '../utils/interactionGeometry';

export function getCanonicalEntityKey(marker, markerType) {
  const rawId = marker?._id || marker?.id || marker?.data?._id || marker?.data?.id || 'unknown';
  return `${markerType}:${String(rawId)}`;
}

export function useV3MarkerRenderer(presenceMap, { onSpiderfyCluster } = {}) {
  const { canAnimate, register, unregister } = useAnimationBudget();

  const renderMarker = useCallback((marker, markerType, { zIndexOffset, isSelected, onMarkerClick, onMarkerHover }) => {
    const entityKey = getCanonicalEntityKey(marker, markerType);

    if (markerType === 'friends') {
      const markerId = marker._id || marker.id || marker.data?._id;
      const presence = presenceMap?.get(markerId);
      return (
        <AvatarMarker
          key={entityKey}
          data={marker}
          isSelected={isSelected}
          onClick={onMarkerClick}
          onHover={onMarkerHover}
          zIndexOffset={zIndexOffset}
          canAnimate={canAnimate(entityKey)}
          onAnimationStart={register}
          onAnimationEnd={unregister}
          proximityLabel={presence?.proximityLabel}
          activityState={presence?.activityState}
        />
      );
    }

    if (markerType === 'userLocation') {
      return null;
    }

    return (
      <TieredMarker
        key={entityKey}
        serviceType={markerType}
        data={marker}
        isSelected={isSelected}
        onClick={onMarkerClick}
        onHover={onMarkerHover}
        zIndexOffset={zIndexOffset}
      />
    );
  }, [canAnimate, register, unregister, presenceMap]);

  const expandCluster = useCallback((members, centerPx, availableRect) => {
    const layout = computeSpiderfyLayout(members, centerPx, availableRect);
    if (onSpiderfyCluster) onSpiderfyCluster(layout);
    return layout;
  }, [onSpiderfyCluster]);

  return Object.assign(renderMarker, { expandCluster, getCanonicalEntityKey });
}
