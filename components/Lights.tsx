
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SpotLight } from 'three';

export const Lights: React.FC = () => {
  const spotLightRef = useRef<SpotLight>(null);

  useFrame(({ clock }) => {
    if (spotLightRef.current) {
      // Subtle movement of the main spotlight
      const t = clock.getElapsedTime() * 0.2; 
      spotLightRef.current.position.x = Math.sin(t) * 5; 
      spotLightRef.current.position.z = Math.cos(t) * 5 + 12;
    }
  });

  return (
    <>
      {/* Base Ambient - Warmer now */}
      <ambientLight intensity={0.6} color="#1a2e1f" />
      
      {/* Main Warm Cinematic Key Light */}
      <spotLight
        ref={spotLightRef}
        position={[10, 20, 10]}
        angle={0.4}
        penumbra={0.4}
        intensity={900} 
        color="#FEDC56"
        castShadow
        shadow-bias={-0.0001}
      />

      {/* Rim Light - Emerald/Cyan */}
      <pointLight position={[-15, 8, -15]} intensity={250} color="#00ff88" distance={35} />
      
      {/* NEW: Warm Red/Orange Fill Light from bottom-side for "Cozy/Velvet" feel */}
      <pointLight position={[8, -8, 8]} intensity={300} color="#ff4d4d" distance={25} />

      {/* Top Cool Light */}
      <pointLight position={[0, 15, -5]} intensity={150} color="#e6f0ff" distance={25} />

      {/* Sparkle Highlights */}
      <pointLight position={[-5, 5, 5]} intensity={100} color="#fff" distance={10} />
    </>
  );
};
