/**
 * MapScene - Three.js 3D globe scene
 */

import React, { Suspense, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { latLngToVector3 } from '../../utils/mapUtils';
import AvatarMarker from './markers/AvatarMarker';
import BaseMarker from './markers/BaseMarker';

const Globe = ({ radius = 5 }) => {
  return (
    <mesh>
      <sphereGeometry args={[radius, 64, 64]} />
      <meshStandardMaterial
        color="#1e293b"
        metalness={0.4}
        roughness={0.7}
        wireframe={false}
      />
    </mesh>
  );
};

const MapScene = ({ 
  markers = {},
  centerLocation = { lat: 0, lng: 0 },
  onMarkerClick,
  selectedMarkerId = null
}) => {
  const controlsRef = useRef();
  const [hoveredMarker, setHoveredMarker] = useState(null);

  const renderMarker = (marker) => {
    const position = latLngToVector3(marker.latitude, marker.longitude);
    const isSelected = selectedMarkerId === marker.id;

    const commonProps = {
      key: marker.id,
      position: [position.x, position.y, position.z],
      color: marker.color,
      size: marker.size,
      label: marker.label,
      isSelected,
      onClick: () => onMarkerClick && onMarkerClick(marker),
      onHover: (hovered) => setHoveredMarker(hovered ? marker : null)
    };

    // Use AvatarMarker for dating/user types
    if (marker.type === 'dating' || marker.type === 'user' || marker.type === 'crossedPath') {
      return (
        <AvatarMarker
          {...commonProps}
          avatar={marker.avatar}
          compatibilityScore={marker.compatibilityScore || 0}
        />
      );
    }

    // Use BaseMarker for business/event types
    return <BaseMarker {...commonProps} icon={marker.icon} />;
  };

  const allMarkers = Object.values(markers).flat();

  return (
    <div className="w-full h-full" style={{ minHeight: '500px' }}>
      <Canvas
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 2]}
        style={{ background: '#0f172a' }}
      >
        <PerspectiveCamera makeDefault position={[0, 0, 15]} fov={50} />
        
        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <pointLight position={[-10, -10, -5]} intensity={0.5} />

        {/* Stars background */}
        <Stars
          radius={100}
          depth={50}
          count={5000}
          factor={4}
          saturation={0}
          fade
          speed={1}
        />

        {/* Globe */}
        <Suspense fallback={null}>
          <Globe radius={5} />
        </Suspense>

        {/* Markers */}
        <Suspense fallback={null}>
          {allMarkers.map(marker => renderMarker(marker))}
        </Suspense>

        {/* Controls */}
        <OrbitControls
          ref={controlsRef}
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={7}
          maxDistance={30}
          autoRotate={false}
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* Hovered marker info */}
      {hoveredMarker && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-slate-900/90 backdrop-blur-sm text-white px-4 py-2 rounded-lg shadow-lg pointer-events-none">
          <div className="text-sm font-semibold">{hoveredMarker.label}</div>
          {hoveredMarker.distance && (
            <div className="text-xs text-slate-300">
              {hoveredMarker.distance < 1 
                ? `${Math.round(hoveredMarker.distance * 1000)}m away`
                : `${hoveredMarker.distance.toFixed(1)}km away`
              }
            </div>
          )}
          {hoveredMarker.compatibilityScore > 0 && (
            <div className="text-xs text-pink-300">
              {hoveredMarker.compatibilityScore}% compatible
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MapScene;
