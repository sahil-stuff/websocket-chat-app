/**
 * P2.03 — Unified Map Motion Clock, Handle Registry & Camera Flight Controller
 *
 * One RAF motion clock per visible map; keeps per-frame positions in a mutable
 * store outside React state, pauses on hidden visibility, adapts quality
 * under sustained >20ms/>25ms frame times, and cancels camera flights on user input.
 */

import { useEffect, useRef, useCallback } from 'react';
import { MotionEntityBuffer, cubicBezierEase } from '../utils/motionEngine.js';
import { computeCameraDurationSec } from '../utils/interactionGeometry.js';

export const MAX_ANIMATED_MARKERS = 200;
export const LOW_QUALITY_ANIMATED_MARKERS = 100;
export const MAX_SIMULTANEOUS_PULSES = 8;

/**
 * Pure controller (testable without DOM/React) managing entities, handles,
 * quality adaptation, and interruptible camera flights.
 */
export class AliveMotionController {
  constructor(options = {}) {
    this.entities = new Map(); // id -> MotionEntityBuffer
    this.handles = new Map(); // id -> { setLatLng?, remove?, setHeading? }
    this.frameDurationsMs = [];
    this.qualityTier = 'HIGH'; // 'HIGH' | 'MEDIUM_NO_BLUR' | 'LOW_30FPS'
    this.highFrameSinceMs = null;
    this.lowFrameSinceMs = null;
    this.clockOffsetMs = 0;
    this.paused = false;
    this.cameraFlight = null; // { startCenter, targetCenter, startTimeMs, durationMs, cancelled }
    this.onQualityChange = options.onQualityChange || null;
    this.onResumeSnapshotNeeded = options.onResumeSnapshotNeeded || null;
  }

  registerHandle(entityId, handle) {
    if (!entityId || !handle) return;
    this.handles.set(entityId, handle);
  }

  unregisterHandle(entityId) {
    this.handles.delete(entityId);
  }

  pushPacket(entityId, packet, nowMs = Date.now()) {
    let buf = this.entities.get(entityId);
    if (!buf) {
      buf = new MotionEntityBuffer(entityId);
      this.entities.set(entityId, buf);
    }
    return buf.pushSample(packet, nowMs);
  }

  revokeEntity(entityId) {
    const buf = this.entities.get(entityId);
    if (buf) buf.revoke();
    const handle = this.handles.get(entityId);
    if (handle && typeof handle.remove === 'function') {
      handle.remove();
    }
    this.entities.delete(entityId);
    this.handles.delete(entityId);
  }

  startCameraFlight(startCenter, targetCenter, distancePx, nowMs = performance.now()) {
    const durationMs = computeCameraDurationSec(distancePx) * 1000;
    this.cameraFlight = {
      startCenter,
      targetCenter,
      startTimeMs: nowMs,
      durationMs,
      cancelled: false,
      completed: false,
    };
    return this.cameraFlight;
  }

  /**
   * User drag/wheel/touch immediately cancels automated camera; never resumes
   * without an explicit new startCameraFlight() call.
   */
  cancelCameraFlight() {
    if (this.cameraFlight) {
      this.cameraFlight.cancelled = true;
      this.cameraFlight = null;
    }
  }

  stepCamera(nowMs = performance.now()) {
    if (!this.cameraFlight || this.cameraFlight.cancelled || this.cameraFlight.completed) {
      return null;
    }
    const elapsed = Math.max(0, nowMs - this.cameraFlight.startTimeMs);
    const u = Math.min(1, elapsed / Math.max(1, this.cameraFlight.durationMs));
    const eased = cubicBezierEase(u);
    const x = this.cameraFlight.startCenter.x + (this.cameraFlight.targetCenter.x - this.cameraFlight.startCenter.x) * eased;
    const y = this.cameraFlight.startCenter.y + (this.cameraFlight.targetCenter.y - this.cameraFlight.startCenter.y) * eased;
    if (u >= 1) {
      this.cameraFlight.completed = true;
      this.cameraFlight = null;
    }
    return { x, y, done: u >= 1 };
  }

