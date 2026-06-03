import { useState, useRef, useCallback, useEffect } from 'react';
import api from '../services/api';

const GEOCODE_DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = 8;

const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  if (cache.size > 100) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(key, { data, ts: Date.now() });
}

function parseGeocodeResponse(response) {
  return (response.data?.data || response.data || [])
    .slice(0, MAX_RESULTS)
    .map((item) => ({
      lat: parseFloat(item.latitude || item.lat),
      lng: parseFloat(item.longitude || item.lng || item.lon),
      name: item.name || item.display_name || 'Unknown',
      address: item.address || {},
      source: 'geocode',
    }));
}

async function fetchGeocodeResults(query, apiInstance = api, signal) {
  const trimmed = (query || '').trim();
  if (trimmed.length < MIN_QUERY_LENGTH) return [];

  try {
    const response = await apiInstance.get('/location/search', {
      params: { q: trimmed },
      signal,
      timeout: 6000,
    });
    return parseGeocodeResponse(response);
  } catch (err) {
    if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return [];
    return [];
  }
}

function useGeocode() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const timerRef = useRef(null);

  const search = useCallback((query) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    const trimmed = (query || '').trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    timerRef.current = setTimeout(async () => {
      const cacheKey = trimmed.toLowerCase();
      const cached = getCached(cacheKey);
      if (cached) {
        setResults(cached);
        setLoading(false);
        return;
      }

      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const data = await fetchGeocodeResults(trimmed, api, controller.signal);
        if (controller.signal.aborted) return;

        setCache(cacheKey, data);
        setResults(data);
        setLoading(false);
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
        setError('Search failed');
        setResults([]);
        setLoading(false);
      }
    }, GEOCODE_DEBOUNCE_MS);
  }, []);

  const clear = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (abortRef.current) abortRef.current.abort();
    setResults([]);
    setLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  return { results, loading, error, search, clear };
}

export default useGeocode;
export { useGeocode, fetchGeocodeResults, parseGeocodeResponse, MIN_QUERY_LENGTH, GEOCODE_DEBOUNCE_MS, MAX_RESULTS };
