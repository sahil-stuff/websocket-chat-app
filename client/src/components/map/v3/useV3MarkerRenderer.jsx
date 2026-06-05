import React, { useCallback } from 'react';
import AvatarMarker from './AvatarMarker';
import TieredMarker from './TieredMarker';
import { useAnimationBudget } from './useAnimationBudget';

export function useV3MarkerRenderer(presenceMap) {
  const { canAnimate, register, unregister } = useAnimationBudget();

  const renderMarker = useCallback((marker, markerType, { zIndexOffset, isSelected, onMarkerClick, onMarkerHover }) => {
    if (markerType === 'friends') {
      const markerId = marker._id || marker.id || marker.data?._id;
      const presence = presenceMap?.get(markerId);
      return (
        <AvatarMarker
          key={markerId}
          data={marker}
          isSelected={isSelected}
          onClick={onMarkerClick}
          onHover={onMarkerHover}
          zIndexOffset={zIndexOffset}
          canAnimate={canAnimate(markerId)}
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
        key={marker._id || marker.id}
        serviceType={markerType}
        data={marker}
        isSelected={isSelected}
        onClick={onMarkerClick}
        onHover={onMarkerHover}
        zIndexOffset={zIndexOffset}
      />
    );
  }, [canAnimate, register, unregister, presenceMap]);

  return renderMarker;
}
