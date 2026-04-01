/**
 * ShaderLibrary - Collection of custom shaders for AR filters
 */

export const HolographicShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 color;
    uniform float opacity;
    
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    
    void main() {
      // Scanning lines
      float scan = sin(vUv.y * 50.0 - time * 5.0) * 0.5 + 0.5;
      
      // Fresnel effect
      vec3 viewDirection = normalize(cameraPosition - vPosition);
      float fresnel = pow(1.0 - dot(viewDirection, vNormal), 3.0);
      
      // Holographic color
      vec3 holo = color * (scan * 0.3 + 0.7);
      holo += vec3(0.0, 0.5, 1.0) * fresnel;
      
      // Glitch effect
      float glitch = step(0.98, sin(time * 10.0 + vUv.y * 20.0));
      holo += vec3(glitch * 0.5);
      
      gl_FragColor = vec4(holo, opacity * (0.6 + fresnel * 0.4));
    }
  `
};

export const GlowShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 glowColor;
    uniform float intensity;
    
    varying vec2 vUv;
    varying vec3 vNormal;
    
    void main() {
      // Pulsing glow
      float pulse = sin(time * 2.0) * 0.5 + 0.5;
      
      // Edge glow
      vec3 viewDirection = normalize(vec3(0.0, 0.0, 1.0));
      float edgeGlow = pow(1.0 - abs(dot(viewDirection, vNormal)), 2.0);
      
      vec3 glow = glowColor * (pulse * 0.3 + 0.7) * edgeGlow * intensity;
      
      gl_FragColor = vec4(glow, edgeGlow * 0.8);
    }
  `
};

export const ScanLineShader = {
  vertexShader: `
    varying vec2 vUv;
    
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 color;
    uniform float speed;
    
    varying vec2 vUv;
    
    void main() {
      // Moving scan line
      float scan = fract(vUv.y + time * speed);
      float line = smoothstep(0.0, 0.02, scan) * smoothstep(0.1, 0.08, scan);
      
      vec3 finalColor = color * line;
      float alpha = line * 0.8;
      
      gl_FragColor = vec4(finalColor, alpha);
    }
  `
};

export const MetallicShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vReflect;
    
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
      
      vec3 viewDirection = normalize(vPosition);
      vReflect = reflect(viewDirection, vNormal);
      
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 baseColor;
    uniform float metalness;
    uniform float roughness;
    
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vReflect;
    
    void main() {
      // Metallic reflection
      vec3 reflection = vec3(
        sin(vReflect.x * 2.0 + time) * 0.5 + 0.5,
        sin(vReflect.y * 2.0 + time) * 0.5 + 0.5,
        sin(vReflect.z * 2.0 + time) * 0.5 + 0.5
      );
      
      // Fresnel
      vec3 viewDirection = normalize(-vPosition);
      float fresnel = pow(1.0 - max(dot(viewDirection, vNormal), 0.0), 5.0);
      
      // Mix base color with reflection
      vec3 color = mix(baseColor, reflection, metalness * 0.8);
      color = mix(color, vec3(1.0), fresnel * 0.3);
      
      gl_FragColor = vec4(color, 1.0);
    }
  `
};

export const ParticleShader = {
  vertexShader: `
    attribute float size;
    attribute vec3 customColor;
    
    varying vec3 vColor;
    
    void main() {
      vColor = customColor;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform float time;
    
    varying vec3 vColor;
    
    void main() {
      // Circular particle
      vec2 center = gl_PointCoord - vec2(0.5);
      float dist = length(center);
      
      if (dist > 0.5) discard;
      
      // Soft edges
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      
      // Sparkle effect
      float sparkle = sin(time * 10.0 + dist * 20.0) * 0.3 + 0.7;
      
      gl_FragColor = vec4(vColor * sparkle, alpha);
    }
  `
};

export const RainbowShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vPosition;
    
    void main() {
      vUv = uv;
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    
    varying vec2 vUv;
    varying vec3 vPosition;
    
    vec3 hsv2rgb(vec3 c) {
      vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
      vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
      return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
    }
    
    void main() {
      float hue = fract(vUv.x + vUv.y + time * 0.1);
      vec3 color = hsv2rgb(vec3(hue, 0.8, 1.0));
      
      gl_FragColor = vec4(color, 0.6);
    }
  `
};

export default {
  HolographicShader,
  GlowShader,
  ScanLineShader,
  MetallicShader,
  ParticleShader,
  RainbowShader
};
