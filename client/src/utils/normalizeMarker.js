/**
 * Canonical marker normalizer.
 * Flattens all known nesting patterns into a uniform shape for consumers.
 */

function resolveLabel(marker) {
  return (
    marker?.name ||
    marker?.displayName ||
    marker?.data?.data?.name ||
    marker?.data?.data?.displayName ||
    marker?.data?.data?.title ||
    marker?.data?.data?.handle ||
    marker?.data?.name ||
    marker?.data?.displayName ||
    marker?.data?.title ||
    marker?.data?.handle ||
    marker?.title ||
    marker?.handle ||
    null
  );
}

function resolveAvatar(marker) {
  return (
    marker?.avatar ||
    marker?.data?.data?.avatar ||
    marker?.data?.data?.primaryPhoto ||
    marker?.data?.avatar ||
    marker?.data?.primaryPhoto ||
    marker?.data?.mainProfile?.avatar ||
    marker?.data?.coverImage ||
    marker?.data?.photos?.[0] ||
    null
  );
}

function resolvePosition(marker) {
  if (marker?.position?.lat != null && marker?.position?.lng != null) {
    return marker.position;
  }
  if (marker?.data?.position?.lat != null && marker?.data?.position?.lng != null) {
    return marker.data.position;
  }
  if (marker?.data?.location?.coordinates) {
    const [lng, lat] = marker.data.location.coordinates;
    return { lat, lng };
  }
  if (marker?.data?.latitude != null && marker?.data?.longitude != null) {
    return { lat: marker.data.latitude, lng: marker.data.longitude };
  }
  return null;
}

function resolveId(marker) {
  return (
    marker?.data?.data?._id ||
    marker?.data?._id ||
    marker?.data?.id ||
    marker?._id ||
    marker?.id ||
    null
  );
}

export function normalizeMarker(marker) {
  if (!marker) return null;

  const type = marker?.layer || marker?.type || marker?.serviceType || marker?.data?.layer || marker?.data?.type || 'userLocation';
  const label = resolveLabel(marker) || 'Unknown';
  const avatar = resolveAvatar(marker);
  const position = resolvePosition(marker);
  const id = resolveId(marker);
  const distance = marker?.data?.data?.distance ?? marker?.data?.distance ?? marker?.distance ?? null;
  const rating = marker?.data?.data?.rating ?? marker?.data?.rating ?? marker?.rating ?? null;
  const status = marker?.data?.data?.status ?? marker?.data?.status ?? null;

  return {
    id,
    type,
    label,
    avatar,
    position,
    status,
    distance,
    rating,
    raw: marker,
  };
}
