/**
 * AvatarMarker - Marker with user avatar (for dating/users)
 */

import React, { useRef, useState, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { TextureLoader } from 'three';
import * as THREE from 'three';
import BaseMarker from './BaseMarker';

const AvatarMarker = ({ 
  position, 
  color = '#ec4899', 
  size = 0.8,
  onClick,
  onHover,
  label,
  avatar = null,
  isSelected = false,
  compatibilityScore = 0
}) => {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);

  // Load avatar texture if available
  const texture = useMemo(() => {
    if (avatar) {
      try {
        return new TextureLoader().load(avatar);
      } catch (error) {
        console.error('Error loading avatar texture:', error);
        return null;
      }
    }
    return null;
  }, [avatar]);

  // Pulse animation
  useFrame((state) => {
    if (meshRef.current) {
      const scale = isSelected ? 1.4 : (hovered ? 1.3 : 1.0);
      meshRef.current.scale.lerp(
        new THREE.Vector3(scale, scale, scale),
        0.1
      );
      
      // Gentle float
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.05;
    }
  });

  const handlePointerOver = (e) => {
    e.stopPropagation();
    setHovered(true);
    if (onHover) onHover(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    e.stopPropagation();
    setHovered(false);
    if (onHover) onHover(false);
    document.body.style.cursor = 'default';
  };

  const handleClick = (e) => {
    e.stopPropagation();
    if (onClick) onClick();
  };

  // Get color based on compatibility score
  const getCompatibilityColor = () => {
    if (compatibilityScore >= 80) return '#10b981'; // green
    if (compatibilityScore >= 60) return '#f59e0b'; // yellow
    if (compatibilityScore >= 40) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  const ringColor = compatibilityScore > 0 ? getCompatibilityColor() : color;

  return (
    <group position={position}>
      {/* Avatar sphere or colored sphere */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <sphereGeometry args={[size * 0.2, 32, 32]} />
        {texture ? (
          <meshStandardMaterial
            map={texture}
            emissive={color}
            emissiveIntensity={hovered ? 0.3 : 0.1}
          />
        ) : (
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={hovered ? 0.5 : 0.2}
            metalness={0.8}
            roughness={0.2}
          />
        )}
      </mesh>

      {/* Outer glow ring */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[size * 0.25, 32, 32]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={hovered ? 0.4 : 0.15}
        />
      </mesh>

      {/* Vertical line to ground */}
      <mesh position={[0, -position[1] / 2, 0]}>
        <cylinderGeometry args={[0.015, 0.015, Math.abs(position[1]), 8]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Ring at base with compatibility color */}
      <mesh position={[0, -position[1], 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size * 0.2, size * 0.25, 32]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={hovered ? 0.6 : 0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Pulsing outer ring for high compatibility */}
      {compatibilityScore >= 80 && (
        <mesh position={[0, -position[1], 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[size * 0.25, size * 0.35, 32]} />
          <meshBasicMaterial
            color={ringColor}
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
};

export default AvatarMarker;
