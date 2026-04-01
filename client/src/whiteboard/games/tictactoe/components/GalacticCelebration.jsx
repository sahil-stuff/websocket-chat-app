/**
 * GalacticCelebration - Epic 3D Winner Celebration
 * Beautiful galactic animation using Three.js
 */

import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// Animated particles that swirl around
function ParticleRing({ color }) {
  const particlesRef = useRef();
  const count = 150;
  
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = 3 + Math.random() * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
  }
  
  useFrame((state) => {
    if (particlesRef.current) {
      // Slower, more graceful rotation
      particlesRef.current.rotation.z = state.clock.elapsedTime * 0.3;
      particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.15;
    }
  });
  
  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        color={color}
        transparent
        opacity={0.8}
        sizeAttenuation
      />
    </points>
  );
}

// Rotating symbol sphere
function WinnerSphere({ symbol, color }) {
  const groupRef = useRef();
  const meshRef = useRef();
  
  useFrame((state) => {
    if (groupRef.current) {
      // Slower, more majestic rotation
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.8;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
    }
    if (meshRef.current) {
      // Gentler pulse
      meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.05);
    }
  });
  
  return (
    <group ref={groupRef}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          metalness={0.8}
          roughness={0.2}
          wireframe
        />
      </mesh>
      
      {/* Inner glow sphere */}
      <mesh scale={0.8}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.3}
        />
      </mesh>
    </group>
  );
}

// Expanding energy waves
function EnergyWaves({ color }) {
  const wave1Ref = useRef();
  const wave2Ref = useRef();
  const wave3Ref = useRef();
  
  useFrame((state) => {
    const time = state.clock.elapsedTime;
    
    if (wave1Ref.current) {
      const scale = 1 + (time % 3) * 1.5;
      wave1Ref.current.scale.setScalar(scale);
      wave1Ref.current.material.opacity = Math.max(0, 1 - (time % 3) / 3);
    }
    
    if (wave2Ref.current) {
      const scale = 1 + ((time + 1) % 3) * 1.5;
      wave2Ref.current.scale.setScalar(scale);
      wave2Ref.current.material.opacity = Math.max(0, 1 - ((time + 1) % 3) / 3);
    }
    
    if (wave3Ref.current) {
      const scale = 1 + ((time + 2) % 3) * 1.5;
      wave3Ref.current.scale.setScalar(scale);
      wave3Ref.current.material.opacity = Math.max(0, 1 - ((time + 2) % 3) / 3);
    }
  });
  
  return (
    <>
      <mesh ref={wave1Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2, 0.1, 16, 100]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      <mesh ref={wave2Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2, 0.1, 16, 100]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      <mesh ref={wave3Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2, 0.1, 16, 100]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

// Orbiting particles
function OrbitingParticles({ color }) {
  const groupRef = useRef();
  
  useFrame((state) => {
    if (groupRef.current) {
      // Slower orbit
      groupRef.current.rotation.y = state.clock.elapsedTime * 1;
    }
  });
  
  return (
    <group ref={groupRef}>
      {[...Array(8)].map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const radius = 4;
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * radius,
              Math.sin(angle) * radius,
              0
            ]}
          >
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={1}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// Main scene
function CelebrationScene({ symbol, color }) {
  // Darker, more epic color palette
  const secondaryColor = color === '#FF3366' ? '#FF6B9D' : '#C77DFF';
  const accentColor = color === '#FF3366' ? '#FFD700' : '#FFD700'; // Gold accents
  
  return (
    <>
      {/* Starfield background - slower, more majestic */}
      <Stars
        radius={100}
        depth={50}
        count={5000}
        factor={4}
        saturation={0}
        fade
        speed={0.3}
      />
      
      {/* Lighting - more dramatic */}
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={2} color={color} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color={secondaryColor} />
      <pointLight position={[0, 0, 10]} intensity={1.5} color={accentColor} />
      
      {/* Winner sphere */}
      <WinnerSphere symbol={symbol} color={color} />
      
      {/* Particle rings */}
      <ParticleRing color={color} />
      
      {/* Orbiting particles */}
      <OrbitingParticles color={accentColor} />
      
      {/* Sparkles - gold/white for epic feel */}
      <Sparkles
        count={200}
        scale={15}
        size={3}
        speed={0.4}
        color={accentColor}
      />
      
      {/* Energy waves */}
      <EnergyWaves color={color} />
    </>
  );
}

// Main component
export default function GalacticCelebration({ winner, onComplete }) {
  useEffect(() => {
    console.log('[GalacticCelebration] Starting 3-second celebration');
    
    // Auto-close after 3 seconds
    const timer = setTimeout(() => {
      console.log('[GalacticCelebration] Timer complete, calling onComplete');
      if (onComplete) {
        onComplete();
      }
    }, 3000);
    
    return () => {
      console.log('[GalacticCelebration] Cleanup - clearing timer');
      clearTimeout(timer);
    };
  }, [onComplete]);
  
  // Determine symbol and color - More epic space colors
  const symbol = winner === 'X' ? 'X' : 'O';
  const color = winner === 'X' ? '#FF3366' : '#9D4EDD'; // Hot pink for X, Purple for O
  
  return (
    <div className="fixed inset-0 z-[9999] bg-black">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
      >
        <CelebrationScene symbol={symbol} color={color} />
      </Canvas>
      
      {/* Text overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center animate-fade-in">
          <div 
            className="text-9xl font-bold mb-6 animate-scale-pulse"
            style={{ 
              color: '#FFD700', // Gold for winner symbol
              textShadow: `0 0 30px #FFD700, 0 0 60px ${color}, 0 0 90px ${color}`,
              fontFamily: 'Arial Black, sans-serif'
            }}
          >
            {winner}
          </div>
          <h1 
            className="text-7xl font-bold mb-4"
            style={{ 
              color: '#ffffff',
              textShadow: `0 0 20px ${color}, 0 0 40px ${color}, 0 0 60px #FFD700`
            }}
          >
            WINS!
          </h1>
          <p className="text-3xl text-white/90 mt-8" style={{
            textShadow: '0 0 10px rgba(255, 215, 0, 0.5)'
          }}>
            🏆 EPIC VICTORY! 🏆
          </p>
        </div>
      </div>
      
      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes scale-pulse {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        
        .animate-scale-pulse {
          animation: scale-pulse 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
