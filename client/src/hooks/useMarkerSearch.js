import { useMemo } from 'react';

/**
 * Custom hook for filtering and searching markers
 * Supports case-insensitive partial matching
 */
function useMarkerSearch(markers, query, filters = {}) {
  const { filteredMarkers, matchCount, highlightedMarkers } = useMemo(() => {
    if (!markers || markers.length === 0) {
      return {
        filteredMarkers: [],
        matchCount: 0,
        highlightedMarkers: []
      };
    }

    let result = [...markers];
    const highlighted = [];

    // Apply search query
    if (query && query.trim()) {
      const searchTerm = query.toLowerCase().trim();
      
      result = result.filter(marker => {
        const name = marker.data.name || marker.data.displayName || marker.data.title || '';
        const description = marker.data.description || marker.data.bio || '';
        const category = marker.data.category || '';
        
        const matches = 
          name.toLowerCase().includes(searchTerm) ||
          description.toLowerCase().includes(searchTerm) ||
          category.toLowerCase().includes(searchTerm);
        
        if (matches) {
          highlighted.push(marker.id);
        }
        
        return matches;
      });
    }

    // Apply age filters (for dating profiles)
    if (filters.minAge !== undefined || filters.maxAge !== undefined) {
      result = result.filter(marker => {
        if (marker.type !== 'dating') return true;
        
        const age = marker.data.age;
        if (age === undefined) return true;
        
        if (filters.minAge !== undefined && age < filters.minAge) return false;
        if (filters.maxAge !== undefined && age > filters.maxAge) return false;
        
        return true;
      });
    }

    // Apply category filter (for businesses and events)
    if (filters.categories && filters.categories.length > 0) {
      result = result.filter(marker => {
        if (!marker.data.category) return false;
        return filters.categories.includes(marker.data.category);
      });
    }

    // Apply date range filter (for events)
    if (filters.dateFrom || filters.dateTo) {
      result = result.filter(marker => {
        if (marker.type !== 'event') return true;
        if (!marker.data.date) return true;
        
        const eventDate = new Date(marker.data.date);
        
        if (filters.dateFrom) {
          const fromDate = new Date(filters.dateFrom);
          if (eventDate < fromDate) return false;
        }
        
        if (filters.dateTo) {
          const toDate = new Date(filters.dateTo);
          if (eventDate > toDate) return false;
        }
        
        return true;
      });
    }

    // Apply rating filter (for businesses)
    if (filters.minRating !== undefined) {
      result = result.filter(marker => {
        if (marker.type !== 'business') return true;
        if (marker.data.rating === undefined) return true;
        
        return marker.data.rating >= filters.minRating;
      });
    }

    // Apply online only filter (for friends)
    if (filters.onlineOnly) {
      result = result.filter(marker => {
        if (marker.type !== 'user') return true;
        return marker.data.isOnline === true;
      });
    }

    return {
      filteredMarkers: result,
      matchCount: result.length,
      highlightedMarkers: highlighted
    };
  }, [markers, query, filters]);

  return {
    filteredMarkers,
    matchCount,
    highlightedMarkers
  };
}

export default useMarkerSearch;
export { useMarkerSearch };
