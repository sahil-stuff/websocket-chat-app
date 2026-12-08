// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import MapEngine from './MapEngine';

vi.mock('three', () => {
  const Scene = vi.fn(function () {
    this.background = null;
    this.fog = null;
    this.add = vi.fn();
    this.traverse = vi.fn();
  });

  const Color = vi.fn(function (hex) {
    this.hex = hex;
  });

  const Fog = vi.fn(function (color, near, far) {
    this.color = color;
    this.near = near;
    this.far = far;
  });

  const PerspectiveCamera = vi.fn(function (fov, aspect, near, far) {
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
    this.position = { set: vi.fn() };
    this.lookAt = vi.fn();
    this.updateProjectionMatrix = vi.fn();
  });

  const WebGLRenderer = vi.fn(function () {
    this.domElement = document.createElement('canvas');
    this.shadowMap = { enabled: false, type: null };
    this.info = { render: { calls: 0, triangles: 0 } };
    this.setSize = vi.fn();
    this.setPixelRatio = vi.fn();
    this.render = vi.fn();
    this.dispose = vi.fn();
  });

  const AmbientLight = vi.fn(function () {});

  const DirectionalLight = vi.fn(function () {
    this.position = { set: vi.fn() };
    this.castShadow = false;
    this.shadow = {
      camera: { left: 0, right: 0, top: 0, bottom: 0 },
      mapSize: { width: 0, height: 0 },
    };
  });

  const HemisphereLight = vi.fn(function () {});
  const PlaneGeometry = vi.fn(function () {});
  const MeshStandardMaterial = vi.fn(function () {});

  const Mesh = vi.fn(function () {
    this.rotation = { x: 0 };
    this.receiveShadow = false;
    this.name = '';
  });

  return {
    Scene,
    Color,
    Fog,
    PerspectiveCamera,
    WebGLRenderer,
    PCFSoftShadowMap: 2,
    AmbientLight,
    DirectionalLight,
    HemisphereLight,
    PlaneGeometry,
    MeshStandardMaterial,
    Mesh,
  };
});

vi.mock('three/examples/jsm/controls/OrbitControls', () => ({
  OrbitControls: vi.fn(function () {
    this.enableDamping = false;
    this.dampingFactor = 0;
    this.minDistance = 0;
    this.maxDistance = 0;
    this.maxPolarAngle = 0;
    this.update = vi.fn();
  }),
}));

describe('MapEngine palette and scale configuration', () => {
  let container;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('configures scene.background and scene.fog with non-null hex/numeric values', () => {
    const engine = new MapEngine(container);
    engine.init();

    expect(THREE.Color).toHaveBeenCalledTimes(1);
    const [bgColor] = THREE.Color.mock.calls[0];
    expect(bgColor).not.toBeNull();
    expect(typeof bgColor).toBe('number');
    expect(engine.scene.background).toBeTruthy();

    expect(THREE.Fog).toHaveBeenCalledTimes(1);
    const [fogColor, fogNear, fogFar] = THREE.Fog.mock.calls[0];
    expect(fogColor).not.toBeNull();
    expect(typeof fogColor).toBe('number');
    expect(typeof fogNear).toBe('number');
    expect(typeof fogFar).toBe('number');
    expect(fogNear).toBeGreaterThan(0);
    expect(fogFar).toBeGreaterThan(fogNear);
    expect(engine.scene.fog).toBeTruthy();
  });

  it('sets PerspectiveCamera frustum and OrbitControls scale bounds', () => {
    const engine = new MapEngine(container);
    engine.init();

    expect(THREE.PerspectiveCamera).toHaveBeenCalledTimes(1);
    const [, , near, far] = THREE.PerspectiveCamera.mock.calls[0];
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThanOrEqual(1000);
    expect(engine.camera.near).toBeGreaterThan(0);
    expect(engine.camera.far).toBeGreaterThanOrEqual(1000);

    expect(OrbitControls).toHaveBeenCalledTimes(1);
    expect(engine.controls.minDistance).toBeGreaterThanOrEqual(10);
    expect(engine.controls.maxDistance).toBeGreaterThanOrEqual(500);
    expect(engine.controls.maxPolarAngle).toBeLessThanOrEqual(Math.PI / 2);
  });
});
