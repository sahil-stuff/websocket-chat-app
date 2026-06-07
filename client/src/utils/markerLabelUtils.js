/**
 * Canonical marker label resolver.
 * Handles the nested data structure from useMapData → MarkerLayer → ServiceMarkerV2 → selectedMarker.
 */
export function resolveMarkerName(marker) {
  return (
    marker?.data?.data?.name ||
    marker?.data?.data?.displayName ||
    marker?.data?.data?.title ||
    marker?.data?.name ||
    marker?.data?.displayName ||
    marker?.data?.title ||
    marker?.name ||
    marker?.displayName ||
    marker?.title ||
    'Unknown'
  );
}
