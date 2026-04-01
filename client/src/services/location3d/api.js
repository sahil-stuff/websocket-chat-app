import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/location3d';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error.response?.data || error);
  }
);

// Location API
export const locationAPI = {
  getAll: (options = {}) =>
    api.get('/locations', {
      params: options
    }),

  getNearby: (lng, lat, radius, options = {}) =>
    api.get('/nearby', {
      params: { lng, lat, radius, ...options }
    }),

  getWithinBounds: (bounds, options = {}) =>
    api.get('/bounds', {
      params: { ...bounds, ...options }
    }),

  getById: (id) => api.get(`/${id}`),

  create: (data) => api.post('/', data),

  update: (id, data) => api.put(`/${id}`, data),

  delete: (id) => api.delete(`/${id}`)
};

export default api;
