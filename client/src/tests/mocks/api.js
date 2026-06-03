import { vi } from 'vitest';

const defaultResponses = {
  get: { data: {} },
  post: { data: {} },
  put: { data: {} },
  delete: { data: {} },
};

const responseOverrides = new Map();

const api = {
  get: vi.fn((url, config) => {
    const override = responseOverrides.get(`GET:${url}`);
    if (override) {
      return override instanceof Error
        ? Promise.reject(override)
        : Promise.resolve(override);
    }
    return Promise.resolve(defaultResponses.get);
  }),

  post: vi.fn((url, data, config) => {
    const override = responseOverrides.get(`POST:${url}`);
    if (override) {
      return override instanceof Error
        ? Promise.reject(override)
        : Promise.resolve(override);
    }
    return Promise.resolve(defaultResponses.post);
  }),

  put: vi.fn((url, data, config) => {
    const override = responseOverrides.get(`PUT:${url}`);
    if (override) {
      return override instanceof Error
        ? Promise.reject(override)
        : Promise.resolve(override);
    }
    return Promise.resolve(defaultResponses.put);
  }),

  delete: vi.fn((url, config) => {
    const override = responseOverrides.get(`DELETE:${url}`);
    if (override) {
      return override instanceof Error
        ? Promise.reject(override)
        : Promise.resolve(override);
    }
    return Promise.resolve(defaultResponses.delete);
  }),

  interceptors: {
    request: { use: vi.fn(), eject: vi.fn() },
    response: { use: vi.fn(), eject: vi.fn() },
  },

  // Test helper: configure response for a specific endpoint
  __setResponse: (method, url, response) => {
    responseOverrides.set(`${method.toUpperCase()}:${url}`, response);
  },

  // Test helper: configure error for a specific endpoint
  __setError: (method, url, error) => {
    responseOverrides.set(
      `${method.toUpperCase()}:${url}`,
      error instanceof Error ? error : new Error(error)
    );
  },

  // Test helper: reset all overrides
  __reset: () => {
    responseOverrides.clear();
    api.get.mockClear();
    api.post.mockClear();
    api.put.mockClear();
    api.delete.mockClear();
  },
};

export default api;
