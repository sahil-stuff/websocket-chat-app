// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const {
  mockPerspectiveCamera,
  mockOrbitControls,
  mockWebGLRenderer,
  mockScene,
} = vi.hoisted(() => {
  const mockSceneInstance = {
    background: null,
    fog: null,
    add: vi.fn(),
    remove: vi.fn(),
    traverse: vi.fn(),
  };

  const mockCameraInstance = {
    position: {
      x: 0,
      y: 0,
      z: 0,
      set: vi.fn(),
      clone: vi.fn(),
      lerpVectors: vi.fn(),
    },
    aspect: 1,
    lookAt: vi.fn(),
    updateProjectionMatrix: vi.fn(),
  };

  const mockDomElement = document.createElement('canvas');
  const mockRendererInstance = {
    domElement: mockDomElement,
    setSize: vi.fn(),
    setPixelRatio: vi.fn(),
    shadowMap: { enabled: false, type: null },
    render: vi.fn(),
    dispose: vi.fn(),
    info: { render: { calls: 0, triangles: 0 } },
  };

  const mockControlsInstance = {
    enableDamping: false,
    dampingFactor: 0,
    minDistance: 0,
    maxDistance: 0,
    maxPolarAngle: 0,
    update: vi.fn(),
  };

  return {
    mockPerspectiveCamera: vi.fn(function () {
      return mockCameraInstance;
    }),
    mockOrbitControls: vi.fn(function () {
      return mockControlsInstance;
    }),
    mockWebGLRenderer: vi.fn(function () {
      return mockRendererInstance;
    }),
    mockScene: vi.fn(function () {
      return mockSceneInstance;
    }),
  };
});

vi.mock('three', () => ({
  Scene: mockScene,
  Color: vi.fn(function () {
    return {};
  }),
  Fog: vi.fn(function () {
    return {};
  }),
  PerspectiveCamera: mockPerspectiveCamera,
  WebGLRenderer: mockWebGLRenderer,
  PCFSoftShadowMap: 'PCFSoftShadowMap',
  AmbientLight: vi.fn(function () {
    return {};
  }),
  DirectionalLight: vi.fn(function () {
    return {
      position: { set: vi.fn() },
      castShadow: false,
      shadow: {
        camera: {},
        mapSize: { width: 0, height: 0 },
      },
    };
  }),
  HemisphereLight: vi.fn(function () {
    return {};
  }),
  PlaneGeometry: vi.fn(function () {
    return { dispose: vi.fn() };
  }),
  MeshStandardMaterial: vi.fn(function () {
    return { dispose: vi.fn() };
  }),
  Mesh: vi.fn(function () {
    return {
      rotation: { x: 0 },
      position: { set: vi.fn() },
      receiveShadow: false,
      name: '',
    };
  }),
  ConeGeometry: vi.fn(function () {
    return { dispose: vi.fn() };
  }),
  Vector3: vi.fn(function () {
    return {};
  }),
}));

vi.mock('three/examples/jsm/controls/OrbitControls', () => ({
  OrbitControls: mockOrbitControls,
}));

import MapEngine from './MapEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mapEnginePath = path.resolve(__dirname, 'MapEngine.js');

describe('MapEngine', () => {
  let container;

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports MapEngine class and imports three and OrbitControls', () => {
    expect(typeof MapEngine).toBe('function');
    const source = fs.readFileSync(mapEnginePath, 'utf8');
    expect(source).toContain("import * as THREE from 'three'");
    expect(source).toContain("import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'");
    expect(source).toContain('export default MapEngine');
  });

  it('configures PerspectiveCamera frustum and OrbitControls on init without throwing', () => {
    const engine = new MapEngine(container);
    expect(() => engine.init()).not.toThrow();

    expect(mockPerspectiveCamera).toHaveBeenCalledWith(60, 800 / 600, expect.any(Number), expect.any(Number));
    const [, , near, far] = mockPerspectiveCamera.mock.calls[0];
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThanOrEqual(1000);
    expect(mockOrbitControls).toHaveBeenCalledWith(engine.camera, engine.renderer.domElement);
    expect(engine.controls.enableDamping).toBe(true);
    expect(engine.controls.dampingFactor).toBe(0.05);
    expect(engine.controls.minDistance).toBeGreaterThanOrEqual(10);
    expect(engine.controls.maxDistance).toBeGreaterThanOrEqual(500);
    expect(engine.controls.maxPolarAngle).toBeCloseTo(Math.PI / 2.1);

    engine.dispose();
  });

  it('exposes lifecycle methods (init, handleResize, animate, dispose)', () => {
    const engine = new MapEngine(container);
    expect(typeof engine.init).toBe('function');
    expect(typeof engine.handleResize).toBe('function');
    expect(typeof engine.animate).toBe('function');
    expect(typeof engine.dispose).toBe('function');

    engine.init();
    expect(engine.isInitialized).toBe(true);

    engine.handleResize();
    expect(engine.camera.updateProjectionMatrix).toHaveBeenCalled();

    engine.dispose();
    expect(engine.isInitialized).toBe(false);
    expect(window.cancelAnimationFrame).toHaveBeenCalledWith(1);
  });
});