  recordFrameDuration(frameMs, nowMs = performance.now()) {
    this.frameDurationsMs.push(frameMs);
    if (this.frameDurationsMs.length > 60) this.frameDurationsMs.shift();
    const sorted = [...this.frameDurationsMs].sort((a, b) => a - b);
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(0.95 * (sorted.length - 1)))] || 0;

    let nextTier = this.qualityTier;
    if (p95 > 25) {
      if (this.highFrameSinceMs === null) this.highFrameSinceMs = nowMs;
      if (nowMs - this.highFrameSinceMs >= 5000) nextTier = 'LOW_30FPS';
      this.lowFrameSinceMs = null;
    } else if (p95 > 20) {
      if (this.highFrameSinceMs === null) this.highFrameSinceMs = nowMs;
      if (nowMs - this.highFrameSinceMs >= 5000 && this.qualityTier === 'HIGH') {
        nextTier = 'MEDIUM_NO_BLUR';
      }
      this.lowFrameSinceMs = null;
    } else if (p95 < 14) {
      this.highFrameSinceMs = null;
      if (this.qualityTier !== 'HIGH') {
        if (this.lowFrameSinceMs === null) this.lowFrameSinceMs = nowMs;
        if (nowMs - this.lowFrameSinceMs >= 30000) nextTier = 'HIGH';
      }
    } else {
      this.highFrameSinceMs = null;
      this.lowFrameSinceMs = null;
    }

    if (nextTier !== this.qualityTier) {
      this.qualityTier = nextTier;
      if (this.onQualityChange) this.onQualityChange(nextTier);
    }
  }

  step(tServerEstimateMs, options = {}) {
    if (this.paused) return 0;
    const maxAnimated = this.qualityTier === 'HIGH' ? MAX_ANIMATED_MARKERS : LOW_QUALITY_ANIMATED_MARKERS;
    let updated = 0;

    for (const [id, buf] of this.entities.entries()) {
      if (updated >= maxAnimated) break;
      const result = buf.evaluate(tServerEstimateMs, options);
      if (!result) continue;
      const handle = this.handles.get(id);
      if (result.status === 'EXPIRED') {
        if (handle && typeof handle.remove === 'function') handle.remove();
        this.entities.delete(id);
        continue;
      }
      if (handle && typeof handle.setLatLng === 'function' && result.position) {
        handle.setLatLng([result.position.lat, result.position.lng]);
        if (typeof handle.setHeading === 'function' && result.headingDeg !== null) {
          handle.setHeading(result.headingDeg);
        }
        updated++;
      }
    }
    return updated;
  }

  pause() {
    this.paused = true;
    this.cancelCameraFlight();
  }

  resume() {
    this.paused = false;
    if (this.onResumeSnapshotNeeded) this.onResumeSnapshotNeeded();
  }
}

export function useAliveMotion({ enabled = true, onQualityChange, onResumeSnapshotNeeded } = {}) {
  const controllerRef = useRef(null);
  if (!controllerRef.current) {
    controllerRef.current = new AliveMotionController({ onQualityChange, onResumeSnapshotNeeded });
  }

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    const ctrl = controllerRef.current;
    let rafId = null;
    let lastFrameMs = performance.now();

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        ctrl.pause();
      } else {
        ctrl.resume();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const tick = (nowMs) => {
      const dt = nowMs - lastFrameMs;
      lastFrameMs = nowMs;
      if (ctrl.qualityTier === 'LOW_30FPS' && dt < 32) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      ctrl.recordFrameDuration(dt, nowMs);
      ctrl.step(Date.now() + ctrl.clockOffsetMs);
      ctrl.stepCamera(nowMs);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  const registerHandle = useCallback((id, handle) => controllerRef.current.registerHandle(id, handle), []);
  const unregisterHandle = useCallback((id) => controllerRef.current.unregisterHandle(id), []);
  const pushPacket = useCallback((id, packet) => controllerRef.current.pushPacket(id, packet), []);
  const revokeEntity = useCallback((id) => controllerRef.current.revokeEntity(id), []);
  const cancelCameraFlight = useCallback(() => controllerRef.current.cancelCameraFlight(), []);

  return {
    controller: controllerRef.current,
    registerHandle,
    unregisterHandle,
    pushPacket,
    revokeEntity,
    cancelCameraFlight,
  };
}
